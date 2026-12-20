# Свой адаптер

**Адаптер** связывает внешнюю систему с Foldy. Если система отдаёт строки, начните с источника. Если умеет выполнять план запроса, **исполнитель** позволит передать ей часть работы и забрать компактный результат.

**Адаптеры и исполнители**. Новый сервис хранит длительность задач. Что он умеет делать сам?

- Выдать список → Источник. Получите строки и посчитайте среднее локально. Подключать новый движок не требуется.
- Посчитать сводку → Исполнитель. Исполнитель может перевести поддерживаемые шаги плана и вернуть только итог.

SDK кассы возвращает массив. Клиент службы доставки принимает строки. База способна выполнить запрос целиком. Для этих трёх интеграций нужны разные точки входа.

## Выберите подходящий контракт

| Что делает библиотека | Что использовать |
| --- | --- |
| За один вызов отдаёт массив | `Frame.fromEffect` со схемой строки для непроверенных данных |
| Передаёт последовательность записей | `Frame.fromStream` и поток Effect с ресурсами на время подписки |
| Передаёт CSV или JSONL в байтах | `Source.csv` или `Source.jsonl` с `{ name, bytes }` |
| Принимает строки | `Frame.run` и `Sink` из `effect` |
| Выполняет запрос | `Frame.Executor` и типы из `@foldy/frame/adapter` |

Оберните чтение с промисом в `Effect.tryPromise`, чтобы отложить вызов и привести ошибки к типу приложения. Клиент создавайте в слое. Курсор открывайте при подписке и закрывайте при успехе, ошибке и прерывании. В [примере с байтами](/foldy/ru/docs/examples/io/bytes.md) нет путей к файлам.

Для именованных операций в `@foldy/frame/adapter` есть тип `ColumnSchemas` для набора обязательных полей и `RequiredColumns<C>` для строки после декодирования. Их используют `Frame.Filter` и [объявления моделей](/foldy/ru/docs/models.md). Декодируйте исходные данные в источнике.

Если библиотека переэкспортирует весь API, используйте `export { Frame } from "@foldy/frame"`. Для отдельной константы укажите тип явно — `export const table: typeof Frame = Frame`. Без аннотации TypeScript может не собрать переносимый файл `.d.ts` для объекта модуля. В декларациях отдельных запросов могут встречаться ссылки на типы из `@foldy/frame/adapter`.

## Оберните исполнителя

Этот слой считает, сколько строк `collect` и `preview` передают приложению. Для сборки ему нужен существующий `Frame.Executor`.

После [подготовки](/foldy/ru/docs/start.md) сохраните код в корне проекта и выполните `bun count-rows.ts`.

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

Результат равен `1`. Остальные операции сохранены через spread. [Сравните два слоя](/foldy/ru/docs/examples/frame/executors.md) на одном плане. При включённой трассировке операции также открывают именованные спаны `Frame.collect`, `Frame.stream`, `Frame.run` и `FileWriter.publish` без записи строк и путей файлов в атрибуты.

## Подключите движок

Для [Parquet](/foldy/ru/docs/parquet.md) используйте готовый контракт из `@foldy/io/files`. Сравните `source.kind` с `parquetKind` и проверьте `source.location` через `isLocalFilePath`. Открывайте один файл по указанному пути без поиска по шаблону и добавления столбцов из каталогов. Выдавайте только объявленные столбцы в порядке `source.columns`.

1. Объявите собственный источник через `external<Row>({ kind, location, columns })` из `@foldy/frame/adapter`. Используйте `decodedStream` только для строк, которые адаптер уже декодировал. AST схемы там описывает поля.
2. Реализуйте `check` и `execute` для `Plan<E, R>` и `Output`. Оставьте `Frame.PlanView` для отображения. Проверяйте поддержку операций до чтения, а лимиты выдачи — на границе результата. Сохраняйте `E` и `R` при запуске.
3. `Frame.Executor.make({ check, execute })` возвращает явный `UnsupportedOperation` для отсутствующих `stream`, `quantile`, `materialize` и `write`. `Frame.Executor.of` требует полной реализации. Зависимости движка вроде драйвера или сервиса записи получайте в `Layer.effect`.
4. Различайте неподдерживаемую операцию и запрет выгрузки. [Политика архива](/foldy/ru/docs/examples/frame/executor-errors.md) может разрешать квантиль и возвращать `ExportDenied` для исходных строк. Нативный `write` должен сохранять данные внутри движка.

Для [текста, чисел и дат](/foldy/ru/docs/expressions.md) проверьте варианты `Unary` и `Time` в `ScalarNode`. Поле `value` в обоих случаях содержит дочернее выражение. Компилируйте его в текущей области видимости и фазе. Функция `validateTime` из `@foldy/frame/adapter` проверяет настройки без чтения данных. Её шаблон проверяет запись даты и времени. Отдельно проверьте существование даты в календаре. Если движок не поддерживает строгий разбор, явно отклоните такой запрос.

Для [соединения](/foldy/ru/docs/join-tables.md) вызывайте `validateJoin(options, leftNames, rightNames)`. В режимах `semi` и `anti` верните только поля слева и проверьте оба входа, даже если один не добавляет полей в результат. Проверяйте кратность на полных ключах, в том числе без пары. Режим `semi` сохраняет каждое вхождение слева один раз при наличии пары, `anti` при её отсутствии. Неполные ключи не образуют пар. Сохраняйте порядок слева.

В [упорядоченном окне](/foldy/ru/docs/window.md) вызывайте `validateWindowNode(node, operation.owner)` для каждого оконного узла. Отдельно проверяйте режим. У `rowNumber` нет дочернего выражения, у `lag` и `lead` есть положительное смещение по строкам, у всех операций с аргументом есть `value`. Компилируйте аргумент в области входной строки. Сохраняйте порядок при равных ключах, помещайте пропуски в конце сортировки и возвращайте каждую строку на исходную позицию, даже если один объект встретился дважды.

Для [профиля качества](/foldy/ru/docs/quality.md) достаточно обычной общей сводки. Поддержите `Frame.count`, `Frame.countWhere` и `Frame.nUnique`. Даже при пустом источнике возвращайте одну итоговую строку.

Проверьте пустой вход, позднюю ошибку, досрочную отмену, повторные чтения и точную границу `maxRows`. Сравните поддержанные запросы с `Frame.local` на одинаковых данных. Для ориентира есть [Polars](/foldy/ru/docs/polars.md) и [сверка четырёх источников](/foldy/ru/docs/source-parity.md).

[Выбрать способ расширения Foldy](/foldy/ru/docs/extensions.md) · [Изучить и проверить план](/foldy/ru/docs/execution-model.md)

## API в коде

[`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md) · [`Frame.Executor.of`](/foldy/ru/docs/reference/frame/Frame.Executor.of.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md)
