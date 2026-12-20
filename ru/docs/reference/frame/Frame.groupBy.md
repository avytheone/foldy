# Frame.groupBy

`@foldy/frame` · function

Задаёт признаки группы. Следом соберите сводку, чтобы получить по строке на каждую встреченную комбинацию ключей.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.groupBy(plan, $ => ({ region: $.region }))
plan.pipe(Frame.groupBy($ => ({ region: $.region })))
```

Результат `Frame.Grouped<A, Keys, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const readings = Frame.fromRows([
  { site: "B", x: 1 }, { site: "A", x: 3 }, { site: "B", x: 7 },
])
const plan = readings.pipe(
  Frame.groupBy($ => ({ sensor: $.site })),
  Frame.summarize($ => ({ peak: Frame.max($.x) })),
  Frame.orderBy($ => [$.sensor.asc()]),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const readings = Frame.fromRows([
  { site: "B", x: 1 }, { site: "A", x: 3 }, { site: "B", x: 7 },
])
const plan = Frame.groupBy(readings, $ => ({ sensor: $.site })).pipe(
  Frame.summarize($ => ({ peak: Frame.max($.x) })),
  Frame.orderBy($ => [$.sensor.asc()]),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"sensor":"A","peak":3},{"sensor":"B","peak":7}]
```

## Задайте имена ключей

Каждое свойство объекта, который вернула функция, становится ключом. Значением может быть выражение строки, включая сравнение или вычисленную категорию. TypeScript выводит имена и типы ключей отдельно от входной строки `A`. Для двух ключей на каждую различную пару приходится отдельное состояние агрегатов.

В следующем вызове `Frame.summarize` доступны исходные поля, в том числе не входящие в ключ. Читать сгруппированный запрос напрямую нельзя. TypeScript отклонит вызов, а при обходе проверки локальный исполнитель вернёт `Frame.InvalidPlan`.

## Поведение

Значение `null` в ключе тоже образует группу. Если все виды пропуска должны совпасть, приведите их к одному значению через `expr.fillNull` до группировки. На пустом входе нет групп даже с пустым объектом ключей. Для гарантированной строки итога пропустите `groupBy`.

Ленивый шаг сохраняет `E` и `R`. Локальный исполнитель хранит состояние каждого ключа до конца чтения. Polars поддерживает группировку по совместимым выражениям над Parquet. Порядок выдачи не гарантирован. Отсортируйте сводку через `Frame.orderBy`.

## TypeScript

Перегрузка 1

```ts
<A extends object, const P extends Projection>(build: Build<A, P>): <E, R>(self: Frame<A, E, R>) => Grouped<A, Values<P>, E, R>
```

Перегрузка 2

```ts
<A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, build: Build<A, P>): Grouped<A, Values<P>, E, R>
```

### Типы из сигнатуры

```ts
type Projection<P extends ExprPhase = "row"> = {
    readonly [column: string]: Expr<unknown, P>;
    readonly [column: symbol]: never;
};
```

```ts
type Build<A extends object, P> = (fields: Fields<A>) => P;
```

```ts
type Values<P> = {
    readonly [K in keyof P]: ExprValue<P[K]>;
};
```

### Другие пути импорта

- `import type { groupBy } from "@foldy/frame/adapter"` · `typeof groupBy`

## См. также

- [Сгруппировать запросы и посчитать долю](/foldy/ru/docs/group-report.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Какая доля продаж у участников клуба?](/foldy/ru/docs/examples/frame/groups.md)
- [Разделить продажи по каналам](/foldy/ru/docs/examples/frame/pivot.md)

[`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.Grouped`](/foldy/ru/docs/reference/frame/Frame.Grouped.md) · [`Frame.distinct`](/foldy/ru/docs/reference/frame/Frame.distinct.md) · [`Frame.window`](/foldy/ru/docs/reference/frame/Frame.window.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`ExprValue`](/foldy/ru/docs/reference/frame/adapter/ExprValue.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L250)
