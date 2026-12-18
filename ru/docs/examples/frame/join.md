# Найти пропущенную цену

Левое соединение показывает пропущенную цену. Две цены на один альбом дают DataViolation до подсчёта суммы.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/join.ts
```

При копировании программы добавьте в тот же каталог следующие файлы.

- [shelf.ts](/foldy/ru/docs/examples/frame/shelf.md)

[frame/examples/join.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/join.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { lowStock } from "./shelf.ts"

const orbit = { title: "Orbit", cents: 1400 }
const relay = { title: "Relay", cents: 1200 }
export const quotes = {
  missing: [orbit],
  complete: [orbit, relay],
  duplicate: [orbit, relay, { ...relay, cents: 1250 }],
}

export function match(key: keyof typeof quotes, how: "left" | "inner") {
  return lowStock(3).pipe(
    Frame.join(Frame.fromRows(quotes[key]), { on: ["title"], how, cardinality: "many-to-one" }),
    Frame.collect,
    Effect.result,
  )
}

if (import.meta.main) {
  const results = Effect.all({
    audit: match("missing", "left"),
    pricedOnly: match("missing", "inner"),
    ready: match("complete", "left"),
    ambiguous: match("duplicate", "left"),
  })
  console.log(JSON.stringify(await Effect.runPromise(results.pipe(Effect.provide(Frame.local))), null, 2))
}
```

Соединение находит связанные строки в другой таблице по общему ключу. Решите, сохранять ли записи без пары. Проверьте и дубли ключа, потому что два совпадения могут превратить одну строку в две.

[Соединение и сравнение](/foldy/ru/docs/combine.md)

## API в коде

[`Frame.join`](/foldy/ru/docs/reference/frame/Frame.join.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
