# Frame.withArithmetic

`@foldy/frame` · function

Включает точные рациональные промежуточные значения для локальной арифметики над конечными числами binary64. Настройка действует на весь получившийся план.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.withArithmetic(plan, options)
plan.pipe(Frame.withArithmetic(options))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }])
const plan = data.pipe(
  Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }),
  Frame.select($ => ({ value: $.x.add(1e16).sub(1e16) })),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }])
const plan = Frame.withArithmetic(data, { mode: "exact-rational", inputs: "binary64-exact" }).pipe(
  Frame.select($ => ({ value: $.x.add(1e16).sub(1e16) })),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"value":1}]
```

## Поведение

Обе опции из примера обязательны. Исходное значение уже записано JavaScript как binary64, поэтому `0.1` не станет точной десятой долей. Тип остаётся `number`. Для денег начните с целого числа копеек.

Правила пропусков сохраняются. Деление на ноль по-прежнему даёт ошибку. Неконечный операнд может привести к `Frame.DataViolation`. Снимок хранит точные значения. Чтение в массив, выдача потоком и явный вызов `expr.toFloat64` возвращают округлённые числа. Polars отклоняет точный режим.

## TypeScript

Перегрузка 1

```ts
(options: ArithmeticOptions): SameRows
```

Перегрузка 2

```ts
<A extends object, E, R>(self: Frame<A, E, R>, options: ArithmeticOptions): Frame<A, E, R>
```

### Типы из сигнатуры

```ts
interface ArithmeticOptions {
    readonly mode: "exact-rational";
    readonly inputs: "binary64-exact";
}
```

```ts
type SameRows = <A extends object, E, R>(self: Frame<A, E, R>) => Frame<A, E, R>;
```

### Другие пути импорта

- `import type { withArithmetic } from "@foldy/frame/adapter"` · `typeof withArithmetic`

## См. также

- [Арифметика и точность](/foldy/ru/docs/arithmetic.md)

- [Разделить гонорар на семерых](/foldy/ru/docs/examples/frame/royalties.md)

[`expr.toFloat64`](/foldy/ru/docs/reference/frame/expr.toFloat64.md) · [`expr.div`](/foldy/ru/docs/reference/frame/expr.div.md) · [`Frame.ratio`](/foldy/ru/docs/reference/frame/Frame.ratio.md) · [`Frame.materialize`](/foldy/ru/docs/reference/frame/Frame.materialize.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L405)
