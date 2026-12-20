# validateJoin

`@foldy/frame/adapter` · function

Проверяет вид соединения, кратность и общие ключи. Для semi и anti возвращает столбцы слева даже при совпадении неключевых имён. Для inner и left отклоняет известные конфликты имён и возвращает объединение или `undefined` при неизвестной стороне.

```ts
import { validateJoin } from "@foldy/frame/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { validateJoin } from "@foldy/frame/adapter"

const columns = validateJoin(
  { on: ["id"], how: "left", cardinality: "many-to-one" },
  new Set(["id", "n"]), new Set(["id", "city"]),
)
console.log(JSON.stringify(Array.from(columns ?? [])))
```

Результат

```json
["id","n","city"]
```

## Поведение

Синхронная проверка. Неверные параметры вызывают исключение `Frame.InvalidPlan` даже без строк. Исполнитель должен перенести его в канал ошибок Effect. Данные здесь не проверяются.

Множество имён означает, что столбцы известны. Для неизвестной схемы передайте `undefined`. Пустое множество и неизвестная схема имеют разный смысл.

## TypeScript

```ts
(options: JoinOptions, left: ColumnNames, right: ColumnNames): ColumnNames
```

### Типы из сигнатуры

```ts
interface JoinOptions {
    readonly on: ReadonlyArray<string>;
    readonly how: "left" | "inner" | "semi" | "anti";
    readonly cardinality: JoinCardinality;
}
```

```ts
type ColumnNames = ReadonlySet<string> | undefined;
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`Frame.join`](/foldy/ru/docs/reference/frame/Frame.join.md) · [`Frame.JoinCardinality`](/foldy/ru/docs/reference/frame/Frame.JoinCardinality.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/join.ts#L30)
