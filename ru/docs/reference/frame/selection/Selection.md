# Selection

`@foldy/frame/selection` · namespace

Строит повторно используемые выборки строк и столбцов. В TypeScript это же имя обозначает пару из правила выбора строк и фиксированного списка полей.

```ts
import { Selection } from "@foldy/frame/selection"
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

Передайте выборку в `Frame.select` для применения к совместимому фрейму. Список полей должен быть фиксированным непустым кортежем. Повтор поля оставит его один раз. Условие с одним полем подходит и для `Frame.update`. Выборка по позициям доступна только для чтения.

## TypeScript

```ts
interface Selection<A extends object, F extends FieldList> {
    readonly _tag: "Selection";
    readonly rows: Predicate<A> | Positions;
    readonly fields: F;
}
```

- [`Selection._tag`](/foldy/ru/docs/reference/frame/selection/Selection/#member-_tag) — Признак переиспользуемого выбора строк и столбцов.
- [`Selection.fields`](/foldy/ru/docs/reference/frame/selection/Selection/#member-fields) — Фиксированный непустой список оптик полей. В результате остаются столбцы с этими именами.
- [`Selection.rows`](/foldy/ru/docs/reference/frame/selection/Selection/#member-rows) — Предикат или выбор по позициям. Явные позиции могут повторить строку и поменять порядок.

[`Selection.withOptics`](/foldy/ru/docs/reference/frame/selection/Selection.withOptics.md) · [`Selection.where`](/foldy/ru/docs/reference/frame/selection/Selection.where.md) · [`Selection.slice`](/foldy/ru/docs/reference/frame/selection/Selection.slice.md) · [`Selection.takeAt`](/foldy/ru/docs/reference/frame/selection/Selection.takeAt.md)

### Типы из сигнатуры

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
type Predicate<A extends object> = (fields: Fields<A>) => Expr<boolean | null>;
```

```ts
type Positions = Extract<Address, {
    _tag: "Slice" | "TakeAt";
}>;
```

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

[`Selection.withOptics`](/foldy/ru/docs/reference/frame/selection/Selection.withOptics.md) · [`Selection.where`](/foldy/ru/docs/reference/frame/selection/Selection.where.md) · [`Selection.slice`](/foldy/ru/docs/reference/frame/selection/Selection.slice.md) · [`Selection.takeAt`](/foldy/ru/docs/reference/frame/selection/Selection.takeAt.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Address`](/foldy/ru/docs/reference/frame/adapter/Address.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/selection.ts#L14)
