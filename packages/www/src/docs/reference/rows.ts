import { t } from "../ideas.ts"
import { describe, dual } from "./concise.ts"
import { localRows } from "./program.ts"

export const rows = {
  "Frame.fromEffect": describe("validate-input", "Frame.fromRows Frame.fromStream Frame.withMaterialized",
    "Describe a repeatable read of an array. The Effect is run each time the local executor reads this source.",
    "Описывает повторяемое чтение массива. Локальный исполнитель запускает Effect при каждом чтении источника.", {
      forms: "Frame.fromEffect(read)\nFrame.fromEffect(unknownInput, { schema: Row })",
      notes: [t("An Effect yielding typed objects needs no codec. For an unknown payload, pass a schema for one row. The decoder checks the whole array and determines which missing values are valid. An empty array yields zero rows.",
        "Для Effect с массивом типизированных объектов кодек не нужен. Если формат данных неизвестен, передайте схему одной строки. Декодер проверит весь массив и определит допустимость пропусков. Пустой массив даст ноль строк."),
        t("The output keeps the read’s `E` and `R`. The schema overload adds `SchemaError` and decoder services. Running `Frame.check` does not run the read. The example uses a snapshot to share a single invocation.",
          "В результате остаются `E` и `R` чтения. Перегрузка со схемой добавляет `SchemaError` и сервисы декодера. Вызов `Frame.check` не запускает чтение. В примере снимок позволяет обойтись одним запуском.")],
    }),
  "Frame.fromStream": describe("large-inputs", "Frame.stream Frame.run Frame.fromEffect Source.csv",
    "Attach a stream of objects to a local frame. Subscribe only when the query runs.",
    "Строит локальный фрейм на потоке объектов. Подписка происходит при выполнении запроса.", {
      forms: "Frame.fromStream(stream)\nFrame.fromStream(unknownRows, { schema: Row })",
      notes: [t("A schema decodes each element and adds `SchemaError` and its services to the stream’s errors and requirements. Without one, typed rows and missing fields pass through. An empty stream yields no rows. A truncated read can leave a later record unvalidated.",
        "Схема декодирует отдельные элементы и добавляет `SchemaError` и свои сервисы к ошибкам и требованиям потока. Без схемы типизированные строки и пропуски передаются как есть. Пустой поток не даёт строк. При досрочном завершении поздняя запись может остаться непроверенной."),
        t("Use `Frame.local`. An upstream stream can emit chunks. Even a small preview may cause more elements to be acquired. Sorting, windows and some joins can still buffer the input.",
          "Используйте `Frame.local`. Источник может отдавать элементы порциями. Даже небольшой запрос начала результата способен прочитать больше элементов. Сортировки, окна и некоторые соединения могут накапливать вход.")],
    }),
  "Frame.Filter": describe("reuse-transform", "Frame.where NamedFilter Selection.where Frame.explain",
    "Return a class naming a reusable predicate on decoded columns. The name appears in the plan.",
    "Возвращает класс с именованным условием по декодированным столбцам. Имя видно в плане.", {
      forms: 'class Active extends Frame.Filter("Active", options) {}\nplan.pipe(Frame.where(Active))',
      notes: [t("`requires` constrains the input type and does no decoding. `where` builds a boolean or nullable boolean expression on those fields. Pass the class itself to `Frame.where`. Additional columns and the original source requirements survive. Only true keeps a row.",
        "Поле `requires` ограничивает тип входа без декодирования. Функция `where` строит по этим полям логическое выражение, которое может допускать пропуск. Передайте сам класс в `Frame.where`. Дополнительные столбцы и исходные требования сохранятся. Строку оставляет только `true`.")],
    }),
  "Frame.requireValues": describe("missing-values", "Frame.where expr.fillNull expr.isNotNull",
    "Keep rows with a known value in every listed field. The selected fields become required and non-nullable.",
    "Оставляет строки с известными значениями во всех перечисленных полях. Эти поля становятся обязательными и исключают пропуск.", {
      forms: dual("Frame.requireValues", '"name", "age"'), keywords: "dropna drop_nulls nullish narrow missing data пропуски сузить тип убрать пустые",
      notes: [t("Supply at least one field name. Absent properties, null and undefined all remove a row. Zero, false and empty strings survive. An empty input stays empty. Both local and Polars execution support this filter and preserve source errors and services.",
        "Укажите хотя бы одно имя поля. Отсутствие свойства, `null` и `undefined` исключают строку. Ноль, `false` и пустая строка сохраняются. Пустой вход остаётся пустым. Фильтр работает локально и в Polars, сохраняя ошибки и сервисы источника.")],
    }),
  "Frame.orderBy": describe("queries", "expr.asc expr.desc Frame.SortKey Frame.window Frame.takeAt",
    "Sort rows by one or more expressions in priority order. Add a unique final key before positional access.",
    "Сортирует строки по выражениям в порядке приоритета. Перед выбором по позиции добавьте последним уникальный ключ.", {
      forms: dual("Frame.orderBy", "$ => [$.score.desc(), $.id.asc()]"),
      keywords: "sort stable order by sort_values сортировать порядок",
      notes: [t("The builder returns a nonempty tuple of sort keys. The local executor buffers the rows and preserves input order on ties. Missing values sort last locally in either direction. For `score?: number` use `$.score.fillNull(null).desc()`. The key type permits `null` and excludes `undefined`. A NaN key gives `unordered-sort-key`. An empty list of keys gives `Frame.InvalidPlan`.",
        "Функция возвращает непустой кортеж ключей. Локальный исполнитель накапливает строки, при равенстве сохраняет входной порядок и ставит пропуски в конец в обоих направлениях. Для `score?: number` используйте `$.score.fillNull(null).desc()`. Тип ключа допускает `null` и исключает `undefined`. Ключ `NaN` даёт `unordered-sort-key`. Пустой список ключей приводит к `Frame.InvalidPlan`."),
        t("The row type, errors and services do not change. An empty input yields no rows. For supported scalar keys both executors preserve ties, place missing values last and order strings by UTF-16 code units. A later limit bounds output. Sorting can still require the whole input.",
          "Тип строки, ошибки и сервисы сохраняются. Пустой вход не даёт строк. Для поддерживаемых скалярных ключей оба исполнителя сохраняют порядок при равенстве, ставят пропуски в конец и сравнивают строки по кодовым единицам UTF-16. Лимит ограничивает выдачу. Для сортировки может понадобиться весь вход.")],
    }),
  "Frame.slice": describe("queries", "Frame.takeAt Frame.limit Selection.slice",
    "Keep rows from `start` up to, but excluding, `end`. Offsets start at zero and negative bounds count from the end.",
    "Оставляет строки от `start` включительно до `end` исключительно. Отсчёт начинается с нуля, отрицательные границы считаются с конца.", {
      forms: dual("Frame.slice", "1, 3"),
      notes: [t("Omitting `end` takes the remainder. Bounds are clipped to the input. Reversed bounds or empty input give no rows. Use safe integers to avoid `Frame.InvalidPlan`. Negative bounds can require reading to the end. Local and Polars execution preserve row shape and missing cells.",
        "Без `end` выбирается остаток. Границы обрезаются по длине входа. Обратный диапазон и пустой вход не дают строк. Нужны безопасные целые числа, иначе возможен `Frame.InvalidPlan`. Отрицательные границы могут потребовать чтения до конца. Форма строки и пропуски сохраняются локально и в Polars.")],
    }),
  "Frame.takeAt": describe("queries", "Frame.slice Frame.indexBy Selection.takeAt Frame.orderBy",
    "Request zero-based positions in any order. Repeated positions repeat rows. A negative position counts from the end.",
    "Выбирает позиции с нуля в заданном порядке. Повтор позиции повторяет строку. Отрицательная позиция отсчитывается с конца.", {
      forms: dual("Frame.takeAt", "[-1, 0, -1]"), keywords: "iloc positional index позиция индексы",
      notes: [t("Positions are copied into the plan. Non-integers and unsafe integers cause `Frame.InvalidPlan`. Any missing position, including one requested from an empty table, gives `position-out-of-bounds`. An empty request produces no rows. The local and Polars executors retain all fields.",
        "Позиции копируются в план. Дробные числа и небезопасные целые приводят к `Frame.InvalidPlan`. Любая отсутствующая позиция, в том числе в пустой таблице, даёт `position-out-of-bounds`. При пустом запросе строк нет. Локальный исполнитель и Polars сохраняют все поля.")],
    }),
  "Frame.indexBy": describe("compare-snapshots", "Frame.takeAt Frame.where Frame.join IndexAtom",
    "Build a label lookup. Pass `.loc(labels)` to the pipeline to retain every match in label order.",
    "Задаёт поиск по меткам. Передайте `.loc(labels)` в конвейер, чтобы получить все совпадения в порядке меток.", {
      forms: 'plan.pipe(Frame.indexBy("id").loc([3, 1]))\nplan.pipe(Frame.indexBy("x", "y").loc([[3, 1]]))',
      notes: [t("Use a scalar for a single column and a tuple per label for a composite key. Supported labels are strings, finite numbers, booleans and bigints. Repeated labels repeat matches. Null keys cannot match. A label with no match gives `missing-index-key` even on empty input.",
        "Для одного столбца метка скалярная. Для составного ключа каждая метка — кортеж. Допустимы строки, конечные числа, логические значения и bigint. Повтор метки повторяет совпадения. Пропущенный ключ не совпадёт. Метка без совпадений даёт `missing-index-key` даже на пустом входе."),
        t("The helper describes a plan step for local or Polars execution. It does not maintain a persistent index. For a forgiving membership filter in input order use `expr.isIn` instead.",
          "Метод описывает шаг плана для локального исполнителя или Polars. Постоянного индекса он не хранит. Если нужны существующие совпадения в порядке входа, используйте `expr.isIn`.")],
    }),
  "Frame.distinct": describe("queries", "Frame.dropDuplicates Frame.nUnique Frame.select",
    "Return one copy of each unique row or project unique combinations of the specified fields.",
    "Возвращает по одной строке на каждую уникальную строку или комбинацию выбранных полей.", {
      forms: 'Frame.distinct(plan)\nFrame.distinct(plan, "site")\nplan.pipe(Frame.distinct("site"))',
      notes: [t("With names, only those columns survive. Locally the first occurrence wins, the set of observed keys grows in memory and an absent own property differs from one explicitly set to undefined or null. Empty input remains empty. Polars supports distinct rows on compatible scans.",
        "Если указаны имена, остаются только эти столбцы. Локально сохраняется первое вхождение, множество ключей растёт в памяти, а отсутствие собственного поля отличается от явных `undefined` и `null`. Пустой вход остаётся пустым. Polars поддерживает операцию на совместимых источниках.")],
    }),
  "Frame.dropDuplicates": describe("queries", "Frame.distinct Frame.orderBy Frame.join",
    "Keep entire rows by a nonempty key list `by`. The default keeps the first row for each key in the current order.",
    "Сохраняет строки целиком по непустому списку ключей `by`. По умолчанию остаётся первая строка для каждого ключа в текущем порядке.", {
      forms: dual("Frame.dropDuplicates", '{ by: ["id"], keep: "last" }'),
      notes: [t("Sort by revision first if you need the most recent row. `keep: \"last\"` keeps the final occurrence. `\"none\"` removes every row of repeated keys. Both require seeing the end of the input. An invalid policy gives `Frame.InvalidPlan`.",
        "Отсортируйте по редакции, если нужна самая свежая строка. При `keep: \"last\"` останется последнее вхождение. При `\"none\"` удалятся все строки повторяющихся ключей. Оба режима требуют чтения до конца. Неверный режим приводит к `Frame.InvalidPlan`."),
        t("Locally, null, undefined and absent key cells fall into the same bucket. Unlike `Frame.distinct`, non-key fields survive. The step also works with Polars. No rows are introduced on empty input.",
          "Локально `null`, `undefined` и отсутствующее поле ключа попадают в одну категорию. В отличие от `Frame.distinct`, неключевые поля сохраняются. Операция работает и в Polars. На пустом входе новые строки не появляются.")],
    }),
  "Frame.limit": describe("results", "Frame.preview Frame.collect Frame.slice Frame.orderBy",
    "Restrict the input of all following steps to at most the first `n` rows. The result remains a lazy frame.",
    "Ограничивает вход всех последующих шагов первыми `n` строками. Результат остаётся ленивым фреймом.", {
      forms: dual("Frame.limit", "10"), keywords: "head first prefix первые строки ограничение",
      notes: [t("Use a nonnegative safe integer. Zero gives no rows. Shorter inputs are left intact, including missing cells. Invalid bounds fail with `Frame.InvalidPlan`. Local and Polars execution both support limits. Earlier sorts or join validation may still read the entire source.",
        "Укажите неотрицательное целое в безопасном диапазоне. Ноль не даёт строк. Более короткий вход сохраняется вместе с пропусками. Неверная граница даёт `Frame.InvalidPlan`. Лимит работает локально и в Polars. Сортировка или проверка соединения перед ним всё ещё может прочитать весь источник.")],
    }),
  "Frame.withArithmetic": describe("arithmetic", "expr.toFloat64 expr.div Frame.ratio Frame.materialize",
    "Use exact rational intermediates for local arithmetic on finite binary64 inputs. The setting applies to the whole resulting plan.",
    "Включает точные рациональные промежуточные значения для локальной арифметики над конечными числами binary64. Настройка действует на весь получившийся план.", {
      forms: dual("Frame.withArithmetic", "options"),
      notes: [t("Both options shown in the example are required. The starting value is the binary64 number JavaScript has already stored, so `0.1` does not become an exact decimal tenth. The type stays `number`. For money start from integer minor units.",
        "Обе опции из примера обязательны. Исходное значение уже записано JavaScript как binary64, поэтому `0.1` не станет точной десятой долей. Тип остаётся `number`. Для денег начните с целого числа копеек."),
        t("Null propagation is unchanged. Division by zero still fails. Nonfinite numeric operands can cause `Frame.DataViolation`. A snapshot retains exact cells. Collection, streaming and explicit `expr.toFloat64` expose rounded numbers. Polars rejects exact mode.",
          "Правила пропусков сохраняются. Деление на ноль по-прежнему даёт ошибку. Неконечный операнд может привести к `Frame.DataViolation`. Снимок хранит точные значения. Чтение в массив, выдача потоком и явный вызов `expr.toFloat64` возвращают округлённые числа. Polars отклоняет точный режим.")],
    }),
}

export const rowPrograms = [
  localRows("Frame.Filter", `class Active extends Frame.Filter("Active", {
  requires: { balance: Schema.Number },
  where: $ => $.balance.gt(0),
}) {}
const plan = Frame.fromRows([
  { id: 1, balance: 0 }, { id: 2, balance: 4 },
]).pipe(Frame.where(Active))`, [{ id: 2, balance: 4 }], "Effect, Schema"),
  localRows("Frame.requireValues", `const data: { x?: number | null }[] = [{}, { x: null }, { x: 0 }]
const plan = Frame.fromRows(data).pipe(Frame.requireValues("x"))
type Row = Frame.Row<typeof plan> // x: number`, [{ x: 0 }]),
  localRows("Frame.orderBy Frame.SortKey", `type Row = { id: number, score?: number }
const data = Frame.fromRows<Row>([
  { id: 2, score: 8 }, { id: 3 }, { id: 1, score: 8 },
])
const order = ($: Frame.Fields<Row>) => [
  $.score.fillNull(null).desc(), $.id.asc(),
] satisfies [Frame.SortKey, ...Frame.SortKey[]]
const plan = data.pipe(Frame.orderBy(order))`, [{ id: 1, score: 8 }, { id: 2, score: 8 }, { id: 3 }]),
  localRows("Frame.slice", `const data = Frame.fromRows([{ x: 1 }, { x: 2 }, { x: 3 }])
const plan = Frame.slice(data, 1, 3)`, [{ x: 2 }, { x: 3 }]),
  localRows("Frame.takeAt", `const data = Frame.fromRows([{ x: 1 }, { x: 2 }])
const plan = data.pipe(Frame.takeAt([-1, 0, -1]))`, [{ x: 2 }, { x: 1 }, { x: 2 }]),
  localRows("Frame.indexBy", `const data = Frame.fromRows([{ id: 1 }, { id: 3 }, { id: 3 }])
const plan = data.pipe(Frame.indexBy("id").loc([3, 1]))`, [{ id: 3 }, { id: 3 }, { id: 1 }]),
  localRows("Frame.distinct", `const data = Frame.fromRows([{ id: 1, site: "A" }, { id: 2, site: "A" }])
const plan = data.pipe(Frame.distinct("site"))`, [{ site: "A" }]),
  localRows("Frame.dropDuplicates", `const revisions = Frame.fromRows([{ id: 1, v: 1 }, { id: 1, v: 2 }])
const ordered = revisions.pipe(Frame.orderBy($ => [$.v.asc()]))
const plan = ordered.pipe(Frame.dropDuplicates({ by: ["id"], keep: "last" }))`, [{ id: 1, v: 2 }]),
  localRows("Frame.limit", `const data = Frame.fromRows([{ x: 1 }, { x: 2 }])
const plan = data.pipe(
  Frame.limit(1),
  Frame.summarize(() => ({ rows: Frame.count() })),
)`, [{ rows: 1 }]),
  localRows("Frame.withArithmetic", `const data = Frame.fromRows([{ x: 1 }])
const plan = data.pipe(
  Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }),
  Frame.select($ => ({ value: $.x.add(1e16).sub(1e16) })),
)`, [{ value: 1 }]),
]
