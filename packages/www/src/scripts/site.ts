const en = document.documentElement.lang === "en"
// Keep a deep chapter visible without scrolling the article or stealing focus.
const sidebar = document.querySelector<HTMLElement>(".doc-sidebar")
const current = sidebar?.querySelector<HTMLElement>("[aria-current=page]")
function showCurrent() {
  if (!sidebar || !current || !sidebar.clientHeight) return
  const top = current.getBoundingClientRect().top - sidebar.getBoundingClientRect().top
  if (top < 0 || top + current.offsetHeight > sidebar.clientHeight) {
    sidebar.scrollTop += top - sidebar.clientHeight / 3
  }
}
showCurrent()
const toggles = document.querySelectorAll<HTMLButtonElement>("[data-toggle]")
function expand(button: HTMLButtonElement, open: boolean) {
  button.setAttribute("aria-expanded", String(open))
  document.getElementById(button.dataset.toggle!)!.classList.toggle("visible", open)
  if (open) showCurrent()
}
toggles.forEach(button => button.addEventListener("click", () => {
  const opening = button.getAttribute("aria-expanded") !== "true"
  toggles.forEach(other => expand(other, opening && button === other))
}))
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return
  toggles.forEach(button => {
    if (button.getAttribute("aria-expanded") === "true") {
      expand(button, false)
      button.focus()
    }
  })
})

// Add a keyboard stop only for tables that actually need horizontal scrolling.
const tableObserver = new ResizeObserver(entries => {
  for (const { target } of entries) {
    if (target.scrollWidth > target.clientWidth) target.setAttribute("tabindex", "0")
    else target.removeAttribute("tabindex")
  }
})
document.querySelectorAll(".prose table").forEach(table => tableObserver.observe(table))

if (navigator.clipboard) {
  for (const pre of document.querySelectorAll<HTMLPreElement>("pre.astro-code")) {
    const code = pre.querySelector("code")!
    const wrap = document.createElement("div")
    wrap.className = "code-wrap"
    const button = document.createElement("button")
    const label = en ? "Copy" : "Копировать"
    button.type = "button"
    button.className = "copy"
    button.setAttribute("aria-live", "polite")
    button.textContent = label
    pre.before(wrap)
    wrap.append(pre, button)
    let timer: ReturnType<typeof setTimeout>
    button.addEventListener("click", async () => {
      clearTimeout(timer)
      try {
        await navigator.clipboard.writeText(code.textContent?.trimEnd() ?? "")
        button.textContent = en ? "Copied" : "Скопировано"
      } catch {
        button.textContent = en ? "Select text to copy" : "Скопируйте вручную"
      }
      timer = setTimeout(() => { button.textContent = label }, 2200)
    })
  }
}

// Match translated headings by position. All guide translations preserve the same sections.
const headings = [...document.querySelectorAll<HTMLElement>(".prose h2[id]")]
const otherLanguage = document.querySelector<HTMLAnchorElement>(".language a:not([aria-current])")
if (otherLanguage) {
  const target = new URL(otherLanguage.href)
  const updateLanguage = () => {
    target.search = location.search
    const id = decodeURIComponentSafe(location.hash.slice(1))
    const heading = document.getElementById(id)?.closest("h2")
    const index = headings.findIndex(h => h === heading)
    const translated = document.querySelectorAll<HTMLElement>("[data-toc] a")[index]?.dataset.translation
    target.hash = document.getElementById(id)?.matches('.home section[id], .home #charts, .prose tr, .prose p[id^="idea-"], .prose [id^="course-"], .prose [id^="demo-"], .prose [id^="member-"], .prose [id^="overload-"], .prose [id^="case-"]') ? id : translated ?? ""
    otherLanguage.href = target.href
  }
  updateLanguage()
  addEventListener("hashchange", updateLanguage)
  addEventListener("popstate", updateLanguage)
}
function decodeURIComponentSafe(value: string) {
  try { return decodeURIComponent(value) } catch { return "" }
}

const toc = [...document.querySelectorAll<HTMLAnchorElement>("[data-toc] a")]
if (toc.length && headings.length) {
  let queued = false
  function selectSection() {
    queued = false
    const index = headings.findLastIndex(h => h.getBoundingClientRect().top < 156)
    toc.forEach((link, i) => {
      if (i === index) link.setAttribute("aria-current", "location")
      else link.removeAttribute("aria-current")
    })
  }
  selectSection()
  addEventListener("scroll", () => {
    if (!queued) requestAnimationFrame(selectSection)
    queued = true
  }, { passive: true })
}
export {}
