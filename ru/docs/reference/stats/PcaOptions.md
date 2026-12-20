# PcaOptions

`@foldy/stats` · type

Задаёт выражения признаков, однозначный порядок обучения и имена компонент. Для постоянных столбцов поддерживается только отказ.

```ts
import type { PcaOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface PcaOptions<A extends object, C extends string, K extends string> {
    readonly columns: (fields: Frame.Fields<A>) => Readonly<Record<C, Frame.Expr<number>>>;
    readonly rowOrder: NonEmpty<OrderKey<A>>;
    readonly scale?: {
        readonly method: "z-score";
        readonly ddof: number;
    };
    readonly axes: NonEmpty<K>;
    readonly orient?: {
        readonly rule: "first-significant-loading";
        readonly tolerance: number;
    };
    readonly onConstant?: "reject";
    readonly maxRows?: number;
}
```

- [`PcaOptions.columns`](/foldy/ru/docs/reference/stats/PcaOptions/#member-columns) — Выберите именованные конечные числовые признаки для всех строк обучения.
- [`PcaOptions.rowOrder`](/foldy/ru/docs/reference/stats/PcaOptions/#member-rowOrder) — Непустой список ключей, однозначно задающий порядок обучающих строк.
- [`PcaOptions.scale`](/foldy/ru/docs/reference/stats/PcaOptions/#member-scale) — Центрирует и масштабирует каждый признак до разложения. По умолчанию `{"method":"z-score","ddof":1}`.
- [`PcaOptions.axes`](/foldy/ru/docs/reference/stats/PcaOptions/#member-axes) — Задайте разные имена компонентам в порядке убывания дисперсии.
- [`PcaOptions.orient`](/foldy/ru/docs/reference/stats/PcaOptions/#member-orient) — В порядке признаков выбирается первая нагрузка с модулем строго больше `tolerance`. Знак оси делает её положительной. Порог лежит в [0, 1). Если подходящей нагрузки нет, возникает `InvalidArgument`. По умолчанию `{"rule":"first-significant-loading","tolerance":1e-8}`.
- [`PcaOptions.onConstant`](/foldy/ru/docs/reference/stats/PcaOptions/#member-onConstant) — Постоянный признак нельзя стандартизировать. Единственная поддерживаемая политика отклоняет его. По умолчанию `"reject"`.
- [`PcaOptions.maxRows`](/foldy/ru/docs/reference/stats/PcaOptions/#member-maxRows) — Неотрицательное безопасное целое. Без лимита сбор может занять всю доступную память. Лишняя строка даёт `Frame.OutputLimitExceeded` без частичного результата.

### Типы из сигнатуры

```ts
type NonEmpty<T> = readonly [
    T,
    ...ReadonlyArray<T>
];
```

```ts
type OrderKey<A> = Extract<{
    [K in keyof A]-?: A[K] extends Ordered ? K : never;
}[keyof A], string>;
```

```ts
type Ordered = string | number | bigint | boolean;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type PcaOptions, type PcaFit, type PcaAxis } from "@foldy/stats"
import type { PcaInput } from "@foldy/stats/adapter"

const rows = Frame.fromRows([
  { id: 1, x: 1, y: 3 }, { id: 2, x: 2, y: 5 }, { id: 3, x: 3, y: 7 },
])
type Row = Frame.Row<typeof rows>
type Feature = "a" | "b"
const byName: PcaOptions<Row, Feature, "pc1"> = {
  columns: $ => ({ a: $.x, b: $.y }), rowOrder: ["id"], axes: ["pc1"],
}
const train = (options: PcaInput<Row, Feature, "pc1">) =>
  Stats.pca(rows, options).pipe(Effect.provide(Frame.local))
const fit: PcaFit<Row, Feature, "pc1"> = await Effect.runPromise(train(byName))
const axis: PcaAxis<Feature> = fit.axes.pc1
console.log(JSON.stringify(axis.eigenvalue.toFixed(2)))
```

Результат

```json
"2.00"
```

## Поведение

Непустой кортеж ключей `rowOrder` должен однозначно задавать каждую строку обучения. Повторы, пропуски ключей, неконечные или пропущенные признаки дают `InvalidObservation`. Автоматического исключения строк нет. Нужно хотя бы две строки и больше, чем `scale.ddof`. Постоянный признак даёт `ConstantSample`.

Укажите разные непустые имена `axes` в порядке убывания собственного значения. Осей должно быть не больше, чем признаков. Стандартизация по умолчанию использует `ddof: 1`. Знак оси выбирается так, чтобы первая нагрузка с модулем выше допуска была положительной. Допуск лежит в [0, 1), по умолчанию 1e-8.

## См. также

- [Гистограммы, бутстреп и PCA](/foldy/ru/docs/resampling.md)

[`Stats.pca`](/foldy/ru/docs/reference/stats/Stats.pca.md) · [`PcaInput`](/foldy/ru/docs/reference/stats/adapter/PcaInput.md) · [`Stats.Pca`](/foldy/ru/docs/reference/stats/Stats.Pca-model.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/pca.ts#L18)
