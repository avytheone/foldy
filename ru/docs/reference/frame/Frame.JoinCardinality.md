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

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const left = Frame.fromRows([{ k: 1 }, { k: 1 }, { k: 2 }, { k: null }])
const right = Frame.fromRows([{ k: 1 }, { k: 1 }, { k: null }])
const cardinality: Frame.JoinCardinality = "many-to-many"
const read = Effect.gen(function*() {
  const kept = yield* left.pipe(Frame.join(right, { on: ["k"], how: "semi", cardinality }), Frame.collect)
  const missing = yield* Frame.collect(Frame.join(left, right, { on: ["k"], how: "anti", cardinality }))
  return { semi: kept.map(r => r.k), anti: missing.map(r => r.k) }
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))))
```

Результат

```json
{"semi":[1,1],"anti":[2,null]}
```

## Поведение

Все четыре режима соединения проверяют обещания по входам, включая ключи без пары. Читайте имена слева направо. При `"one-to-many"` нужны уникальные ключи слева, при `"many-to-one"` — справа. Вариант `"one-to-one"` проверяет обе стороны, `"many-to-many"` допускает повторы на обеих. Если в ключе есть пропуск, строка не находит пару и не участвует в проверке уникальности.

## См. также

- [Соединить две таблицы без размножения строк](/foldy/ru/docs/join-tables.md)

[`Frame.join`](/foldy/ru/docs/reference/frame/Frame.join.md) · [`Frame.DataViolation`](/foldy/ru/docs/reference/frame/Frame.DataViolation.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L20)
