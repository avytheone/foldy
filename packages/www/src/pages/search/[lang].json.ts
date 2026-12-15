import type { APIRoute } from "astro"
import { languages, type Language } from "../../docs/routes.ts"
import { searchIndex } from "../../docs/content.ts"

export function getStaticPaths() {
  return languages.map(lang => ({ params: { lang } }))
}

export const GET: APIRoute = ({ params }) => Response.json(searchIndex(params.lang as Language))
