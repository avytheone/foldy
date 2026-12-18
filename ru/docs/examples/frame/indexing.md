# Найти альбом по заявке

Повторная метка возвращает строку ещё раз. Пропущенная метка даёт ошибку. Позиции зависят от порядка строк.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/indexing.ts
```

При копировании программы добавьте в тот же каталог следующие файлы.

- [shelf.ts](/foldy/ru/docs/examples/frame/shelf.md)

[frame/examples/indexing.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/indexing.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { shelf } from "./shelf.ts"

const ranked = shelf.pipe(Frame.orderBy($ => [$.copies.asc(), $.title.asc()]))
const pick = Frame.indexBy("title")
const report = Effect.all({
  requests: ranked.pipe(pick.loc(["Mono", "Relay", "Mono"]), Frame.collect),
  middle: ranked.pipe(Frame.slice(1, 3), Frame.collect),
  extremes: ranked.pipe(Frame.takeAt([-1, 0]), Frame.collect),
  unknown: ranked.pipe(pick.loc(["Unreleased"]), Frame.collect, Effect.result),
})

console.log(JSON.stringify(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))), null, 2))
```

Метка принадлежит записи, а позиция зависит от текущего порядка строк. Чтобы следить за конкретной заявкой, ищите её по номеру. Чтобы узнать, кто следующий в очереди, берите первую строку.

[Строки и выражения](/foldy/ru/docs/queries.md)

## API в коде

[`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.indexBy`](/foldy/ru/docs/reference/frame/Frame.indexBy.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.slice`](/foldy/ru/docs/reference/frame/Frame.slice.md) · [`Frame.takeAt`](/foldy/ru/docs/reference/frame/Frame.takeAt.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
