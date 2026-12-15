import { fileURLToPath } from "node:url"
import { dirname, relative, resolve, sep } from "node:path"
import type { Root } from "mdast"
import { visit } from "unist-util-visit"
import { examplePath, guides, languages, url } from "./routes.ts"
import { statSymbol } from "./stat-symbols.ts"

const packages = fileURLToPath(new URL("../../../", import.meta.url))
const workspacePath = (path: string) => relative(packages, path).split(sep).join("/")
const pages = new Map(languages.flatMap(lang =>
  guides.map(guide => [guide.source(lang), { lang, path: guide.path }] as const),
))

// Keep relative links usable on GitHub. Map only known guides and runnable examples into the site.
export function remarkWorkspaceLinks() {
  return (tree: Root, file: { path?: string }) => {
    const source = file.path
    if (!source) return
    const page = pages.get(workspacePath(source))
    if (!page) return

    if (page.path === "docs/stats-api") visit(tree, "table", table => {
      table.data = { ...table.data, hProperties: { className: ["stat-reference"] } }
      const [header, ...rows] = table.children
      for (const row of rows) {
        const code = row.children[0]?.children[0]
        const id = code?.type === "inlineCode" && statSymbol(code.value)
        if (id) row.data = { ...row.data, hProperties: { id } }
        // Phones stack the input and result under the method. Source the
        // translated labels from the same headings as the desktop table.
        if (row.children.length < 3) continue
        row.children.forEach((cell, index) => {
          const label = header?.children[index]?.children[0]
          if (index && label?.type === "text") {
            cell.data = { ...cell.data, hProperties: { "data-column": label.value } }
          }
        })
      }
    })

    visit(tree, ["link", "definition"], node => {
      if (node.type !== "link" && node.type !== "definition") return
      if (/^(?:[\w+.-]+:|\/|#)/.test(node.url)) return
      const [path = "", fragment] = node.url.split("#", 2)
      const target = workspacePath(resolve(dirname(source), path))
      const example = /^(frame|polars|io|stats)\/examples\/([\w-]+)\.ts$/.exec(target)
      const next = pages.get(target)
      const href = example ? url(page.lang, examplePath(example[1]!, example[2]!))
        : next && url(next.lang, next.path)
      if (!href) throw new Error("Unmapped link " + node.url + " in " + source)
      node.url = fragment ? href + "#" + fragment : href
    })
  }
}
