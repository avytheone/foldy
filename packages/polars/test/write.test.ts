import { chmod, mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Cause, Effect, Exit, Layer } from "effect"
import { Frame } from "@foldy/frame"
import { FileWriter, WriteError } from "@foldy/io"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"
import { expect, test, vi } from "vitest"

const scan = (path: string) => Polars.scanParquet<{ id: string; value: number | null }>(path, { id: true, value: true })
const run = <A, E>(effect: Effect.Effect<A, E, Frame.Executor>) => Effect.runPromise(effect.pipe(Effect.provide(Polars.layer)))
async function withDir(f: (dir: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), "polars-write-"))
  try { await f(dir) } finally { await rm(dir, { recursive: true, force: true }) }
}

test("create is lazy and concurrent writers cannot overwrite each other", () => withDir(async dir => {
  const source = join(dir, "input.parquet"), out = join(dir, "result.parquet")
  pl.DataFrame({ id: ["a", "b"], value: [null, 7] }).writeParquet(source)
  const attempt = (id: string) => Frame.write(scan(source).pipe(Frame.where($ => $.id.eq(id))), Frame.fileTarget("parquet", out))
  const attempts = [attempt("a"), attempt("b")]
  expect(await readdir(dir)).toEqual(["input.parquet"])
  const results = await Promise.all(attempts.map(job => run(Effect.result(job))))
  expect(results.filter(r => r._tag === "Success")).toHaveLength(1)
  expect(results.find(r => r._tag === "Failure")?.failure).toMatchObject({ _tag: "TargetExists", path: out })
  const winner = results[0]!._tag === "Success" ? { id: "a", value: null } : { id: "b", value: 7 }
  expect(await run(Frame.collect(scan(out)))).toEqual([winner])
  expect((await readdir(dir)).sort()).toEqual(["input.parquet", "result.parquet"])
}))

test("replace reads the previous version of the same file and preserves an empty result schema", () => withDir(async dir => {
  const path = join(dir, "table.parquet")
  pl.DataFrame({ id: ["a", "b"], value: [2, 7] }).writeParquet(path)
  await chmod(path, 0o600)
  const original = scan(path)
  const target = Frame.fileTarget("parquet", path, { mode: "replace" })
  await run(Frame.write(original.pipe(Frame.where($ => $.value.gt(5))), target))
  expect((await stat(path)).mode & 0o777).toBe(0o600 & ~process.umask())
  expect(await run(Frame.collect(original))).toEqual([{ id: "b", value: 7 }])
  await run(Frame.write(original.pipe(Frame.limit(0)), target))
  expect(await run(Frame.collect(original))).toEqual([])
  expect(pl.readParquet(path).columns).toEqual(["id", "value"])
}))

test("preserves the original file on failure and never falls back to collecting rows", () => withDir(async dir => {
  const path = join(dir, "keep.parquet")
  await writeFile(path, "before write")
  const missing = scan(join(dir, "missing.parquet"))
  const dest = Frame.fileTarget("parquet", path, { mode: "replace" })
  expect(await run(Effect.flip(Frame.write(missing, dest)))).toMatchObject({ _tag: "ExecutionFailed" })
  expect(await run(Effect.flip(Frame.write(missing, Frame.fileTarget("csv", path))))).toMatchObject({ _tag: "UnsupportedOperation" })
  expect(await Effect.runPromise(Effect.flip(Frame.write(missing, dest)).pipe(Effect.provide(Frame.local)))).toMatchObject({ _tag: "UnsupportedOperation" })
  expect(await readFile(path, "utf8")).toBe("before write")
  expect(await readdir(dir)).toEqual(["keep.parquet"])
}))

test("a read-only layer rejects writes before opening the input", () => withDir(async dir => {
  const input = join(dir, "source.parquet")
  const target = Polars.sinkParquet(join(dir, "output.parquet"))
  const read = scan(input)
  const write = read.pipe(Frame.write(target))
  expect(await Effect.runPromise(write.pipe(Effect.flip, Effect.provide(Polars.layerReadOnly)))).toMatchObject({
    _tag: "ExportDenied",
  })
  expect(await readdir(dir)).toEqual([])
  pl.DataFrame({ id: ["m"], value: [7] }).writeParquet(input)
  expect(await Effect.runPromise(read.pipe(Frame.collect, Effect.provide(Polars.layerReadOnly)))).toEqual([{ id: "m", value: 7 }])
}))

test("the layer can replace publication and unsupported plans never reach the writer", () => withDir(async dir => {
  const target = Polars.sinkParquet(join(dir, "output.parquet"))
  const denied = new WriteError({ file: target.path, operation: "stage", cause: "read-only volume" })
  const paths: string[] = []
  const writer = Layer.succeed(FileWriter, {
    publish: file => Effect.suspend(() => {
      paths.push(file.path)
      return Effect.fail(denied)
    }),
  })
  const engine = Polars.layerWithoutDependencies.pipe(Layer.provide(writer))
  const results = await Effect.runPromise(Effect.all([
    Frame.fromRows([{ id: "m" }]).pipe(Frame.write(target), Effect.flip),
    scan("not-opened.parquet").pipe(Frame.write(target), Effect.flip),
  ]).pipe(Effect.provide(engine)))
  expect(results[0]).toMatchObject({ _tag: "UnsupportedOperation" })
  expect(results[1]).toMatchObject({ _tag: "ExecutionFailed", cause: denied })
  expect(paths).toEqual([target.path])
  expect(await readdir(dir)).toEqual([])
}))

test("interruption during sinkParquet waits for the driver and skips publication", () => withDir(async dir => {
  const input = join(dir, "input.parquet")
  const output = join(dir, "out.parquet")
  pl.DataFrame({ id: ["a"], value: [4] }).writeParquet(input)
  await writeFile(output, "previous")
  const native = pl.DataFrame().lazy()._ldf as { collect: (engine: string) => Promise<unknown> }
  const prototype = Object.getPrototypeOf(native) as typeof native
  const realCollect = prototype.collect
  const entered = Promise.withResolvers<void>()
  const release = Promise.withResolvers<void>()
  const collect = vi.spyOn(prototype, "collect").mockImplementationOnce(async function(this: typeof native, engine) {
    const value = await realCollect.call(this, engine)
    entered.resolve()
    await release.promise
    return value
  })
  const controller = new AbortController()
  try {
    const result = Effect.runPromiseExit(scan(input).pipe(
      Frame.write(Polars.sinkParquet(output, { mode: "replace" })), Effect.provide(Polars.layer),
    ), { signal: controller.signal })
    await entered.promise
    controller.abort()
    expect(await readFile(output, "utf8")).toBe("previous")
    expect((await readdir(dir)).some(name => name.startsWith(".frame-write-"))).toBe(true)
    release.resolve()
    const exit = await result
    expect(Exit.isFailure(exit) && Cause.hasInterruptsOnly(exit.cause)).toBe(true)
    expect(await readFile(output, "utf8")).toBe("previous")
    expect((await readdir(dir)).sort()).toEqual(["input.parquet", "out.parquet"])
  } finally {
    controller.abort()
    release.resolve()
    collect.mockRestore()
  }
}))
