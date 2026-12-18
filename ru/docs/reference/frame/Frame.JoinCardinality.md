# Frame.JoinCardinality

`@foldy/frame` · type

Описывает ограничения на повторы ключей при соединении. Для каждого соединения выберите кратность явно.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.JoinCardinality`

## TypeScript

```ts
type JoinCardinality = "one-to-one" | "one-to-many" | "many-to-one" | "many-to-many";
```

### Другие пути импорта

- `import type { JoinCardinality } from "@foldy/frame/adapter"` · `JoinCardinality`

## Исполняемый пример

[Подготовьте окружение](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в корне и выполните `bun main.ts`.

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

Результат

```json
[{"id":1,"city":"Lima"},{"id":2,"city":null}]
```

## Поведение

Читайте имена слева направо. При `"one-to-many"` нужны уникальные ключи слева, при `"many-to-one"` — справа. Вариант `"one-to-one"` проверяет обе стороны, `"many-to-many"` допускает повторы на обеих. Если в ключе есть пропуск, строка не находит пару и не участвует в проверке уникальности.

## См. также

- [Соединить две таблицы без размножения строк](/foldy/ru/docs/join-tables.md)

[`Frame.join`](/foldy/ru/docs/reference/frame/Frame.join.md) · [`Frame.DataViolation`](/foldy/ru/docs/reference/frame/Frame.DataViolation.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L20)
