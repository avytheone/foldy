# Frame.TargetExists

`@foldy/frame` · class

В режиме создания по указанному пути `path` уже есть файл. Существующий файл сохраняется и при вызове `Frame.run` для CSV или JSONL, и при вызове `Frame.write` для Parquet.

```ts
import { Frame } from "@foldy/frame"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

const dir = await mkdtemp(join(tmpdir(), "foldy-"))
try {
  const input = join(dir, "in.parquet")
  const output = join(dir, "out.parquet")
  pl.DataFrame({ name: ["Ada"] }).writeParquet(input)
  const scan = (path: string) =>
    Parquet.scan<{ name: string }>(path, { name: true })
  const write = Frame.write(scan(input), Parquet.target(output))
  const test = Effect.gen(function* () {
    yield* write
    const rows = yield* Frame.collect(scan(output))
    const collision = yield* Effect.flip(write)
    return { rows, secondWrite: collision instanceof Frame.TargetExists && collision._tag }
  })
  const result = await Effect.runPromise(test.pipe(Effect.provide(Polars.layer)))
  console.log(JSON.stringify(result))
} finally {
  await rm(dir, { recursive: true })
}
```

Результат

```json
{"rows":[{"name":"Ada"}],"secondWrite":"TargetExists"}
```

## Поведение

Выберите свободное имя или явно запросите замену, если перезапись уместна. Предварительная проверка наличия файла не защищает от одновременной записи. В примере одна выгрузка повторяется во временной папке.

## TypeScript

```ts
new (args: { readonly path: string; }): TargetExists
```

```ts
message: string
_tag: "TargetExists"
path: string
```

- [`Frame.TargetExists._tag`](/foldy/ru/docs/reference/frame/Frame.TargetExists/#member-_tag) — По этому полю `Effect.catchTag` выбирает обработчик. Используйте литерал из типа.
- [`Frame.TargetExists.message`](/foldy/ru/docs/reference/frame/Frame.TargetExists/#member-message) — Текст для диагностики. В программе выбирайте обработчик по тегу и структурированным полям.
- [`Frame.TargetExists.path`](/foldy/ru/docs/reference/frame/Frame.TargetExists/#member-path) — Запрошенный путь назначения, в том числе при работе через временный файл.

### Другие пути импорта

- `import type { TargetExists } from "@foldy/frame/adapter"` · `TargetExists`

## Диагностика

- [`Frame.TargetExists`](/foldy/ru/docs/troubleshooting/#Frame.TargetExists) — Выберите новый путь или явно разрешите замену. Повтор в режиме создания снова приведёт к конфликту.

## См. также

- [Запись CSV и JSONL](/foldy/ru/docs/destinations.md)

[`Frame.write`](/foldy/ru/docs/reference/frame/Frame.write.md) · [`Frame.run`](/foldy/ru/docs/reference/frame/Frame.run.md) · [`Parquet.target`](/foldy/ru/docs/reference/io/Parquet.target.md) · [`Destination.csv`](/foldy/ru/docs/reference/io/Destination.csv.md) · [`Destination.jsonl`](/foldy/ru/docs/reference/io/Destination.jsonl.md) · [`WriteError`](/foldy/ru/docs/reference/io/WriteError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/errors.ts#L16)
