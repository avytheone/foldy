# Оставить время следующему посетителю

По трём моделям 90-й процентиль близок к 11 минутам. Сравните оценки времени с долей подборки, которую успел услышать каждый посетитель.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/stats/examples/listening-time.ts
```

При копировании программы добавьте в тот же каталог следующие файлы.

- [playlists.ts](/foldy/ru/docs/examples/stats/playlists.md)

[stats/examples/listening-time.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/listening-time.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { sessions } from "./playlists.ts"

const staff = sessions.pipe(Frame.where($ => $.mix.eq("staff")))

export const timeReport = Frame.withMaterialized(staff, data => Effect.gen(function*() {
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

if (import.meta.main) {
  const report = await Effect.runPromise(timeReport.pipe(Effect.provide(Frame.local)))
  console.table(report.cases.map(({ family, aic, p90, longerThanTen }) => ({
    family, aic: aic.toFixed(2), p90: p90.toFixed(2), longerThanTen: longerThanTen.toFixed(3),
  })))
  console.log("Chance of hearing more than half of the mix", report.moreThanHalf.toFixed(3))
}
```

Правый хвост — часть распределения правее выбранной границы. Знаете тайм-аут? Оцените долю запросов, которые его превысят. Знаете допустимую долю опозданий? Подберите срок, в который уложится нужная доля. Такой срок называют квантилем.

[Спрос и распределения](/foldy/ru/docs/distributions.md)

## API в коде

[`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.eq`](/foldy/ru/docs/reference/frame/expr.eq.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Stats.fitDistribution`](/foldy/ru/docs/reference/stats/Stats.fitDistribution.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`law.survival`](/foldy/ru/docs/reference/stats/law.survival.md) · [`expr.div`](/foldy/ru/docs/reference/frame/expr.div.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
