# Frame.field

`@foldy/frame` · function

Задаёт оптику столбца до выбора источника. Одно поле можно использовать для чтения записей, построения выражений и проекций.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.field(Row, "x")
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Row = Schema.Struct({ x: Schema.Number })
const x: Frame.Field<typeof Row.Type, "x"> = Frame.field(Row, "x")
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const plan = data.pipe(Frame.select($ => ({ value: x.read($) })))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"value":1},{"value":3}]
```

## Поведение

Выберите одно обязательное скалярное свойство декодированной структуры Effect. Значение может допускать `null`. Необязательное поле, вложенный объект или объединение нескольких имён не подойдут для записи в один столбец. Здесь схема описывает типы и не декодирует данные заново.

## TypeScript

```ts
<C extends Schema.Struct.Fields, const K extends ScalarKey<Schema.Struct.Type<C>>>(schema: Schema.Struct<C>, ...key: SingleKey<K>): Field<Schema.Struct.Type<C>, K>
```

### Типы из сигнатуры

```ts
type ScalarKey<S> = {
    [K in keyof S]-?: {} extends Pick<S, K> ? never : S[K] extends Literal ? K : never;
}[keyof S] & string;
```

```ts
type SingleKey<K> = [
    name: K
] & (K extends unknown ? [
    name: K
] : never);
```

### Другие пути импорта

- `import type { field } from "@foldy/frame/adapter"` · `typeof field`

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

[`Frame.Field`](/foldy/ru/docs/reference/frame/Frame.Field-type.md) · [`Selection.withOptics`](/foldy/ru/docs/reference/frame/selection/Selection.withOptics.md) · [`field.read`](/foldy/ru/docs/reference/frame/field.read.md) · [`field.when`](/foldy/ru/docs/reference/frame/field.when.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L53)
