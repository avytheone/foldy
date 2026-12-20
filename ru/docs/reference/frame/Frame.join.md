# Frame.join

`@foldy/frame` · function

Составляет пары или отбирает строки левого входа по наличию пары. Укажите, на какой стороне ключи должны быть уникальны.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.join(left, right, options)
left.pipe(Frame.join(right, options))
```

Результат `Frame<JoinedRow, LeftError | RightError, LeftServices | RightServices>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const left = Frame.fromRows([{ id: 1 }, { id: 2 }])
const right = Frame.fromRows([{ id: 1, city: "Lima" }])
const cardinality: Frame.JoinCardinality = "many-to-one"
const plan = left.pipe(Frame.join(right, {
  on: ["id"], how: "left", cardinality,
}))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
const rows = await Effect.runPromise(read)
console.log(JSON.stringify(rows))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const left = Frame.fromRows([{ id: 1 }, { id: 2 }])
const right = Frame.fromRows([{ id: 1, city: "Lima" }])
const cardinality: Frame.JoinCardinality = "many-to-one"
const plan = Frame.join(left, right, {
  on: ["id"], how: "left", cardinality,
})

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
const rows = await Effect.runPromise(read)
console.log(JSON.stringify(rows))
```

### Результат обоих вариантов

```json
[{"id":1,"city":"Lima"},{"id":2,"city":null}]
```

## Ключи и столбцы результата

Все три параметра обязательны. В `on` перечислите одно или несколько разных имён полей, общих для обеих сторон. Нужны совпадения по всем компонентам. TypeScript проверяет имена. Приведите значения к одному виду сами, поскольку `1` и `"1"` — разные ключи. При `inner` и `left` совпадение имён вне ключа даёт `Frame.InvalidPlan`. Заранее переименуйте их через `Frame.select`.

`A` и `B` обозначают строки слева и справа. `K` — кортеж общих имён, `How` определяет форму результата. Вынося параметры в переменную, добавьте `as const`. Иначе TypeScript может расширить тип `on` до `string[]` и потерять гарантию непустого списка.

При `how: "inner"` каждая пара совпавших строк даёт одну строку результата. При `how: "left"` остаются и строки слева без пары. Тип каждого неключевого поля справа расширяется до объединения с `null`. Ключ берётся слева один раз. В примере `Frame.Row<typeof plan>` содержит `id: number` и `city: string | null`. Ошибки и сервисы обоих источников сохраняются. Чтобы построить план, исполнитель не нужен.

## Строки слева с парой или без неё

При `how: "semi"` остаётся каждая строка слева хотя бы с одной парой. При `how: "anti"` остаются строки без пары. Оба режима возвращают `A` в порядке левого входа с учётом повторов. Поля справа не добавляются, поэтому неключевые имена могут совпадать. Сохраняются типы ошибок и сервисов обоих входов.

Пусть ключи слева `[1, 1, 2, null]`, а справа `[1, 1, null]`. При `many-to-many` режим semi вернёт `[1, 1]`, а anti вернёт `[2, null]`. С пустым правым входом semi не оставит строк, anti оставит все. Нарушение условия уникальности остановит выдачу в любом режиме.

## Как проверяется кратность

Для справочника с уникальными ключами справа укажите `"many-to-one"`. Для уникальных ключей слева — `"one-to-many"`, с обеих сторон — `"one-to-one"`. Вариант `"many-to-many"` разрешает повторы с обеих сторон. В режимах inner и left две строки слева и три справа с одним ключом дадут шесть пар. Сохраняется порядок строк слева, а внутри каждого совпадения — справа.

`Frame.check` проверяет план без чтения ключей. При запуске дубликат на стороне с ограничением даёт `Frame.DataViolation` с правилом `duplicate-join-key`, даже если у ключа нет пары. Последующие `Frame.preview` и `Frame.limit(0)` не обходят проверку. Уточните ключ с обеих сторон или выберите одну редакцию заранее. При разрешённых дубликатах число строк в режимах inner и left может вырасти.

## Пропуски и пустой вход

Если хотя бы одна часть ключа отсутствует, равна `undefined` или `null`, строка не находит пару и не участвует в проверке уникальности. После успешной проверки пустой левый вход даёт ноль строк. Для левого соединения с пустым справочником нужны имена полей справа, чтобы заполнить их пропусками. Используйте `Frame.fromRows([], { schema })` или проекцию. Одной аннотации типа недостаточно, возможна ошибка `Frame.InvalidPlan` при выполнении.

## Стоимость выполнения

Локальный исполнитель строит в памяти индекс правого входа. Для semi и anti он хранит только различные полные ключи справа. При проверке уникальности слева он также хранит встреченные ключи и отобранные строки до выдачи. На совместимых планах Parquet Polars отклоняет знаковый Int64 и вложенные столбцы в ключах. При inner и left ограничение действует и вне ключей. Во всех режимах действуют ограничения выдачи в JavaScript.

## TypeScript

Перегрузка 1

```ts
<B extends object, BE, BR, const K extends NonEmpty<Name<B>>, How extends JoinOptions["how"]>(right: Frame<B, BE, BR>, options: JoinOn<K, How>): <A extends object, E, R>(left: Frame<A, E, R> & HasKeys<A, K[number]>) => Frame<JoinResult<A, B, K[number], How>, E | BE, R | BR>
```

Перегрузка 2

```ts
<A extends object, B extends object, E, R, BE, BR, const K extends NonEmpty<CommonName<A, B>>, How extends JoinOptions["how"]>(left: Frame<A, E, R>, right: Frame<B, BE, BR>, options: JoinOn<K, How>): Frame<JoinResult<A, B, K[number], How>, E | BE, R | BR>
```

### Типы из сигнатуры

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type Name<A> = Extract<keyof A, string>;
```

```ts
interface JoinOptions {
    readonly on: ReadonlyArray<string>;
    readonly how: "left" | "inner" | "semi" | "anti";
    readonly cardinality: JoinCardinality;
}
```

```ts
type JoinOn<K, How> = {
    readonly on: K;
    readonly how: How;
    readonly cardinality: JoinOptions["cardinality"];
};
```

```ts
type HasKeys<A, K> = [
    K
] extends [
    keyof A
] ? unknown : never;
```

```ts
type JoinResult<A, B, K, How> = How extends "semi" | "anti" ? A : Merge<{
    [P in keyof B as Exclude<P, K | symbol>]: B[P] | (How extends "left" ? null : never);
}, A>;
```

```ts
type Merge<A, B> = Simplify<Omit<A, keyof B> & B>;
```

```ts
type Simplify<A> = {
    [K in keyof A]: A[K];
};
```

```ts
type CommonName<A, B> = Name<A> & keyof B;
```

### Другие пути импорта

- `import type { join } from "@foldy/frame/adapter"` · `typeof join`

## Диагностика

- [`duplicate-join-key`](/foldy/ru/docs/troubleshooting/#duplicate-join-key) — В `Frame.join` повторился ключ на стороне с ограничением. Проверьте версии и состав ключа, прежде чем менять кратность.

## См. также

- [Соединить две таблицы без размножения строк](/foldy/ru/docs/join-tables.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Найти пропущенную цену](/foldy/ru/docs/examples/frame/join.md)
- [У каких продаж есть артикул в каталоге?](/foldy/ru/docs/examples/frame/filter-joins.md)

[`Frame.JoinCardinality`](/foldy/ru/docs/reference/frame/Frame.JoinCardinality.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.concat`](/foldy/ru/docs/reference/frame/Frame.concat.md) · [`Frame.diff`](/foldy/ru/docs/reference/frame/Frame.diff.md) · [`Frame.DataViolation`](/foldy/ru/docs/reference/frame/Frame.DataViolation.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/combine.ts#L16)
