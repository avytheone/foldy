import assert from "node:assert/strict"
import test from "node:test"
import { Effect, type FileSystem } from "effect"
import { Frame } from "@foldy/frame"
import type { Parquet, RecordError, Source, SourceError } from "@foldy/io"
import { forecast } from "../../stats/examples/sales.ts"
import type { assessShop } from "../../stats/examples/source-parity.ts"
import { restored } from "../src/demos/home-examples.ts"
import { gallery, result } from "../src/demos/home/gallery.ts"
import { readings } from "../src/demos/home/readings.ts"
import { byHour } from "../src/demos/home/traffic.ts"
import { orders } from "../src/demos/home/forecast.ts"
import { dayX, delayY, orderY, sample, scales } from "../src/demos/home/plot.ts"
import { inputs } from "../src/demos/home/sources.ts"
import { decisions } from "../src/demos/home/decisions.ts"
import { languages, libraries } from "../src/docs/routes.ts"
import { packages } from "../src/docs/home.ts"
import { latency } from "../src/demos/latency.ts"

test("the home page predicts the same shifts before and after restoring Sales.Current", async () => {
  const fresh = await Effect.runPromise(forecast.pipe(Effect.provide(Frame.local)))
  assert.deepEqual(restored, fresh)
  assert.deepEqual(restored.map(row => [row.price, row.visitors, row.expectedSales.toFixed(2)]),
    [[20, 25, "6.04"], [20, 35, "8.29"]])
})

test("every slider position has an evenly spaced point, an answer and a runnable call", () => {
  assert.deepEqual(packages.map(p => p.pkg), libraries)
  assert.equal(gallery.reduce((sum, scene) => sum + scene.values.length, 0), 100)
  for (const scene of gallery) {
    const { start, end } = scales[scene.key]
    const first = scene.values[0]!.input
    const step = scene.values[1]!.input - first
    assert.ok(scene.code(scene.initial).includes(scene.api), scene.key)
    for (const [i, value] of scene.values.entries()) {
      assert.equal(value.input, first + i * step)
      const literal = "const " + scene.argument + " = " + value.input + "\n"
      assert.equal(scene.code(value.input).split(literal).length, 2)
      for (const lang of languages) {
        const point = sample(scene, value, i, lang)
        const expectedX = start + i * (end - start) / (scene.values.length - 1)
        assert.ok(Math.abs(point.x - expectedX) <= .0051)
        assert.equal(point.input, value.input)
        assert.deepEqual(JSON.parse(point.code), result(value))
        assert.ok(point.value && point.knob && point.unit)
        if (scene.key !== "traffic") assert.ok(point.y! > 0 && point.y! < 369)
      }
    }
  }
})

test("the highlighted bars are precisely the seven summands of byHour", () => {
  const scene = gallery.find(g => g.key === "traffic")!
  assert.equal(readings.traffic.length, 168)
  assert.equal(readings.totals.length, 24)
  for (const [hour, value] of readings.totals.entries()) {
    const rows = readings.traffic.filter(r => r.hour === hour)
    const point = sample(scene, value, hour, "en")
    assert.deepEqual(rows.map(r => r.day), [0, 1, 2, 3, 4, 5, 6])
    assert.deepEqual(point.days, rows.map(r => r.count))
    assert.equal(value.result, point.days!.reduce((sum, count) => sum + count))
  }
  assert.equal(readings.totals[8]!.result, 845)
  assert.deepEqual(readings.totals.reduce((a, b) => a.result > b.result ? a : b), { input: 18, result: 1637 })
})

test("a missing hour still has one summary row and its only column is nullable", async () => {
  const rows = await Effect.runPromise(byHour(24))
  type Row = typeof rows[number]
  const columns = { visits: true } satisfies Record<keyof Row, true>
  const expected: Row = { visits: null }
  assert.deepEqual(rows, [expected])
  assert.deepEqual(Object.keys(rows[0]!), Object.keys(columns))
})

test("the five-client slice follows the regression through all nine observations", () => {
  const { timings, delays, surface } = readings
  const scene = gallery.find(g => g.key === "model")!
  assert.equal(timings.length, 9)
  // Balanced client counts around five make kb * (clients - 5) orthogonal
  // to the other two columns. At five clients only the intercept and kb remain.
  const mean = timings.reduce((n, row) => n + row.ms, 0) / timings.length
  const slope = timings.reduce((n, row) => n + row.ms * (row.kb - 300), 0) /
    timings.reduce((n, row) => n + (row.kb - 300) ** 2, 0)
  for (const [i, value] of delays.entries()) {
    const predicted = mean + slope * (value.input - 300)
    const fit = surface[4]![i]!
    assert.equal(fit.clients, 5)
    assert.ok(Math.abs(fit.ms - predicted) < 1e-10)
    assert.equal(value.result, Math.round(predicted))
    assert.equal(sample(scene, value, i, "en").y, delayY(predicted) - 48)
  }
  assert.equal(scene.start.result, 162)
})

test("the past and forecast share one time scale, with a widening prediction interval", () => {
  const scene = gallery.find(g => g.key === "forecast")!
  const last = orders.at(-1)!
  const drift = (last - orders[0]!) / (orders.length - 1)
  let width = 0
  for (const [i, point] of readings.future.entries()) {
    assert.equal(point.horizon, i + 1)
    assert.ok(Math.abs(point.prediction - (last + (i + 1) * drift)) < 1e-10)
    const plotted = sample(scene, readings.predictions[i]!, i, "ru")
    assert.equal(plotted.x, dayX(orders.length + i))
    assert.equal(plotted.y, orderY(point.prediction))
    assert.ok(point.lower! < point.prediction && point.prediction < point.upper!)
    assert.ok(point.upper! - point.lower! > width)
    width = point.upper! - point.lower!
  }
  assert.deepEqual(result(scene.start), [109, 84, 134])
})

test("the sources display the row, error and service types used by the shop report", () => {
  type Row = Frame.Row<Parameters<typeof assessShop>[0]>
  type Plain = Frame<Row, never, never>
  type File = Frame<Row, SourceError | RecordError, FileSystem.FileSystem>
  type Contract<T> = [T, Plain] extends [Plain, T] ? "Frame<Row, never, never>"
    : [T, File] extends [File, T] ? "Frame<Row, SourceError | RecordError, FileSystem.FileSystem>" : never
  const rows = Frame.fromRows<Row>([])
  const contracts = {
    rows: inputs[0].frameType, csv: inputs[1].frameType, jsonl: inputs[2].frameType, parquet: inputs[3].frameType,
  } satisfies {
    rows: Contract<typeof rows>
    csv: Contract<ReturnType<typeof Source.csv<Row, never, string>>>
    jsonl: Contract<ReturnType<typeof Source.jsonl<Row, never, string>>>
    parquet: Contract<ReturnType<typeof Parquet.scan<Row>>>
  }
  for (const s of inputs) assert.equal(s.frameType, contracts[s.key])
})

test("the three decision illustrations preserve the risk, threshold and two scoring units", () => {
  for (const lang of languages) {
    const { daily, weekly, gains, diff, plan } = decisions(lang)
    assert.equal(plan.stock, 8)
    assert.equal((100 * plan.stockout).toFixed(1), "15.3")
    assert.equal(gains.length, diff.n)
    assert.equal(diff.estimate, gains.reduce((a, b) => a + b) / diff.n)
    assert.ok(diff.lower > 0 && diff.lower < 2 && 2 < diff.upper)
    assert.equal(daily.name, "holtWinters")
    assert.equal(weekly.name, "arima")
    assert.ok(daily.mae < weekly.mae && daily.weeklyMae > weekly.weeklyMae)
  }
})

test("response time probe follows the density and reports the upper tail", () => {
  const { thresholds, profiles, mean, stdDev } = latency
  assert.equal(thresholds.length, 41)
  for (const [i, t] of thresholds.entries()) {
    assert.equal(t.ms, 100 + i * 5)
    if (i) assert.ok(t.probability < thresholds[i - 1]!.probability)
    if (i % 2 === 0) assert.equal(+t.height.toFixed(2), profiles[0]![(t.ms - latency.from) / 2])
    assert.ok(Math.abs(t.probability + thresholds.at(-1 - i)!.probability - 1) < 1e-12)
  }
  const at = (ms: number) => thresholds.find(t => t.ms === ms)!.probability
  assert.equal(at(mean), 0.5)
  assert.equal((at(225) * 100).toFixed(2), "20.23")
  assert.ok(Math.abs(at(mean + stdDev) - 0.15865525393145707) < 1e-12)
})
