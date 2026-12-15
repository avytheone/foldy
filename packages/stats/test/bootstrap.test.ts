import { Effect, Exit } from "effect"
import { expect, test } from "vitest"
import { bootstrapMean, type BootstrapMeanOptions } from "../src/bootstrap.ts"
import { StatsError } from "../src/error.ts"

type Row = { readonly week: string; readonly share: number }
const rows: readonly Row[] = [
  { week: "z", share: 6 },
  { week: "a", share: 0 },
  { week: "z", share: 4 },
  { week: "z", share: 2 },
]
const selectors = { value: (row: Row) => row.share, clusterBy: (row: Row) => row.week }

test("resamples clusters in first-seen order and weights all rows", async () => {
  const interval = await Effect.runPromise(bootstrapMean(rows, {
    ...selectors,
    sampling: { unit: "cluster", order: "first-appearance", count: 2, replacement: true, weight: "per-row" },
    resamples: 6,
    random: { algorithm: "xorshift32-13-17-5", seed: 0x5e6c_fce7, integerSampling: "reject-then-modulo" },
    interval: { method: "percentile", confidence: 0.875, quantile: "linear" },
  }))
  // The seed first produces 0xffffffff, which must be rejected for two clusters.
  // The next twelve outputs have parities 11, 10, 10, 01, 01, 10.
  // Group 0 is z (sum 12 over 3 rows); group 1 is a (sum 0 over 1 row).
  // The sorted estimates are [0, 3, 3, 3, 3, 3], and the lower rank is 5/16.
  expect(interval).toEqual({ mean: 3, lower: 15 / 16, upper: 3 })
})

test.each([0.5, Number.MAX_VALUE, Number.MIN_VALUE])("constant values %s give a point interval", async share => {
  const constant = rows.map(row => ({ ...row, share }))
  expect(await Effect.runPromise(bootstrapMean(constant, selectors))).toEqual({ mean: share, lower: share, upper: share })
})

test("preserves a small cluster residual when adding large values", async () => {
  const measurements = [1e20, 1, -1e20].map(share => ({ week: "A", share }))
  expect(await Effect.runPromise(bootstrapMean(measurements, { ...selectors, resamples: 3 })))
    .toEqual({ mean: 1 / 3, lower: 1 / 3, upper: 1 / 3 })
})

test("linear intervals remain finite between opposite extremes", async () => {
  const max = Number.MAX_VALUE
  const interval = await Effect.runPromise(bootstrapMean([
    { week: "z", share: max }, { week: "a", share: -max },
  ], {
    ...selectors, resamples: 2, sampling: { count: 1 }, random: { seed: 64723 }, interval: { confidence: 0.5 },
  }))
  // Seed 64723 visits cluster 0 then cluster 1. The quantile ranks are 1/4 and 3/4.
  expect(interval.mean).toBe(0)
  expect(interval.lower / max).toBeCloseTo(-0.5)
  expect(interval.upper / max).toBeCloseTo(0.5)
})

test("rerunning the Effect reproduces the result and another seed changes the sample", async () => {
  const input = { ...selectors, resamples: 3 }
  const computation = bootstrapMean(rows, input)
  const first = await Effect.runPromise(computation)
  expect(await Effect.runPromise(computation)).toEqual(first)
  const second = await Effect.runPromise(bootstrapMean(rows, { ...input, random: { seed: 2 } }))
  expect(first.lower).toBe(0)
  expect(second.upper).toBe(4)
  expect(first.upper).toBeLessThan(second.lower)
})

test.each([
  { name: "empty input", input: [], message: /nonempty/ },
  { name: "non-record", input: [null], message: /row 1 must be a record/ },
  { name: "NaN", input: [{ week: "x", share: NaN }], message: /finite number/ },
  { name: "infinity", input: [{ week: "x", share: Infinity }], message: /finite number/ },
  { name: "missing key", input: [{ share: 1 }], message: /cluster key/ },
])("rejects invalid data ($name)", async ({ input, message }) => {
  const error = await Effect.runPromise(Effect.flip(bootstrapMean(input as readonly Row[], selectors)))
  expect(error).toBeInstanceOf(StatsError)
  expect(error.message).toMatch(message)
})

test("wraps custom selector errors in StatsError", async () => {
  const cause = new Error("bad row")
  const computation = bootstrapMean({ ...selectors, value: () => { throw cause } })(rows)
  const error = await Effect.runPromise(Effect.flip(computation))
  expect(error).toBeInstanceOf(StatsError)
  expect(error.message).toMatch(/selector failed at row 1/)
  expect(error.cause).toBe(cause)
})

test.each([
  { invalid: { sampling: { count: 0 } }, message: /sampling.count/ },
  { invalid: { sampling: { replacement: false } }, message: /with replacement/ },
  { invalid: { sampling: { weight: "per-cluster" } }, message: /per-row weighting/ },
  { invalid: { resamples: 1.5 }, message: /resamples/ },
  { invalid: { random: { algorithm: "other" } }, message: /supports only xorshift32/ },
  { invalid: { random: { seed: 0 } }, message: /random.seed/ },
  { invalid: { random: { seed: 2 ** 32 } }, message: /random.seed/ },
  { invalid: { interval: { confidence: 1 } }, message: /interval.confidence/ },
  { invalid: { interval: { confidence: Symbol() } }, message: /interval.confidence/ },
  { invalid: { interval: { quantile: "nearest" } }, message: /linear quantiles/ },
])("rejects invalid configuration ($message)", async ({ invalid, message }) => {
  const options = { ...selectors, ...invalid } as BootstrapMeanOptions<Row>
  const error = await Effect.runPromise(Effect.flip(bootstrapMean(rows, options)))
  expect(error).toBeInstanceOf(StatsError)
  expect(error.message).toMatch(message)
})

test("a single long resample can be interrupted", async () => {
  const controller = new AbortController()
  const exit = Effect.runPromiseExit(bootstrapMean(rows, {
    ...selectors, resamples: 1, sampling: { count: 32_768 },
  }), { signal: controller.signal })
  controller.abort()
  expect(Exit.hasInterrupts(await exit)).toBe(true)
})
