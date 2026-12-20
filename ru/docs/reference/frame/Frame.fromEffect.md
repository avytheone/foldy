# Frame.fromEffect

`@foldy/frame` · function

Описывает повторяемое чтение массива. Локальный исполнитель запускает Effect при каждом чтении источника.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.fromEffect(read)
Frame.fromEffect(unknownInput, { schema: Row })
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

let reads = 0
const plan = Frame.fromEffect(Effect.sync(() => [{ n: ++reads }]))
const summarize = (snapshot: Frame.Materialized<{ n: number }>) => Effect.all([
  Frame.collect(snapshot),
  Frame.preview(snapshot, { rows: 1 }),
])
const report = Frame.withMaterialized(plan, summarize)
const rows = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify({ rows, reads }))
```

Результат

```json
{"rows":[[{"n":1}],[{"n":1}]],"reads":1}
```

## Поведение

Для Effect с массивом типизированных объектов кодек не нужен. Если формат данных неизвестен, передайте схему одной строки. Декодер проверит весь массив и определит допустимость пропусков. Пустой массив даст ноль строк.

В результате остаются `E` и `R` чтения. Перегрузка со схемой добавляет `SchemaError` и сервисы декодера. Вызов `Frame.check` не запускает чтение. В примере снимок позволяет обойтись одним запуском.

## TypeScript

Перегрузка 1

```ts
<A extends object, E, R>(read: Effect.Effect<ReadonlyArray<A>, E, R>): Frame<A, E, R>
```

Перегрузка 2

```ts
<A extends object, E, R, SR>(read: Effect.Effect<unknown, E, R>, options: { readonly schema: Schema.ConstraintDecoder<A, SR>; }): Frame<A, E | Schema.SchemaError, R | SR>
```

### Другие пути импорта

- `import type { fromEffect } from "@foldy/frame/adapter"` · `typeof fromEffect`

## См. также

- [Проверить пакет внешних данных](/foldy/ru/docs/validate-input.md)

- [Подменить отключённую кассу](/foldy/ru/docs/examples/frame/layers.md)
- [Обновлять список остатков](/foldy/ru/docs/examples/frame/live-stock.md)
- [Согласовать два расчёта](/foldy/ru/docs/examples/frame/snapshot.md)

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.fromStream`](/foldy/ru/docs/reference/frame/Frame.fromStream.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/source.ts#L33)
