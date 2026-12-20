# external

`@foldy/frame/adapter` · function

Строит ленивое описание внешнего источника для исполнителя. Вызывающий код задаёт тип строки и доверенный список столбцов.

```ts
import { external } from "@foldy/frame/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Frame } from "@foldy/frame"
import { external, type ExternalSource } from "@foldy/frame/adapter"

const source: ExternalSource = {
  kind: "archive", location: "batch-1", columns: ["n"],
}
const plan = external<{ n: number }>(source)
console.log(JSON.stringify(Frame.explain(plan).requires))
```

Результат

```json
["archive"]
```

## Поведение

Список столбцов копируется. Файл не открывается, декодер не проверяет `A`. Исполнитель должен распознать `kind` и проверить `location`. Слой `Frame.local` отклоняет такие источники. Для поддерживаемого файлового формата есть `Parquet.scan`.

## TypeScript

```ts
<A extends object>({ kind, location, columns }: ExternalSource): Frame<A>
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`ExternalSource`](/foldy/ru/docs/reference/frame/adapter/ExternalSource.md) · [`Parquet.scan`](/foldy/ru/docs/reference/io/Parquet.scan.md) · [`Frame.check`](/foldy/ru/docs/reference/frame/Frame.check.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/source.ts#L67)
