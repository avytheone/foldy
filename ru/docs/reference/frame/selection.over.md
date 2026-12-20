# selection.over

`@foldy/frame` · member

Строит условное изменение поля, по которому задано условие.

```ts
import { Frame } from "@foldy/frame"
```

`selection: Frame.FieldSelection<K, V>` · [`Frame.FieldSelection`](/foldy/ru/docs/reference/frame/Frame.FieldSelection.md)

```text
const low = x.when(n => n.lt(2))
plan.pipe(Frame.derive(low.over(n => n.add(1))))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Row = Schema.Struct({ x: Schema.Number })
const x: Frame.Field<typeof Row.Type, "x"> = Frame.field(Row, "x")
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const low = x.when(n => n.lt(2))
const plan = data.pipe(Frame.derive(low.over(n => n.add(1))))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"x":2},{"x":3}]
```

## Поведение

Функция изменения получает выражение поля. Верните выражение, совместимое с декодированным типом поля. При ложном или неизвестном условии остаётся старое значение. Остальные поля сохраняются, пустой вход остаётся пустым. План сохраняет ошибки и сервисы источника.

## TypeScript

```ts
(change: Change<V>): FieldUpdate<K, V>
```

### Типы из сигнатуры

```ts
type Change<V, Out extends V = V> = (value: Expr<V>) => Expr<Out>;
```

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

[`field.when`](/foldy/ru/docs/reference/frame/field.when.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`Frame.update`](/foldy/ru/docs/reference/frame/Frame.update.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.FieldUpdate`](/foldy/ru/docs/reference/frame/Frame.FieldUpdate.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L28)
