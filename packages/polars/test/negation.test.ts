import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Columns, Expr, Frame, Rows } from "@foldy/frame"
import { Polars } from "@foldy/polars"
import { Effect } from "effect"
import pl from "nodejs-polars"
import { expect, it } from "vitest"

type Reading = { id: string; route: string | null; day: string; minutes: number | null }
type Pair = Pick<Reading, "route" | "day">
const input: Reading[] = [
  { id: "a", route: "M2", day: "Mon", minutes: 9 }, { id: "b", route: "M2", day: "Tue", minutes: 10 },
  { id: "c", route: "T7", day: "Mon", minutes: null }, { id: "d", route: "T7", day: "Tue", minutes: 20 },
  { id: "e", route: null, day: "Tue", minutes: 21 },
]
const keys: Pair[] = [{ route: "M2", day: "Mon" }, { route: "M2", day: "Mon" }, { route: "T7", day: "Tue" }]
const ids = (rows: Frame<Reading>) => Frame.collect(rows.pipe(Columns.select($ => ({ id: $.id })))).pipe(Effect.map(rs => rs.map(r => r.id)))

function exclusions(data: Frame<Reading>, pairs: Frame<Pair>) {
  const blocked = pairs.pipe(Frame.distinct("route", "day"), Columns.derive(() => ({ blocked: Expr.literal(true) })))
  return Effect.all({
    outside: ids(data.pipe(Rows.where($ => $.minutes.gte(10).and($.minutes.lte(20)).eq(false)))),
    notListed: ids(data.pipe(Rows.where($ => $.route.isIn(["T7", "absent"]).eq(false)))),
    rest: ids(data.pipe(Rows.where($ => $.route.isIn(["T7", "absent"]).fillNull(false).eq(false)))),
    noMatch: ids(data.pipe(Frame.join(blocked, { on: ["route", "day"], how: "left", cardinality: "many-to-one" }), Rows.where($ => $.blocked.isNull()))),
  })
}

it("negates a closed interval, a nullable predicate, and membership in a composite key relation", async () => {
  const expected = { outside: ["a", "e"], notListed: ["a", "b"], rest: ["a", "b", "e"], noMatch: ["b", "c", "e"] }
  expect(await Effect.runPromise(exclusions(Frame.fromRows(input), Frame.fromRows(keys)).pipe(Effect.provide(Frame.local)))).toEqual(expected)
  const dir = await mkdtemp(join(tmpdir(), "foldy-exclusion-"))
  try {
    const dataPath = join(dir, "arrivals.parquet"), keysPath = join(dir, "blocked.parquet")
    pl.DataFrame(input).writeParquet(dataPath)
    pl.DataFrame(keys).writeParquet(keysPath)
    const data = Polars.scanParquet<Reading>(dataPath, { id: true, route: true, day: true, minutes: true })
    const blocked = Polars.scanParquet<Pair>(keysPath, { route: true, day: true })
    expect(await Effect.runPromise(exclusions(data, blocked).pipe(Effect.provide(Polars.layer)))).toEqual(expected)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
