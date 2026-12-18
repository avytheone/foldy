# Сверить поставку

У Orbit и Relay снова по шесть экземпляров. Mono исчез, появился Signals. Количество Dunes не изменилось, поэтому в сравнении его нет.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/delivery.ts
```

При копировании программы добавьте в тот же каталог следующие файлы.

- [shelf.ts](/foldy/ru/docs/examples/frame/shelf.md)

[frame/examples/delivery.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/delivery.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { shelf } from "./shelf.ts"

// A new release arrived in place of Mono. The expected delivery was just Orbit and Relay.
const after = Frame.fromRows([
  { title: "Relay", copies: 6 },
  { title: "Orbit", copies: 6 },
  { title: "Dunes", copies: 6 },
  { title: "Signals", copies: 2 },
])

const changes = shelf.pipe(
  Frame.diff(after, { key: ["title"], compare: ["copies"] }),
  Frame.collect,
)

console.log(JSON.stringify(await Effect.runPromise(changes.pipe(Effect.provide(Frame.local))), null, 2))
```

При сравнении снимков ключ определяет, какая запись осталась той же самой. Выберите поля для сравнения, чтобы отличить изменение значения от появления и исчезновения записи.

[Соединение и сравнение](/foldy/ru/docs/combine.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.diff`](/foldy/ru/docs/reference/frame/Frame.diff.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
