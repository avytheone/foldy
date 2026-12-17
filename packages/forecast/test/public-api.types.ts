// pack:local also emits declarations for this file against the installed package.
import { Forecast, type SeriesInput } from "@foldy/forecast"
import type { ColumnSchemas } from "@foldy/frame/adapter"
import { Selection } from "@foldy/frame/selection"
import { Stats } from "@foldy/stats"
import { Schema } from "effect"

export const methods = Forecast
export const { series, fit, backtest, Mean, Naive } = Forecast
const Sale = Schema.Struct({ day: Schema.Number, copies: Schema.Int }).pipe(Selection.withOptics)
const time = Sale.optic("day")
const value = Sale.optic($ => $.copies)
export const daily = series({ requires: Sale.fields, time, value })
export const doubled = series({ requires: Sale.fields, time, value: $ => $.copies.mul(2) })
export const summary = Stats.describe(daily.value)
export class Average extends Mean("test/Average", { ...daily, version: 1 }) {}
export class Latest extends Naive("test/Latest", { ...doubled, version: 1 }) {}
export const share = <C extends ColumnSchemas>(options: SeriesInput<C>) => series(options)
