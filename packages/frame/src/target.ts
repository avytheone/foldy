/** An executor-native write destination for Frame.write. */
export interface Target {
  readonly kind: "file"
  readonly format: string
  readonly path: string
  readonly mode: "create" | "replace"
}

function file(format: string, path: string, options?: { readonly mode?: Target["mode"] }): Target {
  return Object.freeze({ kind: "file", format, path, mode: options?.mode ?? "create" })
}

export const Target = { file } as const

/** @deprecated Use Target for native writes. Pass sinks from effect to Frame.run. */
export type Sink = Target
/** @deprecated Use Target.file or the executor adapter's target constructor. */
export const Sink = Target
