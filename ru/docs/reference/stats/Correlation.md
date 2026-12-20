# Correlation

`@foldy/stats` · type

Поле `inference` указывает способ вычисления p-значения. Для Пирсона применён t-тест, для Спирмена — t-приближение, для Кендалла — нормальное приближение.

```ts
import type { Correlation } from "@foldy/stats"
```

## TypeScript

```ts
interface Correlation extends SampleSize {
    readonly method: CorrelationMethod;
    readonly coefficient: number;
    readonly alternative: Alternative;
    readonly pValue: number;
    readonly inference: "pearson-t" | "spearman-t-approximation" | "kendall-normal-approximation";
    readonly confidenceInterval: ConfidenceInterval | null;
}
```

```ts
n: number
dropped: number
```

- [`Correlation.n`](/foldy/ru/docs/reference/stats/Correlation/#member-n) — Число строк, вошедших в расчёт.
- [`Correlation.dropped`](/foldy/ru/docs/reference/stats/Correlation/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`Correlation.alternative`](/foldy/ru/docs/reference/stats/Correlation/#member-alternative) — Направление проверки. Заранее решите, какие отклонения будут свидетельствовать против нулевой гипотезы.
- [`Correlation.pValue`](/foldy/ru/docs/reference/stats/Correlation/#member-pValue) — Вероятность получить столь же или более экстремальный результат по правилу критерия при верной нулевой модели. Сопоставьте её с величиной эффекта и допущениями.
- [`Correlation.coefficient`](/foldy/ru/docs/reference/stats/Correlation/#member-coefficient) — Мера связи от −1 до 1. Знак показывает направление. При сильной нелинейной связи коэффициент может оказаться нулевым.
- [`Correlation.method`](/foldy/ru/docs/reference/stats/Correlation/#member-method) — Пирсон использует исходные значения, Спирмен — усреднённые ранги, τ-b Кендалла сравнивает пары с учётом совпадений.
- [`Correlation.inference`](/foldy/ru/docs/reference/stats/Correlation/#member-inference) — Способ расчёта p-значения. Для Спирмена применяется приближение распределением Стьюдента, для Кендалла — нормальным.
- [`Correlation.confidenceInterval`](/foldy/ru/docs/reference/stats/Correlation/#member-confidenceInterval) — Интервал по z-преобразованию Фишера для коэффициента Пирсона при четырёх и более полных парах. Для трёх пар и для ранговых методов равен `null`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type Correlation, type CorrelationOptions, type CorrelationMethod,
} from "@foldy/stats"

const data = Frame.fromRows([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }])
const method: CorrelationMethod = "spearman"
const settings: CorrelationOptions = { method }
const read = data.pipe(
  Stats.correlation({ x: $ => $.x, y: $ => $.y, ...settings }),
  Effect.provide(Frame.local),
)
const result: Correlation = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.coefficient]))
```

Результат

```json
["spearman",-1]
```

## Поведение

Интервал с преобразованием Фишера доступен только для Пирсона при числе полных пар больше трёх. Односторонний интервал простирается до −1 или 1. В остальных случаях `confidenceInterval` равен `null`.

## См. также

- [Прослушивания и продажи](/foldy/ru/docs/correlation.md)

[`Stats.correlation`](/foldy/ru/docs/reference/stats/Stats.correlation.md) · [`ConfidenceInterval`](/foldy/ru/docs/reference/stats/ConfidenceInterval.md) · [`CorrelationMethod`](/foldy/ru/docs/reference/stats/CorrelationMethod.md) · [`SampleSize`](/foldy/ru/docs/reference/stats/SampleSize.md) · [`Alternative`](/foldy/ru/docs/reference/stats/Alternative.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/correlation.ts#L20)
