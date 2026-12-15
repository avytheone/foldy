import { Context, Effect, FileSystem, Layer, Path, Sink } from "effect"
import { InvalidPlan, type Target, TargetExists } from "@foldy/frame"
import { WriteError } from "./errors.ts"
import { isFilePath } from "./options.ts"

export type FileTarget = Pick<Target, "path" | "mode">
export type FileError = InvalidPlan | TargetExists | WriteError

/** Valid during publish only. A native engine uses the path and streaming code uses the sink. */
export interface StagedFile {
  readonly path: string
  readonly sink: Sink.Sink<void, Uint8Array, never, WriteError>
}

export interface FileWriterService {
  readonly publish: <A, E, R>(
    target: FileTarget, stage: (file: StagedFile) => Effect.Effect<A, E, R>,
  ) => Effect.Effect<A, E | FileError, R>
}

const make = Effect.gen(function*() {
  const fs = yield* FileSystem.FileSystem
  const paths = yield* Path.Path

  const publish: FileWriterService["publish"] = Effect.fn("FileWriter.publish")(function*<A, E, R>(
    { path, mode }: FileTarget, stage: (file: StagedFile) => Effect.Effect<A, E, R>,
  ) {
    if (!isFilePath(path) || (mode !== "create" && mode !== "replace")) {
      return yield* new InvalidPlan({ message: "Output requires a local file path and create or replace mode" })
    }
    const destination = paths.resolve(path)
    const failure = (operation: WriteError["operation"]) => (cause: unknown) => new WriteError({ file: path, operation, cause })
    return yield* Effect.acquireUseRelease(
      fs.makeTempDirectory({ directory: paths.dirname(destination), prefix: ".frame-write-" }).pipe(
        Effect.mapError(failure("stage")),
      ),
      directory => Effect.gen(function*() {
        const staged = paths.join(directory, "data")
        const result = yield* stage({
          path: staged,
          sink: fs.sink(staged, { flag: "wx", mode: 0o600 }).pipe(Sink.mapError(failure("write"))),
        })
        // Respect umask and restrict group access until publication.
        const info = yield* fs.stat(staged).pipe(Effect.mapError(failure("stage")))
        yield* fs.chmod(staged, info.mode & 0o600).pipe(Effect.mapError(failure("stage")))
        // The only publication point. A separate existence check would race another writer.
        const commit = mode === "replace"
          ? fs.rename(staged, destination).pipe(Effect.mapError(failure("publish")))
          : fs.link(staged, destination).pipe(Effect.mapError(error =>
            error.reason._tag === "AlreadyExists" ? new TargetExists({ path }) : failure("publish")(error)))
        yield* Effect.uninterruptible(commit)
        return result
      }),
      directory => fs.remove(directory, { recursive: true, force: true }).pipe(Effect.mapError(failure("cleanup"))),
    )
  })
  return { publish }
})

/** Reuse the layer across writes. Each publication gets its own temporary directory. */
export class FileWriter extends Context.Service<FileWriter, FileWriterService>()("@foldy/io/FileWriter", { make }) {
  static readonly layer = Layer.effect(this, this.make)

  /** Close the output handle before publishing, even if the input stream remains open. */
  static sink({ path, mode }: FileTarget): Sink.Sink<void, Uint8Array, never, FileError, FileWriter> {
    return Sink.fromTransform(upstream => FileWriter.use(writer =>
      writer.publish({ path, mode }, file => Effect.scopedWith(scope => file.sink.transform(upstream, scope)))))
  }
}
