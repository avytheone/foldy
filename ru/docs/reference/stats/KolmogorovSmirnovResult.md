# KolmogorovSmirnovResult

`@foldy/stats` · type

В `location` находится наблюдение с максимальным расхождением. Плюс означает, что эмпирическая функция выше эталона в этой точке, минус — ниже непосредственно перед скачком. Флаг `ties` указывает на повторы.

```ts
import type { KolmogorovSmirnovResult } from "@foldy/stats"
```

## TypeScript

```ts
interface KolmogorovSmirnovResult extends TestResult {
    readonly method: "asymptotic";
    readonly location: number;
    readonly sign: 1 | -1;
    readonly ties: boolean;
}
```

```ts
statistic: number
pValue: number
n: number
dropped: number
```

- [`KolmogorovSmirnovResult.n`](/foldy/ru/docs/reference/stats/KolmogorovSmirnovResult/#member-n) — Число строк, вошедших в расчёт.
- [`KolmogorovSmirnovResult.dropped`](/foldy/ru/docs/reference/stats/KolmogorovSmirnovResult/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`KolmogorovSmirnovResult.pValue`](/foldy/ru/docs/reference/stats/KolmogorovSmirnovResult/#member-pValue) — Вероятность получить столь же или более экстремальный результат по правилу критерия при верной нулевой модели. Сопоставьте её с величиной эффекта и допущениями.
- [`KolmogorovSmirnovResult.method`](/foldy/ru/docs/reference/stats/KolmogorovSmirnovResult/#member-method) — Используется предельное двустороннее распределение Колмогорова. Параметры сравниваемого распределения оценивайте по независимым данным.
- [`KolmogorovSmirnovResult.statistic`](/foldy/ru/docs/reference/stats/KolmogorovSmirnovResult/#member-statistic) — Наибольший модуль разности эмпирической и заданной функций распределения.
- [`KolmogorovSmirnovResult.location`](/foldy/ru/docs/reference/stats/KolmogorovSmirnovResult/#member-location) — Значение x, у скачка которого найден максимум. При отрицательном знаке берите долю наблюдений строго меньше x, при положительном — долю наблюдений не больше x.
- [`KolmogorovSmirnovResult.sign`](/foldy/ru/docs/reference/stats/KolmogorovSmirnovResult/#member-sign) — `1`, если в точке максимального расхождения выше эмпирическая функция распределения. `−1`, если перед скачком выше теоретическая.
- [`KolmogorovSmirnovResult.ties`](/foldy/ru/docs/reference/stats/KolmogorovSmirnovResult/#member-ties) — Признак совпадения наблюдений. Проверьте округление или дискретность данных перед применением непрерывной нулевой модели.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Distribution, Stats, type KolmogorovSmirnovOptions, type KolmogorovSmirnovResult,
} from "@foldy/stats"

const data = Frame.fromRows([{ x: -1 }, { x: 0 }, { x: 1 }])
const read = Effect.gen(function* () {
  const law: KolmogorovSmirnovOptions = { distribution: yield* Distribution.normal() }
  return yield* Stats.kolmogorovSmirnov(data, { value: $ => $.x, ...law })
})
const result: KolmogorovSmirnovResult =
  await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify([result.method, result.ties]))
```

Результат

```json
["asymptotic",false]
```

## См. также

- [Какая неделя изменила прогноз?](/foldy/ru/docs/diagnostics.md)

[`Stats.kolmogorovSmirnov`](/foldy/ru/docs/reference/stats/Stats.kolmogorovSmirnov.md) · [`TestResult`](/foldy/ru/docs/reference/stats/TestResult.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/diagnostics.ts#L14)
