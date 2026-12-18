# Обновлять список остатков

При пороге в два экземпляра в списке остаётся Relay. После записи поставки запрос выполняется заново, и список пустеет.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/live-stock.ts
```

[frame/examples/live-stock.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/live-stock.ts)

```ts
import { Effect, Ref } from "effect"
import { Atom, AtomRegistry, Reactivity } from "effect/reactivity"
import { Frame } from "@foldy/frame"

export const opening = [{ title: "Orbit", copies: 2 }, { title: "Relay", copies: 1 }]

// A Ref stands in for a mutable store. Reads and writes share the same runtime.
export const inventory = Effect.gen(function*() {
  const items = yield* Ref.make(opening)
  const shelf = Frame.fromEffect(Ref.get(items))
  const app = Atom.runtime(Frame.local)
  const below = Atom.make(3)
  const low = app.atom(get => {
    const cutoff = get(below)
    return shelf.pipe(Frame.where($ => $.copies.lt(cutoff)), Frame.collect)
  }).pipe(Atom.withReactivity(["shelf"]))

  const restock = app.fn<string>()(title =>
    Ref.updateAndGet(items, rows => rows.map(row =>
      row.title === title ? { ...row, copies: row.copies + 5 } : row,
    )).pipe(Reactivity.mutation(["shelf"])),
  )
  return { below, low, restock }
})

if (import.meta.main) {
  const demo = Effect.gen(function*() {
    const { below, low, restock } = yield* inventory
    yield* Atom.mount(low)
    const read = Atom.getResult(low, { suspendOnWaiting: true })
    const before = yield* read
    yield* Atom.set(below, 2)
    const filtered = yield* read
    yield* Atom.set(restock, "Relay")
    yield* Atom.getResult(restock, { suspendOnWaiting: true })
    return { before, filtered, delivered: yield* read }
  })
  console.log(await Effect.runPromise(demo.pipe(Effect.scoped, Effect.provide(AtomRegistry.layer))))
}
```

Реактивный запрос обновляет ответ на экране при изменении входных данных. Атом хранит значение, за которым могут следить другие вычисления. Свяжите фильтр с запросом и предусмотрите обновление после записи данных.

[Реактивные запросы с Effect Atom](/foldy/ru/docs/reactivity.md)

## API в коде

[`Frame.fromEffect`](/foldy/ru/docs/reference/frame/Frame.fromEffect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.lt`](/foldy/ru/docs/reference/frame/expr.lt.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md)
