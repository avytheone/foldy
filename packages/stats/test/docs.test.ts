import { readFile } from "node:fs/promises"
import { Distribution, Stats } from "@foldy/stats"
import { expect, test } from "vitest"

test.each(["", "ru/"])("the %sstatistics reference lists every public method and law", async lang => {
  const guide = await readFile(new URL(`../docs/${lang}stats-api.md`, import.meta.url), "utf8")
  const names = Object.entries({ Stats, Distribution }).flatMap(([prefix, api]) =>
    Object.keys(api).map(name => prefix + "." + name),
  )
  const listed = Array.from(guide.matchAll(/^\| `((?:Stats|Distribution)\.\w+)` \|/gm), match => match[1]!)
  expect(listed.sort()).toEqual(names.sort())
})
