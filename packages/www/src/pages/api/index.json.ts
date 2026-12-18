import type { APIRoute } from "astro"
import { base, markdownUrl, url } from "../../docs/routes.ts"
import { references } from "../../docs/reference/catalog.ts"

export const GET: APIRoute = () => Response.json({
  schema: 1,
  signatures: base + "api/signatures.json",
  symbols: references.map(({ module, binding, name, kind, access, aliases, path }) => ({
    name, module, binding, kind, access, aliases,
    url: url("en", path), markdown: markdownUrl("en", path), ru: markdownUrl("ru", path),
  })),
})
