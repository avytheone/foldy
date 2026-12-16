// Both references use a single code span in the first cell as the public
// identifier. Keep spelling and case identical in links, search and translations.
export function apiSymbol(cell: string) {
  return /^[A-Za-z]\w*(?:\.\w+)*$/.test(cell) ? cell : undefined
}

export function apiEntries(source: string, href: string, group: string) {
  const rows = source.matchAll(/^\| `([^`]+)` \| (.+) \|$/gm)
  return Array.from(rows).flatMap(([, cell, body]) => {
    const title = apiSymbol(cell!)
    return title ? [{ title, body: body!, group, href: href + "#" + title, symbol: true }] : []
  })
}
