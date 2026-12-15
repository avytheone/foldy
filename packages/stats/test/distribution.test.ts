import { readFileSync } from "node:fs"
import { Distribution, type StatsError } from "@foldy/stats"
import { Effect, Exit, Random } from "effect"
import { expect, test } from "vitest"

type Case = {
  name: keyof typeof Distribution; options: object; x: number; density: number; mean: number;
  variance: number; cdf: number; sf: number; q: number; isf: number
}
const { distributions }: { distributions: Case[] } = JSON.parse(readFileSync(new URL("./reference.json", import.meta.url), "utf8"))
const run = Effect.runSync

test.each(distributions)("$name matches SciPy for both tails, mass or density, moments and inverses", item => {
  const make = Distribution[item.name] as (options: object) => Effect.Effect<Distribution, StatsError>
  const d = run(make(item.options))
  expect(d.name).toBe(item.name)
  expect(d.mean).toBeCloseTo(item.mean, 10)
  expect(d.variance).toBeCloseTo(item.variance, 10)
  expect(d.cdf(item.x)).toBeCloseTo(item.cdf, 12)
  expect(d.survival(item.x)).toBeCloseTo(item.sf, 12)
  expect(run(d.quantile(0.83))).toBeCloseTo(item.q, 9)
  expect(run(d.inverseSurvival(0.025))).toBeCloseTo(item.isf, 9)
  expect(d.cdf(-Infinity)).toBe(0)
  expect(d.survival(Infinity)).toBe(0)
  expect(d.cdf(Infinity)).toBe(1)
  expect(d.survival(-Infinity)).toBe(1)
  expect(d.cdf(NaN)).toBeNaN()
  expect(d.survival(NaN)).toBeNaN()
  if (d.kind === "continuous") {
    expect(d.pdf(item.x)).toBeCloseTo(item.density, 12)
    expect(d.logPdf(item.x)).toBeCloseTo(Math.log(item.density), 12)
    for (const p of [1e-6, 0.1, 0.5, 0.9, 0.99999]) {
      expect(d.cdf(run(d.quantile(p)))).toBeCloseTo(p, 11)
      expect(d.survival(run(d.inverseSurvival(p)))).toBeCloseTo(p, 11)
    }
  } else {
    expect(d.pmf(item.x)).toBeCloseTo(item.density, 12)
    expect(d.logPmf(item.x)).toBeCloseTo(Math.log(item.density), 12)
    expect(d.pmf(item.x + 0.5)).toBe(0)
    expect(d.cdf(item.x + 0.5)).toBe(d.cdf(item.x))
    expect(d.cdf(item.x - 1) + d.pmf(item.x)).toBeCloseTo(item.cdf, 12)
    for (const p of [0.001, 0.1, 0.5, 0.9, 0.999]) {
      const k = run(d.quantile(p))
      expect(d.cdf(k)).toBeGreaterThanOrEqual(p)
      expect(d.cdf(k - 1)).toBeLessThan(p)
    }
  }
})

test("inverts each exact binomial step and distinguishes probabilities just above it", () => {
  // Independent Pascal triangle. All these counts and probabilities fit in a double.
  let counts = [1]
  for (let trials = 1; trials <= 50; trials++) {
    counts = Array.from({ length: trials + 1 }, (_, i) => (counts[i - 1] ?? 0) + (counts[i] ?? 0))
    const law = run(Distribution.binomial({ trials, probability: 0.5 }))
    let cdf = 0
    for (let k = 0; k < trials; k++) {
      const mass = counts[k]! / 2 ** trials
      cdf += mass
      expect(law.pmf(k)).toBe(mass)
      expect(law.cdf(k)).toBe(cdf)
      expect(law.survival(k)).toBe(1 - cdf)
      expect(run(law.quantile(cdf))).toBe(k)
      expect(run(law.quantile(cdf + Number.EPSILON))).toBe(k + 1)
      expect(run(law.inverseSurvival(1 - cdf))).toBe(k)
      expect(run(law.inverseSurvival(1 - cdf - Number.EPSILON))).toBe(k + 1)
    }
  }
})

test("rounds both binomial tails independently with an asymmetric success probability", () => {
  const b = run(Distribution.bernoulli({ probability: 0.99 }))
  expect(run(b.quantile(1 - 0.99))).toBe(0)
  // Python fractions.Fraction on the actual binary64 inputs, rounded once.
  const law = run(Distribution.binomial({ trials: 100, probability: 0.1 }))
  expect(law.pmf(10)).toBe(0.13186534682448822)
  expect(law.cdf(10)).toBe(0.5831555122664918)
  expect(law.survival(10)).toBe(0.4168444877335083)
  const rare = run(Distribution.binomial({ trials: 20, probability: 1e-8 }))
  expect(rare.cdf(19)).toBe(1)
  expect(rare.survival(19)).toBe(1.0000000000000005e-160)
  const many = run(Distribution.binomial({ trials: 100_001, probability: 0.5 }))
  expect(run(many.quantile(0.5))).toBe(50_000)
})

test("direct upper tails preserve probabilities lost by subtraction", () => {
  const n = run(Distribution.normal())
  expect(n.cdf(10)).toBe(1)
  expect(n.survival(10) / 7.61985302416047e-24).toBeCloseTo(1, 12)
  expect(n.logPdf(50)).toBeCloseTo(-1250.9189385332047, 12)
  expect(run(n.inverseSurvival(1e-100))).toBeCloseTo(21.273453560965322, 11)
  const t = run(Distribution.studentT({ df: 1 }))
  expect(t.mean).toBeNull()
  expect(t.variance).toBeNull()
  expect(t.survival(1e12) * Math.PI * 1e12).toBeCloseTo(1, 12)
  const chi = run(Distribution.chiSquare({ df: 2 }))
  expect(run(chi.inverseSurvival(1e-100))).toBeCloseTo(-2 * Math.log(1e-100), 10)
})

test("small shapes and heavy tails agree with high-precision incomplete beta and gamma integrals", () => {
  // mpmath at 60 decimal digits. The first inverse is tiny despite p > 0.5.
  const b = run(Distribution.beta({ alpha: 0.001, beta: 3 }))
  expect(run(b.quantile(0.7)) / 2.798140791516943e-156).toBeCloseTo(1, 10)
  expect(run(b.inverseSurvival(0.3)) / 2.798140791516943e-156).toBeCloseTo(1, 10)
  const rare = run(Distribution.beta({ alpha: 1e-8, beta: 24 }))
  expect(rare.survival(0.02) / 5.9152046566168115e-9).toBeCloseTo(1, 10)
  const g = run(Distribution.gamma({ shape: 1e-8, rate: 1 }))
  expect(g.survival(1) / 2.1938393664027043e-9).toBeCloseTo(1, 10)
  const heavy = run(Distribution.studentT({ df: 0.5 }))
  expect(run(heavy.inverseSurvival(1e-80)) / 1.0284911563163622e159).toBeCloseTo(1, 10)
  const extreme = run(Distribution.studentT({ df: 0.001 }))
  expect(run(Effect.flip(extreme.quantile(0.001)))).toMatchObject({ reason: "NumericRange" })
})

test("rescaling preserves finite tails and log densities beyond the normal range of doubles", () => {
  // Independent incomplete beta and gamma integrals computed at 80 decimal digits.
  const right = run(Distribution.f({ df1: 2, df2: 0.5 }))
  expect(right.survival(1e308) / 7.071067811865475e-78).toBeCloseTo(1, 11)
  expect(right.logPdf(1e308)).toBeCloseTo(-888.2281287541075, 10)
  const left = run(Distribution.f({ df1: 1e-5, df2: 1e8 }))
  expect(left.cdf(1e-320)).toBeCloseTo(0.9962647130950075, 12)
  expect(left.logPdf(1e-320)).toBeCloseTo(724.6174259649338, 10)
  const gamma = run(Distribution.gamma({ shape: 0.1, rate: 1e-150 }))
  expect(gamma.cdf(1e-200) / 1.051137006111778e-35).toBeCloseTo(1, 11)
  expect(gamma.logPdf(1e-200)).toBeCloseTo(377.67382769228333, 10)
  const precise = run(Distribution.weibull({ shape: 1e8, scale: 1 }))
  expect(precise.variance! / 1.6449340238174553e-16).toBeCloseTo(1, 11)
  const unitVariance = run(Distribution.logNormal({ meanLog: -900, stdDevLog: 30 }))
  expect(unitVariance.variance).toBe(1)
  const uniform = run(Distribution.uniform({ min: -2e154, max: 1 }))
  expect(uniform.variance! / 1e308).toBeCloseTo(1 / 3, 12)
  expect(run(uniform.quantile(1))).toBe(1)
})

test("bounded and unbounded supports, endpoints, degenerate counts and singular densities", () => {
  const n = run(Distribution.normal())
  expect(run(n.quantile(0))).toBe(-Infinity)
  expect(run(n.quantile(1))).toBe(Infinity)
  expect(run(Distribution.beta({ alpha: 0.5, beta: 1 })).pdf(0)).toBe(Infinity)
  expect(run(Distribution.beta({ alpha: 1, beta: 4 })).pdf(0)).toBe(4)
  expect(run(Distribution.gamma({ shape: 1, rate: 2 })).pdf(0)).toBe(2)
  expect(run(Distribution.f({ df1: 2, df2: 12 })).pdf(0)).toBe(1)
  expect(run(Distribution.logNormal()).pdf(0)).toBe(0)
  for (const d of [
    run(Distribution.binomial({ trials: 0, probability: 0.4 })),
    run(Distribution.binomial({ trials: 6, probability: 0 })),
    run(Distribution.poisson({ rate: 0 })),
    run(Distribution.negativeBinomial({ successes: 2, probability: 1 })),
  ]) {
    expect([d.pmf(0), d.cdf(0), d.survival(0), run(d.quantile(1))]).toEqual([1, 1, 0, 0])
  }
  const all = run(Distribution.binomial({ trials: 7, probability: 1 }))
  expect([all.pmf(7), all.pmf(2), run(all.quantile(0))]).toEqual([1, 0, 7])
})

test("invalid parameters and queries use the typed error channel", () => {
  const n = run(Distribution.normal())
  const invalid: Effect.Effect<unknown, StatsError>[] = [
    Distribution.normal(null as never), Distribution.logNormal(1 as never), Distribution.uniform([] as never),
    Distribution.normal({ stdDev: 0 }), Distribution.gamma({ shape: 1, rate: -1 }),
    Distribution.beta({ alpha: NaN, beta: 1 }), Distribution.poisson({ rate: -1 }),
    Distribution.exponential({ rate: Infinity }), Distribution.binomial({ trials: 2.5, probability: 1 }),
    Distribution.bernoulli({ probability: 1.01 }), Distribution.uniform({ max: 0 }),
    Distribution.geometric({ probability: 0 }), Distribution.studentT({ df: -1 }),
    n.quantile(-0.2), n.inverseSurvival(NaN), n.sample(-1), n.sample(3.1),
  ]
  for (const effect of invalid) expect(run(Effect.flip(effect))).toMatchObject({ _tag: "StatsError", reason: "InvalidArgument" })
})

test("seeded draws replay, retain support and yield on large samples", async () => {
  const law = run(Distribution.poisson({ rate: 3 }))
  const draw = law.sample(512).pipe(Random.withSeed("side-b"))
  const first = await Effect.runPromise(draw)
  expect(first).toEqual(await Effect.runPromise(draw))
  expect(first[0]).toBe(run(law.draw.pipe(Random.withSeed("side-b"))))
  expect(first.every(k => Number.isInteger(k) && k >= 0)).toBe(true)
  expect(first.reduce((sum, k) => sum + k, 0) / first.length).toBeCloseTo(3, 0)
  expect(run(law.sample(0))).toEqual([])
  const controller = new AbortController()
  const pending = Effect.runPromiseExit(law.sample(0xffff_ffff), { signal: controller.signal })
  controller.abort()
  expect(Exit.isFailure(await pending)).toBe(true)
})
