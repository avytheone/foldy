import { fileURLToPath } from "node:url"
import { dirname, relative, resolve, sep } from "node:path"
import type { Root } from "mdast"
import { visit } from "unist-util-visit"
import { examplePath, guides, languages, url } from "./routes.ts"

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
