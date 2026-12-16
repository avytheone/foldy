# Справочник API

Здесь собраны типы, методы и ошибки Foldy. У каждого раздела есть ссылки на руководство и пример на TypeScript.

<!-- interactive:api-search -->

| Импорт | Разделы |
| --- | --- |
| [`@foldy/frame`](#источники-frame) | [Запросы](#строки-столбцы-и-выражения), [агрегации](#группы-и-ряды), [соединения](#объединение-и-форма) и [выполнение](#выполнение-и-проверка) |
| [`@foldy/io`](#csv-и-json-lines) | CSV, JSON Lines, потоки байтов и [файловые сервисы](#файловые-сервисы) |
| [`@foldy/polars`](#polars-и-parquet) | Чтение Parquet, нативная запись и слои исполнителя |
| [`@foldy/stats`](../../../stats/docs/ru/stats-api.md) | [Классы моделей](#классы-моделей), [распределения](../../../stats/docs/ru/stats-api.md#конструкторы-распределений), [тесты](../../../stats/docs/ru/stats-api.md#тесты-и-интервалы) и [диагностика](../../../stats/docs/ru/stats-api.md#диагностика-и-главные-компоненты) |
| [`@foldy/forecast`](../../../forecast/docs/ru/forecast-api.md) | [Временные ряды](../../../forecast/docs/ru/README.md), [сглаживание](../../../forecast/docs/ru/smoothing.md), [ARIMA](../../../forecast/docs/ru/arima.md) и [проверка прогнозов](../../../forecast/docs/ru/backtesting.md) |
| [`effect/reactivity`](#реактивные-запросы) | Подключение запросов и прогнозов к Effect Atom |

## Классы моделей

Объявите `class Sales extends Stats.Ols(id, options) {}` для линейной регрессии. Для вероятностей и счётных данных используйте `Stats.Glm`, для главных компонент — `Stats.Pca`. Имена `Sales` и `Profile` вы выбираете сами. [Параметры классов](../../../stats/docs/ru/stats-api.md#объявления-моделей) · [Руководство](../../../stats/docs/ru/models.md) · [sales.ts](../../../stats/examples/sales.ts)

| Метод или свойство | Вход | Результат |
| --- | --- | --- |
| `Sales.fit` | `history` | Effect с независимо обученной моделью. Нужны столбцы `requires` и `trainOnly`. Есть формы `history.pipe(Sales.fit)` и `Stats.fit(history, Sales)`. |
| `Sales.predict` | `next` | Effect получает модель из `Sales.Current` и возвращает ленивый фрейм. Достаточно столбцов `requires`. |
| `model.predict` | `next` | Ленивый фрейм от конкретной модели. Добавляет столбец `as`, по умолчанию `prediction`. Запустите через `Frame.collect`. [Для временных рядов](../../../forecast/docs/ru/forecast-api.md#Demand.predict) вызов принимает горизонт и возвращает Effect. |
| `Sales.Current` | — | Сервис текущей модели. Передайте `Layer.effect(Sales.Current, Sales.fit(history))` или `Layer.succeed(Sales.Current, model)`. |
| `Sales.Fitted` | — | Версионированный кодек Effect Schema. `Schema.fromJsonString(Sales.Fitted)` сохраняет модель и восстанавливает её с тем же объявлением. |
| `Profile.fit` | `history` | Effect с моделью PCA. Для обучения нужны полные признаки и уникальный ключ `rowOrder`. |
| `Profile.Current` | — | Сервис с обученной моделью для `Profile.project`. |
| `Profile.Fitted` | — | Кодек Effect Schema для сохранения и восстановления модели PCA. |
| `Profile.project` | `next` | Effect берёт модель из `Profile.Current` и строит ленивый фрейм со всеми осями PCA. |
| `model.project` | `next` | Ленивая проекция с явно заданной моделью PCA. [release-profile.ts](../../../stats/examples/release-profile.ts) |

## Реактивные запросы

Импортируйте `Atom`, `AtomRegistry` и `Reactivity` из `effect/reactivity`. Используйте общую среду выполнения для чтения и записи. Сохраняйте слой модели при изменении входных данных. [Effect Atom](reactivity.md) · [what-if.ts](../../../stats/examples/what-if.ts) · [live-stock.ts](../../examples/live-stock.ts)

| Метод или свойство | Вход | Роль в запросе |
| --- | --- | --- |
| `Atom.runtime` | `layer` | Создать среду с исполнителем и при необходимости с обученной моделью. |
| `Atom.make` | `initial` | Задать начальный порог или цену. |
| `app.atom` | `get => effect` | Прочитать входы через `get` и пересчитывать результат при их изменении. |
| `app.fn` | `<Input>()(run)` | Обернуть запись в действие с теми же сервисами, что и у запроса. |
| `Atom.mount` | `atom` | Поддерживать подписку до закрытия текущего `Scope`. |
| `Atom.set` | `atom, value` | Изменить входные данные или запустить действие. |
| `Atom.getResult` | `atom, { suspendOnWaiting? }` | Получить результат через Effect. Задайте `suspendOnWaiting: true`, чтобы дождаться обновления. |
| `Atom.withReactivity` | `keys` | Обновлять активный запрос при инвалидации ключа. |
| `Reactivity.mutation` | `keys` | Обёртка над записью, которая после успеха инвалидирует связанные ключи. |
| `Reactivity.invalidate` | `keys` | Явно сообщить о внешнем изменении. |
| `Reactivity.query` | `effect, keys` | Очередь результатов в рамках `Scope`, начиная с первого чтения. |
| `AtomRegistry.layer` | — | Подключить реестр для `Atom.mount`, `Atom.set` и `Atom.getResult` в программе Effect. |
| `Reactivity.layer` | — | Предоставить общий сервис для запросов и изменений вне Atom. |

## CSV и JSON Lines

Импорт из `@foldy/io`. Передайте локальный путь, `{ name, bytes }` для чтения или `{ name, sink }` для записи. Оба формата используют UTF-8. По умолчанию `maxRecordBytes` ограничивает входную запись одним МиБ. [CSV](../../../io/docs/ru/csv.md) · [JSON Lines](../../../io/docs/ru/README.md) · [Запись](../../../io/docs/ru/destinations.md) · [bytes.ts](../../../io/examples/bytes.ts)

| Имя | Вход | Результат |
| --- | --- | --- |
| `Source.csv` | `input, { schema, delimiter?, maxRecordBytes? }` | Ленивый фрейм. Имена полей берутся из заголовка, ячейки декодируются из строк. |
| `Source.jsonl` | `input, { schema, maxRecordBytes? }` | Ленивый фрейм. Декодирует по объекту на строку. |
| `Destination.csv` | `output, { schema, columns, delimiter?, mode? }` | Приёмник для `Frame.run`. Записывает заголовок и текстовые ячейки в заданном порядке закодированных столбцов. |
| `Destination.jsonl` | `output, { schema, mode? }` | Приёмник для `Frame.run`. Кодирует по объекту на строку. |
| `isLocalFilePath` | `value` | Проверяет форму локального пути без обращения к файлу. |

## Файловые сервисы

Импортируйте `NodeFiles` из `@foldy/io/node` и объедините подходящий слой с `Frame.local`. Сервис `FileWriter` и ошибки доступны из `@foldy/io`. [Слои](layers.md) · [convert.ts](../../../io/examples/convert.ts)

| Имя | Контракт |
| --- | --- |
| `NodeFiles.layerFileSystem` | Предоставляет `FileSystem` для чтения по пути в Node.js и Bun. |
| `NodeFiles.layerWriter` | Предоставляет `FileWriter` для записи в файлы. |
| `NodeFiles.layer` | Подключает оба сервиса с общей файловой системой. |
| `FileWriter` | Сервис с методом `publish` для записи во временный файл и его публикации. |
| `FileWriter.layer` | Собирает сервис подготовки и публикации файла из `FileSystem` и `Path`. |
| `FileWriter.sink` | `{ path, mode }` → приёмник байтов. В режиме `"create"` совпадение имён даёт ошибку. Режим `"replace"` заменяет файл при публикации. |
| `SourceError` | Поля `file`, `operation` и `cause` описывают ошибку параметров или доступа к файлу. |
| `RecordError` | Поля `address` и `reason` указывают на ошибку кодировки, синтаксиса, формы, схемы или размера записи. |
| `WriteError` | Поля `file` и `operation` показывают, где возникла ошибка подготовки, записи, публикации или очистки. |

## Polars и Parquet

Импортируйте `Polars` из `@foldy/polars`. Перед чтением проверьте поддержку операций через `Frame.check`. [Поддерживаемые запросы](../../../polars/docs/ru/README.md) · [parquet-report.ts](../../../polars/examples/parquet-report.ts) · [write-parquet.ts](../../../polars/examples/write-parquet.ts)

| Имя | Контракт |
| --- | --- |
| `Polars.scanParquet` | `Polars.scanParquet<Row>(path, { id: true, … })` описывает доверенный локальный файл. Физические типы должны соответствовать `Row`. |
| `Polars.sinkParquet` | `(path, { mode }?)` → нативная цель для `Frame.write`. Режим по умолчанию — `"create"`. |
| `Polars.layerReadOnly` | Исполнитель для чтения. Нативная запись даёт `ExportDenied`. |
| `Polars.layer` | Исполнитель с нативной записью через `NodeFiles.layerWriter`. |
| `Polars.layerWithoutDependencies` | Подключите собственный `FileWriter` для подготовки и публикации файла. |

## Источники Frame

Импорт из `@foldy/frame`. Ленивый `Frame<A, E, R>` хранит тип строки `A`, ошибки источника `E` и сервисы `R`. Большинство преобразований принимают фрейм первым аргументом или возвращают функцию для `pipe`. [Первый запрос](start.md) · [Типы и слои](layers.md) · [shelf.ts](../../examples/shelf.ts)

| Имя | Вход | Результат |
| --- | --- | --- |
| `Frame.fromRows` | `rows, { schema }?` | Типизированный массив. При наличии схемы строки декодирует весь массив при выполнении. |
| `Frame.fromEffect` | `read, { schema }?` | Повторяет чтение при каждом запуске. Для неизвестных данных укажите схему строки. |
| `Frame.fromStream` | `stream, { schema }?` | Подписывается при выполнении. Декодирует запрошенные записи по одной. |
| `Frame.Row` | `T` | Тип строки фрейма `T`. |
| `Frame.Error` | `T` | Ошибки исходных данных в типе фрейма. |
| `Frame.Services` | `T` | Сервисы, необходимые источнику. |
| `Frame.Transform` | `A, B` | Преобразование строк `A` в `B` с сохранением `E` и `R`. |

## Строки, столбцы и выражения

[Построение запроса](queries.md) · [catalog.ts](../../examples/catalog.ts) · [indexing.ts](../../examples/indexing.ts)

| Имя | Вход | Результат |
| --- | --- | --- |
| `Rows.where` | `predicate` | Оставляет строки с истинным условием. Принимает именованный фильтр. |
| `Filter` | `name, { requires, where }` | Класс с общим правилом для уже декодированных столбцов. |
| `Frame.requireValues` | `...keys` | Исключает строки с пропусками в указанных полях и сужает типы. |
| `Rows.orderBy` | `$ => [$.id.asc()]` | Сортирует по одному или нескольким ключам `SortKey`. |
| `Rows.slice` | `start, end?` | Полуинтервал позиций. Отрицательные отступы отсчитываются с конца. |
| `Rows.takeAt` | `positions` | Позиции от нуля в порядке запроса. Допустимы повторы и отрицательные индексы. |
| `Index.by` | `...keys` | Вызов `.loc(labels)` возвращает все совпадения в порядке меток. Отсутствие метки даёт ошибку. |
| `Rows.dropDuplicates` | `{ by, keep? }` | Сохраняет строки целиком. Режимы `"first"` (по умолчанию), `"last"` и `"none"`. |
| `Frame.distinct` | `...keys` | Возвращает уникальные ключи. Без ключей выбирает уникальные строки целиком. |
| `Frame.limit` | `n` | Ограничивает план первыми `n` строками. |
| `Columns.select` | `build` | Оставляет только указанные выражения. |
| `Columns.derive` | `build` | Добавляет или заменяет столбцы, сохраняя остальные. |
| `Fields` | `A` | Тип аргумента селектора `$` для строки типа `A`. |
| `Expr.literal` | `value` | Создаёт выражение строки или группы из константы. |
| `Expr.ifElse` | `when, then, otherwise` | Выбирает `then` при истинном условии и `otherwise` при ложном или пропущенном. |
| `Expr.ratio` | `numerator, denominator` | Делит с результатом `null` при нулевом знаменателе или пропуске. |
| `Frame.withArithmetic` | `{ mode: "exact-rational", inputs: "binary64-exact" }` | Включает локальные вычисления с точными дробями для конечных входных значений binary64. |

### Методы выражений

Здесь `expr` — столбец вроде `$.price` или вычисляемое выражение. [Арифметика и ограничения](arithmetic.md) · [royalties.ts](../../examples/royalties.ts)

| Метод | Контракт |
| --- | --- |
| `expr.eq` | `(value)` сравнивает без приведения типов. Для пропусков используйте `isNull()`. |
| `expr.isIn` | `(values)` проверяет принадлежность списку. Пропущенное значение остаётся неизвестным. |
| `expr.lt` | `(value)` меньше. |
| `expr.lte` | `(value)` меньше или равно. |
| `expr.gt` | `(value)` больше. |
| `expr.gte` | `(value)` больше или равно. |
| `expr.and` | `(other)` логическое И с учётом пропусков. |
| `expr.or` | `(other)` логическое ИЛИ с учётом пропусков. |
| `expr.isNull` | `()` проверяет на `null` или `undefined`. |
| `expr.isNotNull` | `()` проверяет наличие значения. |
| `expr.fillNull` | `(fallback)` заменяет только пропуски. |
| `expr.add` | `(value)` сложение. |
| `expr.sub` | `(value)` вычитание. |
| `expr.mul` | `(value)` умножение. |
| `expr.div` | `(value)` деление. Для результата `null` при делении на ноль используйте `Expr.ratio`. |
| `expr.asString` | `()` преобразует скаляр в строку. |
| `expr.toFloat64` | `()` округляет точное значение до binary64 на этом шаге. |
| `expr.sqrt` | `()` квадратный корень неотрицательного числа. |
| `expr.log` | `()` натуральный логарифм положительного числа. |
| `expr.exp` | `()` экспонента по основанию e. |
| `expr.asc` | `()` ключ сортировки по возрастанию. |
| `expr.desc` | `()` ключ сортировки по убыванию. |

## Группы и ряды

[Агрегации](aggregation.md) · [Оконные функции](window.md) · [groups.ts](../../examples/groups.ts) · [quantile.ts](../../examples/quantile.ts)

| Имя | Вход | Результат |
| --- | --- | --- |
| `Frame.groupBy` | `$ => ({ key: $.id })` | Сгруппированный запрос `Grouped` для последующей агрегации. |
| `Frame.summarize` | `build` | Одна строка на группу или один итог по таблице. Используйте выражения `Agg`. |
| `Frame.window` | `{ partitionBy, derive, … }` | Для `lag` задайте `orderBy`, для `max` — `frame: "whole-partition"`. [window.ts](../../examples/window.ts) |
| `Agg.count` | `()` | Все строки, включая строки с пропусками. |
| `Agg.countWhere` | `predicate` | Число истинных результатов. |
| `Agg.nUnique` | `value, { includeNull? }?` | Число разных значений. Пропуски можно учесть как одну категорию. |
| `Agg.share` | `predicate` | Доля истинных среди известных ответов. Без известных ответов возвращает `null`. |
| `Agg.sum` | `value` | Сумма известных значений или `null` при их отсутствии. |
| `Agg.mean` | `value` | Среднее известных значений, включая нули. |
| `Agg.min` | `value` | Минимальное известное значение или `null`. |
| `Agg.max` | `value` | Максимальное известное значение или `null`. |
| `Agg.weightedMean` | `value, { weight }` | Среднее по полным парам с неотрицательными весами. При нулевой сумме весов даёт `null`. |
| `Agg.variance` | `value, { ddof? }?` | Дисперсия с делителем `n - ddof`. По умолчанию `ddof = 1`. При `n ≤ ddof` возвращает `null`. |
| `Agg.stdDev` | `value, { ddof? }?` | Стандартное отклонение с тем же делителем, что и у `Agg.variance`. |
| `Agg.covariance` | `x, y, { ddof? }?` | Ковариация по полным парам. По умолчанию `ddof = 1`. |
| `Agg.correlation` | `x, y` | Корреляция Пирсона по полным парам. При нулевом разбросе даёт `null`. |
| `Agg.quantile` | `value, p, { method }` | Квантиль уровня `p` от 0 до 1 методом `"linear"` или `"nearestRank"`. |
| `Frame.series` | `frame, column` | Ленивый ряд из выражения столбца. |
| `Series.fromValues` | `values` | Ленивый ряд из массива. |
| `Series.quantile` | `series, p, { method, empty: "null" }` | Effect с одним числом или `null`. |

## Объединение и форма

[Объединение таблиц](combine.md) · [Изменение формы](reshape.md) · [join.ts](../../examples/join.ts) · [pivot.ts](../../examples/pivot.ts)

| Метод | Вход | Результат |
| --- | --- | --- |
| `Frame.join` | `right, { on, how, cardinality }` | Соединение `"inner"` или `"left"` с явным ограничением кратности `JoinCardinality`. |
| `Frame.concat` | `first, ...others` | Склеивает фреймы по порядку. Передайте все аргументы напрямую. |
| `Frame.diff` | `after, { key, compare }` | Строки `DiffRow` для добавленных, удалённых и изменённых записей. |
| `Frame.pivot` | `{ index, columns, values, levels, fill }` | Разворачивает заданные уровни в столбцы. |
| `Frame.unpivot` | `{ columns, namesTo, valuesTo }` | По строке на выбранный столбец в указанном порядке. |

## Выполнение и проверка

[Планы и снимки](execution.md) · [Типы результатов](results.md) · [snapshot.ts](../../examples/snapshot.ts) · [stream.ts](../../examples/stream.ts)

| Имя | Вход | Результат |
| --- | --- | --- |
| `Frame.explain` | `plan` | Синхронно возвращает `PlanView` с узлами `PlanNodeView`. |
| `Frame.check` | `plan` | Effect проверяет поддержку плана через `Executor` без открытия источников. |
| `Frame.collect` | `plan, { maxRows? }?` | Effect возвращает весь массив. При превышении лимита завершается ошибкой `OutputLimitExceeded`. |
| `Frame.preview` | `plan, { rows }` | Effect возвращает не более указанного числа первых строк. |
| `Frame.stream` | `plan` | Поток Effect. Занимает ресурсы при подписке. |
| `Frame.run` | `plan, sink` | Запускает приёмник Effect на потоке строк, сохраняет его результат, ошибки и сервисы. |
| `Frame.write` | `plan, target` | Нативный экспорт через исполнителя. Возвращает Effect с результатом `void`. |
| `Target.file` | `format, path, { mode? }?` | Нативная цель записи. В режиме по умолчанию `"create"` существующий путь даёт ошибку. |
| `Sink.file` | `format, path, options?` | Устаревшее имя `Target.file`. |
| `Frame.materialize` | `plan` | Effect со снимком `Frame.Materialized<A>`, действующим в текущем `Scope`. |
| `Frame.withMaterialized` | `plan, use` | Читает данные один раз и освобождает снимок после `use`, в том числе при ошибке или прерывании. |
| `Frame.local` | — | Слой локального исполнителя для массивов, эффектов и потоков. |

## Ошибки и адаптеры

Тип `FrameError` объединяет следующие ошибки. Ошибки источника сохраняют свои типы. [Обработка ошибок](results.md) · [Создание адаптера](adapters.md) · [executor-errors.ts](../../examples/executor-errors.ts)

| Тег | Что проверить |
| --- | --- |
| `InvalidPlan` | `message` описывает ошибку запроса или параметра. |
| `DataViolation` | `rule` и `message` указывают на нарушенное ограничение данных. |
| `UnsupportedOperation` | Исполнитель не поддерживает `operation`. |
| `ExportDenied` | `message` поясняет ограничение на экспорт. |
| `OutputLimitExceeded` | Размер полного результата превысил `maxRows`. |
| `ExecutionFailed` | `cause` содержит исходную ошибку исполнителя. |
| `ExpiredMaterialization` | Область действия снимка закрыта. |
| `TargetExists` | Указанный путь назначения `path` уже существует. |

Сервис `Executor` доступен из `@foldy/frame`. Типы плана (`Plan`, `Output`, `SeriesPlan`) и функции для подключения источников импортируйте из `@foldy/frame/adapter`. [executors.ts](../../examples/executors.ts)

| Имя | Контракт |
| --- | --- |
| `Executor` | Сервис выполнения плана. Подключите `Frame.local`, слой Polars или собственный `ExecutorService`. |
| `Executor.make` | Реализуйте `check` и `execute`. Пропущенные операции завершаются ошибкой `UnsupportedOperation`. |
| `Executor.of` | Проверяет тип полной реализации `ExecutorService`. |
| `external` | `{ kind, location, columns }` описывает доверенный источник для конкретного исполнителя. |
| `decodedStream` | `(rows, schema?)` принимает поток уже декодированных строк. Необязательное дерево схемы задаёт метаданные столбцов. |
