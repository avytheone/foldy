# Address

`@foldy/frame/adapter` · type

Один из трёх запросов по позициям или меткам. У `Slice` явно есть конец, который может быть `undefined`. Внутри `Loc` метки представлены кортежами даже для одного ключа.

```ts
import type { Address } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type Address = {
    readonly _tag: "Slice";
    readonly start: number;
    readonly end: number | undefined;
} | {
    readonly _tag: "TakeAt";
    readonly positions: ReadonlyArray<number>;
} | {
    readonly _tag: "Loc";
    readonly fields: ReadonlyArray<string>;
    readonly keys: ReadonlyArray<ReadonlyArray<IndexAtom>>;
};
```

- [`Address._tag`](/foldy/ru/docs/reference/frame/adapter/Address/#member-_tag) — `Slice` выбирает диапазон, `TakeAt` — позиции, `Loc` — ключи индекса. По тегу определите доступные параметры.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { validateAddress, type Address } from "@foldy/frame/adapter"

const address: Address = { _tag: "TakeAt", positions: [-1, 0] }
validateAddress(address, undefined)
console.log(JSON.stringify(address.positions))
```

Результат

```json
[-1,0]
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`validateAddress`](/foldy/ru/docs/reference/frame/adapter/validateAddress.md) · [`Frame.slice`](/foldy/ru/docs/reference/frame/Frame.slice.md) · [`Frame.takeAt`](/foldy/ru/docs/reference/frame/Frame.takeAt.md) · [`Frame.indexBy`](/foldy/ru/docs/reference/frame/Frame.indexBy.md) · [`IndexAtom`](/foldy/ru/docs/reference/frame/adapter/IndexAtom.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L87)
