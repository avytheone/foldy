import type { APIRoute, GetStaticPaths } from "astro"
import { pagePaths } from "../docs/content.ts"
import { markdownPage } from "../docs/markdown.ts"
import { languages, pathFor, type Language } from "../docs/routes.ts"

export const getStaticPaths: GetStaticPaths = () => languages.flatMap(lang =>
  pagePaths.map(path => ({
    params: { doc: pathFor(lang, path || "index") }, props: { lang, path },
  })),
)

export const GET: APIRoute = ({ props }) => {
  const { lang, path } = props as { lang: Language; path: string }
  return new Response(markdownPage(lang, path), { headers: { "Content-Type": "text/markdown; charset=utf-8" } })
}
