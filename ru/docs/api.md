# Справочник API

Здесь собраны типы, методы и ошибки Foldy. У каждого раздела есть ссылки на руководство и пример на TypeScript.

[Открыть интерактивный пример](/foldy/ru/docs/api/#demo-api-search)

Если вы пока выбираете метод, посмотрите на одну строку. [Фильтр](/foldy/ru/docs/start.md) решает, оставить ли её. [Оптика](/foldy/ru/docs/optics.md) позволяет дать имя полю и использовать его в нескольких запросах. Когда нужен один итог на группу строк, поможет [агрегация](/foldy/ru/docs/aggregation.md). Если рядом с каждой строкой нужен ещё и итог её группы, пригодится [окно](/foldy/ru/docs/window.md).

| Импорт | Разделы |
| --- | --- |
| [`@foldy/frame`](/foldy/ru/docs/api/#источники-frame) | [Запросы](/foldy/ru/docs/api/#строки-столбцы-и-выражения), [агрегации](/foldy/ru/docs/api/#группы-и-ряды), [соединения](/foldy/ru/docs/api/#объединение-и-форма) и [выполнение](/foldy/ru/docs/api/#выполнение-и-проверка) |
| [`@foldy/io`](/foldy/ru/docs/api/#csv-и-json-lines) | CSV, JSON Lines, потоки байтов, [описание Parquet](/foldy/ru/docs/api/#parquet) и [файловые сервисы](/foldy/ru/docs/api/#файловые-сервисы) |
| [`@foldy/polars`](/foldy/ru/docs/api/#исполнитель-polars) | Слои исполнителя для нативных запросов и записи в Parquet |
| [`@foldy/quality`](/foldy/ru/docs/api/#профили-и-правила-приёмки) | Профили столбцов, правила приёмки и отказ |
| [`@foldy/stats`](/foldy/ru/docs/stats-api.md) | [Классы моделей](/foldy/ru/docs/api/#классы-моделей), [распределения](/foldy/ru/docs/stats-api/#конструкторы-распределений), [тесты](/foldy/ru/docs/stats-api/#тесты-и-интервалы) и [диагностика](/foldy/ru/docs/stats-api/#диагностика-и-главные-компоненты) |
| [`@foldy/forecast`](/foldy/ru/docs/forecast-api.md) | [Временные ряды](/foldy/ru/docs/forecast.md), [сглаживание](/foldy/ru/docs/smoothing.md), [ARIMA](/foldy/ru/docs/arima.md) и [проверка прогнозов](/foldy/ru/docs/backtesting.md) |
| [`effect/reactivity`](/foldy/ru/docs/api/#реактивные-запросы) | Подключение запросов и прогнозов к Effect Atom |

## Профили и правила приёмки

[Проверьте выгрузку](/foldy/ru/docs/quality.md) · [profile.ts](/foldy/ru/docs/examples/quality/profile.md)

| Операция | Результат |
| --- | --- |
| `Quality.profile` | Одна сводка по заданным скалярным полям. Формы вызова `Quality.profile(rows, "sku")` и `rows.pipe(Quality.profile("sku"))`. |
| `Quality.assess` | Проверка числа строк, обязательности, уникальности и предельной доли пропусков. В отчёт попадут все нарушения. |
| `Quality.diff` | Сравнение совместимых профилей. Из новых счётчиков и долей вычитаются прежние. |
| `Quality.enforce` | По готовому отчёту возвращает `void` при успехе или ошибку `QualityRejected` при отказе. |
| `QualityRejected` | Типизированная ошибка с полным отчётом `report`. |

## Классы моделей

Объявите `class Sales extends Stats.Ols(id, options) {}` для линейной регрессии. Для вероятностей и счётных данных используйте `Stats.Glm`, для главных компонент — `Stats.Pca`. Имена `Sales` и `Profile` вы выбираете сами. [Параметры классов](/foldy/ru/docs/stats-api/#объявления-моделей) · [Руководство](/foldy/ru/docs/models.md) · [sales.ts](/foldy/ru/docs/examples/stats/sales.md)

| Метод или свойство | Вход | Результат |
| --- | --- | --- |
| `Sales.fit` | `history` | Effect с независимо обученной моделью. Нужны столбцы `requires` и `trainOnly`. Есть формы `history.pipe(Sales.fit)` и `Stats.fit(history, Sales)`. |
| `Sales.predict` | `next` | Effect получает модель из `Sales.Current` и возвращает ленивый фрейм. Достаточно столбцов `requires`. |
| `model.predict` | `next` | Ленивый фрейм от конкретной модели. Добавляет столбец `as`, по умолчанию `prediction`. Запустите через `Frame.collect`. [Для временных рядов](/foldy/ru/docs/forecast-api/#Demand.predict) вызов принимает горизонт и возвращает Effect. |
| `Sales.Current` | — | Сервис текущей модели. Передайте `Layer.effect(Sales.Current, Sales.fit(history))` или `Layer.succeed(Sales.Current, model)`. |
| `Sales.Fitted` | — | Версионированный кодек Effect Schema. `Schema.fromJsonString(Sales.Fitted)` сохраняет модель и восстанавливает её с тем же объявлением. |
| `Profile.fit` | `history` | Effect с моделью PCA. Для обучения нужны полные признаки и уникальный ключ `rowOrder`. |
| `Profile.Current` | — | Сервис с обученной моделью для `Profile.project`. |
| `Profile.Fitted` | — | Кодек Effect Schema для сохранения и восстановления модели PCA. |
| `Profile.project` | `next` | Effect берёт модель из `Profile.Current` и строит ленивый фрейм со всеми осями PCA. |
| `model.project` | `next` | Ленивая проекция с явно заданной моделью PCA. [release-profile.ts](/foldy/ru/docs/examples/stats/release-profile.md) |

## Реактивные запросы

Импортируйте `Atom`, `AtomRegistry` и `Reactivity` из `effect/reactivity`. Используйте общую среду выполнения для чтения и записи. Сохраняйте слой модели при изменении входных данных. [Effect Atom](/foldy/ru/docs/reactivity.md) · [what-if.ts](/foldy/ru/docs/examples/stats/what-if.md) · [live-stock.ts](/foldy/ru/docs/examples/frame/live-stock.md)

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

Импорт из `@foldy/io`. Передайте локальный путь, `{ name, bytes }` для чтения или `{ name, sink }` для записи. Оба формата используют UTF-8. По умолчанию `maxRecordBytes` ограничивает входную запись одним МиБ. [CSV](/foldy/ru/docs/csv.md) · [JSON Lines](/foldy/ru/docs/io.md) · [Запись](/foldy/ru/docs/destinations.md) · [bytes.ts](/foldy/ru/docs/examples/io/bytes.md)

| Имя | Вход | Результат |
| --- | --- | --- |
| `Source.csv` | `input, { schema, header?: true, delimiter?, maxRecordBytes? }` | Ленивый фрейм. Имена полей берутся из заголовка, ячейки декодируются из строк. |
| `Source.jsonl` | `input, { schema, missingField?: "reject", maxRecordBytes? }` | Ленивый фрейм. Декодирует по объекту на строку. |
| `Destination.csv` | `output, { schema, columns, delimiter?, mode? }` | Приёмник для `Frame.run`. Заголовок и текстовые ячейки в порядке `columns`. Параметр `mode` доступен только для пути. |
| `Destination.jsonl` | `output, { schema, mode? }` | Приёмник для `Frame.run`. Кодирует по объекту на строку. Параметр `mode` доступен только для пути. |
| `isLocalFilePath` | `value` | Проверяет форму локального пути без обращения к файлу. |

## Parquet

Импортируйте `Parquet` из `@foldy/io`. План можно построить без драйвера и подключить исполнителя при запуске. [Запрос к Parquet](/foldy/ru/docs/parquet.md) · [parquet.ts](/foldy/ru/docs/examples/io/parquet.md)

| Имя | Контракт |
| --- | --- |
| `Parquet.scan` | `Parquet.scan<Row>(path, { id: true, … })` → `Frame<Row>` для одного доверенного локального файла. Объявите все поля `Row` с учётом физических типов и допустимости пропусков. |
| `Parquet.target` | `(path, { mode }?)` → нативная цель для `Frame.write`. Режим по умолчанию — `"create"`. Для замены используйте `"replace"`. |
| `parquetKind` | Вид источника `"file.parquet"` для [авторов исполнителей](/foldy/ru/docs/adapters.md). Импортируйте из `@foldy/io/files`. Там же доступны `Parquet`, `FileWriter` и `isLocalFilePath`. |

## Файловые сервисы

Импортируйте `NodeFiles` из `@foldy/io/node` и объедините подходящий слой с `Frame.local`. Сервис `FileWriter` и ошибки доступны из `@foldy/io`. [Слои](/foldy/ru/docs/layers.md) · [convert.ts](/foldy/ru/docs/examples/io/convert.md)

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

Импортируйте `Polars` из `@foldy/polars`. Перед чтением проверьте поддержку операций через `Frame.check`. [Поддерживаемые запросы](/foldy/ru/docs/polars.md) · [parquet-report.ts](/foldy/ru/docs/examples/polars/parquet-report.md) · [write-parquet.ts](/foldy/ru/docs/examples/polars/write-parquet.md)

| Имя | Контракт |
| --- | --- |
| `Polars.layerReadOnly` | Исполнитель для чтения. Нативная запись даёт `ExportDenied`. |
| `Polars.layer` | Исполнитель с нативной записью через `NodeFiles.layerWriter`. |
| `Polars.layerWithoutDependencies` | Подключите собственный `FileWriter` для подготовки и публикации файла. |

## Источники Frame

Одного импорта `import { Frame } from "@foldy/frame"` достаточно для запросов, выражений, агрегатов и типов. Ленивый `Frame<A, E, R>` хранит тип строки `A`, ошибки источника `E` и сервисы `R`. Большинство преобразований принимают фрейм первым аргументом или возвращают функцию для `pipe`. [Первый запрос](/foldy/ru/docs/start.md) · [Типы и слои](/foldy/ru/docs/layers.md) · [shelf.ts](/foldy/ru/docs/examples/frame/shelf.md)

| Имя | Вход | Результат |
| --- | --- | --- |
| `Frame.fromRows` | `rows, { schema }?` | Ленивый `Frame` над массивом. Если задана схема строки, при выполнении декодируется весь массив. |
| `Frame.fromEffect` | `read, { schema }?` | Повторяет чтение при каждом запуске. Для неизвестных данных укажите схему строки. |
| `Frame.fromStream` | `stream, { schema }?` | Подписывается при выполнении. Декодирует запрошенные записи по одной. |
| `Frame.vary` | `base, lens, values` | Сразу создаёт в памяти по строке на значение в заданном порядке. Каждая замена начинается с оригинала. Подходит любая полная линза Effect. [Сценарии](/foldy/ru/docs/optics.md) |
| `Frame.Row` | `T` | Тип строки фрейма `T`. |
| `Frame.Error` | `T` | Ошибки исходных данных в типе фрейма. |
| `Frame.Services` | `T` | Сервисы, необходимые источнику. |
| `Frame.Transform` | `A, B` | Преобразование строк `A` в `B` с сохранением `E` и `R`. |

## Строки, столбцы и выражения

[Построение запроса](/foldy/ru/docs/queries.md) · [catalog.ts](/foldy/ru/docs/examples/frame/catalog.md) · [indexing.ts](/foldy/ru/docs/examples/frame/indexing.md)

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

Импортируйте `Text`, `Num` и `Time` из `@foldy/frame`. [Разбор и проверка меток времени](/foldy/ru/docs/expressions.md) · [preparation.ts](/foldy/ru/docs/examples/frame/preparation.md)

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

[Выбор строк и изменение цен](/foldy/ru/docs/optics.md) · [optics.ts](/foldy/ru/docs/examples/frame/optics.md)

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

Здесь `expr` — столбец вроде `$.price` или вычисляемое выражение. [Арифметика и ограничения](/foldy/ru/docs/arithmetic.md) · [royalties.ts](/foldy/ru/docs/examples/frame/royalties.md)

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

[Агрегации](/foldy/ru/docs/aggregation.md) · [Оконные функции](/foldy/ru/docs/window.md) · [groups.ts](/foldy/ru/docs/examples/frame/groups.md) · [quantile.ts](/foldy/ru/docs/examples/frame/quantile.md)

| Имя | Вход | Результат |
| --- | --- | --- |
| `Frame.groupBy` | `$ => ({ key: $.id })` | Сгруппированный запрос `Frame.Grouped` для последующей агрегации. |
| `Frame.Grouped` | `A, K, E, R` | Тип строки `A` и ключей группировки `K`. Перед чтением результата вызовите `Frame.summarize`. |
| `Frame.summarize` | `build` | Одна строка на группу или один итог по таблице. Используйте агрегаты, например `Frame.sum` и `Frame.count`. |
| `Frame.window` | `{ partitionBy, derive, … }` | С `orderBy` доступны `lag`, `lead`, `rowNumber`, `forwardFill` и `backwardFill`. Для `max` укажите `frame: "whole-partition"`. [Смещения и пропуски](/foldy/ru/docs/examples/frame/ordered-window.md) · [Соседи](/foldy/ru/docs/examples/frame/window.md) |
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

[Объединение таблиц](/foldy/ru/docs/combine.md) · [Изменение формы](/foldy/ru/docs/reshape.md) · [join.ts](/foldy/ru/docs/examples/frame/join.md) · [pivot.ts](/foldy/ru/docs/examples/frame/pivot.md)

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

[Планы и снимки](/foldy/ru/docs/execution.md) · [Типы результатов](/foldy/ru/docs/results.md) · [snapshot.ts](/foldy/ru/docs/examples/frame/snapshot.md) · [stream.ts](/foldy/ru/docs/examples/frame/stream.md)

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

Конструкторы ошибок доступны через `Frame`. В `_tag` остаётся короткое имя, например `Effect.catchTag("InvalidPlan", recover)`. [Обработка ошибок](/foldy/ru/docs/results.md) · [Создание адаптера](/foldy/ru/docs/adapters.md) · [executor-errors.ts](/foldy/ru/docs/examples/frame/executor-errors.md)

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

Сервис `Frame.Executor` доступен из `@foldy/frame`. Типы плана (`Plan`, `Output`, `SeriesPlan`) и функции для подключения источников импортируйте из `@foldy/frame/adapter`. [executors.ts](/foldy/ru/docs/examples/frame/executors.md)

| Имя | Контракт |
| --- | --- |
| `Frame.Executor` | Сервис выполнения плана. Подключите `Frame.local`, слой Polars или собственный `Frame.ExecutorService`. |
| `Frame.ExecutorService` | Набор операций, которые реализует исполнитель. |
| `Frame.Executor.make` | Реализуйте `check` и `execute`. Пропущенные операции завершаются ошибкой `UnsupportedOperation`. |
| `Frame.Executor.of` | Проверяет тип полной реализации `Frame.ExecutorService`. |
| `external` | `{ kind, location, columns }` описывает доверенный источник для исполнителей, поддерживающих этот `kind`. |
| `decodedStream` | `(rows, schema?)` принимает поток уже декодированных строк. Необязательное дерево схемы задаёт метаданные столбцов. |

[Зачем здесь магазин пластинок? Введение в практикум Side B](/foldy/ru/docs/side-b.md)

## Полные контракты

[`Quality.profile`](/foldy/ru/docs/reference/quality/Quality.profile.md) · [`Quality.assess`](/foldy/ru/docs/reference/quality/Quality.assess.md) · [`Quality.diff`](/foldy/ru/docs/reference/quality/Quality.diff.md) · [`Quality.enforce`](/foldy/ru/docs/reference/quality/Quality.enforce.md) · [`QualityRejected`](/foldy/ru/docs/reference/quality/QualityRejected.md) · [`Source.csv`](/foldy/ru/docs/reference/io/Source.csv.md) · [`Source.jsonl`](/foldy/ru/docs/reference/io/Source.jsonl.md) · [`Destination.csv`](/foldy/ru/docs/reference/io/Destination.csv.md) · [`Destination.jsonl`](/foldy/ru/docs/reference/io/Destination.jsonl.md) · [`isLocalFilePath`](/foldy/ru/docs/reference/io/isLocalFilePath.md) · [`Parquet.scan`](/foldy/ru/docs/reference/io/Parquet.scan.md) · [`Parquet.target`](/foldy/ru/docs/reference/io/Parquet.target.md) · [`parquetKind`](/foldy/ru/docs/reference/io/files/parquetKind.md) · [`NodeFiles.layerFileSystem`](/foldy/ru/docs/reference/io/node/NodeFiles.layerFileSystem.md) · [`NodeFiles.layerWriter`](/foldy/ru/docs/reference/io/node/NodeFiles.layerWriter.md) · [`NodeFiles.layer`](/foldy/ru/docs/reference/io/node/NodeFiles.layer.md) · [`FileWriter`](/foldy/ru/docs/reference/io/FileWriter.md) · [`FileWriter.layer`](/foldy/ru/docs/reference/io/FileWriter.layer.md) · [`FileWriter.sink`](/foldy/ru/docs/reference/io/FileWriter.sink.md) · [`SourceError`](/foldy/ru/docs/reference/io/SourceError.md) · [`RecordError`](/foldy/ru/docs/reference/io/RecordError.md) · [`WriteError`](/foldy/ru/docs/reference/io/WriteError.md) · [`Polars.layerReadOnly`](/foldy/ru/docs/reference/polars/Polars.layerReadOnly.md) · [`Polars.layer`](/foldy/ru/docs/reference/polars/Polars.layer.md) · [`Polars.layerWithoutDependencies`](/foldy/ru/docs/reference/polars/Polars.layerWithoutDependencies.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.fromEffect`](/foldy/ru/docs/reference/frame/Frame.fromEffect.md) · [`Frame.fromStream`](/foldy/ru/docs/reference/frame/Frame.fromStream.md) · [`Frame.vary`](/foldy/ru/docs/reference/frame/Frame.vary.md) · [`Frame.Row`](/foldy/ru/docs/reference/frame/Frame.Row.md) · [`Frame.Error`](/foldy/ru/docs/reference/frame/Frame.Error.md) · [`Frame.Services`](/foldy/ru/docs/reference/frame/Frame.Services.md) · [`Frame.Transform`](/foldy/ru/docs/reference/frame/Frame.Transform.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`Frame.Filter`](/foldy/ru/docs/reference/frame/Frame.Filter.md) · [`Frame.requireValues`](/foldy/ru/docs/reference/frame/Frame.requireValues.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`Frame.slice`](/foldy/ru/docs/reference/frame/Frame.slice.md) · [`Frame.takeAt`](/foldy/ru/docs/reference/frame/Frame.takeAt.md) · [`Frame.indexBy`](/foldy/ru/docs/reference/frame/Frame.indexBy.md) · [`Frame.dropDuplicates`](/foldy/ru/docs/reference/frame/Frame.dropDuplicates.md) · [`Frame.distinct`](/foldy/ru/docs/reference/frame/Frame.distinct.md) · [`Frame.limit`](/foldy/ru/docs/reference/frame/Frame.limit.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.update`](/foldy/ru/docs/reference/frame/Frame.update.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`Frame.Fields`](/foldy/ru/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.SortKey`](/foldy/ru/docs/reference/frame/Frame.SortKey.md) · [`Frame.literal`](/foldy/ru/docs/reference/frame/Frame.literal.md) · [`Frame.ifElse`](/foldy/ru/docs/reference/frame/Frame.ifElse.md) · [`Frame.ratio`](/foldy/ru/docs/reference/frame/Frame.ratio.md) · [`Frame.withArithmetic`](/foldy/ru/docs/reference/frame/Frame.withArithmetic.md) · [`Text.trim`](/foldy/ru/docs/reference/frame/Text.trim.md) · [`Text.upper`](/foldy/ru/docs/reference/frame/Text.upper.md) · [`Text.lower`](/foldy/ru/docs/reference/frame/Text.lower.md) · [`Num.abs`](/foldy/ru/docs/reference/frame/Num.abs.md) · [`Time.parseDate`](/foldy/ru/docs/reference/frame/Time.parseDate.md) · [`Time.parseInstant`](/foldy/ru/docs/reference/frame/Time.parseInstant.md) · [`Time.localDate`](/foldy/ru/docs/reference/frame/Time.localDate.md) · [`Selection.withOptics`](/foldy/ru/docs/reference/frame/selection/Selection.withOptics.md) · [`Selection.where`](/foldy/ru/docs/reference/frame/selection/Selection.where.md) · [`condition.select`](/foldy/ru/docs/reference/frame/selection/condition.select.md) · [`Selection.slice`](/foldy/ru/docs/reference/frame/selection/Selection.slice.md) · [`Selection.takeAt`](/foldy/ru/docs/reference/frame/selection/Selection.takeAt.md) · [`Selection`](/foldy/ru/docs/reference/frame/selection/Selection.md) · [`Frame.field`](/foldy/ru/docs/reference/frame/Frame.field.md) · [`Frame.Field`](/foldy/ru/docs/reference/frame/Frame.Field-type.md) · [`field.name`](/foldy/ru/docs/reference/frame/field.name.md) · [`field.read`](/foldy/ru/docs/reference/frame/field.read.md) · [`field.lens`](/foldy/ru/docs/reference/frame/field.lens.md) · [`field.over`](/foldy/ru/docs/reference/frame/field.over.md) · [`field.when`](/foldy/ru/docs/reference/frame/field.when.md) · [`Frame.FieldSelection`](/foldy/ru/docs/reference/frame/Frame.FieldSelection.md) · [`selection.over`](/foldy/ru/docs/reference/frame/selection.over.md) · [`Frame.FieldUpdate`](/foldy/ru/docs/reference/frame/Frame.FieldUpdate.md) · [`expr.eq`](/foldy/ru/docs/reference/frame/expr.eq.md) · [`expr.isIn`](/foldy/ru/docs/reference/frame/expr.isIn.md) · [`expr.lt`](/foldy/ru/docs/reference/frame/expr.lt.md) · [`expr.lte`](/foldy/ru/docs/reference/frame/expr.lte.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`expr.gte`](/foldy/ru/docs/reference/frame/expr.gte.md) · [`expr.and`](/foldy/ru/docs/reference/frame/expr.and.md) · [`expr.or`](/foldy/ru/docs/reference/frame/expr.or.md) · [`expr.isNull`](/foldy/ru/docs/reference/frame/expr.isNull.md) · [`expr.isNotNull`](/foldy/ru/docs/reference/frame/expr.isNotNull.md) · [`expr.fillNull`](/foldy/ru/docs/reference/frame/expr.fillNull.md) · [`expr.add`](/foldy/ru/docs/reference/frame/expr.add.md) · [`expr.sub`](/foldy/ru/docs/reference/frame/expr.sub.md) · [`expr.mul`](/foldy/ru/docs/reference/frame/expr.mul.md) · [`expr.div`](/foldy/ru/docs/reference/frame/expr.div.md) · [`expr.asString`](/foldy/ru/docs/reference/frame/expr.asString.md) · [`expr.toFloat64`](/foldy/ru/docs/reference/frame/expr.toFloat64.md) · [`expr.sqrt`](/foldy/ru/docs/reference/frame/expr.sqrt.md) · [`expr.log`](/foldy/ru/docs/reference/frame/expr.log.md) · [`expr.exp`](/foldy/ru/docs/reference/frame/expr.exp.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`expr.desc`](/foldy/ru/docs/reference/frame/expr.desc.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.Grouped`](/foldy/ru/docs/reference/frame/Frame.Grouped.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.window`](/foldy/ru/docs/reference/frame/Frame.window.md) · [`Frame.count`](/foldy/ru/docs/reference/frame/Frame.count.md) · [`Frame.countWhere`](/foldy/ru/docs/reference/frame/Frame.countWhere.md) · [`Frame.nUnique`](/foldy/ru/docs/reference/frame/Frame.nUnique.md) · [`Frame.share`](/foldy/ru/docs/reference/frame/Frame.share.md) · [`Frame.sum`](/foldy/ru/docs/reference/frame/Frame.sum.md) · [`Frame.mean`](/foldy/ru/docs/reference/frame/Frame.mean.md) · [`Frame.min`](/foldy/ru/docs/reference/frame/Frame.min.md) · [`Frame.max`](/foldy/ru/docs/reference/frame/Frame.max.md) · [`Frame.weightedMean`](/foldy/ru/docs/reference/frame/Frame.weightedMean.md) · [`Frame.variance`](/foldy/ru/docs/reference/frame/Frame.variance.md) · [`Frame.stdDev`](/foldy/ru/docs/reference/frame/Frame.stdDev.md) · [`Frame.covariance`](/foldy/ru/docs/reference/frame/Frame.covariance.md) · [`Frame.correlation`](/foldy/ru/docs/reference/frame/Frame.correlation.md) · [`Frame.VarianceOptions`](/foldy/ru/docs/reference/frame/Frame.VarianceOptions.md) · [`Frame.series`](/foldy/ru/docs/reference/frame/Frame.series.md) · [`Frame.fromValues`](/foldy/ru/docs/reference/frame/Frame.fromValues.md) · [`Frame.Series`](/foldy/ru/docs/reference/frame/Frame.Series-type.md) · [`Frame.quantile`](/foldy/ru/docs/reference/frame/Frame.quantile.md) · [`Frame.QuantileOptions`](/foldy/ru/docs/reference/frame/Frame.QuantileOptions.md) · [`Frame.join`](/foldy/ru/docs/reference/frame/Frame.join.md) · [`Frame.JoinCardinality`](/foldy/ru/docs/reference/frame/Frame.JoinCardinality.md) · [`Frame.concat`](/foldy/ru/docs/reference/frame/Frame.concat.md) · [`Frame.diff`](/foldy/ru/docs/reference/frame/Frame.diff.md) · [`Frame.DiffRow`](/foldy/ru/docs/reference/frame/Frame.DiffRow.md) · [`Frame.pivot`](/foldy/ru/docs/reference/frame/Frame.pivot.md) · [`Frame.unpivot`](/foldy/ru/docs/reference/frame/Frame.unpivot.md) · [`Frame.explain`](/foldy/ru/docs/reference/frame/Frame.explain.md) · [`Frame.PlanView`](/foldy/ru/docs/reference/frame/Frame.PlanView.md) · [`Frame.PlanNodeView`](/foldy/ru/docs/reference/frame/Frame.PlanNodeView.md) · [`Frame.check`](/foldy/ru/docs/reference/frame/Frame.check.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.preview`](/foldy/ru/docs/reference/frame/Frame.preview.md) · [`Frame.CollectOptions`](/foldy/ru/docs/reference/frame/Frame.CollectOptions.md) · [`Frame.PreviewOptions`](/foldy/ru/docs/reference/frame/Frame.PreviewOptions.md) · [`Frame.stream`](/foldy/ru/docs/reference/frame/Frame.stream.md) · [`Frame.run`](/foldy/ru/docs/reference/frame/Frame.run.md) · [`Frame.write`](/foldy/ru/docs/reference/frame/Frame.write.md) · [`Frame.fileTarget`](/foldy/ru/docs/reference/frame/Frame.fileTarget.md) · [`Frame.Target`](/foldy/ru/docs/reference/frame/Frame.Target.md) · [`Frame.materialize`](/foldy/ru/docs/reference/frame/Frame.materialize.md) · [`Frame.Materialized`](/foldy/ru/docs/reference/frame/Frame.Materialized.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Frame.Failure`](/foldy/ru/docs/reference/frame/Frame.Failure.md) · [`Frame.InvalidPlan`](/foldy/ru/docs/reference/frame/Frame.InvalidPlan.md) · [`Frame.DataViolation`](/foldy/ru/docs/reference/frame/Frame.DataViolation.md) · [`Frame.UnsupportedOperation`](/foldy/ru/docs/reference/frame/Frame.UnsupportedOperation.md) · [`Frame.ExportDenied`](/foldy/ru/docs/reference/frame/Frame.ExportDenied.md) · [`Frame.OutputLimitExceeded`](/foldy/ru/docs/reference/frame/Frame.OutputLimitExceeded.md) · [`Frame.ExecutionFailed`](/foldy/ru/docs/reference/frame/Frame.ExecutionFailed.md) · [`Frame.ExpiredMaterialization`](/foldy/ru/docs/reference/frame/Frame.ExpiredMaterialization.md) · [`Frame.TargetExists`](/foldy/ru/docs/reference/frame/Frame.TargetExists.md) · [`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md) · [`Frame.ExecutorService`](/foldy/ru/docs/reference/frame/Frame.ExecutorService.md) · [`Frame.Executor.make`](/foldy/ru/docs/reference/frame/Frame.Executor.make.md) · [`Frame.Executor.of`](/foldy/ru/docs/reference/frame/Frame.Executor.of.md) · [`external`](/foldy/ru/docs/reference/frame/adapter/external.md) · [`decodedStream`](/foldy/ru/docs/reference/frame/adapter/decodedStream.md)
