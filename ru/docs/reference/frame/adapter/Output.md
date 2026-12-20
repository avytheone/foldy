# Output

`@foldy/frame/adapter` · type

Запрос чтения массива. Просмотр допускает обрезку по `rows`. При полном чтении превышение заданного `maxRows` должно завершиться ошибкой.

```ts
import type { Output } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type Output = {
    readonly _tag: "Preview";
    readonly rows: number;
} | {
    readonly _tag: "Collect";
    readonly maxRows: number | undefined;
};
```

- [`Output._tag`](/foldy/ru/docs/reference/frame/adapter/Output/#member-_tag) — `Preview` запрашивает начало результата. `Collect` возвращает весь результат или ошибку при превышении лимита.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"
import type { Plan, Output } from "@foldy/frame/adapter"

const calls: string[] = []
const log = <E, R>(plan: Plan<E, R>, output: Output) =>
  calls.push(plan._tag + "/" + output._tag)

const traced = Layer.effect(Frame.Executor,
  Frame.Executor.useSync(base => Frame.Executor.of({
    ...base,
    execute: (plan, out) => {
      log(plan, out)
      return base.execute(plan, out)
    },
  })),
).pipe(Layer.provide(Frame.local))

const rows = Frame.fromRows([{ id: 1 }])
const task = Effect.all([Frame.preview(rows, { rows: 1 }), Frame.collect(rows)])
await Effect.runPromise(task.pipe(Effect.provide(traced)))
console.log(JSON.stringify(calls))
```

Результат

```json
["Rows/Preview","Rows/Collect"]
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`Plan`](/foldy/ru/docs/reference/frame/adapter/Plan.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.preview`](/foldy/ru/docs/reference/frame/Frame.preview.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L118)
