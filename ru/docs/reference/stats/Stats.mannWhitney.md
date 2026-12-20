# Stats.mannWhitney

`@foldy/stats` · function

Сравнивает независимые выборки по рангам `value` в объединённом наборе. В логическом поле `group` нужны и true, и false.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.mannWhitney(data, options)
data.pipe(Stats.mannWhitney(options))
```

Результат `Analysis<MannWhitneyResult, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type MannWhitneyResult, type RankTestOptions, type RankMethod,
} from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const method: RankMethod = "auto"
const settings: RankTestOptions = { method }
const read = data.pipe(
  Stats.mannWhitney({ value: $ => $.x, group: $ => $.flag, ...settings }),
  Effect.provide(Frame.local),
)
const result: MannWhitneyResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.superiority]))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type MannWhitneyResult, type RankTestOptions, type RankMethod,
} from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const method: RankMethod = "auto"
const settings: RankTestOptions = { method }
const read = Stats.mannWhitney(data, { value: $ => $.x, group: $ => $.flag, ...settings }).pipe(
  Effect.provide(Frame.local),
)
const result: MannWhitneyResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.superiority]))
```

### Результат обоих вариантов

```json
["exact",1]
```

## Поведение

Альтернатива `"greater"` предполагает более высокие значения в группе true. Влияют и различия формы или разброса. Для интерпретации как сдвига нужны сопоставимые формы распределений. При нулевой дисперсии рангов асимптотическая проверка невозможна.

Режим `"auto"` выбирает точный перебор до 40 полных строк для Манна — Уитни и до 50 ненулевых разностей для Уилкоксона включительно. Дальше применяется нормальное приближение с поправкой на совпадения. Принудительный `"exact"` сверх лимита даёт `InvalidArgument`.

Параметр `continuity` влияет только на нормальное приближение. По умолчанию он включён для Манна — Уитни и выключен для Уилкоксона. При точной двусторонней проверке меньший хвост с включённой границей удваивают и ограничивают результат единицей.

При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: "drop"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `"fail"`. Подробности в `SampleOptions` и `Analysis`.

## TypeScript

Перегрузка 1

```ts
<A extends object>(options: Options<A, { readonly value: "number"; readonly group: "boolean"; }, RankTestOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<MannWhitneyResult, E, R>
```

Перегрузка 2

```ts
<const F extends FieldRoles<{ readonly value: "number"; readonly group: "boolean"; }>>(options: FieldOptions<{ readonly value: "number"; readonly group: "boolean"; }, RankTestOptions, F>): <E, R>(input: Frame<FieldRow<F["group" | "value"]>, E, R>) => Analysis<MannWhitneyResult, E, R>
```

Перегрузка 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly value: "number"; readonly group: "boolean"; }, RankTestOptions>): Analysis<MannWhitneyResult, E, R>
```

У общего типа есть неприменимая форма `field: never`. Передавайте настройки.

### Типы из сигнатуры

```ts
type Options<A extends object, S extends Kinds, O> = Selectors<A, S> & SampleOptions & O;
```

```ts
type Kinds = Readonly<Record<string, keyof Values>>;
```

```ts
interface Values {
    number: number;
    boolean: boolean;
    category: Category;
    binary: number | boolean;
    count: number;
    positive: number;
    nonnegative: number;
    fraction: number;
}
```

```ts
type Selectors<A extends object, S extends Kinds> = {
    readonly [K in keyof S]: Column<A, Values[S[K]]>;
};
```

```ts
type FieldRoles<S extends Kinds> = {
    readonly [K in keyof S]: Focus<Values[S[K]] | null>;
};
```

```ts
type FieldOptions<S, O, F> = F & SampleOptions & O & Record<Exclude<keyof F, keyof S | keyof SampleOptions | keyof O>, never>;
```

## См. также

- [Сравнение плейлистов](/foldy/ru/docs/groups-and-ranks.md)

- [Выбрать плейлист](/foldy/ru/docs/examples/stats/playlists.md)

[`RankTestOptions`](/foldy/ru/docs/reference/stats/RankTestOptions.md) · [`MannWhitneyResult`](/foldy/ru/docs/reference/stats/MannWhitneyResult.md) · [`Stats.independentTTest`](/foldy/ru/docs/reference/stats/Stats.independentTTest.md) · [`Stats.wilcoxon`](/foldy/ru/docs/reference/stats/Stats.wilcoxon.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/ranks.ts#L80)
