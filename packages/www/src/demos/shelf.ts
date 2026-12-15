for (const lab of document.querySelectorAll<HTMLElement>("[data-stock]")) {
  const outputs: string[][] = JSON.parse(lab.dataset.stock!)
  const dec = lab.querySelector<HTMLButtonElement>("[data-dec]")!
  const inc = lab.querySelector<HTMLButtonElement>("[data-inc]")!
  const tracks = [...lab.querySelectorAll<SVGGElement>("[data-track]")].map(node => ({
    node, name: node.dataset.track!, paths: JSON.parse(node.dataset.paths!) as string[],
    wire: node.querySelector("path.wire")!, target: node.querySelector(".target")!,
  }))
  const empty = lab.querySelector(".empty")!
  let limit = 3
  function move(delta: number) {
    limit = Math.max(1, Math.min(outputs.length, limit + delta))
    const result = outputs[limit - 1]!
    dec.disabled = limit === 1
    inc.disabled = limit === outputs.length
    lab.querySelector("output")!.value = String(limit)
    lab.querySelector("[data-literal]")!.textContent = String(limit)
    lab.querySelector("[data-result]")!.textContent = result.join(", ") || empty.textContent
    empty.setAttribute("opacity", result.length ? "0" : "1")
    for (const track of tracks) {
      const i = result.indexOf(track.name)
      track.node.classList.toggle("active", i !== -1)
      if (i < 0) continue
      track.wire.setAttribute("d", track.paths[i]!)
      track.target.setAttribute("transform", "translate(296 " + (38 + 64 * i) + ")")
    }
  }
  dec.addEventListener("click", () => move(-1))
  inc.addEventListener("click", () => move(1))
}
export {}
