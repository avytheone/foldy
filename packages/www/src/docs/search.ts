export interface SearchEntry {
  title: string
  group: string
  href: string
  body?: string | undefined
  keywords?: string | undefined
  summary?: string | undefined
  properties?: Record<string, string>
  nullable?: string[]
  propertyAliases?: Record<string, string> | undefined
  symbol?: boolean
  featured?: number
}

export const normalize = (s: string) => s.toLowerCase().replaceAll("ё", "е").replace(/\s+/g, " ").trim()
// Remove conversational framing while keeping operators, paths and meaningful
// phrases such as "group by", "csv to parquet" and "division by zero" intact.
export const terms = (query: string) => {
  const clean = normalize(query).replace(/\?$/, "").replace(/\(\s*\)$/, "")
    .replace(/^what does (\S+) mean$/, "$1")
    .replace(/^(?:how (?:to|can i|do i)(?: interpret| read the meaning of)?|difference between|что означает|как (?:понимать|интерпретировать|читать)|как(?: можно| мне)?) (?=\S)/u, "")
    .replace(/^(?:why is|почему) (\S+) (?:равн[аоы]? |равен )?null$/, "$1 null")
  const words = clean.split(" ").filter(Boolean)
  const relevant = words.filter(w => !["a", "an", "the", "foldy"].includes(w))
  return relevant.length ? relevant : words
}

// For inherited and commonly reused names, lead with the general contract.
// A specialized field can still win when the query adds a constraint like null.
const sharedFields = new Set([
  "Frame.CollectOptions", "Frame.Failure", "Frame.JoinOptions", "LagWindow", "SampleOptions",
  "DescribeOptions", "TestResult", "ConfidenceOptions", "SampleSize", "ModelDefinition",
  "Prediction", "Accuracy", "Description", "ProbabilityDistribution",
])

// Evaluate the whole query before falling back to individual tokens. Preserve
// punctuation in paths, qualified names and rule codes. The index is fetched once.
export function prepareSearch(entries: SearchEntry[]) {
  // Keep the prose for each field once. A qualified name opens that field.
  // Limit unqualified matches so a common name cannot crowd out operations.
  const properties = entries.flatMap(entry => {
    const pair = (key: string, label: string) => ({
      title: entry.title + "." + key, label, query: normalize(label), key: normalize(key),
      summary: entry.properties?.[key], text: normalize(entry.properties?.[key] ?? ""),
      owner: entry.title, nullable: entry.nullable?.includes(key), group: entry.group, href: entry.href + "#member-" + key,
    })
    return [
      ...Object.keys(entry.properties ?? {}).map(key => pair(key, entry.title + "." + key)),
      ...Object.entries(entry.propertyAliases ?? {}).map(([alias, key]) => pair(key, alias)),
    ]
  })
  const searchable = entries.map(entry => {
    const title = normalize(entry.title)
    const group = normalize(entry.group)
    const short = title.split(".").at(-1)
    const body = normalize([entry.body, ...Object.values(entry.properties ?? {})].join(" "))
    const aliases = normalize(entry.keywords ?? "")
    const aliasSet = new Set(aliases.split(" "))
    return { entry, title, group, short, body, aliases, aliasSet }
  })
  return (input: string, apiOnly: boolean) => {
    const raw = input.trim().replace(/\?$/, "").replace(/\(\s*\)$/, "")
    const query = normalize(raw)
    const words = terms(query)
    // Avoid accidental matches such as "arrow" in "narrow". Keep substring
    // lookup in symbol names and in languages with inflected endings.
    const patterns = words.map(word => /^[a-z0-9]+$/.test(word) ? new RegExp("\\b" + word + "\\b") : undefined)
    const results: { entry: SearchEntry; score: number }[] = []
    const shortFields: typeof results = []
    if (query) for (const field of properties) {
      const qualified = query.includes(".") && field.query.startsWith(query)
      const simple = !qualified && field.label === field.title && field.key.length > 1 &&
        words.includes(field.key) && words.every(w => field.key === w || (w === "null" ? field.nullable : field.text.includes(w)))
      if (!qualified && !simple) continue
      const entry = { title: field.title, group: field.group, href: field.href, symbol: true,
        summary: field.label === field.title ? field.summary : field.label + " · " + field.summary }
      if (qualified) {
        results.push({ entry, score: query === field.query ? field.label === raw ? 420 : 265 : 68 })
      } else {
        const score = sharedFields.has(field.owner) ? 144 : field.owner.startsWith("Named") ? 136 : 140
        shortFields.push({ entry, score })
      }
    }
    results.push(...shortFields.sort((a, b) => b.score - a.score).slice(0, 3))
    for (const { entry, title, group, short, body, aliases, aliasSet } of searchable) {
      if (apiOnly && !entry.symbol) continue
      if (!query) {
        if (entry.featured) results.push({ entry, score: entry.featured })
        continue
      }
      let score = entry.title === raw ? 300 : title === query ? 250 : short === query ? 150 :
        title.startsWith(query) ? 80 : aliasSet.has(query) ? 75 : title.includes(query) ? 60 : 0
      if (title.endsWith("." + query) && entry.title.endsWith("." + raw)) score += 12
      if (aliases.startsWith(query) || aliases.includes(" " + query)) score += 22
      if (!entry.symbol && words.every(word => aliasSet.has(word))) score += 18
      if (entry.featured && score) score += entry.featured / 100
      if (query.includes(" ") && body.includes(query)) score += 6
      for (const [i, word] of words.entries()) {
        if (title === word) score += 35
        else if (short === word) score += 31
        else if (title.startsWith(word)) score += 24
        else if (title.includes(word)) score += 18
        else if (aliasSet.has(word)) score += 15
        else if (group === word) score += 13
        else if (group.includes(word)) score += 8
        else if (aliases.startsWith(word) || aliases.includes(" " + word)) score += 6
        else if (body.includes(word) && (!patterns[i] || patterns[i]!.test(body))) score += 1
        else { score = 0; break }
      }
      if (score) results.push({ entry, score })
    }
    const seen = new Set<string>()
    return results.sort((a, b) => b.score - a.score).flatMap(({ entry }) => {
      if (seen.has(entry.href)) return []
      seen.add(entry.href)
      return [entry]
    }).slice(0, 12)
  }
}
