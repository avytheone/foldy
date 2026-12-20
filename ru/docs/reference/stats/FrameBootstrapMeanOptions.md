# FrameBootstrapMeanOptions

`@foldy/stats` · type

Выберите `value` и `clusterBy` выражениями фрейма или передайте методу оптики. Фильтрация и обработка пропусков происходят до формирования кластеров.

```ts
import type { FrameBootstrapMeanOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface FrameBootstrapMeanOptions<A extends object> extends Resampling, SampleOptions {
    readonly value: Selector<A, number>;
    readonly clusterBy: Selector<A, Category>;
}
```

```ts
sampling?: { readonly unit?: "cluster"; readonly order?: "first-appearance"; readonly count?: number; readonly replacement?: true; readonly weight?: "per-row"; }
resamples?: number
random?: { readonly algorithm?: "xorshift32-13-17-5"; readonly seed?: number; readonly integerSampling?: "reject-then-modulo"; }
interval?: { readonly method?: "percentile"; readonly confidence?: number; readonly quantile?: "linear"; }
missing?: "fail" | "drop"
maxRows?: number
```

- [`FrameBootstrapMeanOptions.value`](/foldy/ru/docs/reference/stats/FrameBootstrapMeanOptions/#member-value) — Выберите числовое выражение, для которого оценивается среднее.
- [`FrameBootstrapMeanOptions.clusterBy`](/foldy/ru/docs/reference/stats/FrameBootstrapMeanOptions/#member-clusterBy) — Выберите ключ единицы отбора. Для повторных измерений одного человека подойдёт его идентификатор.
- [`FrameBootstrapMeanOptions.sampling`](/foldy/ru/docs/reference/stats/FrameBootstrapMeanOptions/#member-sampling) — Выбираются целые кластеры с возвращением. Порядок задаётся первым появлением, вес получает каждая строка. Число извлечений по умолчанию равно числу кластеров. Оно и его произведение на размер крупнейшего кластера должны быть положительными безопасными целыми.
- [`FrameBootstrapMeanOptions.resamples`](/foldy/ru/docs/reference/stats/FrameBootstrapMeanOptions/#member-resamples) — Число повторных выборок от 1 до 4 294 967 295. По умолчанию `5000`.
- [`FrameBootstrapMeanOptions.random`](/foldy/ru/docs/reference/stats/FrameBootstrapMeanOptions/#member-random) — Ненулевое беззнаковое 32-битное начальное значение для локального генератора xorshift32. Для повторения сохраните порядок строк. По умолчанию `{"seed":1}`.
- [`FrameBootstrapMeanOptions.interval`](/foldy/ru/docs/reference/stats/FrameBootstrapMeanOptions/#member-interval) — Процентильный интервал с линейной интерполяцией. Уровень доверия строго между 0 и 1. По умолчанию `{"confidence":0.95}`.
- [`FrameBootstrapMeanOptions.missing`](/foldy/ru/docs/reference/stats/FrameBootstrapMeanOptions/#member-missing) — По умолчанию до проверки остальных полей исключаются строки с `null` или `undefined` в выбранных столбцах. В режиме `fail` пропуск даёт ошибку. В оставшихся строках `NaN` и бесконечность дают `InvalidObservation`. По умолчанию `"drop"`.
- [`FrameBootstrapMeanOptions.maxRows`](/foldy/ru/docs/reference/stats/FrameBootstrapMeanOptions/#member-maxRows) — Неотрицательное безопасное целое. Ограничивает число входных строк до удаления пропусков. Без параметра лимита нет. Превышение даёт `Frame.OutputLimitExceeded`.

### Типы из сигнатуры

```ts
interface Resampling {
    readonly sampling?: {
        readonly unit?: "cluster";
        readonly order?: "first-appearance";
        readonly count?: number;
        readonly replacement?: true;
        readonly weight?: "per-row";
    };
    readonly resamples?: number;
    readonly random?: {
        readonly algorithm?: "xorshift32-13-17-5";
        readonly seed?: number;
        readonly integerSampling?: "reject-then-modulo";
    };
    readonly interval?: {
        readonly method?: "percentile";
        readonly confidence?: number;
        readonly quantile?: "linear";
    };
}
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type FrameBootstrapMeanResult, type FrameBootstrapMeanOptions, type Category,
} from "@foldy/stats"

const data = Frame.fromRows<{ a: Category, x: number }>([
  { a: true, x: 1 }, { a: true, x: 3 }, { a: false, x: 5 },
])
const options: FrameBootstrapMeanOptions<Frame.Row<typeof data>> = {
  value: $ => $.x, clusterBy: $ => $.a,
  resamples: 100, random: { seed: 3 },
}
const read = data.pipe(
  Stats.bootstrapMean(options),
  Effect.provide(Frame.local),
)
const result: FrameBootstrapMeanResult = await Effect.runPromise(read)
console.log(JSON.stringify(result))
```

Результат

```json
{"mean":3,"lower":2,"upper":5,"n":3,"dropped":0,"clusters":2}
```

## Поведение

Число извлечений в одной повторной выборке задаёт положительный `sampling.count`. По умолчанию оно равно числу разных кластеров, отбор идёт с возвращением. Повторов `resamples` по умолчанию 5000, допустимо от 1 до 4 294 967 295. Уровень `interval.confidence` лежит строго между 0 и 1, по умолчанию 0,95. Границы интервала вычисляются линейной интерполяцией процентилей.

Кластеры нумеруются в порядке первого появления. Для воспроизведения границ сохраните порядок строк, параметры и `random.seed`. У локального генератора xorshift32 ненулевое беззнаковое 32-битное начальное значение, по умолчанию 1. От сервиса Random в Effect он не зависит.

## См. также

- [Гистограммы, бутстреп и PCA](/foldy/ru/docs/resampling.md)

[`Stats.bootstrapMean`](/foldy/ru/docs/reference/stats/Stats.bootstrapMean.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`Selector`](/foldy/ru/docs/reference/stats/Selector.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/bootstrap.ts#L35)
