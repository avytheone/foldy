# Подменить отключённую кассу

Для проверки достаточно исполнителя. Слой кассы определяет, получим мы отчёт или обработаем TillOffline.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/layers.ts
```

[frame/examples/layers.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/layers.ts)

```ts
import { Context, Data, Effect, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"

class TillOffline extends Data.TaggedError("TillOffline") {}
class Till extends Context.Service<Till, {
  readonly read: Effect.Effect<unknown, TillOffline>
}>()("side-b/Till") {}

const Sale = Schema.Struct({ title: Schema.String, units: Schema.fromJsonString(Schema.Finite) })
const sales = Frame.fromEffect(Till.use(till => till.read), { schema: Sale })
const paid = sales.pipe(Frame.where($ => $.units.gt(0)))

const fixtures = Layer.succeed(Till, {
  read: Effect.succeed([{ title: "Orbit", units: "2" }]),
})
const offline = Layer.succeed(Till, { read: Effect.fail(new TillOffline()) })

export const tryTills = Effect.gen(function*() {
  // The check runs before we supply any implementation of Till.
  yield* Frame.check(paid)

  const report = Frame.collect(paid)
  const open = yield* report.pipe(Effect.provide(fixtures))
  const closed = yield* report.pipe(
    Effect.provide(offline),
    Effect.catchTag("TillOffline", error => Effect.succeed({
      reason: error._tag,
      message: "Try again after the till reconnects.",
    })),
  )
  return { open, closed }
})

if (import.meta.main) {
  console.log(await Effect.runPromise(tryTills.pipe(Effect.provide(Frame.local))))
}
```

Сервис описывает, что нужно программе, например способ читать заявки. Слой предоставляет реализацию и может отвечать за время её жизни. При запуске можно подключить реальный клиент или локальную замену для тестов.

[Сервисы и слои](/foldy/ru/docs/layers.md)

## API в коде

[`Frame.fromEffect`](/foldy/ru/docs/reference/frame/Frame.fromEffect.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`Frame.check`](/foldy/ru/docs/reference/frame/Frame.check.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
