# Stats.anova

`@foldy/stats` · function

Сравнивает средние `value` по категориям `group` однофакторным F-тестом. Нужны независимые наблюдения с сопоставимыми дисперсиями внутри групп.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.anova(data, options)
data.pipe(Stats.anova(options))
```

Результат `Analysis<AnovaResult, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type AnovaResult } from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const read = data.pipe(
  Stats.anova({ value: $ => $.x, group: $ => $.flag }),
  Effect.provide(Frame.local),
)
const result: AnovaResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.dfBetween, result.dfWithin]))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type AnovaResult } from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const read = Stats.anova(data, { value: $ => $.x, group: $ => $.flag }).pipe(
  Effect.provide(Frame.local),
)
const result: AnovaResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.dfBetween, result.dfWithin]))
```

### Результат обоих вариантов

```json
[1,2]
```

## Поведение

Нужно хотя бы две группы и больше полных наблюдений, чем групп. При отсутствии внутригруппового разброса возникает `ConstantSample`. По одному малому p-значению нельзя определить, какие группы различаются.

При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: "drop"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `"fail"`. Подробности в `SampleOptions` и `Analysis`.

## TypeScript

Перегрузка 1

```ts
<A extends object>(options: Options<A, { readonly value: "number"; readonly group: "category"; }, unknown>): <E, R>(input: Frame<A, E, R>) => Analysis<AnovaResult, E, R>
```

Перегрузка 2

```ts
<const F extends FieldRoles<{ readonly value: "number"; readonly group: "category"; }>>(options: FieldOptions<{ readonly value: "number"; readonly group: "category"; }, unknown, F>): <E, R>(input: Frame<FieldRow<F["group" | "value"]>, E, R>) => Analysis<AnovaResult, E, R>
```

Перегрузка 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly value: "number"; readonly group: "category"; }, unknown>): Analysis<AnovaResult, E, R>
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

[`AnovaResult`](/foldy/ru/docs/reference/stats/AnovaResult.md) · [`Stats.kruskalWallis`](/foldy/ru/docs/reference/stats/Stats.kruskalWallis.md) · [`Stats.independentTTest`](/foldy/ru/docs/reference/stats/Stats.independentTTest.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/groups.ts#L16)
