# field.lens

`@foldy/frame` · member

Линза Effect `Optic.Lens` для чтения, замены и изменения свойства декодированной записи в памяти.

```ts
import { Frame } from "@foldy/frame"
```

`field: Frame.Field<S, K>` · [`Frame.Field`](/foldy/ru/docs/reference/frame/Frame.Field-type.md)

```text
x.lens.get(row)
x.lens.replace(8, row)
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

## Поведение

Замена через линзу создаёт новую запись без проверки схемы. Для изменения в плане запроса есть `field.over`. Произвольная JavaScript-функция на линзе автоматически в выражение исполнителя не превращается.

## TypeScript

```ts
Optic.Lens<S, S[K]>
```

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

- [Какие ценники заменить?](/foldy/ru/docs/examples/frame/optics.md)

[`Frame.vary`](/foldy/ru/docs/reference/frame/Frame.vary.md) · [`field.read`](/foldy/ru/docs/reference/frame/field.read.md) · [`field.over`](/foldy/ru/docs/reference/frame/field.over.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L35)
