import { remember } from "./state.ts"
import type { sample } from "./plot.ts"

type Sample = ReturnType<typeof sample>
const text = (node: Element, selector: string, value: string | number) => {
  node.querySelectorAll(selector).forEach(item => { item.textContent = String(value) })
}

function bind(figure: HTMLElement, article: HTMLElement) {
  const values: Sample[] = JSON.parse(figure.dataset.readings!)
  const slider = figure.querySelector("input")!
  const parameter = article.querySelector("input")!
  const line = Array.from(article.querySelectorAll("pre .line"))
    .find(el => el.textContent?.startsWith("const " + article.dataset.argument + " = "))
  line?.classList.add("probe-line")
  const literal = line?.lastElementChild
  function update(input: number) {
    const row = values.find(c => c.input === input)
    if (!row) return
    const { x, y } = row
    for (const control of [slider, parameter]) {
      // Reassigning Firefox's active range during 'input' can cancel the
      // following 'change' event, leaving a share link on the previous value.
      if (control.valueAsNumber !== input) control.valueAsNumber = input
      control.setAttribute("aria-valuetext", row.knob)
    }
    text(figure, "[data-input]", input)
    text(figure, "[data-reading]", row.value)
    text(figure, "[data-unit]", row.unit)
    if (row.range) text(figure, "[data-spread]", row.range)
    if (row.days) {
      article.querySelectorAll("td").forEach((el, i) => { el.textContent = String(row.days![i]!) })
    }
    text(article, "[data-input]", input)
    text(article, "output", row.code)
    if (literal) literal.textContent = literal.textContent!.replace(/\d+$/, String(input))
    if (figure.dataset.view === "traffic") {
      const points: string[] = []
      const markers = figure.querySelectorAll("[data-sample]")
      figure.querySelectorAll(`[data-hour="${input}"]`).forEach((el, i) => {
        const pos = el.getAttribute("data-peak")!
        points.push(pos)
        markers[i]!.setAttribute("transform", `translate(${pos})`)
      })
      figure.querySelector("[data-ridge]")!.setAttribute("points", points.join(" "))
      figure.querySelectorAll(".highlighted").forEach(el => el.classList.remove("highlighted"))
      figure.querySelectorAll(`[data-hour="${input}"]`).forEach(el => el.classList.add("highlighted"))
    } else {
      const stem = figure.dataset.view === "model" ? `M64 ${y}V321L0 369` : `M0 ${y}V369`
      figure.querySelector("[data-probe]")!.setAttribute("transform", `translate(${x} 0)`)
      figure.querySelector("[data-stem]")!.setAttribute("d", stem)
      figure.querySelector("[data-estimate]")?.setAttribute("transform", `translate(64 ${y})`)
      figure.querySelector("[data-dot]")?.setAttribute("cy", String(y))
      figure.querySelector("[data-tail]")?.setAttribute("x", String(x))
      figure.querySelector("[data-limit]")?.setAttribute("width", String(x))
    }
  }
  return { slider, parameter, update }
}

export function mount(root: HTMLElement) {
  const radios = Array.from(root.querySelectorAll<HTMLInputElement>("[name=example]"))
  const choices = radios.map(radio => {
    const plot = root.querySelector<HTMLElement>("#plot-" + radio.value)!
    const article = root.querySelector<HTMLElement>("#code-" + radio.value)!
    return { radio, article, ...bind(plot, article) }
  })
  const selected = () => choices.findIndex(c => c.radio.checked)
  // Back/Forward can cross hash links with a different example or parameter.
  function restore() {
    const params = new URLSearchParams(location.search)
    const index = choices.findIndex(c => c.radio.value === params.get("example"))
    const choice = choices[Math.max(0, index)]!
    const input = params.get("input")
    choice.update(index >= 0 && input && /^\d+$/.test(input) ? Number(input) : Number(choice.slider.defaultValue))
    select(Math.max(0, index), undefined)
  }
  function select(index: number, section: "charts" | "examples" | undefined) {
    const choice = choices[index]!
    choice.radio.checked = true
    text(root, "[data-number]", String(index + 1).padStart(2, "0"))
    if (section) remember({ example: choice.radio.value, input: choice.slider.value }, section)
  }
  choices.forEach(({ radio, slider, parameter, update }, index) => {
    update(slider.valueAsNumber)
    radio.addEventListener("change", () => select(index, "charts"))
    slider.closest("figure")!.addEventListener("click", event => {
      if (!(event.target instanceof Element)) return
      const hour = event.target.closest("[data-hour]")?.getAttribute("data-hour")
      if (hour != null) {
        update(Number(hour))
        select(index, "charts")
      }
    })
    // Browsers throttle rapid history writes. Draw each input event, then
    // update the shareable URL once when the user commits a slider position.
    for (const input of [slider, parameter]) {
      input.addEventListener("input", () => update(input.valueAsNumber))
      input.addEventListener("change", () => select(index, input === slider ? "charts" : "examples"))
    }
  })
  function step(direction: number) {
    const index = (selected() + direction + choices.length) % choices.length
    select(index, "examples")
    text(root, "[data-announce]", choices[index]!.article.querySelector("h2")!.textContent!)
  }
  root.querySelector("[data-prev]")!.addEventListener("click", () => step(-1))
  root.querySelector("[data-next]")!.addEventListener("click", () => step(1))
  restore()
  window.addEventListener("popstate", restore)
}
