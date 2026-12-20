# Frame.vary

`@foldy/frame` · function

Строит локальную таблицу сценариев, по очереди подставляя значения через линзу. Каждая подстановка начинается с исходной записи.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.vary(base, x.lens, [2, 4])
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Row = Schema.Struct({ x: Schema.Number })
const x = Frame.field(Row, "x")
const plan = Frame.vary({ x: 1 }, x.lens, [2, 4])

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"x":2},{"x":4}]
```

## Поведение

Массив строится сразу в заданном порядке с повторами. Пустой список даст ноль строк. Линза задаёт допустимый тип, включая возможность пропуска. Созданию не нужны декодер и сервисы. Результат читается через `Frame.local`.

## TypeScript

```ts
<S extends object, V>(base: S, lens: Optic.Lens<S, V>, values: ReadonlyArray<NoInfer<V>>): Frame<S>
```

### Другие пути импорта

- `import type { vary } from "@foldy/frame/adapter"` · `typeof vary`

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

- [Какие ценники заменить?](/foldy/ru/docs/examples/frame/optics.md)

[`field.lens`](/foldy/ru/docs/reference/frame/field.lens.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/source.ts#L28)
