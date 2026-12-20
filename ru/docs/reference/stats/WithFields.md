# WithFields

`@foldy/stats` · type

Расширяет поддерживаемые роли опций, позволяя использовать оптики вместе с функциями выбора. Подходит для аннотации настроек модели или матрицы.

```ts
import type { WithFields } from "@foldy/stats"
```

## TypeScript

```ts
type WithFields<O> = {
    [K in keyof O]: K extends "columns" | "predictors" ? O[K] | Named<O[K]> : K extends "rowOrder" ? Order<O[K], O> : K extends "time" | "value" | "clusterBy" | "response" | "exposure" | "key" ? Input<O[K]> : O[K];
};
```

### Типы из сигнатуры

```ts
type Named<F> = F extends (fields: infer A) => infer R ? {
    readonly [K in keyof R]: Reader<(fields: A) => R[K]>;
} : never;
```

```ts
type Reader<F> = F | FieldReader<F>;
```

```ts
type Order<Keys, O> = O extends {
    readonly columns: (fields: infer A) => unknown;
} ? {
    [K in keyof Keys]: Keys[K] | (FieldReader<(fields: A) => Frame.Expr<unknown>> & {
        readonly name: Keys[K];
    });
} : Keys;
```

```ts
type Input<F> = F | (F extends (source: never) => unknown ? FieldReader<F> : never);
```

### Другие пути импорта

- `import type { WithFields } from "@foldy/stats/adapter"` · `WithFields`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type WithFields, type MatrixOptions, type Columns } from "@foldy/stats"

const Row = Schema.Struct({ width: Schema.Number, height: Schema.Number })
type Row = typeof Row.Type
const columns: Columns<Row, "x" | "y"> = {
  x: Frame.field(Row, "width"), y: Frame.field(Row, "height"),
}
const options: WithFields<MatrixOptions<Row, "x" | "y">> = { columns }
const input = Frame.fromRows([{ width: 2, height: 3 }, { width: 4, height: 9 }])
const read = Stats.covarianceMatrix(input, options).pipe(Effect.provide(Frame.local))
const result = await Effect.runPromise(read)
console.log(JSON.stringify(result.values.x.y))
```

Результат

```json
6
```

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

[`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`Columns`](/foldy/ru/docs/reference/stats/Columns.md) · [`Stats.ols`](/foldy/ru/docs/reference/stats/Stats.ols.md) · [`Stats.pca`](/foldy/ru/docs/reference/stats/Stats.pca.md) · [`FieldReader`](/foldy/ru/docs/reference/stats/adapter/FieldReader.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/columns.ts#L28)
