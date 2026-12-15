for (const lab of document.querySelectorAll<HTMLElement>("[data-feed]")) {
  const modes = [...lab.querySelectorAll<HTMLButtonElement>("[data-mode]")]
  const receipts = [...lab.querySelectorAll("[data-receipt]")]
  const play = lab.querySelector("button[data-playback]")!
  const outcomes = [...lab.querySelectorAll<HTMLElement>("[data-outcome]")]
  const count = lab.querySelector("output")!
  const running = lab.querySelector<HTMLElement>("[data-running]")!
  let timer: ReturnType<typeof setInterval> | undefined
  let mode = 0
  let cursor = 2
  function stop() {
    clearInterval(timer)
    timer = undefined
  }
  function draw() {
    const end = Number(outcomes[mode]!.dataset.end)
    if (cursor === end) stop()
    play.textContent = timer ? lab.dataset.pause! : cursor === end ? lab.dataset.replay! : lab.dataset.play!
    count.value = cursor + " / " + receipts.length
    modes.forEach((element, index) => element.setAttribute("aria-pressed", String(mode === index)))
    receipts.forEach((element, index) => element.classList.toggle("read", index < cursor))
    outcomes.forEach((element, index) => { element.hidden = index !== mode || cursor < end })
    running.hidden = cursor === end
  }
  function step() {
    cursor = cursor >= Number(outcomes[mode]!.dataset.end) ? 1 : cursor + 1
    draw()
  }
  modes.forEach((element, index) => element.addEventListener("click", () => {
    stop()
    mode = index
    cursor = Number(outcomes[index]!.dataset.end)
    draw()
  }))
  play.addEventListener("click", () => {
    if (timer) stop()
    else {
      if (cursor === Number(outcomes[mode]!.dataset.end)) cursor = 0
      timer = setInterval(step, 850)
    }
    draw()
  })
  lab.querySelector("[data-step]")!.addEventListener("click", () => { stop(); step() })
  window.addEventListener("pagehide", stop)
  draw()
}
export {}
