# field.over

`@foldy/frame` · member

Строит безусловное изменение одного столбца для `Frame.derive`. Остальные поля входной строки сохраняются.

```ts
import { Frame } from "@foldy/frame"
```

`field: Frame.Field<S, K>` · [`Frame.Field`](/foldy/ru/docs/reference/frame/Frame.Field-type.md)

```text
plan.pipe(Frame.derive(x.over(n => n.add(1))))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Row = Schema.Struct({ x: Schema.Number })
const x: Frame.Field<typeof Row.Type, "x"> = Frame.field(Row, "x")
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const raise: Frame.FieldUpdate<"x", number> = x.over(n => n.add(1))
const plan = data.pipe(Frame.derive(raise))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"x":2},{"x":4}]
```

## Поведение

Функция преобразует выражение текущего поля. Результат может сузить тип, например после заполнения пропусков. Для перехода к несвязанному типу верните именованный столбец из обычного вызова `Frame.derive`.

## TypeScript

```ts
<Out extends S[K]>(change: Change<S[K], Out>): FieldUpdate<K, S[K], Out>
```

### Типы из сигнатуры

```ts
type Change<V, Out extends V = V> = (value: Expr<V>) => Expr<Out>;
```

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

[`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`Frame.FieldUpdate`](/foldy/ru/docs/reference/frame/Frame.FieldUpdate.md) · [`selection.over`](/foldy/ru/docs/reference/frame/selection.over.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L39)
