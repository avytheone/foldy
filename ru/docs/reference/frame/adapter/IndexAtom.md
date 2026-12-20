# IndexAtom

`@foldy/frame/adapter` · type

Скалярная часть метки для поиска. Для чисел исполнитель дополнительно требует конечности. Пропуски в метках недопустимы.

```ts
import type { IndexAtom } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type IndexAtom = string | number | boolean | bigint;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import type { IndexAtom } from "@foldy/frame/adapter"

const keys = [2, 1, 2] satisfies readonly IndexAtom[]
const read = Frame.fromRows([{ id: 1 }, { id: 2 }]).pipe(
  Frame.indexBy("id").loc(keys), Frame.collect, Effect.provide(Frame.local),
)
const rows = await Effect.runPromise(read)
console.log(JSON.stringify(rows.map(r => r.id)))
```

Результат

```json
[2,1,2]
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`Frame.indexBy`](/foldy/ru/docs/reference/frame/Frame.indexBy.md) · [`validateAddress`](/foldy/ru/docs/reference/frame/adapter/validateAddress.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L86)
