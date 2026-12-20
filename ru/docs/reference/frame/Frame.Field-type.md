# Frame.Field

`@foldy/frame` · type

Оптика свойства `K` строки `S`. Хранит имя поля и линзу Effect, позволяет строить типизированные выражения строки.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Field`

## TypeScript

```ts
interface Field<S extends object, K extends keyof S & string> {
    readonly name: K;
    readonly lens: Optic.Lens<S, S[K]>;
    readonly read: <T extends ReadSource<K, S[K]>>(source: T) => T[K];
    readonly over: <Out extends S[K]>(change: Change<S[K], Out>) => FieldUpdate<K, S[K], Out>;
    readonly when: (test: Test<S[K]>) => FieldSelection<K, S[K]>;
}
```

- [`Frame.Field.name`](/foldy/ru/docs/reference/frame/Frame.Field-type/#member-name) — Имя поля оптики с типом строкового литерала. Подходит для операций по именам, в частности для повторного использования ключей. [Пример](/foldy/ru/docs/reference/frame/field.name.md)
- [`Frame.Field.read`](/foldy/ru/docs/reference/frame/Frame.Field-type/#member-read) — Читает свойство записи или получает выражение поля внутри запроса. Тип результата зависит от переданного аргумента. [Пример](/foldy/ru/docs/reference/frame/field.read.md)
- [`Frame.Field.lens`](/foldy/ru/docs/reference/frame/Frame.Field-type/#member-lens) — Линза Effect `Optic.Lens` для чтения, замены и изменения свойства декодированной записи в памяти. [Пример](/foldy/ru/docs/reference/frame/field.lens.md)
- [`Frame.Field.over`](/foldy/ru/docs/reference/frame/Frame.Field-type/#member-over) — Строит безусловное изменение одного столбца для `Frame.derive`. Остальные поля входной строки сохраняются. [Пример](/foldy/ru/docs/reference/frame/field.over.md)
- [`Frame.Field.when`](/foldy/ru/docs/reference/frame/Frame.Field-type/#member-when) — Задаёт условие на поле. Полученная функция подходит для фильтрации строк или выбора ячеек для изменения. [Пример](/foldy/ru/docs/reference/frame/field.when.md)

[`field.name`](/foldy/ru/docs/reference/frame/field.name.md) · [`field.lens`](/foldy/ru/docs/reference/frame/field.lens.md) · [`field.read`](/foldy/ru/docs/reference/frame/field.read.md) · [`field.over`](/foldy/ru/docs/reference/frame/field.over.md) · [`field.when`](/foldy/ru/docs/reference/frame/field.when.md)

### Типы из сигнатуры

```ts
type ReadSource<K extends string, V> = Readonly<Record<K, V | Expr<V>>> | (Expr<Readonly<Record<K, V>> | null | undefined> & Column<K, V | null | undefined>);
```

```ts
type Column<K extends string, V> = Readonly<Record<K, Expr<V>>>;
```

```ts
type Change<V, Out extends V = V> = (value: Expr<V>) => Expr<Out>;
```

```ts
type Test<V> = (value: Expr<V>) => Expr<boolean | null>;
```

### Другие пути импорта

- `import type { Field } from "@foldy/frame/adapter"` · `Field`
- `import type { Field } from "@foldy/frame/selection"` · `Field`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Row = Schema.Struct({ x: Schema.Number })
const x: Frame.Field<typeof Row.Type, "x"> = Frame.field(Row, "x")
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const plan = data.pipe(Frame.select($ => ({ value: x.read($) })))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"value":1},{"value":3}]
```

## Поведение

Выберите одно обязательное скалярное свойство декодированной структуры Effect. Значение может допускать `null`. Необязательное поле, вложенный объект или объединение нескольких имён не подойдут для записи в один столбец. Здесь схема описывает типы и не декодирует данные заново.

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

[`Frame.field`](/foldy/ru/docs/reference/frame/Frame.field.md) · [`field.name`](/foldy/ru/docs/reference/frame/field.name.md) · [`field.lens`](/foldy/ru/docs/reference/frame/field.lens.md) · [`field.read`](/foldy/ru/docs/reference/frame/field.read.md) · [`field.over`](/foldy/ru/docs/reference/frame/field.over.md) · [`field.when`](/foldy/ru/docs/reference/frame/field.when.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.FieldUpdate`](/foldy/ru/docs/reference/frame/Frame.FieldUpdate.md) · [`Frame.FieldSelection`](/foldy/ru/docs/reference/frame/Frame.FieldSelection.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L32)
