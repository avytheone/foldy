import type { APIRoute } from "astro"
import { base, github, markdownUrl } from "../../docs/routes.ts"
import { callable, importLine, instanceMembers, namespaceMembers, receiver, references } from "../../docs/reference/catalog.ts"
import { notes } from "../../docs/reference/properties.ts"
import { programs } from "../../docs/reference/programs.ts"

export const GET: APIRoute = () => Response.json({
  schema: 1, index: base + "api/index.json",
  symbols: references.map(entry => {
    const { contract, program, path, source, line, ...symbol } = entry
    const target = receiver(entry)
    const calls = callable(entry)
    return {
      ...symbol,
      import: importLine(entry),
      members: [...namespaceMembers(entry), ...instanceMembers(entry)].map(member => member.name),
      propertyNotes: notes[entry.name],
      receiver: target && { name: target.name, type: target.type },
      signatures: symbol.signatures.map(s => ({ ...s, callable: calls.includes(s) })),
      source: github + "/blob/main/packages/" + source + "#L" + line,
      summary: contract.summary, forms: contract.forms, resultType: contract.resultType,
      related: contract.related, example: program.symbols[0],
      markdown: markdownUrl("en", path), guide: markdownUrl("en", "docs/" + contract.guide),
    }
  }),
  examples: Object.fromEntries(programs.map(p => [p.symbols[0], p])),
})
