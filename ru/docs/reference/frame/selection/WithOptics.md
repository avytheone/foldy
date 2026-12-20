# WithOptics

`@foldy/frame/selection` · type

Тип структуры после `Selection.withOptics`. Декодирование и проверки схемы сохраняются. Дополнительный метод `optic` выводит поле по имени или функции выбора ключа.

```ts
import type { WithOptics } from "@foldy/frame/selection"
```

## TypeScript

```ts
interface WithOptics<C extends Schema.Struct.Fields> extends Schema.Struct<C> {
    readonly Rebuild: WithOptics<C>;
    readonly optic: Lookup<Schema.Struct.Type<C>>;
}
```

- [`WithOptics.Rebuild`](/foldy/ru/docs/reference/frame/selection/WithOptics/#member-Rebuild) — Тип, используемый Effect Schema при перестроении структуры. Для доступа к полю служит `optic`.
- [`WithOptics.optic`](/foldy/ru/docs/reference/frame/selection/WithOptics/#member-optic) — Выберите одно обязательное скалярное поле по литеральному имени или функции выбора. Функция получает имена полей.

### Типы из сигнатуры

```ts
type Lookup<S extends object> = {
    <const K extends ScalarKey<S>>(...key: SingleKey<K>): Field<S, K>;
    <const K extends ScalarKey<S>>(pick: (keys: Keys<S>) => K & (true extends Types.IsUnion<K> ? never : unknown)): Field<S, K>;
};
```

```ts
type ScalarKey<S> = {
    [K in keyof S]-?: {} extends Pick<S, K> ? never : S[K] extends Literal ? K : never;
}[keyof S] & string;
```

```ts
type SingleKey<K> = [
    name: K
] & (K extends unknown ? [
    name: K
] : never);
```

```ts
type Keys<S> = {
    readonly [K in ScalarKey<S>]: K;
};
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import {
  Selection, type WithOptics, type Condition, type SelectFields, type Matching,
} from "@foldy/frame/selection"

const fields = { stock: Schema.Number }
const Row: WithOptics<typeof fields> =
  Schema.Struct(fields).pipe(Selection.withOptics)
type Row = typeof Row.Type
const stock = Row.optic($ => $.stock)
const low: Condition<Row> = Selection.where(Row, $ => $.stock.lt(2))
const choose: SelectFields<Row, true> = low.select
const target: Matching<Row, readonly [typeof stock]> = choose(stock)

const read = Frame.fromRows([{ stock: 1 }, { stock: 4 }]).pipe(
  Frame.update(target, n => n.add(2)), Frame.collect,
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"stock":3},{"stock":4}]
```

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

[`Selection.withOptics`](/foldy/ru/docs/reference/frame/selection/Selection.withOptics.md) · [`Frame.Field`](/foldy/ru/docs/reference/frame/Frame.Field-type.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L83)
