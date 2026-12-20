# Selection.withOptics

`@foldy/frame/selection` · function

Возвращает новую структуру Effect с типизированным методом `optic`. Интерфейс исходной схемы сохраняется.

```ts
import { Selection } from "@foldy/frame/selection"
```

```text
const Row = Schema.Struct(fields).pipe(Selection.withOptics)
Row.optic("x")
Row.optic($ => $.x)
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"

const Row = Schema.Struct({ x: Schema.Number }).pipe(Selection.withOptics)
const x = Row.optic($ => $.x)
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const condition = Selection.where(Row, $ => $.x.gt(1))
const plan = data.pipe(Frame.select(condition.select(x)))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"x":3}]
```

## Поведение

Выберите одно обязательное скалярное свойство декодированной структуры Effect. Значение может допускать `null`. Необязательное поле, вложенный объект или объединение нескольких имён не подойдут для записи в один столбец. Здесь схема описывает типы и не декодирует данные заново.

Функция выбора получает имена полей для автодополнения. Значений строк и выражений в ней нет. При выборе несуществующего ключа во время выполнения возникнет синхронный `TypeError`.

## TypeScript

```ts
<C extends Schema.Struct.Fields>(schema: Schema.Struct<C>): WithOptics<C>
```

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

- [Какие ценники заменить?](/foldy/ru/docs/examples/frame/optics.md)
- [Сравнить цены пластинок в наличии](/foldy/ru/docs/examples/stats/offer-prices.md)
- [Ограничить историю 70-м днём](/foldy/ru/docs/examples/forecast/week-11.md)

[`WithOptics`](/foldy/ru/docs/reference/frame/selection/WithOptics.md) · [`Frame.field`](/foldy/ru/docs/reference/frame/Frame.field.md) · [`Selection.where`](/foldy/ru/docs/reference/frame/selection/Selection.where.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L89)
