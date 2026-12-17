/** An executor-native write destination for Frame.write. */
export interface Target {
  readonly kind: "file"
  readonly format: string
  readonly path: string
  readonly mode: "create" | "replace"
}

/** Describe a file destination for `Frame.write`. Defaults to creating a new file. */
export function fileTarget(format: string, path: string, options?: { readonly mode?: Target["mode"] }): Target {
  return Object.freeze({ kind: "file", format, path, mode: options?.mode ?? "create" })
}
