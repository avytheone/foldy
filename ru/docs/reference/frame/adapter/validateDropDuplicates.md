# validateDropDuplicates

`@foldy/frame/adapter` · function

Проверяет уникальные непустые имена ключей и нормализованное правило `keep`. Для режима по умолчанию явно передайте `"first"`.

```ts
import { validateDropDuplicates } from "@foldy/frame/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { validateDropDuplicates } from "@foldy/frame/adapter"

const options = { by: ["id"], keep: "first" } as const
validateDropDuplicates(options, new Set(["id"]))
console.log(JSON.stringify(options.keep))
```

Результат

```json
"first"
```

## Поведение

Синхронная проверка. Неверные параметры вызывают исключение `Frame.InvalidPlan` даже без строк. Исполнитель должен перенести его в канал ошибок Effect. Данные здесь не проверяются.

Множество имён означает, что столбцы известны. Для неизвестной схемы передайте `undefined`. Пустое множество и неизвестная схема имеют разный смысл.

## TypeScript

```ts
(options: DropDuplicatesOptions, declared: ColumnNames): void
```

### Типы из сигнатуры

```ts
interface DropDuplicatesOptions {
    readonly by: ReadonlyArray<string>;
    readonly keep: "first" | "last" | "none";
}
```

```ts
type ColumnNames = ReadonlySet<string> | undefined;
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`Frame.dropDuplicates`](/foldy/ru/docs/reference/frame/Frame.dropDuplicates.md) · [`validateAddress`](/foldy/ru/docs/reference/frame/adapter/validateAddress.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/distinct.ts#L53)
