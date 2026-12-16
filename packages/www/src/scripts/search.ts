import type { searchIndex } from "../docs/content.ts"

type Result = ReturnType<typeof searchIndex>[number]
const dialog = document.querySelector<HTMLDialogElement>("#search")!
const open = document.querySelector<HTMLButtonElement>("[data-search-open]")!
const api = document.querySelector<HTMLButtonElement>("[data-search-api]")
const input = dialog.querySelector("input")!
const docsLabel = input.placeholder
const list = dialog.querySelector<HTMLElement>("[data-results]")!
const status = dialog.querySelector<HTMLElement>("[role=status]")!
let entries: Result[] | undefined
let apiOnly = false
const normalize = (s: string) => s.toLowerCase().replaceAll("ё", "е")
function render() {
  if (!entries) return
  const query = input.value.trim().replace(/\(\s*\)$/, "")
  const words = normalize(query).split(/\s+/)
  const candidates = apiOnly ? entries.filter(entry => "symbol" in entry) : entries
  const results = candidates.map(entry => {
    const title = normalize(entry.title)
    const group = normalize(entry.group)
    const body = normalize(entry.body ?? "")
    // Stats.Ols declares a model and Stats.ols fits one directly.
    let score = entry.title === query ? 3 : 0
    for (const word of words) {
      if (title === word) score += 18
      else if (title.startsWith(word)) score += 12
      else if (title.includes(word)) score += 9
      else if (group.includes(word)) score += 6
      else if (body.includes(word)) score += 1
      else return { entry, score: 0 }
    }
    return { entry, score }
  }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score).slice(0, 12)
  status.textContent = results.length ? "" : dialog.dataset.empty!
  list.replaceChildren(...results.map(({ entry }) => {
    const link = document.createElement("a")
    link.href = entry.href
    link.addEventListener("click", () => dialog.close())
    const group = document.createElement("small")
    group.textContent = entry.group
    link.append(group, entry.title)
    return link
  }))
  list.scrollTop = 0
}

async function show(trigger?: HTMLButtonElement) {
  if (dialog.open) return
  apiOnly = !!trigger
  const label = trigger?.querySelector("span")?.textContent ?? docsLabel
  input.placeholder = label
  input.setAttribute("aria-label", label)
  dialog.setAttribute("aria-label", label)
  input.value = ""
  dialog.showModal()
  input.focus()
  if (!entries) {
    status.textContent = "…"
    try {
      const response = await fetch(dialog.dataset.index!)
      if (!response.ok) throw new Error("Missing search index")
      entries = await response.json() as Result[]
    } catch {
      status.textContent = dialog.dataset.failure!
      return
    }
  }
  render()
}

if (!/Mac|iPhone|iPad/.test(navigator.platform)) open.querySelector("kbd")!.textContent = "Ctrl K"
open.hidden = false
open.addEventListener("click", () => show())
if (api) {
  api.hidden = false
  api.addEventListener("click", () => show(api))
}
document.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && (event.code === "KeyK" || event.key.toLowerCase() === "k")) {
    event.preventDefault()
    if (dialog.open) dialog.close()
    else void show()
  }
})
input.addEventListener("input", render)
dialog.querySelector("form")!.addEventListener("submit", event => {
  if (document.activeElement !== input) return
  event.preventDefault()
  list.querySelector("a")?.click()
})
dialog.addEventListener("keydown", event => {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
  event.preventDefault()
  const items = [input, ...list.querySelectorAll("a")]
  const current = items.findIndex(item => item === document.activeElement)
  items[(current + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus()
})
dialog.addEventListener("click", event => {
  if (event.target !== dialog) return
  const box = dialog.getBoundingClientRect()
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close()
})
