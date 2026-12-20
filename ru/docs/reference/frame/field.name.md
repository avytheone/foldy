# field.name

`@foldy/frame` · member

Имя поля оптики с типом строкового литерала. Подходит для операций по именам, в частности для повторного использования ключей.

```ts
import { Frame } from "@foldy/frame"
```

`field: Frame.Field<S, K>` · [`Frame.Field`](/foldy/ru/docs/reference/frame/Frame.Field-type.md)

```text
Frame.requireValues(x.name)
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Schema } from "effect"
import { Frame } from "@foldy/frame"

const Row = Schema.Struct({ x: Schema.Number })
const x = Frame.field(Row, "x")
const record = { x: 1 }
const next = x.lens.replace(8, record)
console.log(JSON.stringify([x.name, x.lens.get(record), x.read(next)]))
```

Результат

```json
["x",1,8]
```

## TypeScript

```ts
K
```

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

[`Frame.field`](/foldy/ru/docs/reference/frame/Frame.field.md) · [`Frame.distinct`](/foldy/ru/docs/reference/frame/Frame.distinct.md) · [`Frame.requireValues`](/foldy/ru/docs/reference/frame/Frame.requireValues.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L33)
