// Optional. Render the README strip and social preview from the built site's
// own fonts, computed geometry and SVG definitions, without a second chart library.
import { equal, ok } from "node:assert/strict"
import { createRequire } from "node:module"
import { fileURLToPath } from "node:url"

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright")
const origin = new URL(process.env.FOLDY_PREVIEW || "http://127.0.0.1:4321/foldy/")
ok(["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname) && origin.pathname.endsWith("/"))
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const files = [
  { name: "foldy-gallery", width: 1600, height: 330 },
  { name: "foldy-compact", width: 800, height: 640 },
  { name: "foldy", width: 1200, height: 630 },
]

try {
  const page = await browser.newPage({ reducedMotion: "reduce" })
  const response = await page.goto(origin.href)
  equal(response.status(), 200)
  equal(await page.locator(".lens .drawing > svg").count(), 4)
  await page.addStyleTag({ content: `
    main { padding-inline: 65px; height: 100vh; display: grid; align-items: center; grid-template-columns: 47% 53% }
    .signature { display: grid; justify-items: start; gap: 48px; margin-top: 29px }
    .signature .brand { font-size: 51px; gap: 12px }
    .signature img { width: 57px; height: 57px }
    .signature h1 { font-size: 99px; line-height: .96; letter-spacing: -.061em; font-weight: 635 }
    .signature div { color: var(--secondary); font-size: 28px; font-weight: 500; letter-spacing: -.046em }
    .plots { display: grid; grid-template-columns: repeat(2, 1fr); gap: 23px 15px; margin-top: 27px }
    .plots svg { width: 100% }
    .plots .plot-ticks { display: none }
    .plots figcaption { display: none }
    .values { border-top: 1.5px solid var(--ink); grid-column: 1 / -1; display: flex; justify-content: space-between;
      padding-top: 28px; font-size: 30px; letter-spacing: -.045em; font-weight: 590 }
    .values span::after { content: "."; color: var(--blue) }
    main:not(#foldy) { grid-template-columns: 1fr; padding: 0 30px }
    main:not(#foldy) .signature, main:not(#foldy) .values { display: none }
    #foldy-gallery .plots { margin: 0; grid-template-columns: repeat(4, 1fr); gap: 25px }
    #foldy-compact .plots { margin: 0; gap: 30px 20px }
    main:not(#foldy) figcaption { display: block; font: 560 25px var(--mono); color: var(--blue);
      text-align: center; letter-spacing: -.047em; padding-top: 15px }
    #foldy-compact figcaption { font-size: 28px }
  ` })
  await page.evaluate(() => {
    const create = (tag, cls, ...content) => {
      const element = document.createElement(tag)
      element.className = cls
      element.append(...content)
      return element
    }
    const plots = Array.from(document.querySelectorAll(".lens"), figure => {
      const svg = figure.querySelector(".drawing > svg")
      svg.setAttribute("viewBox", "0 0 620 382")
      const method = document.querySelector("#code-" + figure.dataset.view + " .section-label a")
      return create("figure", "", svg, create("figcaption", "", method.innerText.trim()))
    })
    const signature = create("div", "signature", document.querySelector("header .brand"),
      document.querySelector(".hero h1"), create("div", "", "Data analysis in TypeScript with Effect"))
    const traits = ["Typed", "Composable", "Reproducible", "Reactive"]
    const values = create("div", "values", ...traits.map(t => create("span", "", t)))
    document.body.replaceChildren(create("main", "home", signature, create("div", "plots", ...plots), values))
  })
  for (const { name, width, height } of files) {
    await page.setViewportSize({ width, height })
    await page.locator("main").evaluate((el, id) => { el.id = id }, name)
    await page.evaluate(async () => {
      await document.fonts.ready
      await document.querySelector("img").decode()
    })
    equal(await page.locator("main").evaluate(el => el.scrollHeight), height)
    const path = fileURLToPath(new URL("../packages/www/public/" + name + ".png", import.meta.url))
    await page.screenshot({ path, animations: "disabled" })
    console.log(path, width, height)
  }
} finally {
  await browser.close()
}
