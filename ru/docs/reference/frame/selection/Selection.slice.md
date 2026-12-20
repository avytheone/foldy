# Selection.slice

`@foldy/frame/selection` · function

Задаёт диапазон для последующего выбора полей. Начало включено, конец исключён. Без правой границы выбирается остаток.

```ts
import { Selection } from "@foldy/frame/selection"
```

```text
Selection.slice(1, 3).select(x)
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
const plan = data.pipe(Frame.select(Selection.slice(1, 3).select(x)))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"x":3}]
```

## Поведение

Передайте выборку в `Frame.select` для применения к совместимому фрейму. Список полей должен быть фиксированным непустым кортежем. Повтор поля оставит его один раз. Условие с одним полем подходит и для `Frame.update`. Выборка по позициям доступна только для чтения.

Отрицательные смещения считаются с конца. Безопасные целые границы за пределами таблицы обрезаются при выполнении `Frame.slice`. Пустой диапазон даёт ноль строк.

## TypeScript

```ts
(start: number, end?: number): PositionSelection
```

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

[`Frame.slice`](/foldy/ru/docs/reference/frame/Frame.slice.md) · [`PositionSelection`](/foldy/ru/docs/reference/frame/selection/PositionSelection.md) · [`Selection.takeAt`](/foldy/ru/docs/reference/frame/selection/Selection.takeAt.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/selection.ts#L56)
