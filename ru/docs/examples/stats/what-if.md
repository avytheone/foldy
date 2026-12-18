# Менять прогноз без переобучения

При изменении посещаемости, а затем цены через Atom одна модель выдаёт три прогноза продаж — 6,04, 8,29 и 6,79.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/stats/examples/what-if.ts
```

При копировании программы добавьте в тот же каталог следующие файлы.

- [sales.ts](/foldy/ru/docs/examples/stats/sales.md)

[stats/examples/what-if.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/what-if.ts)

```ts
import { Effect, Layer } from "effect"
import { Atom, AtomRegistry } from "effect/reactivity"
import { Frame } from "@foldy/frame"
import { Sales, sales } from "./sales.ts"

// Fit when the runtime starts. Only the schedule changes while the view is mounted.
export function scenario(history = sales) {
  const active = Layer.effect(Sales.Current, Sales.fit(history)).pipe(Layer.provideMerge(Frame.local))
  const app = Atom.runtime(active)

  const shift = Atom.make({ visitors: 25, price: 20 })
  const forecast = app.atom(get => {
    const next = Frame.fromRows([get(shift)])
    return Sales.predict(next).pipe(
      Effect.flatMap(Frame.collect),
    )
  })

  return { shift, forecast }
}

if (import.meta.main) {
  const { shift, forecast } = scenario()
  const read = Atom.getResult(forecast, { suspendOnWaiting: true })
  const compare = Effect.gen(function*() {
    yield* Atom.mount(forecast)
    const early = yield* read
    yield* Atom.set(shift, { visitors: 35, price: 20 })
    const late = yield* read
    yield* Atom.set(shift, { visitors: 35, price: 22 })
    return [...early, ...late, ...(yield* read)]
  })
  console.table(await Effect.runPromise(compare.pipe(Effect.scoped, Effect.provide(AtomRegistry.layer))))
}
```

Реактивный запрос обновляет ответ на экране при изменении входных данных. Атом хранит значение, за которым могут следить другие вычисления. Свяжите фильтр с запросом и предусмотрите обновление после записи данных.

[Реактивные запросы с Effect Atom](/foldy/ru/docs/reactivity.md)

## API в коде

[`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md)
