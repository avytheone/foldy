import type { ShikiConfig } from "@astrojs/markdown-remark"

// A small screen can have fewer than 30 columns. Let the browser wrap long
// chains at a call boundary before it has to split an identifier. A wbr has
// no text, so both a selection and the copy button keep the original file.
export const codeWrap: NonNullable<ShikiConfig["transformers"]> = [{
  name: "foldy-code-wrap",
  span(node) {
    const child = node.children[0]
    if (node.children.length !== 1 || child?.type !== "text") return
    // Keep hostnames and file extensions intact in shell commands.
    const parts = child.value.includes("/") && this.options.lang === "sh"
      ? child.value.split(/(?<=[\w.-]\/)(?=\w)/)
      : child.value.split(/(?<=\()(?=[A-Za-z_$[{'"])|(?=\.(?:[A-Za-z_$]|$))/)
    // Shiki often emits the opening parenthesis in a different token
    // from a quoted tag or identifier that follows it.
    const wrapAfter = child.value.endsWith("(")
    if (parts.length === 1 && !wrapAfter) return
    node.children = []
    for (const [i, value] of parts.entries()) {
      if (i) node.children.push({ type: "element", tagName: "wbr", properties: {}, children: [] })
      node.children.push({ type: "text", value })
    }
    if (wrapAfter) node.children.push({ type: "element", tagName: "wbr", properties: {}, children: [] })
  },
}]
