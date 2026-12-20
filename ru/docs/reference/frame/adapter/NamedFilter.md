# NamedFilter

`@foldy/frame/adapter` · type

Тип класса с отображаемым именем и условием для декодированных строк. Получите его через `Frame.Filter` и передайте класс в `Frame.where`.

```ts
import type { NamedFilter } from "@foldy/frame/adapter"
```

## TypeScript

```ts
interface NamedFilter<A extends object> {
    new (): object;
    readonly [filterKey]: {
        readonly name: string;
        readonly predicate: Predicate<A>;
    };
}
```

### Типы из сигнатуры

```ts
type Predicate<A extends object> = (fields: Fields<A>) => Expr<boolean | null>;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import type { NamedFilter } from "@foldy/frame/adapter"

class Open extends Frame.Filter("lab/Open", {
  requires: { balance: Schema.Number },
  where: $ => $.balance.gt(0),
}) {}
const read = (filter: NamedFilter<{ balance: number }>) =>
  Frame.fromRows([{ balance: 0 }, { balance: 5 }]).pipe(
    Frame.where(filter), Frame.collect, Effect.provide(Frame.local),
  )
console.log(JSON.stringify(await Effect.runPromise(read(Open))))
```

Результат

```json
[{"balance":5}]
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`Frame.Filter`](/foldy/ru/docs/reference/frame/Frame.Filter.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L132)
