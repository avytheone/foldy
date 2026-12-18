import { AtomRegistry } from "effect/reactivity"
import { x, y } from "./coordinates.ts"
import { remember } from "./home/state.ts"
import { scenario } from "../../../stats/examples/what-if.ts"

export function mount(view: HTMLElement) {
  const registry = AtomRegistry.make()
  const { shift, forecast } = scenario()
  const output = view.querySelector("output")!
  const marker = view.querySelector("[data-marker]")!
  const stem = view.querySelector("[data-marker-line]")!
  const format = new Intl.NumberFormat(document.documentElement.lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const home = view.closest(".home #reactivity")
  const controls = Array.from(view.querySelectorAll("input"))
  function restore() {
    const params = new URLSearchParams(location.search)
    const next = { ...registry.get(shift) }
    for (const slider of controls) {
      const value = Number(params.get(slider.name))
      const valid = Number.isInteger(value) && value >= +slider.min && value <= +slider.max
      const key = slider.name === "visitors" ? "visitors" : "price"
      next[key] = slider.valueAsNumber = valid ? value : Number(slider.defaultValue)
    }
    registry.set(shift, next)
  }
  if (home) {
    restore()
    window.addEventListener("popstate", restore)
  }
  const stop = registry.subscribe(forecast, result => {
    if (result.waiting || result._tag === "Initial") return
    const failed = result._tag === "Failure"
    view.querySelector<HTMLElement>("[role=status]")!.hidden = !failed
    if (failed) {
      output.value = "—"
      return
    }
    const row = result.value[0]!
    output.value = format.format(row.expectedSales)
    view.querySelector("[data-visitors]")!.textContent = String(row.visitors)
    view.querySelector("[data-price]")!.textContent = String(row.price)
    const px = x(row.visitors), py = y(row.expectedSales)
    marker.setAttribute("cx", String(px))
    marker.setAttribute("cy", String(py))
    stem.setAttribute("d", `M${px} ${py}V190`)
    view.querySelectorAll("[data-price-line]").forEach(line =>
      line.setAttribute("display", Number(line.getAttribute("data-price-line")) === row.price ? "inline" : "none"))
  }, { immediate: true })
  for (const slider of controls) {
    const key = slider.name === "visitors" ? "visitors" : "price"
    if (home) slider.addEventListener("change", () => remember({ [key]: slider.value }, "reactivity"))
    slider.disabled = false
    slider.valueAsNumber = registry.get(shift)[key]
    slider.addEventListener("input", () => registry.update(shift, row => ({ ...row, [key]: slider.valueAsNumber })))
  }
  return () => {
    window.removeEventListener("popstate", restore)
    stop()
    registry.dispose()
  }
}
