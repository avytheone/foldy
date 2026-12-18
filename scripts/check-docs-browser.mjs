// Optional, against a local static preview. No browser is needed for docs:verify.
import { deepStrictEqual, equal, match, ok } from "node:assert/strict"
import { createRequire } from "node:module"

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright")
const origin = new URL(process.env.FOLDY_PREVIEW || "http://127.0.0.1:4321/foldy/")
ok(["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname) && origin.pathname.endsWith("/"))
const route = path => new URL(path, origin).href
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const problems = new Set()

async function pageAt(width, javaScriptEnabled = true) {
  const page = await browser.newPage({
    viewport: { width, height: width < 500 ? 700 : 850 },
    reducedMotion: "reduce",
    javaScriptEnabled,
  })
  page.on("pageerror", error => problems.add(page.url() + " " + error.message))
  page.on("response", r => {
    if (r.status() >= 400) problems.add(page.url() + " " + r.status() + " " + r.url())
  })
  page.setDefaultTimeout(5000)
  return page
}

async function visit(page, path) {
  const res = await page.goto(route(path), { waitUntil: "load" })
  if (res) equal(res.status(), 200, path)
  await page.evaluate(() => document.fonts.ready.then(() => true))
}

async function layout(page) {
  const issues = await page.evaluate(() => {
    const errors = []
    const root = document.documentElement
    if (root.scrollWidth > root.clientWidth) errors.push("page width " + root.scrollWidth + " > " + root.clientWidth)
    const main = document.querySelector("main")
    if (!main?.querySelector("h1")?.innerText.trim()) errors.push("missing main heading")
    for (const element of document.querySelectorAll(".prose .type-definition, .prose .result-value, main h1, .prose .import-line")) {
      if (element.clientWidth && element.scrollWidth > element.clientWidth + 2) {
        errors.push("clipped " + element.className + " " + element.innerText.slice(0, 68))
      }
    }
    for (const el of document.querySelectorAll("button, a[href], select, input:not([type=hidden])")) {
      if (!el.getClientRects().length) continue
      if (!(el.textContent.trim() || el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") ||
        el.labels?.length || el.title || el.querySelector("img[alt], svg title"))) {
        errors.push("missing name " + el.outerHTML.slice(0, 90))
      }
    }
    for (const term of document.querySelectorAll(".option-list > div")) {
      if (term.closest("details:not([open])") || !term.getClientRects().length) continue
      const title = term.querySelector("dt")
      if (!title?.innerText.trim().startsWith(term.id.slice("member-".length))) errors.push("missing field " + term.id)
      if (!term.querySelector("dd")?.innerText.trim()) errors.push("missing explanation " + term.id)
      if (term.scrollWidth > term.clientWidth + 2) errors.push("clipped field " + term.id)
    }
    return errors
  })
  for (const issue of issues) problems.add(page.url() + " " + issue)
}

// Small experiments are CSS-driven. Exercise their labels as well as the
// checked state so an incorrect radio group or selector cannot hide an answer.
async function choices(page, seen) {
  const cases = await page.evaluate(() => {
    const results = []
    for (const demo of document.querySelectorAll("details[data-concept]")) {
      demo.open = true
      const radios = [...demo.querySelectorAll('input[type="radio"]')]
      const answers = [...demo.querySelectorAll(".scenario")]
      const key = document.documentElement.lang + "/" + demo.dataset.concept
      if (radios.length < 2 || answers.length !== radios.length) throw Error("Incomplete choices " + key)
      for (const [index, radio] of radios.entries()) {
        radio.labels[0].click()
        const shown = answers.filter(item => item.getClientRects().length)
        const answer = shown[0]
        if (!radio.checked || shown.length !== 1 || answer !== answers[index] ||
          !answer.querySelector(".answer")?.innerText.trim() || answer.scrollWidth > answer.clientWidth + 2) {
          throw Error("Incorrect or clipped answer " + key + "/" + index)
        }
        results.push(key + "/" + index)
      }
    }
    return results
  })
  for (const result of cases) seen.add(result)
}

// Sweep the assembled pages, including every localized signature and example.
// Use the preview prefix even when the sitemap has a production origin.
async function sweep(width) {
  const input = await pageAt(width)
  const xml = await (await input.request.get(route("sitemap.xml"))).text()
  const paths = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => new URL(m[1]).pathname)
  const total = paths.length
  const experiments = new Set()
  ok(total > 0)
  await input.close()
  await Promise.all(Array.from({ length: 4 }, async () => {
    const page = await pageAt(width)
    for (let path; (path = paths.pop());) {
      await visit(page, path)
      await layout(page)
      if (!path.includes("/docs/reference/")) await choices(page, experiments)
      if (path.includes("/docs/reference/") && await page.evaluate(() => {
        const hidden = document.querySelectorAll(".prose details:not([open])")
        for (const element of hidden) element.open = true
        return hidden.length
      })) await layout(page)
    }
    await page.close()
  }))
  ok(experiments.size > 0, "No interactive examples found")
  console.log(total, "pages and", experiments.size, "localized choices checked at", width, "px")
}

try {
  if (process.argv.includes("--sweep")) await sweep(Number(process.env.FOLDY_WIDTH || 320))
  if (!process.argv.includes("--sweep")) await journeys()
  if (problems.size) console.error([...problems].slice(0, 50).join("\n"))
  equal(problems.size, 0, "Browser issues")
} finally {
  await browser.close()
}

async function search(page, query, target, api = false) {
  if (api) await page.locator("[data-search-api]").click()
  else await page.keyboard.press("Control+k")
  const input = page.locator("#search input")
  await input.fill(query)
  const result = page.locator("#search [data-results] a").first()
  await page.waitForFunction(href => document.querySelector("#search [data-results] a")?.href === href, route(target))
  await input.press("ArrowDown")
  ok(await result.evaluate(a => document.activeElement === a), query + " keyboard focus")
  await page.keyboard.press("Enter")
  await page.waitForURL(route(target))
  await page.waitForLoadState("load")
  await layout(page)
}

async function through(page, selector, target) {
  const link = page.locator(selector + ":visible").first()
  equal(await link.evaluate(a => a.href), route(target))
  await link.click()
  await page.waitForURL(route(target))
  await page.waitForLoadState("load")
  await layout(page)
}

// Check selection and the button independently. A line break added via CSS
// alone can make a program look right while the clipboard loses empty lines.
async function copyProgram(page) {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: origin.origin })
  const block = page.locator(".prose .code-wrap:visible").filter({ hasText: "Frame.fromRows" }).first()
  const code = block.locator("code")
  const expected = await code.evaluate(e => [...e.querySelectorAll(".line")].map(s => s.textContent).join("\n").trimEnd())
  match(expected, /\n\n/)
  await code.evaluate(e => {
    const range = document.createRange()
    range.selectNodeContents(e)
    const selection = window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
  })
  await page.keyboard.press("Control+c")
  const read = () => page.evaluate(() => navigator.clipboard.readText())
  await page.waitForFunction(async text => (await navigator.clipboard.readText()).trimEnd() === text, expected)
  await page.evaluate(async () => {
    window.getSelection().removeAllRanges()
    await navigator.clipboard.writeText("")
  })
  await block.locator(".copy").click()
  await page.waitForFunction(button => button.getClientRects().length > 0 && /Copied|Скопировано/.test(button.textContent),
    await block.locator(".copy").elementHandle())
  equal(await read(), expected)
}

async function member(page, query, target) {
  await search(page, query, target)
  await page.evaluate(() => document.fonts.ready.then(() => true))
  const visible = await page.evaluate(() => {
    const element = document.getElementById(location.hash.slice(1))
    const rect = element?.getBoundingClientRect()
    return !!rect && rect.height > 0 && rect.top >= (document.querySelector("header")?.getBoundingClientRect().bottom ?? 0)
      && rect.top < window.innerHeight
  })
  ok(visible, "Member under sticky header or hidden " + query)
}

async function cookbook(page, docs) {
  await visit(page, docs + "examples/?format=single&q=Parquet.target")
  const input = page.locator("[data-cookbook] input")
  for (const [q, path] of Object.entries({
    "Parquet.target": "io/Parquet.target", "Frame.TargetExists": "frame/Frame.TargetExists",
    "Polars.layer": "polars/Polars.layer", "Frame.JoinCardinality": "frame/Frame.JoinCardinality",
    "Stats.ols": "stats/Stats.ols", "Stats.Ols": "stats/Stats.Ols-model",
  })) {
    await input.fill(q)
    await input.press("Enter")
    const href = route(docs + "reference/" + path + "/#example")
    equal(await page.evaluate(() => document.activeElement.href), href)
    await page.keyboard.press("Enter")
    await page.waitForURL(href)
    equal(await page.locator("h1").innerText(), q)
    await page.goBack({ waitUntil: "load" })
    await page.waitForFunction(link => document.activeElement?.href === link, href)
    equal(await input.inputValue(), q)
  }
  await input.fill("ETL")
  await input.press("Enter")
  const worked = await page.evaluate(() => document.activeElement.href)
  ok(worked.startsWith(route(docs + "csv-report/#")))
  await page.keyboard.press("Enter")
  await page.waitForURL(worked)
  await page.goBack({ waitUntil: "load" })
  await page.waitForFunction(link => document.activeElement?.href === link, worked)
  await input.fill("forecast")
  await page.locator('[name="format"]').selectOption("repo")
  await page.locator('[name="pkg"]').selectOption("forecast")
  const results = page.locator("[data-terms]:visible")
  const count = await results.count()
  ok(count > 0)
  await page.locator(".language a:not([aria-current])").click()
  await page.waitForLoadState("load")
  equal(await input.inputValue(), "forecast")
  equal(await results.count(), count)
  await page.locator("[data-cookbook] button[type=reset]").click()
  equal(new URL(page.url()).search, "")
  ok(await results.count() > count)
}

async function experiments(page, docs) {
  await visit(page, docs + "thinking-in-frames/")
  for (const [i, expected] of [4, 3, 3, 2, 2].entries()) {
    await page.locator('.pipeline [data-choice="' + i + '"]').click()
    equal(await page.locator(".pipeline tbody:visible tr").count(), expected)
    await layout(page)
  }
  await visit(page, docs + "type-inference/")
  const demo = page.locator(".inference")
  const output = demo.locator(".output:visible")
  const first = await output.innerText()
  await demo.locator('[data-choice="1"]').click()
  equal(await output.innerText(), first)
  match(await demo.locator(".observed-type:visible").last().innerText(), /late: boolean \| null/)
  await demo.locator('[data-choice="2"]').click()
  equal(await demo.locator("mark:visible").innerText(), "delay")
  match(await demo.locator(".notice:visible").innerText(), /TS2339/)
  await layout(page)
  await visit(page, docs + "side-b/")
  await through(page, '.course-map a[href$="/mean-tests/"]', docs + "mean-tests/")
  const answer = page.locator(".test-lab .stat-answer:visible strong")
  match(await answer.innerText(), /0[.,]0096/)
  await page.locator(".test-lab button").filter({ hasText: /^2$/ }).click()
  match(await answer.innerText(), /1[.,]0000/)
  await visit(page, docs + "forecast/")
  const chart = page.locator("[data-replay]")
  const truth = chart.locator("[data-truth]")
  ok(!await truth.isVisible())
  await chart.locator("input[type=checkbox]").check()
  ok(await truth.isVisible())
  await chart.locator("button[data-step='1']").click()
  ok(!await truth.isVisible())
  for (const [slug, selector, change] of [
    ["diagnostics", "[data-impact]", "[data-step='-1']"],
    ["window", ".lag-lab", "[data-choice='1']"],
  ]) {
    await visit(page, docs + slug + "/")
    const lab = page.locator(selector)
    const caption = lab.locator("figcaption")
    const before = await caption.innerText()
    await lab.locator(change).click()
    ok(before !== await caption.innerText(), "stale " + slug)
    await layout(page)
  }
}


async function journeys() {
  for (const [prefix, width] of [["", 1366], ["ru/", 320], ["", 390], ["ru/", 1240]]) {
    const page = await pageAt(width)
    const docs = prefix + "docs/"
    const other = prefix ? "docs/" : "ru/docs/"
    const api = docs + "reference/"
    const language = ".language a:not([aria-current])"
    const shortcut = async slug => {
      await visit(page, docs)
      await through(page, '.shortcuts a[href$="/' + slug + '/"]', docs + slug + "/")
    }
    await visit(page, docs)
    await through(page, '.actions a[href$="/why-foldy/"]', docs + "why-foldy/")
    await through(page, '.prose a[href$="/Stats.describe/"]', api + "stats/Stats.describe/")
    await visit(page, docs)
    await through(page, ".actions a.button", docs + "start/")
    await copyProgram(page)
    equal(await page.locator(".shelf-lab [data-limit]").innerText(), "3")
    await page.locator(".shelf-lab [data-inc]").click()
    match(await page.locator(".shelf-lab [data-result]").textContent(), /Mono/)
    if (width < 800) {
      const menu = page.locator('[data-toggle="sidebar"]')
      await menu.click()
      ok(await page.locator('#chapters [aria-current="page"]').isVisible())
      await page.keyboard.press("Escape")
      equal(await menu.getAttribute("aria-expanded"), "false")
      ok(await menu.evaluate(b => document.activeElement === b))
    }
    await shortcut("csv")
    await through(page, 'a[href$="/Source.csv/"]', api + "io/Source.csv/")
    await search(page, "RecordError.schema", docs + "troubleshooting/#RecordError.schema")
    await through(page, language, other + "troubleshooting/#RecordError.schema")
    await shortcut("effect-and-errors")
    await search(page, "Frame.collect()", api + "frame/Frame.collect/")
    match(await page.locator(".call-shape").innerText(), /Frame\.Executor/)
    await member(page, "Frame.CollectOptions.maxRows", api + "frame/Frame.CollectOptions/#member-maxRows")
    await through(page, language, other + "reference/frame/Frame.CollectOptions/#member-maxRows")
    await visit(page, api)
    await member(page, "w.lag", api + "frame/adapter/LagWindow/#member-lag")
    await member(page, "rSquared", api + "stats/OlsFit/#member-rSquared")
    await member(page, "Frame.Expr.mul", api + "frame/Frame.Expr/#member-mul")
    await member(page, "MASE", api + "forecast/Accuracy/#member-mase")
    await member(page, "ForecastModel.total", api + "forecast/ForecastModel/#member-total")
    await member(page, "Float64Moments.add", api + "frame/adapter/Float64Moments/#member-add")
    await shortcut("other-dataframes")
    await shortcut("join-tables")
    await through(page, '.prose a[href$="/Frame.join/"]', api + "frame/Frame.join/")
    for (const [id, fragment] of [["direct", "Frame.join(left, right,"], ["piped", "left.pipe(Frame.join(right,"]]) {
      await page.locator('label[for="' + id + '"]').click()
      equal(await page.locator(".call-example pre:visible").count(), 1)
      ok((await page.locator(".call-example pre:visible").innerText()).includes(fragment))
      await copyProgram(page)
    }
    await search(page, "duplicate-join-key", docs + "troubleshooting/#duplicate-join-key")
    await through(page, '#duplicate-join-key a[href$="/Frame.join/"]', api + "frame/Frame.join/")
    await through(page, ".type-jump", api + "frame/Frame.join/#signature")
    await visit(page, docs + "api/#Frame.join")
    await through(page, 'tr[id="Frame.join"] a', api + "frame/Frame.join/")
    await visit(page, api)
    await search(page, "merge", api + "frame/Frame.join/", true)
    await visit(page, api + "frame/Frame.where/#overload-3")
    await through(page, language, other + "reference/frame/Frame.where/#overload-3")
    await shortcut("fit-and-save")
    await shortcut("evaluate-forecast")
    await shortcut("csv-report")
    await cookbook(page, docs)
    await experiments(page, docs)
    console.log("Journeys passed", prefix || "en/", width)
    await page.close()
  }
  for (const prefix of ["", "ru/"]) {
    const page = await pageAt(320, false)
    const docs = prefix + "docs/"
    for (const path of ["", "start/", "side-b/", "reference/", "reference/frame/Frame.join/", "examples/"]) {
      await visit(page, docs + path)
      await layout(page)
      ok(!await page.locator("[data-search-open]").isVisible())
      ok(await page.locator("#chapters").isVisible())
      const text = await page.locator('link[rel=alternate][type="text/markdown"]').getAttribute("href")
      const md = await page.request.get(route(text))
      equal(md.status(), 200)
      match(await md.text(), /^# /)
    }
    await page.locator(".snippets summary").first().click()
    ok(await page.locator(".snippets a:visible").count())
    console.log("No-JS pages passed", prefix || "en/")
    await page.close()
  }
}
