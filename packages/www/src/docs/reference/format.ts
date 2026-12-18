// Signature text is kept verbatim in JSON. Give long outer parameter lists
// their own lines on the page, preserving tuples, callbacks and mapped types.
export function displaySignature(code: string) {
  if (code.length < 72 || code.includes("\n")) return code
  const closes = new Map<number, number>()
  const opens: number[] = []
  for (let i = 0; i < code.length; i++) {
    if ("<([{".includes(code[i]!)) opens.push(i)
    if (">)]}".includes(code[i]!) && code[i - 1] !== "=") {
      const open = opens.pop()
      if (open !== undefined) closes.set(open, i)
    }
  }
  let formatted = ""
  let depth = 0
  let across = false
  let string = ""
  for (let i = 0; i < code.length; i++) {
    const char = code[i]!
    if (string) {
      if (char === string && code[i - 1] !== "\\") string = ""
    } else if (char === '"' || char === "'") {
      string = char
    } else if ("<([{".includes(char)) {
      if (depth++ === 0 && (char === "(" || char === "<") && (closes.get(i) ?? i) - i > 40) {
        across = true
        formatted += char + "\n  "
        continue
      }
    } else if (">)]}".includes(char) && code[i - 1] !== "=") {
      if (--depth === 0 && across) {
        formatted += "\n"
        across = false
      }
    } else if (across && char === "," && depth === 1) {
      formatted += ",\n  "
      if (code[i + 1] === " ") i++
      continue
    }
    formatted += char
  }
  return formatted.replace(/\(\n  \n\)/g, "()").replace(/ => </g, " =>\n<")
}
