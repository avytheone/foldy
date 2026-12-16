# Справочник API

Найдите операцию по пакету и откройте руководство с рабочим примером. Большинство преобразований принимают фрейм первым аргументом или возвращают функцию для `pipe`. Для `Stats.Ols`, `Stats.Glm` и `Stats.Pca` откройте [объявления моделей](../../../stats/docs/ru/models.md) и [справочник по статистике](../../../stats/docs/ru/stats-api.md).

## Источники Frame

Импортируйте из `@foldy/frame`. Тип `Frame<A, E, R>` описывает строки `A`, ошибки входов `E` и сервисы `R`. [Типы и слои](layers.md).

| Вызов | Контракт |
| --- | --- |
| `Frame.fromRows(rows)` | Типизированный массив. Добавьте `{ schema }` для проверки всего массива при выполнении. |
| `Frame.fromEffect(read)` | Запуск чтения при каждом выполнении. Для неизвестных данных передайте `{ schema }` одной строки. |
| `Frame.fromStream(stream)` | Подписка при выполнении. `{ schema }` декодирует запрошенные записи по одной. |
| `Frame.Row<T>`, `Frame.Error<T>`, `Frame.Services<T>` | Извлечь типы строки, ошибки и сервисов плана. |
| `Frame.Transform<A, B>` | Преобразование с сохранением `E` и `R`. |

## Строки, столбцы и выражения

[Условия и выбор позиций](queries.md). [Управление округлением](arithmetic.md).

| Операция | Результат |
| --- | --- |
| `Rows.where(predicate)`, `Filter(name, { requires, where })` | Оставить истинные условия. Именованное правило подходит разным совместимым фреймам. |
| `Frame.requireValues(...keys)` | Убрать строки с пропусками и сузить тип. |
| `Rows.orderBy($ => [$.id.asc()])` | Сортировка по одному или нескольким `SortKey`. Для убывания есть `desc()`. |
| `Rows.slice(start, end?)`, `Rows.takeAt(positions)` | Полуоткрытый диапазон или точные позиции. Отрицательные отсчитываются с конца. |
| `Index.by(...keys).loc(labels)` | Строгий поиск в порядке меток. |
| `Rows.dropDuplicates({ by, keep })` | Сохранить полные строки по правилу `"first"`, `"last"` или `"none"`. |
| `Frame.distinct(...keys)` | Уникальные ключи или целые строки при вызове без полей. |
| `Columns.select(build)`, `Columns.derive(build)` | Выбрать поля либо добавить и заменить их. |
| `Expr.literal`, `Expr.ifElse`, `Expr.ratio` | Константа, выбор по условию, деление с null при нулевом знаменателе. |
| `eq`, `lt`, `lte`, `gt`, `gte`, `isIn`, `and`, `or` | Сравнения и логические выражения с пропусками. |
| `isNull`, `isNotNull`, `fillNull` | Проверка или замена пропуска. |
| `add`, `sub`, `mul`, `div`, `asString`, `toFloat64` | Арифметика и явное преобразование. |
| `sqrt`, `log`, `exp` | Квадратный корень, натуральный логарифм и экспонента. См. [область значений и точность](arithmetic.md). |
| `Fields<A>` | Тип аргумента селектора с выражениями для полей строки A. |
| `Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" })` | Точная рациональная арифметика над конечными числами локально. |

## Группы и ряды

[Группировка и сводка](aggregation.md) или [расчёт по окну с сохранением строк](window.md).

| Операция | Результат |
| --- | --- |
| `Frame.groupBy(keys)` | Запрос `Grouped`, ожидающий сводку. |
| `Frame.summarize(build)` | По строке на группу или одна общая строка. |
| `Agg.count`, `Agg.countWhere`, `Agg.nUnique`, `Agg.share` | Число строк, совпадений, уникальных значений и доля среди известных ответов. |
| `Agg.sum`, `Agg.mean`, `Agg.min`, `Agg.max`, `Agg.weightedMean` | Сводки по известным значениям. |
| `Agg.variance`, `Agg.stdDev` | Выборочные оценки разброса. Для смены делителя задайте `{ ddof: 0 }`. |
| `Agg.covariance(x, y, options?)`, `Agg.correlation(x, y)` | Ковариация или корреляция Пирсона по полным парам. |
| `Agg.quantile(expr, p, { method })` | Квантиль группы методом `"linear"` или `"nearestRank"`. |
| `Frame.series(plan, column)`, `Series.fromValues(values)` | Столбец или массив как ленивый ряд. |
| `Series.quantile(series, p, { method, empty: "null" })` | Effect с одним числом или null. |
| `Frame.window(options)` | `lag` в заданном порядке или `max` по всему разделу. |

## Объединение и форма

- [`Frame.join(right, { on, how, cardinality })`](combine.md) поддерживает `"inner"` и `"left"` с явным `JoinCardinality`.
- [`Frame.concat(first, ...others)`](combine.md) дописывает совместимые таблицы по порядку. Передайте все аргументы напрямую.
- [`Frame.diff(after, { key, compare })`](combine.md) возвращает строки `DiffRow` для изменений, добавлений и удалений.
- [`Frame.pivot({ index, columns, values, levels, fill })`](reshape.md) превращает категории в столбцы.
- [`Frame.unpivot({ columns, namesTo, valuesTo })`](reshape.md) выдаёт по строке на выбранный столбец.

## Выполнение и проверка

[Планы и снимки](execution.md) · [Теги ошибок и обработка](results.md) · [Реализация исполнителя](adapters.md)

| Операция | Результат |
| --- | --- |
| `Frame.explain(plan)` | Синхронный `PlanView` с узлами `PlanNodeView`. |
| `Frame.check(plan)` | Проверка через `Executor` без чтения. |
| `Frame.limit(n)` | Новый фрейм с ограничением строк. |
| `Frame.collect`, `Frame.collect({ maxRows })` | Effect с полным массивом или ошибкой `OutputLimitExceeded`. |
| `Frame.preview({ rows })` | Effect с первыми строками. |
| `Frame.stream(plan)`, `Frame.run(sink)` | Поток Effect или результат приёмника. |
| `Frame.write(target)`, `Target.file(format, path, options?)` | Нативная выгрузка. `Sink.file` — устаревший псевдоним. |
| `Frame.materialize(plan)`, `Frame.withMaterialized(plan, use)` | `Frame.Materialized<A>` в области ресурсов или результат работы с ним. |
| `Frame.local`, `Executor.make`, `Executor.of` | Локальный слой, частичная или полная сборка `ExecutorService`. |

## Другие пакеты

- `@foldy/frame/adapter` предоставляет [контракты исполнителя](adapters.md), в том числе `Plan`, `Output`, `SeriesPlan`, `external` и `decodedStream`.
- В `@foldy/io` есть [Source.jsonl](../../../io/docs/ru/README.md), [Source.csv](../../../io/docs/ru/csv.md), [Destination.csv, Destination.jsonl и FileWriter](../../../io/docs/ru/destinations.md), `isLocalFilePath`, `SourceError`, `RecordError` и `WriteError`. [NodeFiles](layers.md) доступен через `@foldy/io/node`.
- В `@foldy/polars` есть [Polars.scanParquet, Polars.sinkParquet](../../../polars/docs/ru/README.md) и `Polars.layerReadOnly`, `Polars.layer`, `Polars.layerWithoutDependencies`.
- В `@foldy/stats` есть [Stats, Distribution и StatsError](../../../stats/docs/ru/stats-api.md). Статистические тесты и обучение моделей показаны в [эксперименте с кабиной](../../../stats/docs/ru/README.md).
