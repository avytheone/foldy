/** Validate the shape of a local path before touching the filesystem. */
export function isFilePath(file: unknown): boolean {
  return typeof file === "string" && file.length > 0 && !file.includes("\0") && file.isWellFormed()
    && !/^[a-z][a-z0-9+.-]*:\/\//i.test(file)
}

export const isDelimiter = (value: string) =>
  typeof value === "string" && value.length === 1 && /^[\x20-\x21\x23-\x7e\t]$/.test(value)

/** A stream can use a URI or a plain diagnostic name. */
export const isStreamName = (name: string) =>
  typeof name === "string" && name.length > 0 && name.isWellFormed()
