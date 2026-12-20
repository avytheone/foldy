# Frame.select

`@foldy/frame` · function

Задаёт всю строку результата через проекцию, список оптик полей или готовую выборку.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.select(plan, $ => ({ value: $.n }))
plan.pipe(Frame.select($ => ({ value: $.n })))
```

Результат `Frame<ProjectedRow, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const source = Frame.fromRows([{ id: 1, n: 5, note: "test" }])
const plan = Frame.select(source, $ => ({
  key: $.id,
  double: $.n.mul(2),
}))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const source = Frame.fromRows([{ id: 1, n: 5, note: "test" }])
const plan = source.pipe(Frame.select($ => ({
  key: $.id,
  double: $.n.mul(2),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"key":1,"double":10}]
```

## Какие поля останутся?

Функция получает выражения текущих полей. Ключи возвращённого объекта становятся именами столбцов. Можно переименовать поле, вычислить значение или поместить константу в `Frame.literal`. Выражения читают один и тот же вход. Следующему шагу видны только указанные ключи.

Список оптик сохраняет имена и типы полей. Повтор одного поля оставляет его в единственном экземпляре. `Selection` сначала применяет условие или выбор позиций. Позиции могут менять порядок и повторять строки. При обычной проекции каждой входной строке соответствует одна выходная, в том числе при пропусках.

## Ограничения и ошибки

Форма проекции известна даже при нуле строк. Локальный исполнитель может строить результат по мере чтения. Polars отклоняет пустую проекцию. Выражение из чужого фрейма не пройдёт проверку области. Требования к сервисам сохраняются. Ошибки вычисления выражений видны при чтении.

## TypeScript

Перегрузка 1

```ts
<A extends object, const P extends Projection>(build: Build<A, P>): Transform<A, Values<P>>
```

Перегрузка 2

```ts
<A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, build: Build<A, P>): Frame<Values<P>, E, R>
```

Перегрузка 3

```ts
<B extends object, F extends FieldList>(selection: Selection<B, F>): <A extends B & RequiredFields<F>, E, R>(self: Frame<A, E, R>) => Frame<Selected<A, F>, E, R>
```

Перегрузка 4

```ts
<B extends object, F extends FieldList, A extends B & RequiredFields<F>, E, R>(self: Frame<A, E, R>, selection: Selection<B, F>): Frame<Selected<A, F>, E, R>
```

Перегрузка 5

```ts
<const F extends FieldList>(...fields: F & FixedFields<F>): <A extends RequiredFields<F>, E, R>(self: Frame<A, E, R>) => Frame<Selected<A, F>, E, R>
```

Перегрузка 6

```ts
<const F extends FieldList, A extends RequiredFields<F>, E, R>(self: Frame<A, E, R>, ...fields: F & FixedFields<F>): Frame<Selected<A, F>, E, R>
```

### Типы из сигнатуры

```ts
type Projection<P extends ExprPhase = "row"> = {
    readonly [column: string]: Expr<unknown, P>;
    readonly [column: symbol]: never;
};
```

```ts
type Build<A extends object, P> = (fields: Fields<A>) => P;
```

```ts
type Values<P> = {
    readonly [K in keyof P]: ExprValue<P[K]>;
};
```

```ts
type FieldList = NonEmpty<FieldRef>;
```

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type FieldRef = {
    readonly name: string;
};
```

```ts
type RequiredFields<F extends FieldList> = Types.UnionToIntersection<FieldInput<F[number]>> & object;
```

```ts
type FieldInput<F> = F extends Field<infer S, infer K> ? Pick<S, K> : never;
```

```ts
type Selected<A, F extends FieldList> = Readonly<Pick<A, Extract<F[number]["name"], keyof A>>>;
```

```ts
type FixedFields<F extends FieldList> = number extends F["length"] ? never : true extends Types.IsUnion<F> ? never : {
    [I in keyof F]: [
        FieldInput<F[I]>
    ] extends [
        never
    ] ? never : true extends Types.IsUnion<F[I]["name"]> ? never : F[I];
};
```

### Другие пути импорта

- `import type { select } from "@foldy/frame/adapter"` · `typeof select`

## См. также

- [Отфильтровать строки и вычислить столбец](/foldy/ru/docs/transform-rows.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Что пропустили при пересчёте?](/foldy/ru/docs/examples/frame/outer-reconciliation.md)
- [Какая цена действовала на кассе?](/foldy/ru/docs/examples/quality/prices-at-sale.md)

[`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`Frame.field`](/foldy/ru/docs/reference/frame/Frame.field.md) · [`Selection.where`](/foldy/ru/docs/reference/frame/selection/Selection.where.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Frame.literal`](/foldy/ru/docs/reference/frame/Frame.literal.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.Transform`](/foldy/ru/docs/reference/frame/Frame.Transform.md) · [`ExprValue`](/foldy/ru/docs/reference/frame/adapter/ExprValue.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Selection`](/foldy/ru/docs/reference/frame/selection/Selection.md) · [`Frame.Field`](/foldy/ru/docs/reference/frame/Frame.Field-type.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L182)
