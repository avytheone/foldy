# Parquet.target

`@foldy/io` · function

Описывает выходной файл Parquet для `Frame.write`. Создание описания не обращается к файлу.

```ts
import { Parquet } from "@foldy/io"
```

```text
Parquet.target("out.parquet")
Parquet.target("out.parquet", { mode: "replace" })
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

В режиме `"create"` по умолчанию существующий файл вызывает `Frame.TargetExists`. Режим `"replace"` разрешает замену при публикации. Родительская папка должна существовать. Предоставьте `Polars.layer` или совместимый исполнитель с сервисом записи. Слой только для чтения отклонит выгрузку.

## TypeScript

```ts
(path: string, options?: { readonly mode?: Frame.Target["mode"]; }): Frame.Target
```

### Другие пути импорта

- `import { Parquet } from "@foldy/io/files"` · `Parquet.target`

## См. также

- [Запрос к Parquet](/foldy/ru/docs/parquet.md)

- [Составить план отчёта по Parquet](/foldy/ru/docs/examples/io/parquet.md)
- [Сохранить итоги силами Polars](/foldy/ru/docs/examples/polars/write-parquet.md)

[`Frame.write`](/foldy/ru/docs/reference/frame/Frame.write.md) · [`Frame.Target`](/foldy/ru/docs/reference/frame/Frame.Target.md) · [`Polars.layer`](/foldy/ru/docs/reference/polars/Polars.layer.md) · [`Frame.TargetExists`](/foldy/ru/docs/reference/frame/Frame.TargetExists.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/files.ts#L17)
