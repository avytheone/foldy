# Selection.takeAt

`@foldy/frame/selection` · function

Запоминает список позиций для последующего выбора полей. Повторы и отрицательные позиции работают как в `Frame.takeAt`.

```ts
import { Selection } from "@foldy/frame/selection"
```

```text
Selection.takeAt([-1, 0]).select(x)
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"

const Row = Schema.Struct({ x: Schema.Number }).pipe(Selection.withOptics)
const x = Row.optic($ => $.x)
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const plan = data.pipe(Frame.select(Selection.takeAt([-1, 0]).select(x)))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"x":3},{"x":1}]
```

## Поведение

Передайте выборку в `Frame.select` для применения к совместимому фрейму. Список полей должен быть фиксированным непустым кортежем. Повтор поля оставит его один раз. Условие с одним полем подходит и для `Frame.update`. Выборка по позициям доступна только для чтения.

Позиции копируются при построении. Выход за границы приводит к ошибке при выполнении, в том числе на пустом входе. Пустой запрос допустим.

## TypeScript

```ts
(positions: ReadonlyArray<number>): PositionSelection
```

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

- [Какие ценники заменить?](/foldy/ru/docs/examples/frame/optics.md)

[`Frame.takeAt`](/foldy/ru/docs/reference/frame/Frame.takeAt.md) · [`Selection.slice`](/foldy/ru/docs/reference/frame/selection/Selection.slice.md) · [`PositionSelection`](/foldy/ru/docs/reference/frame/selection/PositionSelection.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/selection.ts#L61)
