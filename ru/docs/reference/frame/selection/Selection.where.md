# Selection.where

`@foldy/frame/selection` · function

Создаёт повторно используемое условие на декодированные поля схемы или принимает готовое условие одного поля.

```ts
import { Selection } from "@foldy/frame/selection"
```

```text
Selection.where(Row, $ => $.x.gt(0))
Selection.where(x.when(n => n.gt(0)))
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
const condition = Selection.where(Row, $ => $.x.gt(1))
const plan = data.pipe(Frame.select(condition.select(x)))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"x":3}]
```

## Поведение

Форма со схемой требует полной декодированной структуры при применении. Форме с полем достаточно одного поля. Валидации данных нет. Предикат должен вернуть логическое выражение, возможно с пропуском. Ложь и неизвестный ответ не подходят.

Передайте выборку в `Frame.select` для применения к совместимому фрейму. Список полей должен быть фиксированным непустым кортежем. Повтор поля оставит его один раз. Условие с одним полем подходит и для `Frame.update`. Выборка по позициям доступна только для чтения.

## TypeScript

Перегрузка 1

```ts
<K extends string, V>(test: FieldSelection<K, V>): Condition<Readonly<Record<K, V>>>
```

Перегрузка 2

```ts
<A extends object>(schema: Schema.Schema<A>, test: Predicate<A>): Condition<A>
```

### Типы из сигнатуры

```ts
type Predicate<A extends object> = (fields: Fields<A>) => Expr<boolean | null>;
```

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

- [Какие ценники заменить?](/foldy/ru/docs/examples/frame/optics.md)
- [Сравнить цены пластинок в наличии](/foldy/ru/docs/examples/stats/offer-prices.md)
- [Ограничить историю 70-м днём](/foldy/ru/docs/examples/forecast/week-11.md)

[`Condition`](/foldy/ru/docs/reference/frame/selection/Condition.md) · [`condition.select`](/foldy/ru/docs/reference/frame/selection/condition.select.md) · [`field.when`](/foldy/ru/docs/reference/frame/field.when.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`Frame.FieldSelection`](/foldy/ru/docs/reference/frame/Frame.FieldSelection.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/selection.ts#L40)
