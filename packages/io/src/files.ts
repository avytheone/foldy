import { Frame } from "@foldy/frame"
import { external } from "@foldy/frame/adapter"

export { isFilePath as isLocalFilePath } from "./options.ts"
export { FileWriter, type FileError, type FileTarget, type FileWriterService, type StagedFile } from "./file-writer.ts"

/** External source kind for a single local Parquet file, without glob or partition expansion. */
export const parquetKind = "file.parquet"

/** Declare a native scan or write. The executor opens the file at execution time. */
export const Parquet = {
  /** Select trusted physical columns. Their types and nullability must match A. */
  scan<A extends object>(path: string, columns: { readonly [K in keyof A]-?: true }): Frame<A> {
    return external<A>({ kind: parquetKind, location: path, columns: Object.keys(columns) })
  },
  /** Native target for Frame.write. The default create mode fails if the file exists. */
  target(path: string, options?: { readonly mode?: Frame.Target["mode"] }): Frame.Target {
    return Frame.fileTarget("parquet", path, options)
  },
} as const
