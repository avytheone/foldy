# Ошибка в третьем чеке

Предпросмотр проходит. Читатель потока видит два названия до SchemaError. При сборе целиком частичного массива нет.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/stream.ts
```

[frame/examples/stream.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/stream.ts)

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"

const Sale = Schema.Struct({ title: Schema.String, units: Schema.Finite })
const feed = Frame.fromStream(Stream.make(
  { title: "Orbit", units: 2 },
  { title: "Dunes", units: 1 },
  { title: "Relay", units: "?" },
), { schema: Sale })

// Each run starts a new subscription to this repeatable stream.
export const readFeed = Effect.gen(function*() {
  const seen: string[] = []
  const preview = yield* Frame.preview(feed, { rows: 2 })
  const stream = yield* Frame.stream(feed).pipe(
    Stream.runForEach(sale => Effect.sync(() => seen.push(sale.title))),
    Effect.result,
  )
  const collect = yield* Frame.collect(feed).pipe(Effect.result)
  return {
    preview,
    seen,
    streamError: stream._tag === "Failure" ? stream.failure._tag : null,
    collectError: collect._tag === "Failure" ? collect.failure._tag : null,
  }
})

if (import.meta.main) console.log(JSON.stringify(await Effect.runPromise(readFeed.pipe(Effect.provide(Frame.local))), null, 2))
```

Что получит ваш код, если ошибка окажется в последней строке? При сборе в массив нужно дождаться всего результата. Поток позволяет обрабатывать первые записи ещё во время чтения. Заранее решите, что делать с уже записанными данными при поздней ошибке.

[Результаты и ошибки](/foldy/ru/docs/results.md)

## API в коде

[`Frame.fromStream`](/foldy/ru/docs/reference/frame/Frame.fromStream.md) · [`Frame.preview`](/foldy/ru/docs/reference/frame/Frame.preview.md) · [`Frame.stream`](/foldy/ru/docs/reference/frame/Frame.stream.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
