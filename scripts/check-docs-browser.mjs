// Optional, against a local static preview. No browser is needed for docs:verify.
import { deepStrictEqual, equal, match, ok } from "node:assert/strict"
import { createRequire } from "node:module"
import { github, libraries, project } from "../packages/www/src/docs/routes.ts"
import { setup } from "../packages/www/src/docs/home.ts"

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
  else {
    await homepages()
    if (!process.argv.includes("--home")) await journeys()
  }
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
async function copyProgram(page, chosen) {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: origin.origin })
  const block = chosen ?? page.locator(".prose .code-wrap:visible").filter({ hasText: "Frame.fromRows" }).first()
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
    "Quality.profile": "quality/Quality.profile", "Time.parseInstant": "frame/Time.parseInstant",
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
    await member(page, "w.forwardFill", api + "frame/adapter/LagWindow/#member-forwardFill")
    await member(page, "w.rowNumber", api + "frame/adapter/LagWindow/#member-rowNumber")
    await shortcut("quality")
    await search(page, "Text.trim", api + "frame/Text.trim/")
    await search(page, prefix ? "контроль качества" : "data quality", docs + "quality/")
    await through(page, '.prose a[href$="/catalog-quality/"]', docs + "catalog-quality/")
    await copyProgram(page)
    await search(page, "Quality.profile", api + "quality/Quality.profile/")
    await search(page, "Quality.Profile", api + "quality/Quality.Profile-type/")
    await member(page, "Quality.ColumnProfile.missingRate", api + "quality/Quality.ColumnProfile/#member-missingRate")
    await search(page, "QualityRejected", api + "quality/QualityRejected/")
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
    for (const term of ["merge", "semi join", "anti join"]) {
      await visit(page, api)
      await search(page, term, api + "frame/Frame.join/", true)
    }
    await search(page, "full outer join", docs + "outer-reconciliation/")
    await search(page, "as-of join", docs + "prices-at-sale/")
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

// The same four programs are available in static HTML. In the enhanced view
// each slider, the highlighted source literal and the copied program must agree.
async function gallery(page, js) {
  const cases = [
    ["traffic", 18, "1637", 0, "277", 23, "409"],
    ["response", 225, "20.23", 100, "99.96", 300, "0.04"],
    ["model", 360, "162", 100, "65", 500, "214"],
    ["forecast", 7, "[109,84,134]", 1, "[95,87,104]", 14, "[125,86,164]"],
  ]
  for (const [i, [key, initial, result, low, first, high, last]] of cases.entries()) {
    if (i === 1 && js) await page.locator("[name=example]:checked").press("ArrowRight")
    else await page.locator(".switcher label").nth(i).click()
    const plot = page.locator("#plot-" + key)
    const source = page.locator("#code-" + key)
    const slider = plot.locator("input")
    const parameter = source.locator("input")
    const output = source.locator("output")
    equal(await page.locator(".scene-source:visible").count(), 1)
    equal(await page.locator(".lens:visible").count(), 1)
    const check = async (value, answer) => {
      ok(await plot.isVisible() && await source.isVisible())
      equal(await output.innerText(), answer, page.url())
      equal(await plot.locator("[data-input]").innerText(), String(value))
      const code = await source.locator("pre code").textContent()
      const variable = await source.getAttribute("data-argument")
      ok(code.includes("const " + variable + " = " + value + "\n"))
      if (js) {
        equal(await slider.inputValue(), String(value))
        equal(await parameter.inputValue(), String(value))
        equal(await source.locator(".probe-line").textContent(), "const " + variable + " = " + value)
        equal(await slider.getAttribute("aria-valuetext"), await parameter.getAttribute("aria-valuetext"))
      }
      await layout(page)
    }
    await check(initial, result)
    if (!js) {
      ok(!await slider.isVisible() && !await parameter.isVisible())
      continue
    }
    // The full scripts run in check:examples. Replay the browser's end of
    // the same contract, including the literal the Copy button will read.
    await plot.evaluate(figure => {
      const file = document.getElementById("code-" + figure.dataset.view)
      const range = figure.querySelector("input")
      const read = n => {
        range.valueAsNumber = n
        range.dispatchEvent(new Event("input", { bubbles: true }))
      }
      const initial = range.valueAsNumber
      for (const { input, code, value } of JSON.parse(figure.dataset.readings)) {
        read(input)
        const literal = "const " + file.dataset.argument + " = " + input
        if (file.querySelector(".probe-line").textContent !== literal ||
            file.querySelector("output").value !== code ||
            file.querySelector("input").valueAsNumber !== input ||
            figure.querySelector("[data-reading]").textContent !== value) {
          throw Error("Inconsistent example in " + file.id + " at " + input)
        }
      }
      read(initial)
    })
    if (key === "traffic") {
      // The top face is above the slider's 44 px hit area even at 320 px.
      await plot.locator("[data-hour='8']").last().locator("path").nth(1).click()
      await check(8, "845")
      equal(await plot.locator(".highlighted").count(), 7)
      const sum = (await source.locator("td").allTextContents()).reduce((a, n) => a + Number(n), 0)
      equal(sum, 845)
    }
    await slider.press("Home")
    await check(low, first)
    await (i ? plot.locator(".plot-code") : page.locator(".hero-copy a[href='#examples']")).click()
    await page.waitForURL(/#examples$/)
    const top = await source.locator("pre").evaluate(el => el.getBoundingClientRect().top)
    ok(top >= 0 && top + 36 < page.viewportSize().height, key + " code starts outside viewport at " + top)
    await parameter.press("End")
    await check(high, last)
    equal(new URL(page.url()).searchParams.get("input"), String(high))
    await copyProgram(page, source.locator(".code-wrap"))
    await source.locator('a[href="#charts"]').click()
    await page.waitForURL(/#charts$/)
  }
  if (!js) return
  await page.locator("#examples [data-next]").click()
  equal(await page.locator("#examples [data-number]").innerText(), "01")
  equal(await page.locator("#code-traffic output").innerText(), "409")
  await page.locator("#examples [data-prev]").click()
  equal(await page.locator("#examples [data-number]").innerText(), "04")
  equal(await page.locator("#code-forecast output").innerText(), "[125,86,164]")
}

// SVG text can keep a hard-coded dark fill even after the surrounding HTML
// switches to a dark system palette. Check the labels in both palettes.
async function highContrast(page) {
  for (const colorScheme of ["dark", "light"]) {
    await page.emulateMedia({ forcedColors: "active", colorScheme })
    const issues = await page.evaluate(() => {
      const expected = getComputedStyle(document.body).color
      const labels = document.querySelectorAll(".plot-ticks text, .join-result text, .scenario text, .decisions text")
      const problems = []
      for (const label of labels) {
        if (label.closest(".sleeve")) continue
        if (getComputedStyle(label).fill !== expected) problems.push(label.textContent)
      }
      for (const control of document.querySelectorAll(".home fieldset input:checked")) {
        const label = control.labels[0]
        if (!getComputedStyle(label).textDecorationLine.includes("underline")) problems.push(label.textContent)
      }
      return problems
    })
    deepStrictEqual(issues, [], "Unreadable home chart labels or missing selection in " + colorScheme)
  }
  await page.emulateMedia({ forcedColors: "none", colorScheme: "light" })
}

async function homepages() {
  for (const [prefix, width, js = true] of [
    ["ru/", 320], ["", 390], ["ru/", 768], ["", 1366], ["ru/", 1440], ["ru/", 320, false], ["", 390, false],
  ]) {
    const page = await pageAt(width, js)
    const docs = prefix + "docs/"
    const other = prefix ? "" : "ru/"
    const locale = ".language a:not([aria-current])"
    const translate = async () => {
      const current = new URL(page.url())
      await through(page, locale, other + current.search + current.hash)
    }
    await visit(page, prefix)
    if (width === 1366 || width === 320 && js) await highContrast(page)
    await gallery(page, js)
    const source = page.locator("#sources")
    for (const [key, fn, executor] of [
      ["rows", "Frame.fromRows", "Frame.local"], ["csv", "Source.csv", "Frame.local"],
      ["jsonl", "Source.jsonl", "Frame.local"], ["parquet", "Parquet.scan", "Polars.layerReadOnly"],
    ]) {
      await source.locator("label:has([value=" + key + "])").click()
      const branch = source.locator(".input-branch:visible")
      deepStrictEqual(await branch.locator(".input-call a").allInnerTexts(), [fn, executor])
      const decoded = key === "csv" || key === "jsonl"
      match(await branch.locator(".frame-type").innerText(), decoded ? /RecordError/ : /never, never/)
      await layout(page)
    }
    for (const [key, answer] of [["single", /1200/], ["duplicate", /duplicate-join-key/], ["missing", /null/]]) {
      await page.locator("#join label:has([value=" + key + "])").click()
      match(await page.locator(".join-result:visible .join-answer p").innerText(), answer)
      await layout(page)
    }
    equal(await page.locator(".package-list article").count(), libraries.length)
    deepStrictEqual(await page.locator(".package-list article h3 a").allTextContents(), libraries.map(pkg => "@foldy/" + pkg))
    const lang = prefix ? "ru" : "en"
    const run = page.locator("#run")
    equal(await run.locator("strong").innerText(), project.stability[lang])
    equal(await run.locator("strong + a").getAttribute("href"), github + "/releases/tag/v" + project.version)
    equal(await run.locator("pre code").textContent(), setup)
    await run.locator("summary").click()
    const versions = await run.locator("details").innerText()
    ok(versions.includes(project.version) && versions.includes(project.release[lang]))
    if (js) {
      await page.locator("#reactivity").scrollIntoViewIfNeeded()
      const visitors = page.locator("input[name=visitors]:enabled")
      const price = page.locator("input[name=price]:enabled")
      const value = page.locator(".scenario output")
      await visitors.waitFor()
      match(await value.innerText(), /^6[.,]04$/)
      await visitors.fill("35")
      await price.press("End")
      const live = () => page.waitForFunction(() => /^6[.,]79$/.test(document.querySelector(".scenario output")?.value))
      await live()
      await page.locator(".what-if summary").click()
      match(await page.locator(".what-if details p").innerText(), /8[.,]29/)
      await page.locator("[data-record] [data-next]").click()
      equal(await page.locator("[data-record] .selected").getAttribute("data-sleeve"), "1")
      await translate()
      await live()
      equal(await page.locator("#code-forecast output").innerText(), "[125,86,164]")
      ok(await page.locator("#prices-1").isVisible() && await page.locator("#from-parquet").isVisible())
      await page.locator("#join label:has([value=duplicate])").click()
      await through(page, "#join .error-link", other + "docs/troubleshooting/#duplicate-join-key")
      await page.goBack({ waitUntil: "load" })
      ok(await page.locator("#prices-2").isVisible())
      if (width <= 390) {
        for (const slug of ["distributions", "mean-tests", "backtesting"]) {
          await visit(page, prefix)
          const fragment = "#demo-" + slug
          await through(page, '.questions a[href$="' + fragment + '"]', docs + slug + "/" + fragment)
          ok(await page.locator(fragment + " figure").isVisible())
          await through(page, locale, other + "docs/" + slug + "/" + fragment)
        }
      }
    } else {
      ok(!await page.locator(".scenario input:visible").count())
      ok(await page.locator("#examples pre:visible").count())
      ok(!await page.locator("#examples [data-prev]").isVisible())
      await through(page, ".hero .button", docs + "start/")
    }
    console.log("Homepage passed", prefix || "en/", width, js ? "interactive" : "no JS")
    await page.close()
  }
}
