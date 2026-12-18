# Свой адаптер

**Адаптер** связывает внешнюю систему с Foldy. Если система отдаёт строки, начните с источника. Если умеет выполнять план запроса, **исполнитель** позволит передать ей часть работы и забрать компактный результат.

<!-- idea:executor -->

SDK кассы возвращает массив. Клиент службы доставки принимает строки. База способна выполнить запрос целиком. Для этих трёх интеграций нужны разные точки входа.

## Выберите подходящий контракт

| Что делает библиотека | Что использовать |
| --- | --- |
| За один вызов отдаёт массив | `Frame.fromEffect` со схемой строки для непроверенных данных |
| Передаёт последовательность записей | `Frame.fromStream` и поток Effect с ресурсами на время подписки |
| Передаёт CSV или JSONL в байтах | `Source.csv` или `Source.jsonl` с `{ name, bytes }` |
| Принимает строки | `Frame.run` и `Sink` из `effect` |
| Выполняет запрос | `Frame.Executor` и типы из `@foldy/frame/adapter` |

Оберните чтение с промисом в `Effect.tryPromise`, чтобы отложить вызов и привести ошибки к типу приложения. Клиент создавайте в слое. Курсор открывайте при подписке и закрывайте при успехе, ошибке и прерывании. В [примере с байтами](../../../io/examples/bytes.ts) нет путей к файлам.

Для именованных операций в `@foldy/frame/adapter` есть тип `ColumnSchemas` для набора обязательных полей и `RequiredColumns<C>` для строки после декодирования. Их используют `Frame.Filter` и [объявления моделей](../../../stats/docs/ru/models.md). Декодируйте исходные данные в источнике.

Если библиотека переэкспортирует весь API, используйте `export { Frame } from "@foldy/frame"`. Для отдельной константы укажите тип явно — `export const table: typeof Frame = Frame`. Без аннотации TypeScript может не собрать переносимый файл `.d.ts` для объекта модуля. В декларациях отдельных запросов могут встречаться ссылки на типы из `@foldy/frame/adapter`.

## Оберните исполнителя

Этот слой считает, сколько строк `collect` и `preview` передают приложению. Для сборки ему нужен существующий `Frame.Executor`.

После [подготовки](start.md) сохраните код в корне проекта и выполните `bun count-rows.ts`.

```ts
import { Effect, Layer, Ref } from "effect"
import { Frame } from "@foldy/frame"

const measured = (count: Ref.Ref<number>) => Layer.effect(
  Frame.Executor,
  Frame.Executor.useSync(base => Frame.Executor.of({
    ...base,
    execute: (plan, output) => base.execute(plan, output).pipe(
      Effect.tap(rows => Ref.update(count, n => n + rows.length)),
    ),
  })),
)

const program = Effect.gen(function*() {
  const count = yield* Ref.make(0)
  const live = measured(count).pipe(Layer.provide(Frame.local))
  const plan = Frame.fromRows([{ title: "Relay" }])
  yield* Frame.collect(plan).pipe(Effect.provide(live))
  return yield* Ref.get(count)
})
console.log(await Effect.runPromise(program))
```

Результат равен `1`. Остальные операции сохранены через spread. [Сравните два слоя](../../examples/executors.ts) на одном плане. При включённой трассировке операции также открывают именованные спаны `Frame.collect`, `Frame.stream`, `Frame.run` и `FileWriter.publish` без записи строк и путей файлов в атрибуты.

## Подключите движок

Для [Parquet](../../../io/docs/ru/parquet.md) используйте готовый контракт из `@foldy/io/files`. Сравните `source.kind` с `parquetKind` и проверьте `source.location` через `isLocalFilePath`. Открывайте один файл по указанному пути без поиска по шаблону и добавления столбцов из каталогов. Выдавайте только объявленные столбцы в порядке `source.columns`.

1. Объявите собственный источник через `external<Row>({ kind, location, columns })` из `@foldy/frame/adapter`. Используйте `decodedStream` только для строк, которые адаптер уже декодировал. AST схемы там описывает поля.
2. Реализуйте `check` и `execute` для `Plan<E, R>` и `Output`. Оставьте `Frame.PlanView` для отображения. Проверяйте поддержку операций до чтения, а лимиты выдачи — на границе результата. Сохраняйте `E` и `R` при запуске.
3. `Frame.Executor.make({ check, execute })` возвращает явный `UnsupportedOperation` для отсутствующих `stream`, `quantile`, `materialize` и `write`. `Frame.Executor.of` требует полной реализации. Зависимости движка вроде драйвера или сервиса записи получайте в `Layer.effect`.
4. Различайте неподдерживаемую операцию и запрет выгрузки. [Политика архива](../../examples/executor-errors.ts) может разрешать квантиль и возвращать `ExportDenied` для исходных строк. Нативный `write` должен сохранять данные внутри движка.

Проверьте пустой вход, позднюю ошибку, досрочную отмену, повторные чтения и точную границу `maxRows`. Сравните поддержанные запросы с `Frame.local` на одинаковых данных. Для ориентира есть [Polars](../../../polars/docs/ru/README.md) и [сверка четырёх источников](../../../stats/docs/ru/source-parity.md).

[Выбрать способ расширения Foldy](extensions.md) · [Изучить и проверить план](execution-model.md)
