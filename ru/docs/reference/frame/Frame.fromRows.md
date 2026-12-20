# Frame.fromRows

`@foldy/frame` · function

Создаёт ленивый фрейм из массива. Если передать схему строки, при каждом чтении она декодирует массив.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.fromRows(rows)
Frame.fromRows(encoded, { schema: Row })
```

Результат `Frame<A>  |  Frame<A, Schema.SchemaError, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Row = Schema.Struct({ n: Schema.NumberFromString })
const plan = Frame.fromRows([{ n: "4" }], { schema: Row })

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"n":4}]
```

## Какой тип получит строка?

Первая перегрузка принимает типизированные объекты. TypeScript выводит `A` по массиву, включая объединения разных форм. Проверки данных нет. Для пустого массива укажите тип явно, например `Frame.fromRows<{ id: number }>([])`. Для отдельных значений есть `Frame.fromValues`.

При наличии схемы `I` обозначает входную строку в исходном формате, а `A` — результат декодирования. Благодаря `NoInfer<I>` кодек определяет ожидаемый входной тип. Компилятор должен знать форму входного массива. Для данных типа `unknown` используйте `Frame.fromEffect` со схемой.

## Поведение

Пустой массив даёт ноль строк. Без декодера сохраняются `null`, `undefined` и отсутствие свойства. Локальный исполнитель хранит ссылку на исходный массив. Изменения могут повлиять на следующее чтение. Не меняйте входные данные. Схема также сообщает левому соединению, какие столбцы заполнить, если массив пуст.

## Ограничения и ошибки

Допустимые пропуски определяет кодек. Декодирование всего массива может завершиться с `SchemaError`, даже если ниже запрошена одна строка. При чтении предоставьте сервисы декодера `R`. Используйте `Frame.local`. Polars требует поддерживаемый внешний источник.

## TypeScript

Перегрузка 1

```ts
<A extends object>(rows: ReadonlyArray<A>): Frame<A>
```

Перегрузка 2

```ts
<A extends object, R = never, I = A>(rows: ReadonlyArray<NoInfer<I>>, options: { readonly schema: Schema.ConstraintCodec<A, I, R, unknown>; }): Frame<A, Schema.SchemaError, R>
```

### Другие пути импорта

- `import type { fromRows } from "@foldy/frame/adapter"` · `typeof fromRows`

## См. также

- [Строки, столбцы и схемы](/foldy/ru/docs/rows-and-schemas.md)

- [Что заканчивается на полке?](/foldy/ru/docs/examples/frame/shelf.md)
- [Каждый артикул указывает на одну строку?](/foldy/ru/docs/examples/quality/profile.md)
- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)

[`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Frame.fromEffect`](/foldy/ru/docs/reference/frame/Frame.fromEffect.md) · [`Frame.fromStream`](/foldy/ru/docs/reference/frame/Frame.fromStream.md) · [`Frame.Row`](/foldy/ru/docs/reference/frame/Frame.Row.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/source.ts#L13)
