# Stats.fisherExact

`@foldy/stats` · function

Проверяет связь в таблице 2 × 2 при фиксированных итогах. Задайте два логических выражения, `group` и `success`. Нужны обе группы и оба исхода.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.fisherExact(data, options)
data.pipe(Stats.fisherExact(options))
```

Результат `Analysis<FisherExactResult, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type FisherExactResult, type TestOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { a: true, b: true }, { a: true, b: true }, { a: true, b: false },
  { a: false, b: true }, { a: false, b: false }, { a: false, b: false },
])
const settings: TestOptions = { alternative: "greater" }
const read = data.pipe(
  Stats.fisherExact({ group: $ => $.a, success: $ => $.b, ...settings }),
  Effect.provide(Frame.local),
)
const result: FisherExactResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.observed, result.oddsRatio]))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type FisherExactResult, type TestOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { a: true, b: true }, { a: true, b: true }, { a: true, b: false },
  { a: false, b: true }, { a: false, b: false }, { a: false, b: false },
])
const settings: TestOptions = { alternative: "greater" }
const read = Stats.fisherExact(data, { group: $ => $.a, success: $ => $.b, ...settings }).pipe(
  Effect.provide(Frame.local),
)
const result: FisherExactResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.observed, result.oddsRatio]))
```

### Результат обоих вариантов

```json
[[[2,1],[1,2]],4]
```

## Поведение

При `"greater"` альтернатива предполагает более высокие шансы успеха в группе true. Отдельные нулевые ячейки допустимы. Нулевая сумма строки или столбца даёт `InsufficientData`.

При двусторонней проверке Foldy складывает вероятности исходов, которые при нулевой гипотезе не более вероятны, чем наблюдаемый. Для дискретных исходов результат может отличаться от удвоенной вероятности меньшего хвоста.

При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: "drop"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `"fail"`. Подробности в `SampleOptions` и `Analysis`.

## TypeScript

Перегрузка 1

```ts
<A extends object>(options: Options<A, { readonly group: "boolean"; readonly success: "boolean"; }, TestOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<FisherExactResult, E, R>
```

Перегрузка 2

```ts
<const F extends FieldRoles<{ readonly group: "boolean"; readonly success: "boolean"; }>>(options: FieldOptions<{ readonly group: "boolean"; readonly success: "boolean"; }, TestOptions, F>): <E, R>(input: Frame<FieldRow<F["group" | "success"]>, E, R>) => Analysis<FisherExactResult, E, R>
```

Перегрузка 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly group: "boolean"; readonly success: "boolean"; }, TestOptions>): Analysis<FisherExactResult, E, R>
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

- [Приглашения и покупки](/foldy/ru/docs/proportions.md)

- [Пригласить посетителя послушать пластинку](/foldy/ru/docs/examples/stats/invitations.md)

[`FisherExactResult`](/foldy/ru/docs/reference/stats/FisherExactResult.md) · [`TestOptions`](/foldy/ru/docs/reference/stats/TestOptions.md) · [`Stats.chiSquareTest`](/foldy/ru/docs/reference/stats/Stats.chiSquareTest.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/counts.ts#L90)
