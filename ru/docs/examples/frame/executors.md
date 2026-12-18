# Посчитать выданные строки

Оба запуска возвращают одинаковые позиции. Счётчик растёт на две строки только у исполнителя с обёрткой.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/executors.ts
```

При копировании программы добавьте в тот же каталог следующие файлы.

- [shelf.ts](/foldy/ru/docs/examples/frame/shelf.md)

[frame/examples/executors.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/executors.ts)

```ts
import { Effect, Layer, Ref } from "effect"
import { Frame } from "@foldy/frame"
import { lowStock } from "./shelf.ts"

// Build a decorator from the existing executor. Count rows returned by collect and preview.
const counted = (counter: Ref.Ref<number>) => Layer.effect(Frame.Executor, Frame.Executor.useSync(base => Frame.Executor.of({
  ...base,
  execute: (plan, output) => base.execute(plan, output).pipe(
    Effect.tap(rows => Ref.update(counter, n => n + rows.length)),
  ),
})))

const run = Effect.gen(function*() {
  const counter = yield* Ref.make(0)
  const instrumented = counted(counter).pipe(Layer.provide(Frame.local))
  const report = Frame.collect(lowStock(3))
  const plain = yield* report.pipe(Effect.provide(Frame.local))
  const measured = yield* report.pipe(Effect.provide(instrumented))
  return { plain, measured, countedRows: yield* Ref.get(counter) }
})

console.log(JSON.stringify(await Effect.runPromise(run), null, 2))
```

Адаптер связывает внешнюю систему с Foldy. Если система отдаёт строки, начните с источника. Если умеет выполнять план запроса, исполнитель позволит передать ей часть работы и забрать компактный результат.

[Свой адаптер](/foldy/ru/docs/adapters.md)

## API в коде

[`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md) · [`Frame.Executor.of`](/foldy/ru/docs/reference/frame/Frame.Executor.of.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md)
