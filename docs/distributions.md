# Demand and distributions

A **distribution** describes which values a quantity can take and how likely they are. It helps when you need to size a queue or set a limit. Start with past counts over equal periods and ask how often demand might exceed capacity.

**A probability distribution**. Across ten one-minute windows, 0, 0, 1, 1, 1, 1, 2, 2, 3 and 5 jobs arrived. How often did the worker fall behind?

- 2 jobs/min → 2 out of 10. The last two minutes exceeded capacity. A model can estimate the chance of this happening again.
- 4 jobs/min → 1 out of 10. Only the burst of five exceeded the limit. Ten minutes of data tell us little about very rare bursts.

Side B expects six orders per shift. The distributor can send eight copies. How often would the shop have to turn someone away?

## Find the risk of a shortfall

Start with a Poisson model. It describes counts over a fixed interval under a constant rate and independent arrivals. Suppose each order is for one copy. At eight orders the eighth customer still gets a record. The risk starts at nine.

[Open the interactive example](/foldy/docs/distributions/#demo-distributions)

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const plan = Effect.gen(function*() {
  const demand = yield* Distribution.poisson({ rate: 6 })
  const risk = demand.survival(8)
  const stock = yield* demand.quantile(0.9)
  return { risk, stock }
})
console.log(await Effect.runPromise(plan))
```

At eight copies the risk is about **15.28%**. To cover at least 90% of shifts, order **nine**. `quantile(0.9)` finds the smallest stock that meets the goal. The difference between eight and nine is exactly the probability of nine orders, `pmf(9)`.

## Read the two tails

The **right tail** is the part beyond a threshold. If the threshold is fixed, ask what fraction goes over it. If you have an error budget instead, ask what threshold would contain the desired fraction. That second answer is a **quantile**.

**Tail probability and quantile**. Five requests took 20, 30, 40, 50 and 200 ms. Which side of the timeout decision do you know?

- Limit of 50 ms → 20%. One of the five took longer. We fixed the time and counted the misses.
- Cover 80% → 50 ms. The fourth completion covers four out of five. Here we pick the first observed time that reaches the target.

| Question | Query |
| --- | --- |
| Exactly eight orders? | `pmf(8)` |
| Eight or fewer? | `cdf(8)` |
| More than eight? | `survival(8)` |
| At least eight? | `survival(7)` for integer counts |
| Smallest stock with at most 10% risk? | `yield* demand.inverseSurvival(0.1)` |

Use `survival` directly for rare events. Subtracting a rounded CDF from one can erase a small probability. For a **continuous** measurement such as listening time, `pdf(x)` is density per unit. To get the probability of an interval, subtract the CDF at its two ends. A density can be greater than one.

A count quantile stays on the lower step at an exact boundary. Suppose four visitors each buy one copy independently with probability 0.5. With `Distribution.binomial({ trials: 4, probability: 0.5 })`, two copies cover 11 of the 16 equally likely outcomes. At `11 / 16` the quantile is **two**. At 0.69 it is **three**.

## Response time

A **normal distribution** is a symmetric, bell-shaped model. Values close to the mean are common, and the two tails thin out equally. The **standard deviation** sets the width of the bell. If delays stretch much farther to the right than to the left, check the shape against a histogram before trusting this model.

**Normal distribution**. Assume response times follow a bell curve centered at 100 ms. How unusual is 130 ms?

- Spread of 5 ms → 6 standard deviations. On a narrow bell this is extremely far from the center. Check the reading and the model.
- Spread of 30 ms → 1 standard deviation. On a wider bell the same reading is quite common. About one in six would take even longer.

What fraction of requests take longer than 225 ms? The homepage uses a normal distribution with mean 200 ms and standard deviation 30 ms. The shading on the front curve marks the upper tail. The calculation includes times beyond the right edge of the chart.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const risk = Effect.gen(function*() {
  const latency = yield* Distribution.normal({ mean: 200, stdDev: 30 })
  return latency.survival(225)
})
console.log((100 * await Effect.runPromise(risk)).toFixed(2) + "%")
```

The answer is **20.23%**. Move the threshold to 200 ms and the probability rises to **50%** by symmetry. This is an illustration. For measured latencies, check the shape of the upper tail against the observations with `Stats.empirical`.

## Check the assumption against the shop

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const copies = [2, 10, 9, 9, 6, 13, 8, 7, 13, 7, 8, 9]
const shifts = Frame.fromRows(copies.map(sales => ({ sales })))
const report = Effect.gen(function*() {
  const fit = yield* Stats.fitDistribution(shifts, {
    family: "poisson", value: $ => $.sales,
  })
  return { rate: fit.parameters.rate, risk: fit.distribution.survival(8) }
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

The fitted rate is **8.42** and eight copies would fall short around **46.5%** of the time under this model. We assumed enough stock to observe every order in the twelve ordinary shifts. Launch night sold all four available copies. Demand that night could have been much higher.

`Stats.fitDistribution` estimates parameters by maximum likelihood. For a normal model it uses the standard deviation with divisor `n`. `Stats.describe` uses `n - 1` by default. For positive, right-skewed times, try `logNormal`. For independent waiting times at a constant event rate, try `exponential`. The [reference](/foldy/docs/stats-api.md) lists all 15 laws and eight fitting families.

Even a well-estimated common rate ignores foot traffic. [Let the rate depend on visitors](/foldy/docs/generalized-models.md) before placing the order.

## Simulate a shift

A **simulation** runs a rule many times with random inputs. Give it a model of arrivals, count how often the queue overflows, and compare different limits. The result is only as realistic as the assumptions about arrivals.

**Simulation**. A simulator sent 1, 4, 3, 5 and 2 jobs in five separate trials. The queue starts empty each time.

- 3 slots → 2 overflows. The trials with four and five jobs exceed the limit. The other three fit.
- 4 slots → 1 overflow. Only the batch of five is too large. Repeat many more times to estimate risk under this rule.

```ts
import { Effect, Random } from "effect"
import { Distribution } from "@foldy/stats"

const simulate = Effect.gen(function*() {
  const demand = yield* Distribution.poisson({ rate: 6 })
  return { tonight: yield* demand.draw, nextWeek: yield* demand.sample(7) }
})
console.log(await Effect.runPromise(simulate.pipe(Random.withSeed("side-b"))))
```

`Random.withSeed` scopes the random sequence to this Effect. Run [stock-risk.ts](/foldy/docs/examples/stats/stock-risk.md) to compare the analytic risk with 2,000 simulated shifts. It builds a frame from the draws and fits `Stats.empirical`. That step distribution gives every observed row equal weight, including repeats. Its median is an observed value, while `Stats.describe` interpolates between the middle two values for an even sample.

Simulation checks the calculation under a chosen model. It cannot tell you whether customers arrive independently.

## How long will a listener stay?

A ten-minute slot could leave the next visitor waiting. Take the eight sessions from the staff mix in the [playlist trial](/foldy/docs/groups-and-ranks.md). Fit three models to the same times. For each one, ask for the 90th percentile and the chance of needing more than ten minutes.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const minutes = [8, 7, 9, 7, 12, 9, 10, 6]
const staff = Frame.fromRows(minutes.map(minutes => ({ minutes })))

const timeReport = Frame.withMaterialized(staff, data => Effect.gen(function*() {
  const cases = yield* Effect.forEach(["gamma", "weibull", "logNormal"] as const, family => Effect.gen(function*() {
    const fit = yield* Stats.fitDistribution(data, { family, value: $ => $.minutes })
    return {
      family, aic: fit.aic, p90: yield* fit.distribution.quantile(0.9),
      longerThanTen: fit.distribution.survival(10),
    }
  }))

  // The mix runs for 15 minutes. Here every listener stopped before the end.
  const share = yield* Stats.fitDistribution(data, {
    family: "beta", value: $ => $.minutes.div(15),
  })
  return { cases, moreThanHalf: share.distribution.survival(0.5) }
}))

console.log(await Effect.runPromise(timeReport.pipe(Effect.provide(Frame.local))))
```

**AIC** helps compare models on the same observations. It rewards a close fit and charges a penalty for each extra parameter. A lower value is preferable. A small difference leaves the choice open.

| Family | AIC | 90th percentile | Over 10 min |
| --- | ---: | ---: | ---: |
| Gamma | 35.64 | 10.84 min | 19.2% |
| Weibull | 36.64 | 10.93 min | 22.8% |
| Log-normal | 35.52 | 10.87 min | 18.8% |

All three suggest a slot of about **11 minutes** to cover 90% of visits under the fitted model. The exact risk differs. The AICs are close and eight sessions give little information about the tail. These models allow times beyond the end of the mix. If the player always stops at 15 minutes, check how the limit affects your observations.

The last calculation asks about a **continuous fraction**. The beta model gives about **71%** for hearing more than half of the 15-minute mix. It requires fractions strictly between 0 and 1. If people skip the track or finish it, report those groups separately. Do not silently move them inside the interval. For six purchases out of eight invitations, keep the trial counts and use a [binomial model](/foldy/docs/proportions.md).

[Run the comparison](/foldy/docs/examples/stats/listening-time.md). AIC compares likelihoods for the same response, observations and units. Do not compare the beta likelihood for a fraction directly to a likelihood for minutes.

## Numerical notes

The continuous and count laws use Float64. The implementation uses series and continued fractions for the [incomplete gamma](https://dlmf.nist.gov/8.9) and [incomplete beta](https://dlmf.nist.gov/8.17) functions. Extreme tails can still underflow. Use `logPdf` or `logPmf` when adding log likelihoods. An inverse at probability zero or one can return an infinite support endpoint.

For [maximum likelihood fits](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.rv_continuous.fit.html), the location of gamma and Weibull is fixed at zero. Beta has fixed support [0, 1]. Foldy solves the gamma and beta score equations using the [digamma recurrence](https://dlmf.nist.gov/5.5) and a [large-argument expansion](https://dlmf.nist.gov/5.11). A bracketed Newton iteration solves the Weibull shape equation. If the optimum lies outside the supported shape range, the fit fails with `NumericRange`.

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## API in this code

[`Distribution.poisson`](/foldy/docs/reference/stats/Distribution.poisson.md) · [`law.survival`](/foldy/docs/reference/stats/law.survival.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`Distribution.normal`](/foldy/docs/reference/stats/Distribution.normal.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`law.draw`](/foldy/docs/reference/stats/law.draw.md) · [`law.sample`](/foldy/docs/reference/stats/law.sample.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`expr.div`](/foldy/docs/reference/frame/expr.div.md)
