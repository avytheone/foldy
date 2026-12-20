# Num

`@foldy/frame` · namespace

Числовые преобразования выражений Frame. Для арифметики используйте методы выражений.

```ts
import { Num } from "@foldy/frame"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame, Num } from "@foldy/frame"

const rows = Frame.fromRows([{ delta: -2 }, { delta: 0 }, { delta: null }])
const plan = rows.pipe(Frame.select($ => ({ size: Num.abs($.delta) })))
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))))
```

Результат

```json
[{"size":2},{"size":0},{"size":null}]
```

## TypeScript

[`Num.abs`](/foldy/ru/docs/reference/frame/Num.abs.md)

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

[`Num.abs`](/foldy/ru/docs/reference/frame/Num.abs.md) · [`Frame.ratio`](/foldy/ru/docs/reference/frame/Frame.ratio.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/num.ts#L1)
