import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { shelf } from "./shelf.ts"

const ranked = shelf.pipe(Frame.orderBy($ => [$.copies.asc(), $.title.asc()]))
const pick = Frame.indexBy("title")
const report = Effect.all({
  requests: ranked.pipe(pick.loc(["Mono", "Relay", "Mono"]), Frame.collect),
  middle: ranked.pipe(Frame.slice(1, 3), Frame.collect),
  extremes: ranked.pipe(Frame.takeAt([-1, 0]), Frame.collect),
  unknown: ranked.pipe(pick.loc(["Unreleased"]), Frame.collect, Effect.result),
})

console.log(JSON.stringify(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))), null, 2))
