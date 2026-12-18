import { fileURLToPath } from "node:url"
import { relative, sep } from "node:path"
import type { Nodes, Root } from "mdast"
import { visit } from "unist-util-visit"
import { articleLink, articleSources } from "./links.ts"
import { url } from "./routes.ts"
import { diagnosticId } from "./diagnostics.ts"
import { apiSymbol } from "./api-symbols.ts"

const packages = fileURLToPath(new URL("../../../", import.meta.url))
const workspacePath = (path: string) => relative(packages, path).split(sep).join("/")
const readable = (node: Nodes): string => "value" in node ? node.value
  : "children" in node ? node.children.map(readable).join("") : ""

// Keep relative links usable on GitHub. Map only known guides and runnable examples into the site.
export function remarkWorkspaceLinks() {
  return (tree: Root, file: { path?: string }) => {
    const source = file.path
    if (!source) return
    const page = articleSources.get(workspacePath(source))
    if (!page) return

    // A concept link lands on the explanation, just above the experiment.
    visit(tree, "html", (node, index, parent) => {
      const key = /^<!-- idea:([a-z-]+) -->$/.exec(node.value)?.[1]
      if (!key || !parent || index === undefined) return
      const paragraph = parent.children[index - 1]
      if (paragraph?.type !== "paragraph") throw new Error("Expected an explanation before " + key)
      paragraph.data = { ...paragraph.data, hProperties: { id: "idea-" + key } }
    })

    visit(tree, "table", table => {
      const index = page.section === "reference" || page.slug === "troubleshooting"
      const [header, ...rows] = table.children
      // Keep short data tables in columns. Stack prose comparisons with the
      // original column labels when the reading area is too narrow.
      const stack = index || (header?.children.length ?? 0) > 4 ||
        table.children.some(row => row.children.some(cell => readable(cell).length > 20))
      const className = index ? "api-reference" : stack ? "comparison" : "measurements"
      table.data = { ...table.data, hProperties: { className: [className] } }
      if (!stack) return
      for (const row of rows) {
        const cell = row.children[0]
        const code = cell?.children[0]
        if (index && cell?.children.length === 1 && code?.type === "inlineCode") {
          const id = page.slug === "troubleshooting" ? diagnosticId(code.value) : apiSymbol(code.value)
          if (id) {
            row.data = { ...row.data, hProperties: { id } }
            cell.children = [{ type: "link", url: "#" + id, children: [code] }]
          }
        }
        // Phones stack the input and result under the method. Source the
        // translated labels from the same headings as the desktop table.
        if (index && row.children.length < 3) continue
        row.children.forEach((cell, index) => {
          const label = header?.children[index]
          if (index && label) {
            cell.data = { ...cell.data, hProperties: { "data-column": readable(label) } }
          }
        })
      }
    })

    visit(tree, ["link", "definition"], node => {
      if (node.type !== "link" && node.type !== "definition") return
      const next = articleLink(workspacePath(source), node.url)
      if (next) node.url = url(next.lang, next.path) + (next.fragment ? "#" + next.fragment : "")
    })
  }
}
