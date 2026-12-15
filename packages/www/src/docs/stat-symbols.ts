// The first cell of each API row names either a Stats method or a law.
// Share the symbol and fragment across languages, the renderer and search.
export function statSymbol(cell: string) {
  if (/^Stats\.\w+$/.test(cell)) return cell
  if (/^[a-z]\w*$/.test(cell)) return "Distribution." + cell
}

export function statEntries(source: string, href: string, group: string) {
  const rows = source.matchAll(/^\| `([^`]+)` \| (.+)$/gm)
  return Array.from(rows).flatMap(([, cell, body]) => {
    const title = statSymbol(cell!)
    return title ? [{ title, body: body!, group, href: href + "#" + title }] : []
  })
}
