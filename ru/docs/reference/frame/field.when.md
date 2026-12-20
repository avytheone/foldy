# field.when

`@foldy/frame` · member

Задаёт условие на поле. Полученная функция подходит для фильтрации строк или выбора ячеек для изменения.

```ts
import { Frame } from "@foldy/frame"
```

`field: Frame.Field<S, K>` · [`Frame.Field`](/foldy/ru/docs/reference/frame/Frame.Field-type.md)

```text
const low = x.when(n => n.lt(2))
plan.pipe(Frame.where(low))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Row = Schema.Struct({ x: Schema.Number })
const x: Frame.Field<typeof Row.Type, "x"> = Frame.field(Row, "x")
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const low: Frame.FieldSelection<"x", number> = x.when(n => n.lt(2))
const plan = data.pipe(Frame.where(low))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"x":1}]
```

## Поведение

Функция получает выражение столбца и возвращает логическое выражение, которое может допускать пропуск. `Frame.where` исключает строки с ложным и неизвестным ответом. `Frame.update` сохраняет такие строки без изменений.

## TypeScript

```ts
(test: Test<S[K]>): FieldSelection<K, S[K]>
```

### Типы из сигнатуры

```ts
type Test<V> = (value: Expr<V>) => Expr<boolean | null>;
```

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

- [Сравнить цены пластинок в наличии](/foldy/ru/docs/examples/stats/offer-prices.md)
- [Ограничить историю 70-м днём](/foldy/ru/docs/examples/forecast/week-11.md)

[`Frame.FieldSelection`](/foldy/ru/docs/reference/frame/Frame.FieldSelection.md) · [`selection.over`](/foldy/ru/docs/reference/frame/selection.over.md) · [`Selection.where`](/foldy/ru/docs/reference/frame/selection/Selection.where.md) · [`Frame.update`](/foldy/ru/docs/reference/frame/Frame.update.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L41)
