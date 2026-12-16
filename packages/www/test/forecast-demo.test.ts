import assert from "node:assert/strict"
import test from "node:test"
import { chart, first, methods, start } from "../src/demos/forecast-chart.ts"
import { calendars, errors, models, parts, ranking, weeks, weights } from "../src/demos/forecast-data.ts"

test("the shop can replay nine methods at every Sunday without revealing sales in the final week", () => {
  const data = { weeks, models }
  assert.deepEqual(models.map(m => m.name), Object.keys(methods))
  for (const [index, model] of models.entries()) {
    assert.equal(model.paths.length, weeks.length - first + 2)
    for (const [i, path] of model.paths.entries()) {
      const week = first + i
      const shown = chart(data, index, week, true, "en")
      const blind = chart(data, index, week, false, "ru")
      assert.equal(shown.past.points.length, 14)
      assert.equal(shown.future.points.length, 7)
      assert.equal(shown.observed.points.length, week === 13 ? 0 : 7)
      assert.equal(shown.visible, week !== 13)
      assert.equal(blind.observed.path, "")
      assert.equal(blind.sales, "—")
      assert.equal(blind.mae, "—")
      assert.ok(blind.days.every(day => day[2] === "—" && day[3] === "—"))
      assert.deepEqual(shown.future, blind.future)
      assert.equal(shown.prediction.replace(".", ","), blind.prediction)
      assert.equal(path.daily.reduce((sum, v) => sum + v, 0).toFixed(2), shown.prediction)
      assert.ok(path.daily.every(x => x >= 0 && x <= 12))
      assert.ok(path.lower <= path.prediction && path.prediction <= path.upper)
      if (week === 13) continue
      const observed = weeks[week - 1]!
      assert.equal(shown.sales, String(observed.reduce((a, b) => a + b)))
      assert.equal(shown.mae, (observed.reduce((sum, x, j) => sum + Math.abs(x - path.daily[j]!), 0) / 7).toFixed(2))
    }
  }
  const sunday = chart(data, models.findIndex(m => m.name === "seasonalNaive"), start, true, "ru")
  assert.equal(sunday.prediction, "33,00")
  assert.deepEqual(sunday.days[5], ["Сб", "8,00", "10", "2,00"])
  assert.equal(sunday.mae, "0,86")
})

test("the weight control follows the daily level through the Saturday peak and Sunday drop", () => {
  const sales = weeks[9]!
  assert.equal(weights.length, 21)
  for (const [i, { alpha, levels }] of weights.entries()) {
    assert.equal(alpha, i / 20)
    let level = sales[0]!
    for (const [j, count] of sales.entries()) {
      level += alpha * (count - level)
      assert.ok(Math.abs(levels[j]! - level) < 1e-12)
    }
  }
  assert.deepEqual(weights[0]!.levels, Array(7).fill(2))
  assert.deepEqual(weights[10]!.levels, [2, 3, 3, 3.5, 5.25, 6.625, 5.8125])
  assert.deepEqual(weights[20]!.levels, sales)
})

test("the coverage calendar uses the scored intervals and keeps the holdout week out", () => {
  for (const { name, days, hits } of calendars) {
    assert.equal(days.length, 49)
    assert.equal(hits / days.length, ranking.find(m => m.name === name)!.coverage)
    days.forEach(({ actual, time, lower, upper, position }, i) => {
      assert.equal(time, 29 + i)
      assert.equal(actual, weeks.flat()[time - 1])
      assert.equal(position, actual > upper ? "above" : actual < lower ? "below" : "inside")
    })
    const saturdays = days.filter((_, i) => i % 7 === 5)
    if (name === "arima") assert.ok(saturdays.every(d => d.position === "above"))
    else assert.equal(saturdays.filter(d => d.position === "inside").length, 3)
  }
})

test("all four lessons use the same cutoffs, daily components and order totals", () => {
  const seasonal = models.find(m => m.name === "holtWinters")!
  const changes = models.find(m => m.name === "arima")!
  assert.equal(changes.paths.at(-1)!.prediction.toFixed(2), "39.05")
  assert.equal(changes.paths.at(-2)!.prediction.toFixed(2), "35.80")
  assert.equal(seasonal.paths.at(-1)!.prediction.toFixed(2), "40.30")
  assert.equal(seasonal.paths.at(-2)!.prediction.toFixed(2), "37.81")
  for (const [i, row] of parts.entries()) {
    assert.equal(row.level + row.trend + row.weekday, row.prediction)
    assert.equal(row.prediction, seasonal.paths.at(-1)!.daily[i])
    assert.equal(row.time, 85 + i)
  }
  assert.equal(errors.changes[6]!.acf.toFixed(2), "0.59")
  assert.equal(errors.seasonal[6]!.acf.toFixed(2), "-0.24")
  const ordered = ranking.toSorted((a, b) => a.weeklyMae - b.weeklyMae)
  assert.equal(ordered[0]!.name, "arima")
  assert.equal(ordered[0]!.weeklyMae.toFixed(2), "0.87")
  const bestDay = ranking.toSorted((a, b) => a.mae - b.mae)[0]!
  assert.equal(bestDay.name, "holtWinters")
  assert.equal(bestDay.mae.toFixed(2), "0.65")
  for (const row of ordered) {
    const paths = models.find(m => m.name === row.name)!.paths
    const totalErrors = paths.slice(0, 7).map((path, i) => Math.abs(weeks[first + i - 1]!.reduce((s, v) => s + v) - path.prediction))
    assert.ok(Math.abs(totalErrors.reduce((x, y) => x + y) / 7 - row.weeklyMae) < 1e-10)
    assert.equal(row.n, 49)
  }
})
