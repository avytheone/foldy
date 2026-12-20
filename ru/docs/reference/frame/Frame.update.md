# Frame.update

`@foldy/frame` · function

Меняет ровно одно поле у подходящих строк. Укажите условие поля или выборку из условия и одного поля.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.update(plan, target, n => n.add(1))
plan.pipe(Frame.update(target, n => n.add(1)))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"

const Row = Schema.Struct({ x: Schema.Number }).pipe(Selection.withOptics)
const x = Row.optic($ => $.x)
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const target = Selection.where(Row, $ => $.x.lt(2)).select(x)
const plan = data.pipe(Frame.update(target, n => n.add(1)))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Прямой вызов

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"

const Row = Schema.Struct({ x: Schema.Number }).pipe(Selection.withOptics)
const x = Row.optic($ => $.x)
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const target = Selection.where(Row, $ => $.x.lt(2)).select(x)
const plan = Frame.update(data, target, n => n.add(1))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"x":2},{"x":3}]
```

## Поведение

Функция изменения получает выражение поля. Верните выражение, совместимое с декодированным типом поля. При ложном или неизвестном условии остаётся старое значение. Остальные поля сохраняются, пустой вход остаётся пустым. План сохраняет ошибки и сервисы источника.

Для безусловного изменения используйте `Frame.derive`. Позиционную выборку и несколько целевых столбцов TypeScript отклонит. Обход типов может привести к синхронному `TypeError` при построении. Поддержка исполнителем зависит от получившегося условного выражения.

## TypeScript

Перегрузка 1

```ts
<B extends object, K extends string, V>(target: UpdateTarget<B, K, V>, change: Change<NoInfer<V>>): <A extends B & Record<K, V>, E, R>(self: Frame<A, E, R>) => Frame<Updated<A, K, V>, E, R>
```

Перегрузка 2

```ts
<B extends object, K extends string, V, A extends B & Record<K, V>, E, R>(self: Frame<A, E, R>, target: UpdateTarget<B, K, V>, change: Change<NoInfer<V>>): Frame<Updated<A, K, V>, E, R>
```

### Типы из сигнатуры

```ts
type UpdateTarget<B extends object, K extends string, V> = FieldSelection<K, V> | Matching<B, readonly [
    Focus<K, V>
]>;
```

```ts
type Focus<K extends string, V> = {
    readonly name: K;
    readonly over: FieldSelection<K, V>["over"];
};
```

```ts
type Change<V> = Parameters<FieldSelection<string, V>["over"]>[0];
```

```ts
type Updated<A, K extends string, V> = Derived<A, Readonly<Record<K, Expr<V>>>>;
```

```ts
type Derived<A, P> = Omit<A, keyof P> & Values<P>;
```

```ts
type Values<P> = {
    readonly [K in keyof P]: ExprValue<P[K]>;
};
```

### Другие пути импорта

- `import type { update } from "@foldy/frame/adapter"` · `typeof update`

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

- [Какие ценники заменить?](/foldy/ru/docs/examples/frame/optics.md)

[`field.when`](/foldy/ru/docs/reference/frame/field.when.md) · [`condition.select`](/foldy/ru/docs/reference/frame/selection/condition.select.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.FieldSelection`](/foldy/ru/docs/reference/frame/Frame.FieldSelection.md) · [`Matching`](/foldy/ru/docs/reference/frame/selection/Matching.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`ExprValue`](/foldy/ru/docs/reference/frame/adapter/ExprValue.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L229)
