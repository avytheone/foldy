# Stats.kruskalWallis

`@foldy/stats` · function

Сравнивает независимые группы по рангам в общей выборке. Задайте числовое `value` и хотя бы две наблюдаемые метки `group`.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.kruskalWallis(data, options)
data.pipe(Stats.kruskalWallis(options))
```

Результат `Analysis<KruskalWallisResult, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type KruskalWallisResult } from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const read = data.pipe(
  Stats.kruskalWallis({ value: $ => $.x, group: $ => $.flag }),
  Effect.provide(Frame.local),
)
const result: KruskalWallisResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.df, Number(result.statistic.toFixed(2))]))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type KruskalWallisResult } from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const read = Stats.kruskalWallis(data, { value: $ => $.x, group: $ => $.flag }).pipe(
  Effect.provide(Frame.local),
)
const result: KruskalWallisResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.df, Number(result.statistic.toFixed(2))]))
```

### Результат обоих вариантов

```json
[1,2.4]
```

## Поведение

Статистика учитывает совпадения. Если все значения одинаковы, тест завершается с `ConstantSample`. Для малых групп приближение распределением χ² может быть неточным.

При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: "drop"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `"fail"`. Подробности в `SampleOptions` и `Analysis`.

## TypeScript

Перегрузка 1

```ts
<A extends object>(options: Options<A, { readonly value: "number"; readonly group: "category"; }, unknown>): <E, R>(input: Frame<A, E, R>) => Analysis<KruskalWallisResult, E, R>
```

Перегрузка 2

```ts
<const F extends FieldRoles<{ readonly value: "number"; readonly group: "category"; }>>(options: FieldOptions<{ readonly value: "number"; readonly group: "category"; }, unknown, F>): <E, R>(input: Frame<FieldRow<F["group" | "value"]>, E, R>) => Analysis<KruskalWallisResult, E, R>
```

Перегрузка 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly value: "number"; readonly group: "category"; }, unknown>): Analysis<KruskalWallisResult, E, R>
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

[`KruskalWallisResult`](/foldy/ru/docs/reference/stats/KruskalWallisResult.md) · [`Stats.anova`](/foldy/ru/docs/reference/stats/Stats.anova.md) · [`Stats.mannWhitney`](/foldy/ru/docs/reference/stats/Stats.mannWhitney.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/ranks.ts#L114)
