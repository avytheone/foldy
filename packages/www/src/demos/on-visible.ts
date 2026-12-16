/** Keep the initial values in HTML. Load Effect only as the reader reaches a live demo. */
export function onVisible(selector: string, load: () => Promise<{ mount: (target: HTMLElement) => () => void }>) {
  const start = async (target: HTMLElement) => {
    try {
      const { mount } = await load()
      const stop = mount(target)
      window.addEventListener("pagehide", event => {
        if (!event.persisted) stop()
      })
    } catch {
      target.querySelector<HTMLElement>("[role=status]")!.hidden = false
    }
  }
  for (const target of document.querySelectorAll<HTMLElement>(selector)) {
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          observer.disconnect()
          void start(target)
        }
      }, { rootMargin: "300px" })
      observer.observe(target)
    } else void start(target)
  }
}
