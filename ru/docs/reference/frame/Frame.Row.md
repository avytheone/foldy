# Frame.Row

`@foldy/frame` · type

Извлекает тип выходной строки фрейма, включая необязательные поля и пропуски. Примените к `typeof plan` после нужного шага.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Row`

## TypeScript

```ts
type Row<T> = T extends Frame<infer A, unknown, unknown> ? A : never;
```

### Другие пути импорта

- `import type { Row } from "@foldy/frame/adapter"` · `Row`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const source: Frame<{ n: number }> = Frame.fromRows([{ n: 2 }])
const plan = source.pipe(Frame.select($ => ({ twice: $.n.mul(2) })))
type Result = Frame.Row<typeof plan>
const expected: Result = { twice: 4 }

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"twice":4}]
```

## Поведение

Работает только на уровне типов. Данные не читаются. Для сгруппированного запроса сначала нужна сводка `Frame.summarize`. Если аргумент не является фреймом, условный тип даст `never`.

## См. также

- [Как меняется тип запроса](/foldy/ru/docs/type-inference.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)

[`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Frame.Error`](/foldy/ru/docs/reference/frame/Frame.Error.md) · [`Frame.Services`](/foldy/ru/docs/reference/frame/Frame.Services.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L19)
