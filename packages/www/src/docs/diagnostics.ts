// The troubleshooting tables own the spelling, links and suggested remedies.
// A dotted prefix disambiguates a record reason from ordinary words like "size".
export function diagnosticId(code: string) {
  if (code === "QualityRejected" || code.includes(".") || code.includes("-")) return code
  return (code[0] === code[0]?.toUpperCase() ? "StatsError." : "RecordError.") + code
}
export function diagnostics(markdown: string) {
  return Array.from(markdown.matchAll(/^\| `([\w.-]+)` \| (.*) \|$(?!\n\|[ :]*---)/gm), ([, code, advice]) => ({
    id: diagnosticId(code!), code: code!, advice: advice!,
    family: code!.includes("-") ? "Frame.DataViolation" : code!.startsWith("Frame.") ? "Frame.Failure"
      : diagnosticId(code!).split(".")[0]!,
  }))
}
