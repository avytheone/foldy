# Frame.DiffRow

`@foldy/frame` · type

Объединение с признаком `kind` для одного изменившегося ключа. Проверьте признак перед обращением к соответствующей версии.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.DiffRow`

## TypeScript

```ts
type DiffRow<Key extends object, Before extends object, After extends object = Before> = {
    readonly kind: "added";
    readonly key: Key;
    readonly before: null;
    readonly after: After;
} | {
    readonly kind: "removed";
    readonly key: Key;
    readonly before: Before;
    readonly after: null;
} | {
    readonly kind: "changed";
    readonly key: Key;
    readonly before: Before;
    readonly after: After;
};
```

- [`Frame.DiffRow.kind`](/foldy/ru/docs/reference/frame/Frame.DiffRow/#member-kind) — Вид изменения. При отсутствии изменений строки нет. По этому полю можно одновременно уточнить типы `before` и `after`.
- [`Frame.DiffRow.key`](/foldy/ru/docs/reference/frame/Frame.DiffRow/#member-key) — Значения полей идентификатора, общих для двух снимков. В каждом снимке ключ должен быть полным и уникальным.
- [`Frame.DiffRow.before`](/foldy/ru/docs/reference/frame/Frame.DiffRow/#member-before) — Сравниваемые поля прежней строки. Для добавленной строки равно `null`. Отсутствующее свойство внутри строки остаётся отсутствующим.
- [`Frame.DiffRow.after`](/foldy/ru/docs/reference/frame/Frame.DiffRow/#member-after) — Сравниваемые поля новой строки. Для удалённой строки равно `null`. При изменении сюда входят и те из сравниваемых полей, которые сохранили свои значения.

### Другие пути импорта

- `import type { DiffRow } from "@foldy/frame/adapter"` · `DiffRow`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

type Change = Frame.DiffRow<{ id: number }, { units: number }>
function delta(row: Change) {
  switch (row.kind) {
    case "added": return row.after.units
    case "removed": return -row.before.units
    case "changed": return row.after.units - row.before.units
  }
}

const changes = Frame.diff(
  Frame.fromRows([{ id: 1, units: 7 }, { id: 2, units: 3 }]),
  Frame.fromRows([{ id: 2, units: 4 }, { id: 3, units: 5 }]),
  { key: ["id"], compare: ["units"] },
)
const read = Frame.collect(changes).pipe(Effect.provide(Frame.local))
const rows = await Effect.runPromise(read)
console.log(JSON.stringify(rows.map(delta)))
```

Результат

```json
[-7,1,5]
```

## Поведение

Объект `key` содержит ключевые поля. При `added` значение `before` равно `null`. При `removed` пропущено значение `after`. При `changed` обе стороны содержат только сравниваемые поля. По умолчанию тип `After` совпадает с `Before`.

## См. также

- [Сравнить два снимка](/foldy/ru/docs/compare-snapshots.md)

[`Frame.diff`](/foldy/ru/docs/reference/frame/Frame.diff.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/combine.ts#L43)
