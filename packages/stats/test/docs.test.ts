import { readFile } from "node:fs/promises"
import { Distribution, Stats } from "@foldy/stats"
import { expect, test } from "vitest"

test.each(["", "ru/"])("the %sstatistics reference lists every public method and law", async lang => {
  const guide = await readFile(new URL(`../docs/${lang}stats-api.md`, import.meta.url), "utf8")
  for (const name of Object.keys(Stats)) {
    expect(guide.includes(`\`Stats.${name}\``) || guide.includes(`\`Stats.${name}(`), name).toBe(true)
  }
  for (const name of Object.keys(Distribution)) expect(guide).toContain(`| \`${name}\` |`)
})
