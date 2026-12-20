// Terminal examples deliberately print tables and Effect values for people.
// Check the facts used in the text, independent of box drawing, colors, line
// wrapping and insignificant floating point differences. JSON fences in the
// guides and the API's structured results are checked separately, in full.
import { deepStrictEqual, ok } from "node:assert/strict"
import { stripVTControlCharacters } from "node:util"

const structured: Record<string, unknown> = {
  "quality/catalog": {
    before: {
      scope: "all", missingPolicy: "nullish", rows: 5,
      columns: {
        sku: { known: 4, missing: 1, missingRate: 0.2, distinctKnown: 4, duplicates: 0 },
        fee: { known: 4, missing: 1, missingRate: 0.2, distinctKnown: 3, duplicates: 1 },
      },
    },
    after: {
      scope: "all", missingPolicy: "nullish", rows: 5,
      columns: {
        sku: { known: 3, missing: 2, missingRate: 0.4, distinctKnown: 2, duplicates: 1 },
        fee: { known: 5, missing: 0, missingRate: 0, distinctKnown: 3, duplicates: 2 },
      },
    },
    impact: {
      _tag: "Difference", rateUnit: "fraction", rows: 0,
      columns: {
        sku: { known: -1, missing: 1, missingRate: 0.2, distinctKnown: -2, duplicates: 1 },
        fee: { known: 1, missing: -1, missingRate: -0.2, distinctKnown: 0, duplicates: 1 },
      },
    },
    report: {
      passed: false,
      checks: [
        { rule: "minRows", status: "pass", actual: 5, expected: 1 },
        { rule: "required", column: "sku", status: "fail", actual: 2, expected: 0 },
        { rule: "unique", column: "sku", status: "fail", actual: 1, expected: 0 },
      ],
      violations: [
        { rule: "required", column: "sku", status: "fail", actual: 2, expected: 0 },
        { rule: "unique", column: "sku", status: "fail", actual: 1, expected: 0 },
      ],
    },
    conflictIds: [1, 2], invalidAtIds: [3], decision: "QualityRejected",
  },
  "quality/profile": { rows: 4, known: 3, missing: 1, missingRate: 0.25, distinctKnown: 1, duplicates: 2, passed: false },
  "frame/filter-joins": { semi: [1, 1], anti: [2, null], unmatchedIds: [13, 14] },
  "frame/outer-reconciliation": [
    { sku: "R", listed: 2, counted: 1 }, { sku: "D", listed: 0, counted: null },
    { sku: null, listed: 7, counted: null }, { sku: "O", listed: null, counted: 4 },
    { sku: null, listed: null, counted: 8 },
  ],
  "quality/prices-at-sale": {
    sample: [
      { id: 1, cents: 1200, ageMs: 0 }, { id: 2, cents: 0, ageMs: 3600000 },
      { id: 3, cents: 1200, ageMs: 7200000 }, { id: 4, cents: null, ageMs: null },
      { id: 5, cents: null, ageMs: null },
    ],
    unpriced: 2, decision: "QualityRejected",
  },
  "frame/ordered-window": [
    { id: 1, position: 1, twoBack: null, next: 4, lastKnown: null, nextKnown: 4 },
    { id: 2, position: 2, twoBack: null, next: null, lastKnown: 4, nextKnown: 4 },
    { id: 3, position: 3, twoBack: null, next: null, lastKnown: 4, nextKnown: 0 },
    { id: 4, position: 4, twoBack: 4, next: 0, lastKnown: 4, nextKnown: 0 },
    { id: 5, position: 5, twoBack: null, next: null, lastKnown: 0, nextKnown: 0 },
    { id: 6, position: 6, twoBack: null, next: null, lastKnown: 0, nextKnown: null },
    { id: 7, position: 1, twoBack: null, next: null, lastKnown: null, nextKnown: null },
  ],
  "frame/preparation": [
    { sku: "RL-7", magnitude: 2, day: "2026-03-01", invalidAt: false },
    { sku: "RL-7", magnitude: 0, day: "2026-03-02", invalidAt: false },
    { sku: "ORB", magnitude: null, day: null, invalidAt: true },
  ],
}

const results: Record<string, string[]> = {
  "frame/shelf": ["0 Relay 1 1 Orbit 2"],
  "frame/restock": ["Relay, buy: 5, cost: 6000", "records: 9, cents: 11600"],
  "frame/concat": ["22 2 Orbit 2", "23 1 Dunes 1"],
  "frame/groups": ["Relay 3 4 0.5 0.333", "Orbit 1 2 1 1"],
  "frame/indexing": ["title: Mono, copies: 3", "missing-index-key"],
  "frame/join": ["Relay, copies: 1, cents: null", "duplicate-join-key"],
  "frame/delivery": ["kind: changed", "kind: removed", "kind: added", "title: Signals"],
  "frame/window": ["Relay, drop: null", "Relay, drop: 4"],
  "frame/optics": ["Relay 20 1 Mono 22", "Dunes null 6", "Relay 22 1"],
  "frame/quantile": ["observed: 20, interpolated: 17"],
  "frame/stream": ["seen: [ Orbit, Dunes ]", "streamError: SchemaError", "collectError: SchemaError"],
  "frame/layers": ["title: Orbit, units: 2", "reason: TillOffline"],
  "frame/live-stock": ["filtered: [ { title: Relay, copies: 1", "delivered: []"],
  "frame/pivot": ["title: Orbit, shop: 2, web: 0", "title: Relay, channel: web, copies: 2"],
  "frame/snapshot": ["units: 4 } ], reads: 2", "units: 2 } ], reads: 1"],
  "frame/executors": ["measured: [ { title: Relay", "countedRows: 2"],
  "frame/executor-errors": ["p90: 1400", "ExportDenied", "UnsupportedOperation"],
  "frame/catalog": ["known: 1", "album: Dunes, label: Unknown"],
  "frame/royalties": ["cents: 1004", "rational: []"],
  "io/bytes": ["title,copies Relay,1"],
  "io/convert": ["title,copies", "Relay, Live", "secondRun: TargetExists"],
  "io/jsonl-report": ["reason: schema, line: 3", "title: Relay, sold: 3"],
  "io/csv-report": ["0 Relay, Live 1 1 Orbit 2"],
  "io/parquet": ["file.parquet, frame.filter, frame.groupBy, frame.summarize, agg.count"],
  "polars/parquet-report": ["0 Relay 3 1 Orbit 2"],
  "polars/write-parquet": ["0 Orbit 2 1 Relay 3"],
  "stats/weekly-errors": ["key: 13, fitted: 10.153", "pressResidual: -13.337"],
  "stats/weekly-interval": ["lower: 0, upper: 0.5", "clusters: 12", "inconclusive"],
  "stats/offer-prices": ["measured: 6, missing: 1, mean: 21", "interval: [ 18, 25 ]"],
  "stats/pilot": ["n: 12, dropped: 1, mean: 2", "median: 2.5"],
  "stats/listening-time": ["logNormal 35.52 10.87 0.188", "0.711"],
  "stats/forecast": ["estimate: 0.3", "sales: 6.842", "sales: 11.34"],
  "stats/audience": ["n: 12, r: 0.869", "n: 13, r: 0.163"],
  "stats/holdout": ["n: 2, valid: 2", "rmse: 0.502"],
  "stats/what-if": ["25 20 6.042", "35 20 8.292", "35 22 6.792"],
  "stats/lead-times": ["median:7, p90:17, bins:[1,1,0,2]"],
  "stats/booth-hours": ["true 6 18", "false 10 20", "1.5 [ 0.79, 2.84 ]"],
  "stats/count-forecast": ["expected: 8.007", "stockFor90Percent: 12"],
  "stats/sales": ["early 25 20 6.042", "late 35 20 8.292"],
  "stats/source-parity": ["bulkShare: null", "mean: 0.333, lower: 0, upper: 1"],
  "stats/release-profile": ["listens: 0.707, orders: -0.707", "title: Relay, score: 1.551"],
  "stats/traffic": ["busierShift: { estimate: 2.659", "pValue: 0.338"],
  "stats/invitations": ["exactP: 0.103, oddsRatio: 12", "withInvitation: 0.75"],
  "stats/stock-risk": ["stockout: 0.153, stockFor90Percent: 9"],
  "stats/paired-sales": ["pairs: 12, dropped: 1, extraCopies: 2", "pAboveTwo: 0.5"],
  "stats/playlists": ["label: staff, n: 8, mean: 8.5", "minutes: 3", "minutes: 1.5"],
  "forecast/relay": ["85 1 3 0.8", "90 6 9 0.8", "91 7 6 0.8"],
  "forecast/next-week": ["90 6 9.55", "buy: 39, cents: 46800"],
  "forecast/backtest": ["0 arima 0.866 49 1.572", "49 0.816"],
  "forecast/components": ["85 1 5.666 0.051 -1.824 3.893", "9.55"],
  "forecast/changes": ["method: arima", "7 0.593 -0.241"],
  "forecast/week-11": ["n: 70", "from: 71, to: 77, expected: 33"],

  // Bilingual Markdown without a JSON fence. Match by guide and block number.
  "csv/2": ["Relay, Live 1"],
  "io/1": ["line: 3, reason: schema"],
  "destinations/1": ["title,copies Relay, Live,1"],
  "parquet/1": ["file.parquet, frame.filter"],
  "layers/1": ["title: Orbit, units: 2"],
  "reactivity/1": ["before: [ { title: Orbit", "after: [ { title: Relay"],
  "reactivity/2": ["before: [ { title: Relay", "after: []"],
  "adapters/1": ["1"],
  "order/1": ["Relay 5 6000 1 Orbit 4 5600"],
  "queries/1": ["album: Orbit, stock: 2"],
  "queries/2": ["kind: fromRows", "kind: filter"],
  "optics/1": ["20 { title: Relay, price: 18"],
  "optics/2": ["title: Mono, price: 22", "title: Orbit, price: 18"],
  "optics/3": ["mean: 20, lower: 19, upper: 21", "n: 8, clusters: 4"],
  "optics/4": ["Side B Relay 18", "Side B Relay 22"],
  "combine/1": ["0 Relay 5 null 1 Orbit 4 1400"],
  "arithmetic/1": ["[]"],
  "aggregation/1": ["Relay 3 4 0.5 0.333"],
  "aggregation/2": ["variance: 1, sd: 1, covariance: -1, r: -1"],
  "aggregation/3": ["20"],
  "window/1": ["Relay 3 1 null"],
  "reshape/1": ["Orbit 2 0 1 Relay 2 2"],
  "results/1": ["status: too-large, limit: 1"],
  "execution/1": ["kind: fromEffect", "Reading the till", "title: Orbit, copies: 2"],
  "execution/2": ["id: 2, units: 3", "totals: [ { units: 5"],
  "stats/1": ["12 1 2 2.5"],
  "stats/2": ["busy: true, mean: 2", "busy: false, mean: 2"],
  "stats/3": ["3 1 20 0.5"],
  "distributions/1": ["risk: 0.153, stock: 9"],
  "distributions/2": ["20.23%"],
  "distributions/3": ["rate: 8.417, risk: 0.465"],
  "distributions/4": ["tonight: 4, nextWeek: [ 7, 3, 7, 4, 5, 6, 5 ]"],
  "distributions/5": ["family: gamma, aic: 35.643", "longerThanTen: 0.192"],
  "groups-and-ranks/1": ["n: 24, dropped: 0, dfBetween: 2, dfWithin: 21"],
  "groups-and-ranks/2": ["[ 0.012, 0.098 ]"],
  "proportions/1": ["n: 13", "oddsRatio: 12"],
  "proportions/2": ["n: 8", "successes: 6, proportion: 0.75"],
  "correlation/1": ["method: spearman, coefficient: 0.856, n: 12"],
  "correlation/2": ["3 1 0.976"],
  "resampling/1": ["bins: [ 1, 1, 0, 2 ]"],
  "models/1": ["expectedSales: 6.042", "expectedSales: 8.292"],
  "regression/1": ["slope: { estimate: 0.3"],
  "regression/2": ["slot: early, visitors: 25, expectedSales: 6.842"],
  "generalized-models/1": ["estimate: 8.007", "interval: mean"],
  "generalized-models/2": ["[ 3, 9, 1.5 ]"],
  "generalized-models/3": ["invited: 0.75, others: 0.2, oddsRatio: 12"],
  "diagnostics/1": ["key: 13, fitted: 10.153", "pressResidual: -13.337"],
  "diagnostics/2": ["n: 12, dropped: 0, step: 1", "lag: 1, acf: -0.378"],
  "diagnostics/3": ["n: 500", "statistic: 0.045", "pValue: 0.261"],
  "forecast/1": ["time: 71, horizon: 1", "horizon: 7, prediction: 33", "stdError: null"],
  "forecast/2": ["days: 7, expected: 33"],
  "smoothing/1": ["method: ses, alpha: 0.5, level: 5.813", "method: holt"],
  "arima/1": ["7 1 5 0.95", "8 2 5 0.95"],
  "backtesting/1": ["daily: 0.929, weekly: 1.5, mase: null"],
  "stats-api/1": ["null"],
}

const checked = new Set<string>()
export function checkTranscript(key: string, stdout: string) {
  if (Object.hasOwn(structured, key)) {
    deepStrictEqual(JSON.parse(stdout), structured[key], key)
    checked.add(key)
    return
  }
  const expected = results[key]
  ok(expected?.length, "Missing output expectations for " + key)
  const text = stripVTControlCharacters(stdout)
    .replace(/[\u2500-\u257f"]+/g, " ").replace(/ \s*:/g, ":")
    .replace(/\d+\.\d+(?:e-?\d+)?/g, n => String(Number(Number(n).toFixed(3))))
    .replace(/\s+/g, " ").trim().replace(/ +,/g, ",")
  for (const fragment of expected) {
    ok(text.includes(fragment), key + " should print " + fragment + ", got " + text.slice(0, 400))
  }
  if (key === "stats/source-parity") {
    const { rows, csv, jsonl, parquet } = JSON.parse(stdout)
    for (const result of [csv, jsonl, parquet]) deepStrictEqual(result, rows, key)
  }
  checked.add(key)
}
export function transcriptCount() {
  deepStrictEqual([...checked].sort(), [...Object.keys(results), ...Object.keys(structured)].sort(), "Unused output expectations")
  return checked.size
}
