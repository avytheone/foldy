# isLocalFilePath

`@foldy/io` · function

Синхронно проверяет синтаксис пути. Подходит непустая корректная строка без NUL и начальной схемы URI с `://`.

```ts
import { isLocalFilePath } from "@foldy/io"
```

```text
isLocalFilePath("orders.csv")
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { isLocalFilePath } from "@foldy/io"

const paths = ["rows.csv", "https://example.org/rows.csv", ""]
console.log(JSON.stringify(paths.map(isLocalFilePath)))
```

Результат

```json
[true,false,false]
```

## Поведение

Результат не подтверждает существование, доступность, нормализацию или нахождение пути внутри определённой папки. Файлы не читаются.

## TypeScript

```ts
(file: unknown): boolean
```

### Другие пути импорта

- `import { isLocalFilePath } from "@foldy/io/files"` · `isLocalFilePath`

## См. также

- [Чтение JSON Lines](/foldy/ru/docs/io.md)

[`Source.csv`](/foldy/ru/docs/reference/io/Source.csv.md) · [`FileTarget`](/foldy/ru/docs/reference/io/FileTarget.md) · [`Parquet.scan`](/foldy/ru/docs/reference/io/Parquet.scan.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/io/src/options.ts#L2)
