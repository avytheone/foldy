# field.read

`@foldy/frame` · member

Читает свойство записи или получает выражение поля внутри запроса. Тип результата зависит от переданного аргумента.

```ts
import { Frame } from "@foldy/frame"
```

`field: Frame.Field<S, K>` · [`Frame.Field`](/foldy/ru/docs/reference/frame/Frame.Field-type.md)

```text
x.read(row)
Frame.select(plan, $ => ({ value: x.read($) }))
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

Нужно только выбранное свойство. У записи значение возвращается как есть, включая `null`. Чтение из `$` даёт выражение текущей области. Оптику можно переносить между запросами. Читайте её внутри каждой функции заново.

## TypeScript

```ts
<T extends ReadSource<K, S[K]>>(source: T): T[K]
```

### Типы из сигнатуры

```ts
type ReadSource<K extends string, V> = Readonly<Record<K, V | Expr<V>>> | (Expr<Readonly<Record<K, V>> | null | undefined> & Column<K, V | null | undefined>);
```

```ts
type Column<K extends string, V> = Readonly<Record<K, Expr<V>>>;
```

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

[`Frame.field`](/foldy/ru/docs/reference/frame/Frame.field.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`field.lens`](/foldy/ru/docs/reference/frame/field.lens.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L37)
