# Frame.fileTarget

`@foldy/frame` · function

Создаёт неизменяемое описание файловой цели с именем формата, путём и режимом записи. Для Parquet есть `Parquet.target`.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.fileTarget("parquet", "result.parquet")
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Frame } from "@foldy/frame"

const target: Frame.Target = Frame.fileTarget("parquet", "out.parquet")
console.log(JSON.stringify(target))
```

Результат

```json
{"kind":"file","format":"parquet","path":"out.parquet","mode":"create"}
```

## Поведение

Режим по умолчанию `"create"` отклоняет существующий путь с `Frame.TargetExists`. Передавайте `mode: "replace"` только для намеренной замены файла. Описание цели не обращается к файлу.

Исполнитель должен поддерживать и план, и цель. Для записи Parquet предоставьте `Polars.layer`. Слой только для чтения даёт `Frame.ExportDenied`. В `Frame.local` нет собственного экспорта. Для CSV или JSON Lines есть `Frame.run` и приёмники Destination.

## TypeScript

```ts
(format: string, path: string, options?: { readonly mode?: Target["mode"]; }): Target
```

### Другие пути импорта

- `import type { fileTarget } from "@foldy/frame/adapter"` · `typeof fileTarget`

## См. также

- [Запрос к Parquet](/foldy/ru/docs/parquet.md)

[`Frame.Target`](/foldy/ru/docs/reference/frame/Frame.Target.md) · [`Parquet.target`](/foldy/ru/docs/reference/io/Parquet.target.md) · [`Frame.write`](/foldy/ru/docs/reference/frame/Frame.write.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/target.ts#L10)
