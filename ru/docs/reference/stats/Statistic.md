# Statistic

`@foldy/stats` · type

Тип вызываемой функции для статистик с фиксированными ролями. Параметр `S` связывает имена ролей с видами наблюдений, `O` добавляет параметры метода, `B` задаёт результат.

```ts
import type { Statistic } from "@foldy/stats"
```

## TypeScript

```ts
interface Statistic<S extends Kinds, O, B> {
    <A extends object>(options: Argument<A, S, O>): <E, R>(input: Frame<A, E, R>) => Analysis<B, E, R>;
    <const F extends FieldRoles<S>>(options: FieldOptions<S, O, F>): <E, R>(input: Frame<FieldRow<F[keyof S]>, E, R>) => Analysis<B, E, R>;
    <const F extends Focus<number | null>>(field: Shorthand<S, O, F>): <E, R>(input: Frame<FieldRow<F>, E, R>) => Analysis<B, E, R>;
    <A extends object, E, R>(input: Frame<A, E, R>, options: Argument<NoInfer<A>, S, O>): Analysis<B, E, R>;
}
```

### Типы из сигнатуры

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
type Argument<A extends object, S extends Kinds, O> = Options<A, S, O> | Shorthand<S, O, FieldReader<Selector<A, number>>>;
```

```ts
type Options<A extends object, S extends Kinds, O> = Selectors<A, S> & SampleOptions & O;
```

```ts
type Selectors<A extends object, S extends Kinds> = {
    readonly [K in keyof S]: Column<A, Values[S[K]]>;
};
```

```ts
type Shorthand<S, O, F> = [
    { readonly value: "number"; },
    {}
] extends [
    S,
    O
] ? F : never;
```

```ts
type FieldRoles<S extends Kinds> = {
    readonly [K in keyof S]: Focus<Values[S[K]] | null>;
};
```

```ts
type FieldOptions<S, O, F> = F & SampleOptions & O & Record<Exclude<keyof F, keyof S | keyof SampleOptions | keyof O>, never>;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Column, type Statistic, type Description, type DescribeOptions } from "@foldy/stats"

const Row = Schema.Struct({ x: Schema.Number })
const field = Frame.field(Row, "x")
const value: Column<typeof Row.Type, number> = field
const engine: Stats.Engine<"describe"> = Stats
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const describe: Statistic<{ value: "number" }, DescribeOptions, Description> =
  engine.describe
const read = describe(data, { value }).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify((await Effect.runPromise(read)).mean))
```

Результат

```json
2
```

## Поведение

Перегрузки принимают фрейм с настройками, настройки для конвейера и оптики. Для одного измерения без других обязательных настроек можно передать только поле. В приложении используйте соответствующий метод `Stats`.

## См. также

- [Справочник по статистике](/foldy/ru/docs/stats-api.md)

[`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`FieldReader`](/foldy/ru/docs/reference/stats/adapter/FieldReader.md) · [`Selector`](/foldy/ru/docs/reference/stats/Selector.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/sample.ts#L46)
