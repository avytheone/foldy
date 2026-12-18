# Polars и Parquet

**Polars** — движок, который может прочитать файл, отобрать нужные строки и сгруппировать их до передачи результата программе. Особенно полезен, когда вход большой, а ответ помещается в небольшую таблицу.

**Где выполняется запрос**. В миллионе строк лога встречаются 12 узлов. Нужен один счётчик для каждого.

- Сначала забрать строки → 1 000 000 строк. Для подсчёта в JavaScript сначала придётся получить все записи.
- Сгруппировать в Polars → 12 строк результата. Polars сам читает данные и группирует их. В JavaScript достаточно передать сводку.

Допустим, каждая строка архива содержит один чек. Для отчёта нужны только название альбома и количество продаж. Передадим запрос Polars, чтобы получить по одной итоговой строке на альбом.

## Запустите запрос к архиву

После [подготовки](/foldy/ru/docs/start.md) запустите пример из корня репозитория.

```sh
bun packages/polars/examples/parquet-report.ts
bun packages/polars/examples/write-parquet.ts
```

[Первая программа](/foldy/ru/docs/examples/polars/parquet-report.md) создаёт временный файл с названием, количеством Float64 и номером чека. Локальный и нативный отчёты дают Relay × 3 и Orbit × 2. [Вторая программа](/foldy/ru/docs/examples/polars/write-parquet.md) записывает новый файл Parquet и проверяет его отдельным чтением.

Следующая программа сама создаст и удалит временный файл. Конструктор `pl.DataFrame` нужен только для тестовых данных. Для своего файла передайте путь в `read`.

```ts
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

type Sale = { title: string; units: number }

export const totals = (path: string) =>
  Parquet.scan<Sale>(path, { title: true, units: true }).pipe(
    Frame.where($ => $.units.gt(0)),
    Frame.groupBy($ => ({ title: $.title })),
    Frame.summarize($ => ({ sold: Frame.sum($.units) })),
    Frame.orderBy($ => [$.sold.desc(), $.title.asc()]),
  )

export const read = (path: string) => totals(path).pipe(
  Frame.collect({ maxRows: 100 }),
  Effect.provide(Polars.layerReadOnly),
)

const folder = await mkdtemp(join(tmpdir(), "foldy-"))
try {
  const path = join(folder, "sales.parquet")
  pl.DataFrame({
    title: ["Relay", "Orbit", "Relay", "Mono"],
    units: [2, 2, 1, 0],
  }).withColumns(pl.col("units").cast(pl.Float64)).writeParquet(path)
  console.log(JSON.stringify(await Effect.runPromise(read(path))))
} finally {
  await rm(folder, { recursive: true })
}
```

```json
[{"title":"Relay","sold":3},{"title":"Orbit","sold":2}]
```

Источники и цели Parquet теперь объявляются через [`@foldy/io`](/foldy/ru/docs/parquet.md). При переходе замените `Polars.scanParquet` на `Parquet.scan`, а `Polars.sinkParquet` на `Parquet.target`. Аргументы остались прежними. В `Frame.explain` источник называется `file.parquet`.

`Parquet.scan` описывает **доверенный локальный файл**. Укажите реальные типы полей, допустимость пропусков и диапазоны значений. Построчного декодирования через Effect Schema здесь нет. Используйте путь файловой системы. Пустая строка, NUL, повреждённый Unicode и адреса вроде `s3://`, `file://` или `https://` недопустимы. Отсутствие физического столбца даёт ошибку чтения.

## Выберите исполнителя

| Слой | Возможности |
| --- | --- |
| `Polars.layerReadOnly` | Сбор или предпросмотр. Нативная запись даёт `ExportDenied` до открытия входа. |
| `Polars.layer` | Дополнительно нативная запись через стандартный [FileWriter](/foldy/ru/docs/destinations.md). |
| `Polars.layerWithoutDependencies` | Подключите свой `FileWriter` через `Layer.provide`. Драйверу нужен доступ к временному пути. |

Нативный драйвер загружается при сборке слоя. Polars сам открывает вход независимо от файловой системы сервиса записи. Для выгрузки используйте `totals(path).pipe(Frame.write(Parquet.target(output)), Effect.provide(Polars.layer))`. По умолчанию создаётся новый файл с отказом при совпадении пути. Для замены передайте `{ mode: "replace" }` в `Parquet.target`.

## Проверьте поддержку операций

`Frame.explain` и `Frame.check` не открывают вход. Проверяются план и объявленные столбцы. При запуске драйвер выясняет физические типы и может выполнять дополнительные проверочные запросы. Сбой драйвера сохраняет исходную `cause` в `ExecutionFailed`. Неподдерживаемый план даёт явную ошибку без смены исполнителя.

| Область | Поддержка |
| --- | --- |
| Строки | Фильтры, принадлежность списку, `requireValues`, сортировка, лимиты, срезы, `takeAt` и `Frame.indexBy(…).loc(…)`. Для позиций задайте однозначный порядок. |
| Столбцы | `select`, `derive`, совместимые ветви `Frame.ifElse`, `fillNull` и `asString`. Пропущенное условие выбирает запасную ветвь. |
| Вложенные структуры | Чтение по пути `$.offer.price` или [`price.read($.offer)`](/foldy/ru/docs/optics.md). Если родитель равен `null`, результат тоже `null`. Физический путь проверяется при выполнении. Для обновления сначала выберите поле в отдельный столбец верхнего уровня. |
| Арифметика | `add`, `sub` и `mul` поддерживают выражения. Для `div` в обычной проекции нужен ненулевой числовой литерал. В строках и сводках `Frame.ratio` принимает переменный знаменатель и даёт `null` при нуле. |
| Преобразования | `sqrt`, `log` и `exp` для числовых выражений строки. Для преобразования сводки добавьте следующую проекцию. |
| Группы | `count`, `countWhere`, `nUnique`, `share`, `min`, `max`, `sum`, `mean`, `variance`, `stdDev`, `covariance` и `correlation` с `groupBy` или без него. |
| Несколько входов | `concat` и соединения `inner` или `left` для запросов к Parquet, а также `distinct` и `dropDuplicates`. |
| Только локально | Массивы, потоки, `Frame.run`, снимки, окна, развороты, diff, квантили, взвешенные средние, точные дроби и гистограммы. |

`preview` ограничивает выдачу. `collect({ maxRows })` завершается ошибкой при переполнении. Эти пределы не ограничивают стоимость сортировки или проверки соединения. Прерывание ожидания при подготовке может предотвратить запуск итогового запроса. Уже переданный драйверу нативный вызов может завершиться.

## Обучите и примените модель

Для [статистики](/foldy/ru/docs/stats.md) подходит тот же исполнитель. Вызов `fit` у [объявленной модели](/foldy/ru/docs/models.md) собирает нужные столбцы в памяти. Так же работает `Stats.bootstrapMean` для фрейма. Заранее отфильтруйте данные и задайте `maxRows`. Для воспроизводимого бутстрепа упорядочьте строки по стабильному ключу.

`model.predict` и `model.project` компилируются в нативные выражения строк с проверкой на пропуски и неконечные значения признаков и результата. Используйте свободное имя столбца и числовые поля Float32/64 или целые до 32 бит. Локально обученную модель можно применить к совместимому источнику Parquet. Локальный фрейм диагностики из `Stats.olsInfluence` читайте через `Frame.local`.

Для [дисперсий и ковариаций](/foldy/ru/docs/aggregation.md) порции значений обрабатывает тот же алгоритм, что и у локального исполнителя. Хотя бы одно выражение должно зависеть от строки. Пропуск любого элемента исключает всю пару. Для этих операций не поддерживаются выражения из одних констант и 64-битные целочисленные входы.

## Сохраните 64-битные идентификаторы

Драйвер может округлить соседние знаковые `Int64` до одного числа JavaScript. `collect` и `preview` отклоняют знаковый `Int64` в итоговых столбцах, даже внутри списка, массива или структуры и даже для пустого ответа. Скалярный `UInt64` возвращается как `bigint`. Для поиска по индексу и проверки принадлежности списку в обоих случаях берите bigint.

Выберите безопасные поля или вызовите `$.id.asString()` для точной десятичной записи. Нативная запись из Parquet в Parquet может сохранить знаковые идентификаторы. `Frame.dropDuplicates` сравнивает нативный 64-битный ключ до того, как вы исключите его из результата. Не объявляйте знаковый 64-битный идентификатор как `number`.

## Учтите ограничения типов и соединений

- `concat` с несколькими входами, `distinct` и соединения поддерживают строки, логические значения, Float32/64, целые до 32 бит, UInt64 и null. Знаковый Int64 и вложенные поля здесь не поддержаны. `distinct` проверяет выбранные поля, соединение — даже неключевые. `concat` с одним входом пропускает его без изменений.
- Совместимые числовые ключи и столбцы разных типов расширяются до Float64. UInt64 совместим только с UInt64 или null. Неявного преобразования числа в строку нет. Конфликт физических типов может обнаружиться при запуске даже после успешного check.
- [Ограничения соединения](/foldy/ru/docs/combine.md) проверяются до выдачи, в том числе при нулевом лимите. Порядок задаётся левым, затем правым входом. Ключи с null не образуют пар. Для distinct и ключей соединения NaN совпадает с NaN, а нули разных знаков совпадают. В обычных условиях сравнения с NaN ложны. Сортировка по NaN даёт `DataViolation`.
- `Frame.sum` и `Frame.mean` пропускают null и требуют конечные числа. Они накапливают сумму в двоичных единицах и округляют по завершении. Для накопления в JavaScript могут передаваться порции значений, хотя нативная запись обходится без объектов строк результата. Известные Int64 здесь не поддержаны. UInt64 имеет тип bigint и не проходит числовую проверку. Минимум и максимум принимают бесконечности, но отклоняют NaN.

Для воспроизводимой сверки зафиксируйте типы входов и порядок строк. Движки могут по-разному упорядочивать произвольный Unicode и считать с плавающей точкой. [Сравните один отчёт на четырёх источниках](/foldy/ru/docs/source-parity.md).

[Сравнить результаты на четырёх источниках](/foldy/ru/docs/source-parity.md)

## API в коде

[`Parquet.scan`](/foldy/ru/docs/reference/io/Parquet.scan.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/ru/docs/reference/frame/Frame.sum.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.desc`](/foldy/ru/docs/reference/frame/expr.desc.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Polars.layerReadOnly`](/foldy/ru/docs/reference/polars/Polars.layerReadOnly.md)
