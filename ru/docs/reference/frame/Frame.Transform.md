# Frame.Transform

`@foldy/frame` · type

Повторно используемое преобразование строки `A` в `B`. Оба параметра источника остаются обобщёнными, поэтому функция подходит для разных ошибок и сервисов.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Transform`

## TypeScript

```ts
type Transform<A extends object, B extends object = A> = <E, R>(input: Frame<A, E, R>) => Frame<B, E, R>;
```

### Другие пути импорта

- `import type { Transform } from "@foldy/frame/adapter"` · `Transform`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

type Input = { x: number }
type Output = { cost: number }
const price: Frame.Transform<Input, Output> =
  Frame.select($ => ({ cost: $.x.mul(5) }))
const plan = Frame.fromRows([{ x: 2 }]).pipe(price)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"cost":10}]
```

## Поведение

По умолчанию `B` совпадает с `A`. Для проекции с изменением формы укажите выход явно. Если фильтр должен сохранить дополнительные поля разных входов, используйте обобщённый вход или именованный `Frame.Filter`.

## См. также

- [Повторно использовать типизированное преобразование](/foldy/ru/docs/reuse-transform.md)

[`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.Filter`](/foldy/ru/docs/reference/frame/Frame.Filter.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L25)
