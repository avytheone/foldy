# AdjustmentOptions

`@foldy/stats` · type

Choose a required `method`. Bonferroni and Holm control the probability of at least one false rejection. Benjamini–Hochberg targets the expected fraction among rejections under independence or suitable positive dependence. Benjamini–Yekutieli allows arbitrary dependence.

```ts
import type { AdjustmentOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface AdjustmentOptions {
    readonly method: "bonferroni" | "holm" | "benjamini-hochberg" | "benjamini-yekutieli";
}
```

- [`AdjustmentOptions.method`](/foldy/docs/reference/stats/AdjustmentOptions/#member-method) — Choose how to control errors across the family of hypotheses. Bonferroni and Holm control the chance of any false rejection. The two Benjamini methods target false discovery rate.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Stats, type AdjustmentOptions } from "@foldy/stats"

const adjust: AdjustmentOptions = { method: "holm" }
const read = Stats.adjustPValues([0.3, 0.01, 0.02], adjust)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[0.3,0.03,0.04]
```

## See also

- [Comparing playlists](/foldy/docs/groups-and-ranks.md)

[`Stats.adjustPValues`](/foldy/docs/reference/stats/Stats.adjustPValues.md) · [`TestResult`](/foldy/docs/reference/stats/TestResult.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/adjustment.ts#L6)
