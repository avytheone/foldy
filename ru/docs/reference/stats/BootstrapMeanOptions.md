# BootstrapMeanOptions

`@foldy/stats` · type

Считывает из каждой строки массива конечное число и ключ кластера — строку или конечное число. Пропущенное или некорректное наблюдение прерывает расчёт.

```ts
import type { BootstrapMeanOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface BootstrapMeanOptions<Row extends object> extends Resampling {
    readonly value: (row: Row) => number;
    readonly clusterBy: (row: Row) => string | number;
}
```

```ts
sampling?: { readonly unit?: "cluster"; readonly order?: "first-appearance"; readonly count?: number; readonly replacement?: true; readonly weight?: "per-row"; }
resamples?: number
random?: { readonly algorithm?: "xorshift32-13-17-5"; readonly seed?: number; readonly integerSampling?: "reject-then-modulo"; }
interval?: { readonly method?: "percentile"; readonly confidence?: number; readonly quantile?: "linear"; }
```

- [`BootstrapMeanOptions.value`](/foldy/ru/docs/reference/stats/BootstrapMeanOptions/#member-value) — Возвращает конечное число для каждой строки.
- [`BootstrapMeanOptions.clusterBy`](/foldy/ru/docs/reference/stats/BootstrapMeanOptions/#member-clusterBy) — Строки с общим ключом попадают в выборку вместе. Для независимого отбора нужен свой ключ у каждой строки.
- [`BootstrapMeanOptions.sampling`](/foldy/ru/docs/reference/stats/BootstrapMeanOptions/#member-sampling) — Выбираются целые кластеры с возвращением. Порядок задаётся первым появлением, вес получает каждая строка. Число извлечений по умолчанию равно числу кластеров. Оно и его произведение на размер крупнейшего кластера должны быть положительными безопасными целыми.
- [`BootstrapMeanOptions.resamples`](/foldy/ru/docs/reference/stats/BootstrapMeanOptions/#member-resamples) — Число повторных выборок от 1 до 4 294 967 295. По умолчанию `5000`.
- [`BootstrapMeanOptions.random`](/foldy/ru/docs/reference/stats/BootstrapMeanOptions/#member-random) — Ненулевое беззнаковое 32-битное начальное значение для локального генератора xorshift32. Для повторения сохраните порядок строк. По умолчанию `{"seed":1}`.
- [`BootstrapMeanOptions.interval`](/foldy/ru/docs/reference/stats/BootstrapMeanOptions/#member-interval) — Процентильный интервал с линейной интерполяцией. Уровень доверия строго между 0 и 1. По умолчанию `{"confidence":0.95}`.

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
import { Stats, type BootstrapMeanOptions, type BootstrapMeanResult } from "@foldy/stats"

type Row = { a: number, x: number }
const rows: Row[] = [{ a: 1, x: 1 }, { a: 1, x: 3 }, { a: 2, x: 5 }]
const options: BootstrapMeanOptions<Row> = {
  value: row => row.x, clusterBy: row => row.a,
  resamples: 100, random: { seed: 3 },
}
const result: BootstrapMeanResult =
  await Effect.runPromise(Stats.bootstrapMean(rows, options))
console.log(JSON.stringify(result))
```

Результат

```json
{"mean":3,"lower":2,"upper":5}
```

## Поведение

Число извлечений в одной повторной выборке задаёт положительный `sampling.count`. По умолчанию оно равно числу разных кластеров, отбор идёт с возвращением. Повторов `resamples` по умолчанию 5000, допустимо от 1 до 4 294 967 295. Уровень `interval.confidence` лежит строго между 0 и 1, по умолчанию 0,95. Границы интервала вычисляются линейной интерполяцией процентилей.

Кластеры нумеруются в порядке первого появления. Для воспроизведения границ сохраните порядок строк, параметры и `random.seed`. У локального генератора xorshift32 ненулевое беззнаковое 32-битное начальное значение, по умолчанию 1. От сервиса Random в Effect он не зависит.

## См. также

- [Гистограммы, бутстреп и PCA](/foldy/ru/docs/resampling.md)

[`Stats.bootstrapMean`](/foldy/ru/docs/reference/stats/Stats.bootstrapMean.md) · [`FrameBootstrapMeanOptions`](/foldy/ru/docs/reference/stats/FrameBootstrapMeanOptions.md) · [`BootstrapMeanResult`](/foldy/ru/docs/reference/stats/BootstrapMeanResult.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/bootstrap.ts#L30)
