import ts from "typescript"
import type { Program } from "./program.ts"

// Only these authored programs use the two idioms. A function inside a pipe
// can also be unary, or a method of a returned object (e.g. indexBy().loc).
const paired = new Set([
  ...("where requireValues orderBy slice takeAt dropDuplicates select derive update groupBy summarize window distinct " +
    "series withArithmetic limit explain quantile join diff pivot unpivot check collect preview stream run write " +
    "materialize withMaterialized").split(" ").map(key => "Frame." + key),
  ...("describe empirical fitDistribution correlation correlationMatrix covarianceMatrix tTest pairedTTest " +
    "independentTTest binomialTest chiSquareTest fisherExact mannWhitney wilcoxon anova kruskalWallis " +
    "jarqueBera kolmogorovSmirnov autocorrelation adjustPValues fit ols olsInfluence glm predict bootstrapMean " +
    "pca project").split(" ").map(key => "Stats." + key),
  "Quality.profile", "Forecast.fit", "Forecast.backtest",
])

// Rewrite only the demonstrated call in a standalone example. Keeping the rest
// verbatim makes the two listings easy to compare. Both files go through tsc,
// run in separate Bun processes and have to produce the same expected JSON.
export function withCallForms(program: Program): Program {
  const name = program.symbols[0]!
  if (!paired.has(name)) return program
  const { code } = program
  const source = ts.createSourceFile("example.ts", code, ts.ScriptTarget.Latest, true)
  const dataIndex = name === "Stats.predict" || name === "Stats.project" ? 1 : 0
  const edits: { start: number; end: number; text: string; style: "direct" | "pipe" }[] = []
  function rewrite(call: ts.CallExpression) {
    const parent = call.parent
    const args = call.arguments.map(a => a.getText(source))
    if (ts.isCallExpression(parent) && ts.isPropertyAccessExpression(parent.expression) &&
      parent.expression.name.text === "pipe" && parent.arguments[0] === call) {
      const piped = parent.expression.expression
      args.splice(dataIndex, 0, piped.getText(source))
      let text = name + "(" + args.join(", ") + ")"
      const multiline = code.slice(piped.end, call.getStart()).includes("\n")
      if (multiline) text = text.replaceAll("\n  ", "\n")
      if (parent.arguments.length > 1) {
        const rest = code.slice(parent.arguments[1]!.getStart(), parent.end)
        text += ".pipe(" + (multiline ? code.slice(piped.end + ".pipe(".length, call.getStart()) : "") + rest
      }
      edits.push({ start: parent.getStart(), end: parent.end, text, style: "direct" })
      return
    }
    const [input] = args.splice(dataIndex, 1)
    const target = args.length ? name + "(" + args.join(", ") + ")" : name
    if (ts.isPropertyAccessExpression(parent) && parent.name.text === "pipe" && ts.isCallExpression(parent.parent)) {
      const first = parent.parent.arguments[0]!
      const start = first.getStart()
      const spacing = code.slice(parent.end + 1, start)
      const text = input + ".pipe(" + spacing + target + "," + (spacing || " ")
      edits.push({ start: call.getStart(), end: start, text, style: "pipe" })
      return
    }
    const text = name === "Stats.adjustPValues" ? "pipe(" + input + ", " + target + ")" : input + ".pipe(" + target + ")"
    edits.push({ start: call.getStart(), end: call.end, text, style: "pipe" })
  }
  function visit(node: ts.Node) {
    if (ts.isCallExpression(node) && node.expression.getText(source) === name) rewrite(node)
    else ts.forEachChild(node, visit)
  }
  visit(source)
  const style = edits[0]?.style
  if (!style || edits.some(e => e.style !== style)) throw new Error("Cannot switch call style for " + name)
  let result = code
  for (const edit of edits.reverse()) result = result.slice(0, edit.start) + edit.text + result.slice(edit.end)
  if (name === "Stats.adjustPValues") result = result.replace('import { Effect }', 'import { Effect, pipe }')
  return { ...program, alternate: { style, code: result } }
}
