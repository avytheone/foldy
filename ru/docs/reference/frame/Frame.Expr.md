# Frame.Expr

`@foldy/frame` · type

Выражение со значением типа `A` в фазе `P`. По умолчанию фаза — `"row"`. Агрегаты используют `"group"`.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Expr`

## TypeScript

```ts
type Expr<A, P extends ExprPhase = "row"> = Expression<A, P>;
```

```ts
eq: <L extends Cell, R extends Missing | ScalarFamily<L>>(this: Expr<L, P>, right: Operand<R, P>) => Expr<boolean | NullIf<L | R>, P>
isIn: <L extends Cell>(this: Expr<L, P>, values: readonly CompatibleScalar<NoInfer<L>>[]) => Expr<boolean | NullIf<L>, P>
fillNull: <L extends Cell, const R extends Missing | CompatibleScalar<NoInfer<L>>>(this: Expr<L, P>, fallback: Operand<R, P>) => Expr<Exclude<L, Missing> | ([Extract<L, Missing>] extends [never] ? never : R), P>
gt: <L extends Ordered | Missing, R extends Missing | ScalarFamily<L>>(this: Expr<L, P>, right: Operand<R, P>) => Expr<boolean | NullIf<L | R>, P>
gte: <L extends Ordered | Missing, R extends Missing | ScalarFamily<L>>(this: Expr<L, P>, right: Operand<R, P>) => Expr<boolean | NullIf<L | R>, P>
lt: <L extends Ordered | Missing, R extends Missing | ScalarFamily<L>>(this: Expr<L, P>, right: Operand<R, P>) => Expr<boolean | NullIf<L | R>, P>
lte: <L extends Ordered | Missing, R extends Missing | ScalarFamily<L>>(this: Expr<L, P>, right: Operand<R, P>) => Expr<boolean | NullIf<L | R>, P>
and: <L extends Predicate, R extends Predicate>(this: Expr<L, P>, right: Operand<R, P>) => Expr<boolean | NullIf<L | R>, P>
or: <L extends Predicate, R extends Predicate>(this: Expr<L, P>, right: Operand<R, P>) => Expr<boolean | NullIf<L | R>, P>
isNull: () => Expr<boolean, P>
isNotNull: () => Expr<boolean, P>
add: <L extends Numeric, R extends Numeric>(this: Expr<L, P>, right: Operand<R, P>) => Expr<number | NullIf<L | R>, P>
sub: <L extends Numeric, R extends Numeric>(this: Expr<L, P>, right: Operand<R, P>) => Expr<number | NullIf<L | R>, P>
mul: <L extends Numeric, R extends Numeric>(this: Expr<L, P>, right: Operand<R, P>) => Expr<number | NullIf<L | R>, P>
div: <L extends Numeric, R extends Numeric>(this: Expr<L, P>, right: Operand<R, P>) => Expr<number | NullIf<L | R>, P>
toFloat64: <L extends Numeric>(this: Expr<L, P>) => Expr<number | Extract<L, Missing>, P>
exp: <L extends Numeric>(this: Expr<L, P>) => Expr<number | NullIf<L>, P>
log: <L extends Numeric>(this: Expr<L, P>) => Expr<number | NullIf<L>, P>
sqrt: <L extends Numeric>(this: Expr<L, P>) => Expr<number | NullIf<L>, P>
asString: <L extends Cell>(this: Expr<L, P>) => Expr<string | NullIf<L>, P>
asc: (this: Expr<Literal, P>) => SortKey<P>
desc: (this: Expr<Literal, P>) => SortKey<P>
```

- [`Frame.Expr.eq`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-eq) — Проверяет равенство без преобразования между строками, числами, логическими значениями и bigint. [Пример](/foldy/ru/docs/reference/frame/expr.eq.md)
- [`Frame.Expr.gt`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-gt) — Проверяет, что значение строго выше порога. Равенство даёт `false`. [Пример](/foldy/ru/docs/reference/frame/expr.gt.md)
- [`Frame.Expr.gte`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-gte) — Проверяет нижнюю границу, включая саму границу. [Пример](/foldy/ru/docs/reference/frame/expr.gte.md)
- [`Frame.Expr.lt`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-lt) — Проверяет верхнюю границу, исключая саму границу. [Пример](/foldy/ru/docs/reference/frame/expr.lt.md)
- [`Frame.Expr.lte`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-lte) — Проверяет, что значение меньше или равно аргументу. [Пример](/foldy/ru/docs/reference/frame/expr.lte.md)
- [`Frame.Expr.isIn`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-isIn) — Проверяет принадлежность к заданному списку скалярных значений. План копирует список при построении выражения. [Пример](/foldy/ru/docs/reference/frame/expr.isIn.md)
- [`Frame.Expr.and`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-and) — Соединяет условия. Достаточно одного ложного ответа, чтобы получить `false`. Два истинных дают `true`. Во всех остальных случаях получается `null`. [Пример](/foldy/ru/docs/reference/frame/expr.and.md)
- [`Frame.Expr.or`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-or) — Проверяет альтернативы. Достаточно одного истинного ответа, чтобы получить `true`. Два ложных дают `false`. В остальных случаях получается `null`. [Пример](/foldy/ru/docs/reference/frame/expr.or.md)
- [`Frame.Expr.isNull`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-isNull) — Даёт `true` для `null`, `undefined` и отсутствующего поля. Ноль, `false`, пустая строка и `NaN` считаются известными значениями. [Пример](/foldy/ru/docs/reference/frame/expr.isNull.md)
- [`Frame.Expr.isNotNull`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-isNotNull) — Возвращает логическое значение. Для `null`, `undefined` или отсутствующего поля оно равно `false`. [Пример](/foldy/ru/docs/reference/frame/expr.isNotNull.md)
- [`Frame.Expr.fillNull`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-fillNull) — Подставляет совместимый литерал или выражение вместо пропуска. Ноль, `false` и пустая строка сохраняются. [Пример](/foldy/ru/docs/reference/frame/expr.fillNull.md)
- [`Frame.Expr.add`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-add) — Прибавляет число к текущему выражению. [Пример](/foldy/ru/docs/reference/frame/expr.add.md)
- [`Frame.Expr.sub`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-sub) — Вычитает аргумент из текущего выражения. Для обратного порядка используйте `Frame.literal(3).sub($.x)`. [Пример](/foldy/ru/docs/reference/frame/expr.sub.md)
- [`Frame.Expr.mul`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-mul) — Перемножает два числовых значения в строке или сводке. [Пример](/foldy/ru/docs/reference/frame/expr.mul.md)
- [`Frame.Expr.div`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-div) — Делит значение на аргумент. Выберите деление, если нулевой знаменатель означает ошибку данных. [Пример](/foldy/ru/docs/reference/frame/expr.div.md)
- [`Frame.Expr.sqrt`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-sqrt) — Вычисляет неотрицательный квадратный корень. Ноль допустим. [Пример](/foldy/ru/docs/reference/frame/expr.sqrt.md)
- [`Frame.Expr.exp`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-exp) — Возводит число e в указанную степень. Большая положительная степень может привести к переполнению. [Пример](/foldy/ru/docs/reference/frame/expr.exp.md)
- [`Frame.Expr.log`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-log) — Вычисляет натуральный логарифм положительного числа. В примере неположительные значения явно заменены на `null`. [Пример](/foldy/ru/docs/reference/frame/expr.log.md)
- [`Frame.Expr.asString`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-asString) — Преобразует скаляр в текст. Пропуск остаётся `null`. [Пример](/foldy/ru/docs/reference/frame/expr.asString.md)
- [`Frame.Expr.toFloat64`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-toFloat64) — Округляет текущее числовое выражение до binary64 перед следующими операциями. Локально различие `undefined` и `null` сохраняется. [Пример](/foldy/ru/docs/reference/frame/expr.toFloat64.md)
- [`Frame.Expr.asc`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-asc) — Создаёт ключ сортировки по возрастанию. Меньшие значения идут первыми. [Пример](/foldy/ru/docs/reference/frame/expr.asc.md)
- [`Frame.Expr.desc`](/foldy/ru/docs/reference/frame/Frame.Expr/#member-desc) — Создаёт ключ сортировки по убыванию. Большие значения идут первыми. [Пример](/foldy/ru/docs/reference/frame/expr.desc.md)

[`expr.eq`](/foldy/ru/docs/reference/frame/expr.eq.md) · [`expr.isIn`](/foldy/ru/docs/reference/frame/expr.isIn.md) · [`expr.fillNull`](/foldy/ru/docs/reference/frame/expr.fillNull.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`expr.gte`](/foldy/ru/docs/reference/frame/expr.gte.md) · [`expr.lt`](/foldy/ru/docs/reference/frame/expr.lt.md) · [`expr.lte`](/foldy/ru/docs/reference/frame/expr.lte.md) · [`expr.and`](/foldy/ru/docs/reference/frame/expr.and.md) · [`expr.or`](/foldy/ru/docs/reference/frame/expr.or.md) · [`expr.isNull`](/foldy/ru/docs/reference/frame/expr.isNull.md) · [`expr.isNotNull`](/foldy/ru/docs/reference/frame/expr.isNotNull.md) · [`expr.add`](/foldy/ru/docs/reference/frame/expr.add.md) · [`expr.sub`](/foldy/ru/docs/reference/frame/expr.sub.md) · [`expr.mul`](/foldy/ru/docs/reference/frame/expr.mul.md) · [`expr.div`](/foldy/ru/docs/reference/frame/expr.div.md) · [`expr.toFloat64`](/foldy/ru/docs/reference/frame/expr.toFloat64.md) · [`expr.exp`](/foldy/ru/docs/reference/frame/expr.exp.md) · [`expr.log`](/foldy/ru/docs/reference/frame/expr.log.md) · [`expr.sqrt`](/foldy/ru/docs/reference/frame/expr.sqrt.md) · [`expr.asString`](/foldy/ru/docs/reference/frame/expr.asString.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`expr.desc`](/foldy/ru/docs/reference/frame/expr.desc.md)

### Типы из сигнатуры

```ts
type Cell = Literal | undefined;
```

```ts
type Missing = null | undefined;
```

```ts
type ScalarFamily<A> = A extends number ? number : A extends bigint ? bigint : A extends string ? string : A extends boolean ? boolean : never;
```

```ts
type Operand<A, P extends ExprPhase> = (A & Literal) | Expr<A, P>;
```

```ts
type NullIf<A> = null extends A ? null : undefined extends A ? null : never;
```

```ts
type CompatibleScalar<A> = [
    A
] extends [
    Missing
] ? Exclude<Literal, null> : ScalarFamily<A>;
```

```ts
type Ordered = number | bigint | string;
```

```ts
type Predicate = boolean | Missing;
```

```ts
type Numeric = number | Missing;
```

### Другие пути импорта

- `import type { Expr } from "@foldy/frame/adapter"` · `Expr`
- `import type { Expr } from "@foldy/frame/selection"` · `Expr`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

type Row = { x: number }
type Phase = Extract<Frame.ExprPhase, "row">
const above = ($: Frame.Fields<Row>): Frame.Expr<boolean, Phase> =>
  $.x.gt(0)
const plan = Frame.fromRows([{ x: 1 }, { x: 0 }]).pipe(
  Frame.summarize($ => ({ n: Frame.countWhere(above($)) })),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"n":1}]
```

## Поведение

Стройте выражения из `$`, литералов и операций. Методы возвращают новые выражения. Операторы JavaScript не могут прочитать будущую строку. Для каждой области входа постройте выражение заново, затем передайте весь фрейм исполнителю.

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

[`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.literal`](/foldy/ru/docs/reference/frame/Frame.literal.md) · [`expr.eq`](/foldy/ru/docs/reference/frame/expr.eq.md) · [`expr.fillNull`](/foldy/ru/docs/reference/frame/expr.fillNull.md) · [`expr.add`](/foldy/ru/docs/reference/frame/expr.add.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md) · [`Frame.SortKey`](/foldy/ru/docs/reference/frame/Frame.SortKey.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L152)
