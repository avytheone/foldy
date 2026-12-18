// Preserve the selected case when a reader follows a link, switches languages
// or navigates between sections. Keep the native controls usable without JS.
export function remember(values: Record<string, string>, section: string) {
  const next = new URL(location.href)
  for (const [key, value] of Object.entries(values)) next.searchParams.set(key, value)
  next.hash = section
  const other = document.querySelector<HTMLAnchorElement>(".language a:not([aria-current])")
  if (other) {
    other.search = next.search
    other.hash = next.hash
  }
  if (next.href !== location.href) history.replaceState(history.state, "", next)
}

export function linkOptions(section: string, key: string) {
  const controls = Array.from(document.querySelectorAll<HTMLInputElement>("#" + section + " input[name=" + key + "]"))
  function restore() {
    const value = new URLSearchParams(location.search).get(key)
    const choice = controls.find(el => el.value === value) ?? controls.find(el => el.defaultChecked)
    if (choice) choice.checked = true
  }
  for (const control of controls) {
    control.addEventListener("change", () => remember({ [key]: control.value }, section))
  }
  restore()
  window.addEventListener("popstate", restore)
}
