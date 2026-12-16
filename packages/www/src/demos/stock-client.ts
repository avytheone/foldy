import { Effect } from "effect"
import { AtomRegistry } from "effect/reactivity"
import { inventory, opening } from "../../../frame/examples/live-stock.ts"

export function mount(view: HTMLElement) {
  const slider = view.querySelector("input")!
  const threshold = view.querySelector("[data-below]")!
  const button = view.querySelector("button")!
  const receive = button.querySelector<HTMLElement>("[data-receive]")!
  const reset = button.querySelector<HTMLElement>("[data-reset]")!
  const counts = view.querySelectorAll("[data-copies]")
  const output = view.querySelector("output")!
  const error = view.querySelector<HTMLElement>("[role=status]")!
  let registry: AtomRegistry.AtomRegistry

  function start() {
    registry = AtomRegistry.make()
    const { below, low, restock } = Effect.runSync(inventory)
    slider.value = threshold.textContent = String(registry.get(below))
    slider.disabled = button.disabled = receive.hidden = false
    reset.hidden = error.hidden = true
    counts.forEach((cell, i) => { cell.textContent = String(opening[i]!.copies) })
    // The reorder list listens only to the query. A delivery changes the source
    // and invalidates its key. The button never refreshes the query itself.
    registry.subscribe(low, result => {
      if (result.waiting || result._tag === "Initial") return
      error.hidden = result._tag !== "Failure"
      output.value = result._tag === "Success" ? result.value.map(row => row.title).join(", ") || output.dataset.empty! : "—"
    }, { immediate: true })
    registry.subscribe(restock, result => {
      button.disabled = result.waiting
      if (result.waiting || result._tag === "Initial") return
      error.hidden = result._tag !== "Failure"
      if (result._tag === "Success") {
        counts.forEach((cell, i) => { cell.textContent = String(result.value[i]!.copies) })
        receive.hidden = true
        reset.hidden = false
      }
    })
    slider.oninput = () => {
      threshold.textContent = slider.value
      registry.set(below, slider.valueAsNumber)
    }
    button.onclick = () => {
      if (reset.hidden) registry.set(restock, "Relay")
      else {
        registry.dispose()
        start()
      }
    }
  }
  start()
  return () => registry.dispose()
}
