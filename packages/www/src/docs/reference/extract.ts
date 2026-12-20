import { existsSync, readFileSync } from "node:fs"
import { relative, resolve, sep } from "node:path"
import ts from "typescript"
import { libraries, type Library } from "../routes.ts"

export type Access = "value" | "type" | "typeof" | "instance"
export interface Exposure {
  module: string
  name: string
  binding: string
  access: Access
}
export interface Call {
  signature: string
  generics: string[]
  parameters: string[]
  returns: string
}
export interface SymbolInfo extends Exposure {
  pkg: Library
  path: string
  kind: "function" | "class" | "type" | "value" | "namespace" | "member"
  aliases: Exposure[]
  source: string
  line: number
  signatures: Call[]
  declaration: string
  fields: { name: string; type: string; optional: boolean }[]
  helpers: string[]
  types: Record<string, string>
}

export const workspace = existsSync(resolve("packages/www/package.json")) ? resolve("packages") : resolve("..")
export function entryPoints() {
  return libraries.flatMap(pkg => {
    const file = resolve(workspace, pkg, "package.json")
    const manifest = JSON.parse(readFileSync(file, "utf8")) as { name: string; exports: string | Record<string, string> }
    const entries = typeof manifest.exports === "string" ? { ".": manifest.exports } : manifest.exports
    return Object.entries(entries).map(([key, target]) => ({
      pkg, module: manifest.name + key.slice(1), file: resolve(workspace, pkg, target),
    }))
  })
}

// Some export declarations exist only so TypeScript can name inferred types in .d.ts files.
// Following the underlying symbol alone would turn export type * into callable functions.
function typeExports(file: ts.SourceFile, checker: ts.TypeChecker) {
  const types = new Set<string>()
  for (const statement of file.statements) {
    if (!ts.isExportDeclaration(statement)) continue
    const clause = statement.exportClause
    if (!clause && statement.isTypeOnly && statement.moduleSpecifier) {
      const module = checker.getSymbolAtLocation(statement.moduleSpecifier)
      if (module) for (const s of checker.getExportsOfModule(module)) types.add(s.name)
    }
    if (clause && ts.isNamedExports(clause)) for (const specifier of clause.elements) {
      if (statement.isTypeOnly || specifier.isTypeOnly) types.add(specifier.name.text)
    }
  }
  return types
}

const containers = new Set(["Frame", "Text", "Num", "Time", "Quality", "Selection", "Polars", "Source", "Destination", "NodeFiles",
  "Parquet", "Stats", "Distribution", "Forecast"])
const instanceGroups: Record<string, [string, string, string]> = {
  "Frame.Expr": ["expr", "Frame", "*"],
  "Frame.Field": ["field", "Frame", "*"],
  "Frame.FieldSelection": ["selection", "Frame", "over"],
  Condition: ["condition", "Selection", "select"],
  ProbabilityDistribution: ["law", "Distribution", "cdf survival quantile inverseSurvival draw sample"],
  ContinuousDistribution: ["law", "Distribution", "pdf logPdf"],
  DiscreteDistribution: ["law", "Distribution", "pmf logPmf"],
}
const staticGroups: Record<string, string[]> = {
  "Frame.Executor": ["make", "of"], FileWriter: ["layer", "sink", "make", "of"], Float64Moments: ["pairwise"],
}
const format = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope
const printer = ts.createPrinter({ removeComments: true, newLine: ts.NewLineKind.LineFeed })
const print = (node: ts.Node) => printer.printNode(ts.EmitHint.Unspecified, node, node.getSourceFile()).replace(/^export (declare )?/, "")
const clean = (text: string) => text.replace(/import\("[^"]+"\)\./g, "").replace(/__@\w+@\d+/g, "symbol")
const declarationOf = (s: ts.Symbol) => s.declarations?.find(d => ts.isInterfaceDeclaration(d) || ts.isTypeAliasDeclaration(d))
const referencePath = (module: string, name: string) => "docs/reference/" + module.slice("@foldy/".length) + "/" +
  (["Stats.Ols", "Stats.Glm", "Stats.Pca"].includes(name) ? name + "-model"
    : ["Frame.Field", "Frame.Series", "Quality.Profile", "RowExpressionScope"].includes(name) ? name + "-type" : name)

// The optional consumer files include virtual documentation samples. Reuse
// the same checker so imported aliases and inferred receivers resolve to
// the exact declarations used in the inventory.
interface Consumers {
  files: ReadonlyMap<string, string>
  use(file: string, name: string): void
  inspect?: (file: string, program: ts.Program, source: ts.SourceFile) => void
}
export function extractSymbols(consumers?: Consumers): SymbolInfo[] {
  const entries = entryPoints()
  const options: ts.CompilerOptions = {
    module: ts.ModuleKind.Preserve, moduleResolution: ts.ModuleResolutionKind.Bundler, target: ts.ScriptTarget.ESNext,
    strict: true, exactOptionalPropertyTypes: true, noUncheckedIndexedAccess: true, noEmit: true,
    skipLibCheck: true, allowImportingTsExtensions: true,
  }
  const host = ts.createCompilerHost(options)
  const files = entries.map(entry => entry.file)
  if (consumers) {
    const { fileExists, readFile } = host
    files.push(...consumers.files.keys())
    host.fileExists = path => consumers.files.has(path) || fileExists(path)
    host.readFile = path => consumers.files.get(path) ?? readFile(path)
  }
  const program = ts.createProgram(files, options, host)
  const checker = program.getTypeChecker()
  const records = new Map<ts.Symbol, SymbolInfo>()
  const merged = new Map<ts.Symbol, SymbolInfo>()
  const contexts = new Map<SymbolInfo, Set<ts.SourceFile>>()
  const unwrap = (symbol: ts.Symbol) => symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
  const shape = (type: ts.Type, node: ts.Node, inline = true) => {
    const flags = ts.NodeBuilderFlags.NoTruncation | ts.NodeBuilderFlags.UseAliasDefinedOutsideCurrentScope |
      ts.NodeBuilderFlags.MultilineObjectLiterals | (inline ? ts.NodeBuilderFlags.InTypeAlias : 0)
    const expression = checker.typeToTypeNode(type, node, flags)
    if (!expression) return clean(checker.typeToString(type, node, format))
    return clean(printer.printNode(ts.EmitHint.Unspecified, expression, node.getSourceFile()))
  }
  const typeName = (type: ts.Type, node: ts.Node) => {
    const text = clean(checker.typeToString(type, node, format))
    return text.length > 180 && text.includes("{")
      ? shape(type, node, false)
      : text
  }
  const hidden = (declaration: ts.Declaration) =>
    !!(ts.getCombinedModifierFlags(declaration) & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected)) ||
    ("name" in declaration && !!declaration.name && ts.isPrivateIdentifier(declaration.name as ts.Node))
  const valueOf = (symbol: ts.Symbol) => checker.getTypeOfSymbolAtLocation(symbol, symbol.valueDeclaration ?? symbol.declarations![0]!)
  function call(signature: ts.Signature, node: ts.Node, constructor: boolean): Call {
    const location = signature.declaration ?? node
    const text = clean(checker.signatureToString(signature, location, format))
    const params = signature.getParameters()
    return {
      signature: (constructor ? "new " : "") + text,
      generics: (signature.typeParameters ?? []).map(t => t.symbol.name),
      parameters: params.map(p => p.name),
      returns: typeName(signature.getReturnType(), location),
    }
  }

  function record(symbol: ts.Symbol, exposed: Exposure, pkg: Library, isContainer = false) {
    let target = unwrap(symbol)
    const property = target.valueDeclaration
    if (property && ts.isShorthandPropertyAssignment(property)) {
      const value = checker.getShorthandAssignmentValueSymbol(property)
      if (value) target = unwrap(value)
    }
    const existing = records.get(target)
    if (existing) {
      if (!existing.aliases.some(a => a.module === exposed.module && a.name === exposed.name)) existing.aliases.push(exposed)
      return
    }
    const declared = declarationOf(symbol) ?? declarationOf(target)
    const node = declared ?? target.valueDeclaration ?? target.declarations?.[0]
    if (!node) throw new Error("Missing declaration for " + exposed.name)
    // Context.Service.of is inherited from Effect. Link to the public subclass, not a local node_modules path.
    const sourceNode = exposed.name === "Frame.Executor.of" ? program.getSourceFile(resolve(workspace, "frame/src/executor.ts"))!
      .statements.find(ts.isClassDeclaration)!
      : exposed.name === "FileWriter.of" || exposed.name === "FileWriter.make"
        ? program.getSourceFile(resolve(workspace, "io/src/file-writer.ts"))!.statements.find(ts.isClassDeclaration)! : node
    const file = sourceNode.getSourceFile()
    const value = exposed.access === "type" ? checker.getDeclaredTypeOfSymbol(target) : valueOf(target)
    const klass = !!(target.flags & ts.SymbolFlags.Class)
    const signatures = isContainer || exposed.access === "type" ? [] : (
      klass ? value.getConstructSignatures() : value.getCallSignatures()
    ).map(sig => call(sig, node, klass))
    const kind = isContainer ? "namespace" : exposed.access === "type" ? "type"
      : exposed.access === "instance" ? "member" : klass ? "class" : signatures.length ? "function" : "value"
    const declaration = declared && ts.isTypeAliasDeclaration(declared) && /typeof (?:parameters|wire)\b/.test(declared.getText())
      ? "type " + declared.name.text + (declared.typeParameters ? "<" + declared.typeParameters.map(print).join(", ") + ">" : "") +
        " = " + shape(value, declared)
      : declared ? print(declared)
      : exposed.access === "type" && ts.isClassDeclaration(node) ? print(ts.factory.updateClassDeclaration(
        node, undefined, node.name, node.typeParameters, node.heritageClauses, node.members.filter(member => ts.isPropertyDeclaration(member) && !hidden(member)),
      ))
      : isContainer ? "" : signatures.length === 0 ? typeName(value, node) : ""
    const instance = declared || klass ? checker.getDeclaredTypeOfSymbol(target) : undefined
    // Data.TaggedError supplies the discriminant and intersects the payload
    // with Error. TypeScript can locate even required message/cause in lib.*.
    // Include the payload and discriminant, skipping incidental Error members.
    const diagnostic = instance?.getProperty("_tag") && instance.getProperty("message")
    const payload = diagnostic && ts.isClassDeclaration(node)
      ? node.heritageClauses?.flatMap(clause => clause.types.flatMap(type =>
        type.typeArguments?.flatMap(arg => checker.getTypeAtLocation(arg).getProperties().map(p => p.name)) ?? []))
      : []
    const fields = instance
      ? instance.getProperties().flatMap(field => {
        if (diagnostic && (field.name === "_tag" || field.name === "message" || payload?.includes(field.name))) {
          return [{ name: field.name, type: typeName(checker.getTypeOfSymbolAtLocation(field, node), node), optional: !!(field.flags & ts.SymbolFlags.Optional) }]
        }
        const d = field.valueDeclaration ?? field.declarations?.[0]
        if (!d || hidden(d) || d.getSourceFile().isDeclarationFile || field.name.startsWith("__") || field.name.startsWith("#")
          || !d.getSourceFile().fileName.startsWith(workspace + sep)) return []
        return [{ name: field.name, type: typeName(checker.getTypeOfSymbolAtLocation(field, d), d), optional: !!(field.flags & ts.SymbolFlags.Optional) }]
      }) : []
    const info: SymbolInfo = {
      ...exposed, pkg, kind, path: referencePath(exposed.module, exposed.name), aliases: [],
      source: relative(workspace, file.fileName).split(sep).join("/"),
      line: file.getLineAndCharacterOfPosition(sourceNode.getStart()).line + 1,
      signatures, declaration, fields, helpers: [], types: {},
    }
    records.set(target, info)
    if (declared) {
      const type = checker.getSymbolAtLocation(declared.name)
      if (type) merged.set(type, info)
    }
    const files = new Set([file, ...value.getCallSignatures().flatMap(s => s.declaration ? [s.declaration.getSourceFile()] : [])])
    // Specialization can print a concrete return type defined in another source
    // file, even when it is not directly imported at the call site.
    for (const sig of value.getCallSignatures()) {
      const result = sig.getReturnType()
      for (const type of [result.aliasSymbol, result.getSymbol()]) {
        const d = type?.declarations?.[0]
        if (d && !d.getSourceFile().isDeclarationFile) files.add(d.getSourceFile())
      }
    }
    for (const field of fields) {
      const property = checker.getDeclaredTypeOfSymbol(target).getProperty(field.name)
      const location = property?.declarations?.[0]
      if (location && !location.getSourceFile().isDeclarationFile) files.add(location.getSourceFile())
    }
    if (pkg === "forecast" && exposed.name.startsWith("Forecast.")) {
      files.add(program.getSourceFile(resolve(workspace, "forecast/src/options.ts"))!)
    }
    contexts.set(info, files)
  }

  // Resolve primary entry points first, then attach alternate imports to the same contract.
  for (const entry of [...entries].sort((a, b) => a.module.split("/").length - b.module.split("/").length)) {
    const file = program.getSourceFile(entry.file)!
    const only = typeExports(file, checker)
    function add(symbol: ts.Symbol, name: string, binding: string, instance = false) {
      const target = unwrap(symbol)
      const restricted = only.has(binding) || !(target.flags & ts.SymbolFlags.Value)
      const access: Access = instance ? "instance" : restricted ? target.flags & ts.SymbolFlags.Type ? "type" : "typeof" : "value"
      const container = containers.has(name)
      const bindingInfo = { module: entry.module, name, binding, access }
      record(symbol, bindingInfo, entry.pkg, container)
      if (container && target.declarations?.some(ts.isSourceFile)) {
        for (const member of checker.getExportsOfModule(target)) add(member, name + "." + member.name, binding)
      } else if (container) {
        for (const member of valueOf(target).getProperties()) add(member, name + "." + member.name, binding)
        if (target.flags & ts.SymbolFlags.Namespace) {
          for (const member of checker.getExportsOfModule(target)) add(member, name + "." + member.name, binding)
        }
      }
      const group = instanceGroups[name]
      if (group) {
        const [prefix, owner, members] = group
        for (const prop of checker.getDeclaredTypeOfSymbol(target).getProperties()) {
          if (prop.declarations?.some(hidden) || !/^[a-zA-Z]\w*$/.test(prop.name) || members !== "*" && !members.split(" ").includes(prop.name)) continue
          add(prop, prefix + "." + prop.name, owner, true)
        }
      }
      for (const key of staticGroups[name] ?? []) {
        const prop = valueOf(target).getProperty(key)
        if (!prop) throw new Error("Missing static member " + name + "." + key)
        add(prop, name + "." + key, binding)
      }
    }
    for (const symbol of checker.getExportsOfModule(checker.getSymbolAtLocation(file)!)) add(symbol, symbol.name, symbol.name)
  }
  if (consumers) {
    const roots = new Map<ts.Symbol, SymbolInfo | undefined>()
    for (const [sym, record] of records) {
      if (!(sym.flags & ts.SymbolFlags.Transient)) continue
      for (const root of checker.getRootSymbols(sym)) {
        // Different services can inherit the same Effect member.
        roots.set(root, roots.has(root) ? undefined : record)
      }
    }
    const resolveRecord = (s: ts.Symbol) => records.get(s) ?? merged.get(s) ?? roots.get(s)
    const lookup = (s: ts.Symbol) => {
      let symbol = unwrap(s)
      const decl = symbol.valueDeclaration
      if (decl && ts.isShorthandPropertyAssignment(decl)) {
        const value = checker.getShorthandAssignmentValueSymbol(decl)
        if (value) symbol = unwrap(value)
      }
      const direct = resolveRecord(symbol)
      if (direct) return direct
      // Instantiated generic methods can have a fresh property symbol.
      if (symbol.flags & ts.SymbolFlags.Transient) for (const root of checker.getRootSymbols(symbol)) {
        const original = resolveRecord(root)
        if (original) return original
      }
    }
    for (const file of consumers.files.keys()) {
      const source = program.getSourceFile(file)
      if (!source) throw new Error("Missing consumer file " + file)
      consumers.inspect?.(file, program, source)
      const visit = (node: ts.Node) => {
        if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return
        if (ts.isIdentifier(node)) {
          const symbol = checker.getSymbolAtLocation(node)
          const entry = symbol && lookup(symbol)
          if (entry) consumers.use(file, entry.name)
        } else ts.forEachChild(node, visit)
      }
      visit(source)
    }
  }
  // Resolve names where the declaration lives, including import type aliases. A public
  // name gets a link, an internal shape travels with the signature that needs it.
  const publicTypes = new Map([...records.values()].filter(r => r.kind === "type" && !r.name.includes("."))
    .map(r => [r.pkg + "/" + r.name, r.name]))
  const publicNames = new Set([...records.values()].map(s => s.name))
  // The inferred snapshot schema inlines the entire method union. Reuse
  // the public alias only if both compiler expansions still agree exactly.
  const parameters = [...records.values()].find(s => s.module === "@foldy/forecast" && s.name === "Parameters")
    ?.declaration.replace(/^type Parameters = /, "")
  const portable = new Map([
    ["Executor", "Frame.Executor"], ["ExecutionFailed", "Frame.ExecutionFailed"], ["FrameError", "Frame.Failure"],
    ["Materialized", "Frame.Materialized"], ["Expr", "Frame.Expr"], ["Fields", "Frame.Fields"],
    ["StatsError", "StatsError"], ["NumericColumns", "NumericColumns"],
  ])
  for (const [info, files] of contexts) {
    if (parameters && info.module === "@foldy/forecast" && info.name !== "Parameters") {
      const substitute = (code: string) => {
        const indented = parameters.replaceAll("\n", "\n    ")
        const shortened = code.replace(indented, "Parameters").replace(parameters, "Parameters")
        if (shortened !== code) info.types.Parameters = "Parameters"
        return shortened
      }
      info.declaration = substitute(info.declaration)
      for (const field of info.fields) field.type = substitute(field.type)
    }
    const seen = new Set<string>()
    const locations = [...files].filter(file => file.fileName.startsWith(workspace + sep))
    function resolveTypes(sources: ts.SourceFile[], code: string) {
      // Prefer the lexical scope. Visiting every source for one printed word
      // would confuse local aliases such as Numeric with unrelated homonyms.
      const tokens = code.replace(/"[^"]*"/g, "").match(/(?<![.\w])[A-Z]\w*\b/g) ?? []
      for (const word of new Set(tokens)) {
        if (seen.has(word)) continue
        seen.add(word)
        let symbol: ts.Symbol | undefined
        for (const source of sources) {
          const match = checker.resolveName(word, source, ts.SymbolFlags.Type | ts.SymbolFlags.Alias, false)
          if (match) {
            symbol = unwrap(match)
            break
          }
        }
        if (!symbol) {
          // A specialized factory can print a concrete option type declared only
          // at the point where its generic return type was originally defined.
          const inferred = word.endsWith("Options") ? publicTypes.get(info.pkg + "/" + word) : undefined
          const fallback = inferred ?? portable.get(word)
          if (fallback && fallback !== info.name && publicNames.has(fallback)) info.types[word] = fallback
          continue
        }
        const link = records.get(symbol) ?? merged.get(symbol)
        if (link) {
          if (link !== info) info.types[word] = link.name
          continue
        }
        const helper = declarationOf(symbol)
        if (!helper || helper.getWidth() > 3500 || !helper.getSourceFile().fileName.startsWith(workspace + sep)) continue
        let definition = print(helper)
        if (ts.isTypeAliasDeclaration(helper) && /ReturnType<typeof \w+Wire|ReturnType<typeof wire/.test(definition)) {
          definition = definition.split(" = ")[0] + " = " + shape(checker.getDeclaredTypeOfSymbol(symbol), helper)
        }
        if (definition.includes("typeof single")) {
          const single = checker.resolveName("single", helper, ts.SymbolFlags.Value, false)
          if (single) definition = definition.replace("typeof single", typeName(valueOf(single), helper))
        }
        if (info.helpers.includes(definition)) continue
        info.helpers.push(definition)
        resolveTypes([helper.getSourceFile()], definition)
      }
    }
    const code = [info.declaration, ...info.signatures.map(s => s.signature), ...info.fields.map(f => f.type)].join("\n")
    resolveTypes(locations, code)
  }
  return [...records.values()]
}
