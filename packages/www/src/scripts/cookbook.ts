import { normalize, terms } from "../docs/search.ts"

const form = document.querySelector<HTMLFormElement>("form[data-cookbook]")!
const query = form.querySelector("input")!
const pkg = form.querySelector<HTMLSelectElement>('[name="pkg"]')!
const format = form.querySelector<HTMLSelectElement>('[name="format"]')!
const live = form.querySelector<HTMLElement>("[role=status]")!
const sections = [...document.querySelectorAll<HTMLElement>("section[data-format]")]
type Variant = { name: string; href: string; summary: string }
function variants(item: HTMLElement): Variant[] {
  if (!item.dataset.variants) return []
  const link = item.querySelector("a")!
  return [
    { name: link.querySelector("code")!.textContent!, href: link.getAttribute("href")!, summary: link.querySelector(".snippet-purpose")!.textContent! },
    ...JSON.parse(item.dataset.variants) as Variant[],
  ]
}
const entries = sections.flatMap(section => [...section.querySelectorAll<HTMLElement>("[data-terms]")].map(item => {
  const versions = variants(item)
  return {
    item, variants: versions, group: section.dataset.format, packages: item.dataset.packages!.split(" "),
    names: item.dataset.symbols?.split(" ") ?? [],
    text: normalize([item.dataset.terms!, item.textContent, ...versions.slice(1).map(v => v.summary)].join(" ")),
  }
}))
const en = document.documentElement.lang === "en"
const reset = form.querySelector("button")!
const groups = [...document.querySelectorAll<HTMLDetailsElement>(".snippets")].map(group => ({
  group, rows: entries.filter(({ item }) => group.contains(item)),
}))
const alternate = document.querySelector<HTMLAnchorElement>(".language a:not([aria-current])")
const read = () => {
  const params = new URLSearchParams(location.search)
  query.value = params.get("q") ?? ""
  for (const select of [pkg, format]) {
    const value = params.get(select.name)
    select.value = [...select.options].some(o => o.value === value) ? value! : ""
  }
}

function apply(write: boolean) {
  const words = terms(query.value)
  const exact = query.value.trim().replace(/\(\s*\)$/, "")
  reset.disabled = !query.value && !format.value && !pkg.value
  let count = 0
  for (const { item, packages, text, group } of entries) {
    item.hidden = !!(format.value && format.value !== group) ||
      !!(pkg.value && !packages.includes(pkg.value)) || words.some(word => !text.includes(word))
    if (!item.hidden) count++
  }
  const queryName = normalize(exact)
  const score = (name: string) => !queryName ? 0 : name === exact ? 10 : normalize(name) === queryName ? 8
    : normalize(name).split(".").at(-1) === queryName ? 6 : normalize(name).includes(queryName) ? 4 : 0
  // Prefer programs about the requested operation to incidental uses. Restore
  // the curated order on reset. Keep the text cursor where the reader left it.
  const ranked = groups.map(({ group, rows }) => {
    const ordered = rows.map(row => ({ ...row, score: row.item.hidden ? -1 : Math.max(0, ...row.names.map(score)) }))
      .sort((a, b) => b.score - a.score)
    // A program can demonstrate several contracts. If a reader requested
    // one of them by name, take them to that signature and its explanation.
    for (const { item, variants } of ordered) {
      if (!variants.length || item.hidden) continue
      const choice = variants.find(v => v.name === exact) ?? variants.find(v => score(v.name) >= 6) ?? variants[0]!
      const link = item.querySelector("a")!
      if (link.getAttribute("href") === choice.href) continue
      link.setAttribute("href", choice.href)
      link.querySelector("code")!.textContent = choice.name
      link.querySelector(".snippet-purpose")!.textContent = choice.summary
    }
    const size = ordered.filter(row => !row.item.hidden).length
    group.hidden = !size
    group.querySelector("summary span")!.textContent = String(size)
    group.open = (!!words.length || !!pkg.value) && !group.hidden
    const list = group.querySelector("ol")!
    list.append(...ordered.map(row => row.item))
    return { group, score: ordered[0]?.score ?? -1 }
  })
  sections[0]!.append(...ranked.sort((a, b) => b.score - a.score).map(item => item.group))
  for (const section of sections) {
    section.hidden = !section.querySelector("li:not([hidden])")
    const toc = document.querySelector<HTMLElement>('[data-toc] a[href="#' + section.querySelector("h2")!.id + '"]')
    if (toc) toc.hidden = section.hidden
  }
  live.textContent = count ? (en ? "Programs found · " : "Найдено программ · ") + count :
    en ? "No matches. Try a method name or clear the filters." : "Совпадений нет. Введите имя метода или сбросьте фильтры."
  const current = new URL(location.href)
  if (write) {
    for (const field of [query, pkg, format]) {
      if (field.value) current.searchParams.set(field.name, field.value)
      else current.searchParams.delete(field.name)
    }
    current.hash = ""
    history.replaceState(null, "", current)
  }
  if (alternate) {
    const other = new URL(alternate.href)
    other.search = current.search
    other.hash = current.hash
    alternate.href = other.href
  }
}
form.hidden = false
read()
apply(false)
form.addEventListener("input", () => apply(true))
form.addEventListener("submit", event => {
  event.preventDefault()
  const match = document.querySelector<HTMLAnchorElement>("[data-format]:not([hidden]) li:not([hidden]) a")
  if (match) {
    const group = match.closest("details")
    if (group) group.open = true
    match.focus()
  }
})
form.addEventListener("reset", event => {
  event.preventDefault()
  query.value = pkg.value = format.value = ""
  apply(true)
  query.focus()
})
// Preserve the keyboard position for both normal history navigation and
// the back/forward cache. Reordering the list detaches its focused element.
for (const section of sections) section.addEventListener("click", event => {
  const link = event.target instanceof Element && event.target.closest("a")
  if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    history.replaceState({ ...history.state, recipe: link.getAttribute("href") }, "")
  }
})
addEventListener("pageshow", event => {
  read()
  apply(false)
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined
  if (!(event.persisted || navigation?.type === "back_forward") || !history.state?.recipe) return
  const link = entries.find(({ item }) => !item.hidden && item.querySelector("a")?.getAttribute("href") === history.state.recipe)
    ?.item.querySelector("a")
  if (link) {
    const group = link.closest("details")
    if (group) group.open = true
    link.focus({ preventScroll: true })
  }
})
