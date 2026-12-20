# Frame.Target

`@foldy/frame` · type

Описание места назначения для записи силами исполнителя. Сейчас доступен вид цели `"file"`.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Target`

## TypeScript

```ts
interface Target {
    readonly kind: "file";
    readonly format: string;
    readonly path: string;
    readonly mode: "create" | "replace";
}
```

- [`Frame.Target.path`](/foldy/ru/docs/reference/frame/Frame.Target/#member-path) — Локальный путь назначения, заданный при вызове. Относительный путь отсчитывается от рабочего каталога.
- [`Frame.Target.mode`](/foldy/ru/docs/reference/frame/Frame.Target/#member-mode) — В режиме `create` существующий файл вызывает `Frame.TargetExists`. Режим `replace` допускает замену в момент публикации.
- [`Frame.Target.kind`](/foldy/ru/docs/reference/frame/Frame.Target/#member-kind) — Нативная файловая цель для `Frame.write`.
- [`Frame.Target.format`](/foldy/ru/docs/reference/frame/Frame.Target/#member-format) — Идентификатор формата для исполнителя. Для Parquet его задаёт `Parquet.target`.

### Другие пути импорта

- `import type { Target } from "@foldy/frame/adapter"` · `Target`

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

## См. также

- [Запрос к Parquet](/foldy/ru/docs/parquet.md)

[`Frame.fileTarget`](/foldy/ru/docs/reference/frame/Frame.fileTarget.md) · [`Parquet.target`](/foldy/ru/docs/reference/io/Parquet.target.md) · [`Frame.write`](/foldy/ru/docs/reference/frame/Frame.write.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/target.ts#L2)
