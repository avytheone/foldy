# `@foldy/stats`

Take a typed Foldy frame from the first summary to a decision. Compare groups, estimate uncertainty, fit distributions and train regression models. Use the same column expressions and field optics as the rest of your query.

[Statistical computations](https://avytheone.github.io/foldy/docs/statistical-computations/) · [Models](https://avytheone.github.io/foldy/docs/statistical-models/) · [Examples](https://avytheone.github.io/foldy/docs/examples/?pkg=stats&format=repo) · [API](https://avytheone.github.io/foldy/docs/reference/#stats) · [npm](https://www.npmjs.com/package/@foldy/stats) · [На русском](README.ru.md)

**Experimental public preview. Breaking changes are possible before 1.0.** [Release notes](https://github.com/avytheone/foldy/blob/v0.1.0/releases/0.1.0.md)

## Install

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0 @foldy/stats@0.1.0
```

Use the same version for all Foldy packages in a project.

Save the program below as `main.ts` in an ESM project and run `node main.ts` on Node.js 24 or `bun main.ts`.

## Would you give up a shelf?

A shelf sells two records per shift. A listening booth could take its place. During the trial the shelf stays and a temporary booth goes in a spare corner. Each week the shop randomly assigns the booth to one of two comparable shifts.

![Each dot is the difference in one pair. The average is 2. The 95% confidence interval from 0.59 to 3.41 crosses the threshold of 2.](docs/example.svg)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const shifts = Frame.fromRows([
  { booth: 2, plain: 3 }, { booth: 10, plain: 7 }, { booth: 9, plain: 5 },
  { booth: 9, plain: 9 }, { booth: 6, plain: 4 }, { booth: 13, plain: 8 },
  { booth: 8, plain: 7 }, { booth: 7, plain: 6 }, { booth: 13, plain: 9 },
  { booth: 7, plain: 4 }, { booth: 8, plain: 10 }, { booth: 9, plain: 5 },
  { booth: 4, plain: null },
])

const test = shifts.pipe(
  Stats.pairedTTest({ x: $ => $.booth, y: $ => $.plain, maxRows: 13 }),
  Effect.provide(Frame.local),
)
const { n, dropped, estimate, confidenceInterval } = await Effect.runPromise(test)
const { lower, upper } = confidenceInterval
const bounds = [lower, upper].map(x => x === null ? null : Number(x.toFixed(2)))
console.log(JSON.stringify({ n, dropped, estimate, bounds }))
```

```json
{"n":12,"dropped":1,"estimate":2,"bounds":[0.59,3.41]}
```

[`Stats.pairedTTest`](https://avytheone.github.io/foldy/docs/reference/stats/Stats.pairedTTest/) uses **booth minus plain** and drops the unpaired shift. `maxRows` applies before this step, so the limit must allow all 13 rows.

Across 12 pairs the estimated gain is two sales. The approximate 95% confidence interval for the mean gain excludes zero and includes the two sales we need to replace. The evidence still leaves the decision open. [Try a different threshold](https://avytheone.github.io/foldy/docs/mean-tests/).

## Choose the next question

| Question | Starting point |
| --- | --- |
| What did the sample leave out? | [Describe a column and count missing values](https://avytheone.github.io/foldy/docs/describe-sample/) |
| How often will demand exceed stock? | [Compute a tail probability](https://avytheone.github.io/foldy/docs/examples/stats/stock-risk/) |
| What if days in a week are related? | [Resample whole weeks](https://avytheone.github.io/foldy/docs/examples/stats/weekly-interval/) |
| How do I serve predictions? | [Train and restore a versioned model](https://avytheone.github.io/foldy/docs/fit-and-save/) · [Use Effect Atom](https://avytheone.github.io/foldy/docs/reactivity/) |

Use [`Stats.ols`](https://avytheone.github.io/foldy/docs/reference/stats/Stats.ols/) for a linear fit and [`Stats.Ols`](https://avytheone.github.io/foldy/docs/reference/stats/Stats.Ols-model/) to define an application model with training-only columns. For a fit, filter early and set `maxRows`. Foldy holds the selected observations in memory.

## Run from source

[Clone the repository](https://avytheone.github.io/foldy/docs/start/) and run `bun install --frozen-lockfile` at its root.

The first program below tests the gain against zero and two. The second saves a fitted model and restores it.

```sh
bun packages/stats/examples/paired-sales.ts
bun packages/stats/examples/sales.ts
```

[Foldy](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
