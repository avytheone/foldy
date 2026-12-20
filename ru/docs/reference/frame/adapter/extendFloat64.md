# extendFloat64

`@foldy/frame/adapter` · function

Вычисляет конечные числовые промежуточные значения и по ним добавляет конечные числовые столбцы без перезаписи существующих.

```ts
import { extendFloat64 } from "@foldy/frame/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { rowExpressionScope, extendFloat64 } from "@foldy/frame/adapter"

const input = rowExpressionScope<{ x: number }>()
const bound = rowExpressionScope<{ a: number }>()
const plan = extendFloat64(Frame.fromRows([{ x: 2 }]), {
  _tag: "Extend",
  bindings: { scope: input.scope, entries: [["a", input.fields.x]] },
  columns: { scope: bound.scope, entries: [["y", bound.fields.a.add(1)]] },
})
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"x":2,"y":3}]
```

## Поведение

Используйте разные области для входов и промежуточных имён. Описание `Invalid` или заранее известное совпадение имён даёт `Frame.InvalidPlan`. Совпадение при чтении даёт `projection-column-collision`. Пропуски и неконечные значения дают `finite-projection-binding` или `finite-projection-result`. Ошибки видны при запуске.

## TypeScript

```ts
<A extends object, E, R, N extends string>(input: Frame<A, E, R>, projection: Float64Extension<N>): Frame<A & Readonly<Record<N, number>>, E, R>
```

### Типы из сигнатуры

```ts
type Float64Extension<N extends string = string> = {
    readonly _tag: "Extend";
    readonly bindings: ScopedColumns<number | null | undefined>;
    readonly columns: ScopedColumns<number, N>;
} | {
    readonly _tag: "Invalid";
    readonly message: string;
};
```

## Диагностика

- [`projection-column-collision`](/foldy/ru/docs/troubleshooting/#projection-column-collision) — В строке уже есть поле с именем результата модели. Задайте свободное имя в `as` или имени оси.
- [`finite-projection-binding`](/foldy/ru/docs/troubleshooting/#finite-projection-binding) — Признак модели дал пропуск, нечисловое или неконечное значение. Проверьте выражения и данные при применении.
- [`finite-projection-result`](/foldy/ru/docs/troubleshooting/#finite-projection-result) — Прогноз или координата по оси не конечны. Проверьте масштаб, экспозицию и экстраполяцию.

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`selectFloat64`](/foldy/ru/docs/reference/frame/adapter/selectFloat64.md) · [`ScopedColumns`](/foldy/ru/docs/reference/frame/adapter/ScopedColumns.md) · [`Stats.predict`](/foldy/ru/docs/reference/stats/Stats.predict.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L62)
