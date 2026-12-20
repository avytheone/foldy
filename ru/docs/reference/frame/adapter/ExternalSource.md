# ExternalSource

`@foldy/frame/adapter` · type

Описывает источник через вид, местоположение и объявленные имена полей. Конструирование объекта не читает данные.

```ts
import type { ExternalSource } from "@foldy/frame/adapter"
```

## TypeScript

```ts
interface ExternalSource {
    readonly kind: string;
    readonly location: string;
    readonly columns: ReadonlyArray<string>;
}
```

- [`ExternalSource.kind`](/foldy/ru/docs/reference/frame/adapter/ExternalSource/#member-kind) — Обозначение, по которому исполнитель выбирает обработчик источника. Видно и в `Frame.explain`.
- [`ExternalSource.location`](/foldy/ru/docs/reference/frame/adapter/ExternalSource/#member-location) — Адрес для соответствующего обработчика. При создании описания источник не открывается.
- [`ExternalSource.columns`](/foldy/ru/docs/reference/frame/adapter/ExternalSource/#member-columns) — Имена полей из объявления внешнего источника. Нужны для проверки плана до запуска.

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

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`external`](/foldy/ru/docs/reference/frame/adapter/external.md) · [`Parquet.scan`](/foldy/ru/docs/reference/io/Parquet.scan.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L80)
