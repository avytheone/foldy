import ts from "typescript"

export interface Inference {
  code: string
  types: { name: string; fields: string[] }[]
  problem?: { code: number; message: string; start: number; end: number }
}

// Read the same function bodies that Astro executes. No code evaluation,
// TypeScript runtime or editor bundle is needed on the client.
export function readInferences(program: ts.Program, source: ts.SourceFile): Inference[] {
  const checker = program.getTypeChecker()
  const diagnostics = program.getSemanticDiagnostics(source)
  const [missing] = diagnostics
  if (diagnostics.length !== 1 || missing?.code !== 2339 || !missing.start || !missing.length) {
    throw new Error("Expected just TS2339 in the projection exercise. Got " + diagnostics.map(d => d.code).join(", "))
  }
  const problem = { code: missing.code, message: ts.flattenDiagnosticMessageText(missing.messageText, "\n") }
  const methods = source.statements.filter(ts.isFunctionDeclaration)
  return ["narrowFirst", "compareFirst", "projectFirst"].map(key => {
    const body = methods.find(f => f.name?.text === key)?.body
    if (!body) throw new Error("Missing inference demonstration " + key)
    const statements = body.statements.filter(ts.isVariableStatement)
    const result: Inference = { code: "", types: [] }
    for (const statement of statements) {
      const declaration = statement.declarationList.declarations[0]!
      const start = statement.getStart(source)
      if (result.code) result.code += "\n"
      const offset = result.code.length - start
      result.code += statement.getText(source)
      if (missing.start! >= start && missing.start! < statement.end) {
        const pos = missing.start! + offset
        result.problem = { ...problem, start: pos, end: pos + missing.length! }
        continue
      }
      const frame = checker.getTypeAtLocation(declaration.name)
      const row = frame.aliasTypeArguments?.[0]
      if (!row || frame.aliasSymbol?.name !== "Frame") throw new Error("Expected a frame in " + key)
      const fields = checker.getPropertiesOfType(row).map(field =>
        field.name + ": " + checker.typeToString(checker.getTypeOfSymbolAtLocation(field, declaration)))
      result.types.push({ name: declaration.name.getText(source), fields })
    }
    return result
  })
}
export const options = {
  en: [
    ["Filter first", "The comparison sees a number. The new column is always a boolean."],
    ["Compare first", "The very same row comes out. The compiler still allows a missing result because the comparison saw a nullable delay."],
    ["Project first", "The projection kept only id. Calculate late before discarding delay, or keep delay in the projection."],
  ],
  ru: [
    ["Сначала фильтр", "В сравнении участвует число. В новом столбце всегда будет логическое значение."],
    ["Сначала сравнение", "Вернулась та же строка. Компилятор всё ещё допускает пропуск в результате сравнения, поскольку в момент вычисления задержка могла быть неизвестна."],
    ["Сначала проекция", "Проекция оставила только id. Вычислите late до удаления delay или сохраните delay в проекции."],
  ],
} as const
