# Справочник API

Здесь собраны типы, методы и ошибки Foldy. У каждого раздела есть ссылки на руководство и пример на TypeScript.

<!-- interactive:api-search -->

Если вы пока выбираете метод, посмотрите на одну строку. [Фильтр](start.md) решает, оставить ли её. [Оптика](optics.md) позволяет дать имя полю и использовать его в нескольких запросах. Когда нужен один итог на группу строк, поможет [агрегация](aggregation.md). Если рядом с каждой строкой нужен ещё и итог её группы, пригодится [окно](window.md).

| Импорт | Разделы |
| --- | --- |
| [`@foldy/frame`](#источники-frame) | [Запросы](#строки-столбцы-и-выражения), [агрегации](#группы-и-ряды), [соединения](#объединение-и-форма) и [выполнение](#выполнение-и-проверка) |
| [`@foldy/io`](#csv-и-json-lines) | CSV, JSON Lines, потоки байтов, [описание Parquet](#parquet) и [файловые сервисы](#файловые-сервисы) |
| [`@foldy/polars`](#исполнитель-polars) | Слои исполнителя для нативных запросов и записи в Parquet |
| [`@foldy/quality`](#профили-и-правила-приёмки) | Профили столбцов, правила приёмки и отказ |
| [`@foldy/stats`](../../../stats/docs/ru/stats-api.md) | [Классы моделей](#классы-моделей), [распределения](../../../stats/docs/ru/stats-api.md#конструкторы-распределений), [тесты](../../../stats/docs/ru/stats-api.md#тесты-и-интервалы) и [диагностика](../../../stats/docs/ru/stats-api.md#диагностика-и-главные-компоненты) |
| [`@foldy/forecast`](../../../forecast/docs/ru/forecast-api.md) | [Временные ряды](../../../forecast/docs/ru/README.md), [сглаживание](../../../forecast/docs/ru/smoothing.md), [ARIMA](../../../forecast/docs/ru/arima.md) и [проверка прогнозов](../../../forecast/docs/ru/backtesting.md) |
| [`effect/reactivity`](#реактивные-запросы) | Подключение запросов и прогнозов к Effect Atom |

## Профили и правила приёмки

[Проверьте выгрузку](../../../quality/docs/ru/README.md) · [profile.ts](../../../quality/examples/profile.ts)

| Операция | Результат |
| --- | --- |
| `Quality.profile` | Одна сводка по заданным скалярным полям. Формы вызова `Quality.profile(rows, "sku")` и `rows.pipe(Quality.profile("sku"))`. |
| `Quality.assess` | Проверка числа строк, обязательности, уникальности и предельной доли пропусков. В отчёт попадут все нарушения. |
| `Quality.diff` | Сравнение совместимых профилей. Из новых счётчиков и долей вычитаются прежние. |
| `Quality.enforce` | По готовому отчёту возвращает `void` при успехе или ошибку `QualityRejected` при отказе. |
| `QualityRejected` | Типизированная ошибка с полным отчётом `report`. |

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
| `Source.csv` | `input, { schema, header?: true, delimiter?, maxRecordBytes? }` | Ленивый фрейм. Имена полей берутся из заголовка, ячейки декодируются из строк. |
| `Source.jsonl` | `input, { schema, missingField?: "reject", maxRecordBytes? }` | Ленивый фрейм. Декодирует по объекту на строку. |
| `Destination.csv` | `output, { schema, columns, delimiter?, mode? }` | Приёмник для `Frame.run`. Заголовок и текстовые ячейки в порядке `columns`. Параметр `mode` доступен только для пути. |
| `Destination.jsonl` | `output, { schema, mode? }` | Приёмник для `Frame.run`. Кодирует по объекту на строку. Параметр `mode` доступен только для пути. |
| `isLocalFilePath` | `value` | Проверяет форму локального пути без обращения к файлу. |

## Parquet

Импортируйте `Parquet` из `@foldy/io`. План можно построить без драйвера и подключить исполнителя при запуске. [Запрос к Parquet](../../../io/docs/ru/parquet.md) · [parquet.ts](../../../io/examples/parquet.ts)

| Имя | Контракт |
| --- | --- |
| `Parquet.scan` | `Parquet.scan<Row>(path, { id: true, … })` → `Frame<Row>` для одного доверенного локального файла. Объявите все поля `Row` с учётом физических типов и допустимости пропусков. |
| `Parquet.target` | `(path, { mode }?)` → нативная цель для `Frame.write`. Режим по умолчанию — `"create"`. Для замены используйте `"replace"`. |
| `parquetKind` | Вид источника `"file.parquet"` для [авторов исполнителей](adapters.md). Импортируйте из `@foldy/io/files`. Там же доступны `Parquet`, `FileWriter` и `isLocalFilePath`. |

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

## Исполнитель Polars

Импортируйте `Polars` из `@foldy/polars`. Перед чтением проверьте поддержку операций через `Frame.check`. [Поддерживаемые запросы](../../../polars/docs/ru/README.md) · [parquet-report.ts](../../../polars/examples/parquet-report.ts) · [write-parquet.ts](../../../polars/examples/write-parquet.ts)

| Имя | Контракт |
| --- | --- |
| `Polars.layerReadOnly` | Исполнитель для чтения. Нативная запись даёт `ExportDenied`. |
| `Polars.layer` | Исполнитель с нативной записью через `NodeFiles.layerWriter`. |
| `Polars.layerWithoutDependencies` | Подключите собственный `FileWriter` для подготовки и публикации файла. |

## Источники Frame

Одного импорта `import { Frame } from "@foldy/frame"` достаточно для запросов, выражений, агрегатов и типов. Ленивый `Frame<A, E, R>` хранит тип строки `A`, ошибки источника `E` и сервисы `R`. Большинство преобразований принимают фрейм первым аргументом или возвращают функцию для `pipe`. [Первый запрос](start.md) · [Типы и слои](layers.md) · [shelf.ts](../../examples/shelf.ts)

| Имя | Вход | Результат |
| --- | --- | --- |
| `Frame.fromRows` | `rows, { schema }?` | Ленивый `Frame` над массивом. Если задана схема строки, при выполнении декодируется весь массив. |
| `Frame.fromEffect` | `read, { schema }?` | Повторяет чтение при каждом запуске. Для неизвестных данных укажите схему строки. |
| `Frame.fromStream` | `stream, { schema }?` | Подписывается при выполнении. Декодирует запрошенные записи по одной. |
| `Frame.vary` | `base, lens, values` | Сразу создаёт в памяти по строке на значение в заданном порядке. Каждая замена начинается с оригинала. Подходит любая полная линза Effect. [Сценарии](optics.md) |
| `Frame.Row` | `T` | Тип строки фрейма `T`. |
| `Frame.Error` | `T` | Ошибки исходных данных в типе фрейма. |
| `Frame.Services` | `T` | Сервисы, необходимые источнику. |
| `Frame.Transform` | `A, B` | Преобразование строк `A` в `B` с сохранением `E` и `R`. |

## Строки, столбцы и выражения

[Построение запроса](queries.md) · [catalog.ts](../../examples/catalog.ts) · [indexing.ts](../../examples/indexing.ts)

| Имя | Вход | Результат |
| --- | --- | --- |
| `Frame.where` | `predicate` | Оставляет строки с истинным условием. Принимает именованный фильтр, условие на поле или правило `Selection.where`. |
| `Frame.Filter` | `name, { requires, where }` | Возвращает базовый класс для фильтра по декодированным столбцам. Передайте объявленный класс в `Frame.where`. |
| `Frame.requireValues` | `...keys` | Исключает строки с пропусками в указанных полях и сужает типы. |
| `Frame.orderBy` | `$ => [$.id.asc()]` | Сортирует по одному или нескольким ключам `Frame.SortKey`. |
| `Frame.slice` | `start, end?` | Полуинтервал позиций. Отрицательные отступы отсчитываются с конца. |
| `Frame.takeAt` | `positions` | Позиции от нуля в порядке запроса. Допустимы повторы и отрицательные индексы. |
| `Frame.indexBy` | `...keys` | Вызов `.loc(labels)` возвращает все совпадения в порядке меток. Отсутствие метки даёт ошибку. |
| `Frame.dropDuplicates` | `{ by, keep? }` | Сохраняет строки целиком. Режимы `"first"` (по умолчанию), `"last"` и `"none"`. |
| `Frame.distinct` | `...keys` | Возвращает уникальные ключи. Без ключей выбирает уникальные строки целиком. |
| `Frame.limit` | `n` | Ограничивает план первыми `n` строками. |
| `Frame.select` | `build`, `...fields` или `selection` | Оставляет выражения или поля. Для готовой выборки сначала отбирает строки. Повтор поля даёт один столбец. |
| `Frame.update` | `selection, change` | Меняет одно поле подходящих строк. Принимает `field.when(test)` или `condition.select(field)`. При `false` и `null` сохраняет старое значение. |
| `Frame.derive` | `build` или `field.over(change)` | Добавляет или заменяет столбцы, сохраняя все строки и остальные поля. |
| `Frame.Fields` | `A` | Тип аргумента селектора `$` для строки типа `A`. |
| `Frame.Expr` | `A, P` | Выражение типа `A` на этапе `P`. По умолчанию вычисляется для строки. |
| `Frame.ExprPhase` | — | `"row"` для одной строки или `"group"` для агрегата. |
| `Frame.SortKey` | `P` | Выражение и порядок сортировки, заданный через `.asc()` или `.desc()`. |
| `Frame.literal` | `value` | Создаёт выражение строки или группы из константы. |
| `Frame.ifElse` | `when, then, otherwise` | Выбирает `then` при истинном условии и `otherwise` при ложном или пропущенном. |
| `Frame.ratio` | `numerator, denominator` | Делит с результатом `null` при нулевом знаменателе или пропуске. |
| `Frame.withArithmetic` | `{ mode: "exact-rational", inputs: "binary64-exact" }` | Включает локальные вычисления с точными дробями для конечных входных значений binary64. |

### Подготовка значений

Импортируйте `Text`, `Num` и `Time` из `@foldy/frame`. [Разбор и проверка меток времени](expressions.md) · [preparation.ts](../../examples/preparation.ts)

| Функция | Вход | Результат |
| --- | --- | --- |
| `Text.trim` | `value` | Убирает пробелы по краям. Из одних пробелов получается `""`. |
| `Text.upper` | `value` | Верхний регистр Unicode. |
| `Text.lower` | `value` | Нижний регистр Unicode. |
| `Num.abs` | `value` | Модуль числа, локально сохраняет точность дробей. |
| `Time.parseDate` | `text, options?` | Григорианская дата в форме строки `YYYY-MM-DD`. |
| `Time.parseInstant` | `text, options?` | Целые миллисекунды Unix по метке со смещением. |
| `Time.localDate` | `instant, { timeZone }` | Календарный день в указанном часовом поясе. |

### Оптики полей

[Выбор строк и изменение цен](optics.md) · [optics.ts](../../examples/optics.ts)

Импортируйте `{ Selection }` из `@foldy/frame/selection`, чтобы описать правила отдельно от запросов. Ниже `Offer` обозначает схему с оптиками, а `condition` — условие на строку.

| Элемент | Контракт |
| --- | --- |
| `Selection.withOptics` | `Schema.Struct(fields).pipe(Selection.withOptics)` возвращает новую схему с теми же кодеками и проверками. Исходная схема сохраняется. |
| `Offer.optic` | `("price")` или `($ => $.price)` выбирает обязательный скалярный ключ с проверкой типа и автодополнением. Функция получает имена полей. |
| `Selection.where` | `(schema, test)` требует декодированную форму схемы. `(field.when(test))` требует только одно поле. Оба варианта возвращают предикат для `Frame.where`. |
| `condition.select` | `(...fields)` связывает условие с фиксированным списком столбцов. Результат можно прочитать через `Frame.select`. Для одного поля доступен `Frame.update`. |
| `Selection.slice` | `(start, end?).select(...fields)` читает полуинтервал строк по правилам `Frame.slice`. |
| `Selection.takeAt` | `(positions).select(...fields)` читает позиции в заданном порядке с поддержкой отрицательных индексов и повторов. |
| `Selection` | `<Row, Fields>` описывает строки и столбцы независимо от источника данных. Позиционные выборки доступны для чтения. |
| `Frame.field` | `(struct, name)` выделяет одно обязательное скалярное поле декодированной записи `Schema.Struct`. Поле может допускать `null`. |
| `Frame.Field` | `<Row, Key>` описывает поле до выбора источника. Его принимают `Frame.select` и `Frame.series`. |
| `field.name` | Литеральное имя столбца для ключей, сравнения и других операций с именами. |
| `field.read` | `(row)` читает значение, `($)` строит выражение строки в текущей области видимости. Достаточно одного этого поля. |
| `field.lens` | Линза Effect `Optic.Lens` для обычных записей в памяти. Поддерживает композицию, `get`, `replace` и `modify`. Замены не проверяются по схеме. |
| `field.over` | `(change)` строит обновление поля с помощью выражения строки того же типа. |
| `field.when` | `(test)` задаёт условие отбора. Функция получает выражение поля и возвращает логическое выражение, которое может допускать `null`. |
| `Frame.FieldSelection` | `<Key, Value>` можно передать в `Frame.where`, `Frame.update`, `Selection.where` или вызвать как предикат, например `Frame.countWhere(selection($))`. |
| `selection.over` | `(change)` меняет только значения, для которых условие истинно. При `false` и `null` сохраняет старое значение. |
| `Frame.FieldUpdate` | `<Key, Value, Out = Value>` задаёт проекцию для `Frame.derive`. Безусловное обновление может сузить тип, например через `fillNull`. Свойство `field` хранит имя столбца. |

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
| `expr.div` | `(value)` деление. При известном числителе ноль в знаменателе локально даёт `division-by-zero`. В обычной проекции Polars нужен ненулевой литерал. Для переменного делителя с результатом `null` при нуле используйте `Frame.ratio`. |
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
| `Frame.groupBy` | `$ => ({ key: $.id })` | Сгруппированный запрос `Frame.Grouped` для последующей агрегации. |
| `Frame.Grouped` | `A, K, E, R` | Тип строки `A` и ключей группировки `K`. Перед чтением результата вызовите `Frame.summarize`. |
| `Frame.summarize` | `build` | Одна строка на группу или один итог по таблице. Используйте агрегаты, например `Frame.sum` и `Frame.count`. |
| `Frame.window` | `{ partitionBy, derive, … }` | С `orderBy` доступны `lag`, `lead`, `rowNumber`, `forwardFill` и `backwardFill`. Для `max` укажите `frame: "whole-partition"`. [Смещения и пропуски](../../examples/ordered-window.ts) · [Соседи](../../examples/window.ts) |
| `Frame.count` | `()` | Все строки, включая строки с пропусками. |
| `Frame.countWhere` | `predicate` | Число истинных результатов. |
| `Frame.nUnique` | `value, { includeNull? }?` | Число разных значений. Пропуски можно учесть как одну категорию. |
| `Frame.share` | `predicate` | Доля истинных среди известных ответов. Без известных ответов возвращает `null`. |
| `Frame.sum` | `value` | Сумма известных значений или `null` при их отсутствии. |
| `Frame.mean` | `value` | Среднее известных значений, включая нули. |
| `Frame.min` | `value` | Минимальное известное значение или `null`. |
| `Frame.max` | `value` | Максимальное известное значение или `null`. |
| `Frame.weightedMean` | `value, { weight }` | Среднее по полным парам с неотрицательными весами. При нулевой сумме весов даёт `null`. |
| `Frame.variance` | `value, { ddof? }?` | Дисперсия с делителем `n - ddof`. По умолчанию `ddof = 1`. При `n ≤ ddof` возвращает `null`. |
| `Frame.stdDev` | `value, { ddof? }?` | Стандартное отклонение с тем же делителем, что и у `Frame.variance`. |
| `Frame.covariance` | `x, y, { ddof? }?` | Ковариация по полным парам. По умолчанию `ddof = 1`. |
| `Frame.correlation` | `x, y` | Корреляция Пирсона по полным парам. При нулевом разбросе даёт `null`. |
| `Frame.VarianceOptions` | `{ ddof? }` | Настройки дисперсии, стандартного отклонения и ковариации. |
| `Frame.series` | `frame, column` | Ленивый ряд по полю или функции, которая строит выражение столбца. |
| `Frame.fromValues` | `values` | Ленивый ряд из массива. |
| `Frame.Series` | `A, E, R` | Ленивый ряд значений типа `A`. Сохраняет ошибки и сервисы источника. |
| `Frame.quantile` | `input, p, options` | Для выражения вроде `$.days` строит агрегат для `Frame.summarize`. Для ряда возвращает Effect с числом или `null`. Можно вызвать и как `series.pipe(Frame.quantile(p, options))`. |
| `Frame.QuantileOptions` | `{ method, empty? }` | Выберите `"linear"` или `"nearestRank"` для уровня от 0 до 1. Для ряда обязательно `empty: "null"`. |

## Объединение и форма

[Объединение таблиц](combine.md) · [Изменение формы](reshape.md) · [join.ts](../../examples/join.ts) · [pivot.ts](../../examples/pivot.ts)

| Метод | Вход | Результат |
| --- | --- | --- |
| `Frame.join` | `right, { on, how, cardinality }` | `inner` и `left` образуют пары. `semi` и `anti` отбирают строки слева с парой или без неё. Везде нужен `Frame.JoinCardinality`. |
| `Frame.JoinCardinality` | — | Допустимая кратность ключей — `"one-to-one"`, `"many-to-one"`, `"one-to-many"` или `"many-to-many"`. |
| `Frame.concat` | `first, ...others` | Склеивает фреймы по порядку. Передайте все аргументы напрямую. |
| `Frame.diff` | `after, { key, compare }` | Строки `Frame.DiffRow` для добавленных, удалённых и изменённых записей. |
| `Frame.DiffRow` | `Key, Before, After` | Изменение с полями `kind`, `key`, `before` и `after`. У двух версий могут быть разные типы. |
| `Frame.pivot` | `{ index, columns, values, levels, fill }` | Разворачивает заданные уровни в столбцы. |
| `Frame.unpivot` | `{ columns, namesTo, valuesTo }` | По строке на выбранный столбец в указанном порядке. |

## Выполнение и проверка

[Планы и снимки](execution.md) · [Типы результатов](results.md) · [snapshot.ts](../../examples/snapshot.ts) · [stream.ts](../../examples/stream.ts)

| Имя | Вход | Результат |
| --- | --- | --- |
| `Frame.explain` | `plan` | Синхронно возвращает `Frame.PlanView` с узлами `Frame.PlanNodeView`. |
| `Frame.PlanView` | — | Корень плана, его узлы и требуемые возможности исполнителя. |
| `Frame.PlanNodeView` | — | Шаг плана с идентификатором, видом операции, входами и известными полями. |
| `Frame.check` | `plan` | Effect проверяет поддержку плана через `Frame.Executor` без открытия источников. |
| `Frame.collect` | `plan, { maxRows? }?` | Effect возвращает весь массив. При превышении лимита завершается ошибкой `OutputLimitExceeded`. |
| `Frame.preview` | `plan, { rows }` | Effect возвращает не более указанного числа первых строк. |
| `Frame.CollectOptions` | `{ maxRows? }` | Необязательное ограничение размера полного результата. |
| `Frame.PreviewOptions` | `{ rows }` | Сколько строк показать при предпросмотре. |
| `Frame.stream` | `plan` | Поток Effect. Занимает ресурсы при подписке. |
| `Frame.run` | `plan, sink` | Запускает приёмник Effect на потоке строк, сохраняет его результат, ошибки и сервисы. |
| `Frame.write` | `plan, target` | Нативный экспорт через исполнителя. Возвращает Effect с результатом `void`. |
| `Frame.fileTarget` | `format, path, { mode? }?` | Нативная цель записи. В режиме по умолчанию `"create"` существующий путь даёт ошибку. |
| `Frame.Target` | — | Цель нативной записи с форматом, путём и режимом создания. |
| `Frame.materialize` | `plan` | Effect со снимком `Frame.Materialized<A>`, действующим в текущем `Scope`. |
| `Frame.Materialized` | `A` | Фрейм со снимком строк типа `A`. |
| `Frame.withMaterialized` | `plan, use` | Читает данные один раз и освобождает снимок после `use`, в том числе при ошибке или прерывании. |
| `Frame.local` | — | Слой локального исполнителя для массивов, эффектов и потоков. |

## Ошибки и адаптеры

Конструкторы ошибок доступны через `Frame`. В `_tag` остаётся короткое имя, например `Effect.catchTag("InvalidPlan", recover)`. [Обработка ошибок](results.md) · [Создание адаптера](adapters.md) · [executor-errors.ts](../../examples/executor-errors.ts)

| Тип или конструктор | Что проверить |
| --- | --- |
| `Frame.Failure` | Объединение перечисленных ниже ошибок выполнения. Ошибки источника сохраняют свои типы. |
| `Frame.InvalidPlan` | `message` описывает ошибку запроса или параметра. |
| `Frame.DataViolation` | `rule` и `message` указывают на нарушенное ограничение данных. |
| `Frame.UnsupportedOperation` | Исполнитель не поддерживает `operation`. |
| `Frame.ExportDenied` | `message` поясняет ограничение на экспорт. |
| `Frame.OutputLimitExceeded` | Размер полного результата превысил `maxRows`. |
| `Frame.ExecutionFailed` | `cause` содержит исходную ошибку исполнителя. |
| `Frame.ExpiredMaterialization` | Область действия снимка закрыта. |
| `Frame.TargetExists` | Указанный путь назначения `path` уже существует. |

Сервис `Frame.Executor` доступен из `@foldy/frame`. Типы плана (`Plan`, `Output`, `SeriesPlan`) и функции для подключения источников импортируйте из `@foldy/frame/adapter`. [executors.ts](../../examples/executors.ts)

| Имя | Контракт |
| --- | --- |
| `Frame.Executor` | Сервис выполнения плана. Подключите `Frame.local`, слой Polars или собственный `Frame.ExecutorService`. |
| `Frame.ExecutorService` | Набор операций, которые реализует исполнитель. |
| `Frame.Executor.make` | Реализуйте `check` и `execute`. Пропущенные операции завершаются ошибкой `UnsupportedOperation`. |
| `Frame.Executor.of` | Проверяет тип полной реализации `Frame.ExecutorService`. |
| `external` | `{ kind, location, columns }` описывает доверенный источник для исполнителей, поддерживающих этот `kind`. |
| `decodedStream` | `(rows, schema?)` принимает поток уже декодированных строк. Необязательное дерево схемы задаёт метаданные столбцов. |

[Зачем здесь магазин пластинок? Введение в практикум Side B](side-b.md)
