import { readFile } from "node:fs/promises"
import { createRequire } from "node:module"
import type { APIRoute } from "astro"

const resolve = createRequire(import.meta.url).resolve
const fonts = { Inter: "inter", "JetBrains Mono": "jetbrains-mono", "Source Serif 4": "source-serif-4" }

export const GET: APIRoute = async () => {
  const credits = await Promise.all(Object.entries(fonts).map(async ([name, pkg]) => {
    const license = await readFile(resolve("@fontsource-variable/" + pkg + "/LICENSE"), "utf8")
    return name + "\n\n" + license
  }))
  return new Response(credits.join("\n\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}
