import type { APIRoute } from "astro"
import { pagePaths } from "../docs/content.ts"
import { languages, project, url } from "../docs/routes.ts"

export const GET: APIRoute = () => {
  const entries = languages.flatMap(lang => pagePaths.map(path =>
    "<url><loc>" + project.origin + url(lang, path) + "</loc></url>"))
  return new Response([
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    "</urlset>",
  ].join("\n"), { headers: { "Content-Type": "application/xml" } })
}
