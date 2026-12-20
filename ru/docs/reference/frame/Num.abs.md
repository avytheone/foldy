# Num.abs

`@foldy/frame` · function

Возвращает модуль числа. Для обязательного числа результат имеет тип number. Операция не принимает bigint.

```ts
import { Num } from "@foldy/frame"
```

```text
Num.abs($.delta)
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame, Num } from "@foldy/frame"

const rows = Frame.fromRows([{ delta: -2 }, { delta: 0 }, { delta: null }])
const plan = rows.pipe(Frame.select($ => ({ size: Num.abs($.delta) })))
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))))
```

Результат

```json
[{"size":2},{"size":0},{"size":null}]
```

## Поведение

Фаза строки или группы сохраняется. Отсутствующее свойство, `undefined` и `null` дают `null`. При известном входе результат известен.

При точном локальном расчёте сохраняется точность числителя и знаменателя. Polars сначала расширяет поддерживаемые числа до Float64. Физические Int64 и UInt64 отклоняются.

## TypeScript

```ts
<A extends number | null | undefined, P extends ExprPhase>(value: Expr<A, P>): Expr<Mapped<A, number>, P>
```

### Типы из сигнатуры

```ts
type Mapped<A, B> = A extends Missing ? null : B;
```

```ts
type Missing = null | undefined;
```

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [На какой день пришлась поправка?](/foldy/ru/docs/examples/frame/preparation.md)

[`Frame.withArithmetic`](/foldy/ru/docs/reference/frame/Frame.withArithmetic.md) · [`expr.toFloat64`](/foldy/ru/docs/reference/frame/expr.toFloat64.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/num.ts#L4)
