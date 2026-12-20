import { t, type Text } from "../ideas.ts"

export interface Topic {
  id: string
  title: Text
  paragraphs: Text[]
}
export interface Contract {
  summary: Text
  forms?: string
  resultType?: string
  sections?: Topic[]
  related: string[]
  guide: string
  keywords?: string
}
export const topic = (id: string, en: string, ru: string, ...paragraphs: Text[]): Topic =>
  ({ id, title: t(en, ru), paragraphs })
export const behavior = (...paragraphs: Text[]) => topic("behavior", "Behavior", "Поведение", ...paragraphs)
export const limits = (...paragraphs: Text[]) => topic("limits", "Limits and failures", "Ограничения и ошибки", ...paragraphs)

export const fundamentals: Record<string, Contract> = {
  "Frame.join": {
    summary: t("Build pairs or filter the left rows by the existence of a match. Specify which keys must be unique.",
      "Составляет пары или отбирает строки левого входа по наличию пары. Укажите, на какой стороне ключи должны быть уникальны."),
    forms: "Frame.join(left, right, options)\nleft.pipe(Frame.join(right, options))",
    resultType: "Frame<JoinedRow, LeftError | RightError, LeftServices | RightServices>",
    guide: "join-tables", related: ["Frame.JoinCardinality", "Frame.select", "Frame.concat", "Frame.diff", "Frame.DataViolation"],
    keywords: "merge left join inner join semi join anti join semijoin antijoin lookup с парой без пары объединить связать таблицы соединение ключ дубликат duplicate-join-key",
    sections: [
      topic("keys", "Keys and output columns", "Ключи и столбцы результата",
        t("All three options are required. `on` is a nonempty list of distinct field names present on both sides. Match every component. TypeScript checks names. Normalize the field values yourself, since `1` and `\"1\"` are different keys. For `inner` and `left`, rename overlapping non-key fields with `Frame.select` before joining or expect `Frame.InvalidPlan`.",
          "Все три параметра обязательны. В `on` перечислите одно или несколько разных имён полей, общих для обеих сторон. Нужны совпадения по всем компонентам. TypeScript проверяет имена. Приведите значения к одному виду сами, поскольку `1` и `\"1\"` — разные ключи. При `inner` и `left` совпадение имён вне ключа даёт `Frame.InvalidPlan`. Заранее переименуйте их через `Frame.select`."),
        t("`A` and `B` are the left and right rows. `K` is the tuple of shared names and `How` selects the output shape. If you extract the options, keep their literal types with `as const`. Otherwise TypeScript may widen `on` to `string[]` and forget that the list is nonempty.",
          "`A` и `B` обозначают строки слева и справа. `K` — кортеж общих имён, `How` определяет форму результата. Вынося параметры в переменную, добавьте `as const`. Иначе TypeScript может расширить тип `on` до `string[]` и потерять гарантию непустого списка."),
        t("`how: \"inner\"` emits each matching pair. `how: \"left\"` also keeps unmatched left rows. It widens each right-hand non-key field to include `null`. The left key appears once. In the example, `Frame.Row<typeof plan>` has `id: number` and `city: string | null`. Both inputs contribute source errors and requirements. No executor is needed to build the plan.",
          "При `how: \"inner\"` каждая пара совпавших строк даёт одну строку результата. При `how: \"left\"` остаются и строки слева без пары. Тип каждого неключевого поля справа расширяется до объединения с `null`. Ключ берётся слева один раз. В примере `Frame.Row<typeof plan>` содержит `id: number` и `city: string | null`. Ошибки и сервисы обоих источников сохраняются. Чтобы построить план, исполнитель не нужен.")),
      topic("filtering", "Keep left rows with or without a match", "Строки слева с парой или без неё",
        t("`how: \"semi\"` keeps each left occurrence with at least one match. `how: \"anti\"` keeps each with no match. Both return `A` in left order, including repeated left keys. No right fields are added, so non-key names may overlap. Both input error and service types still apply.",
          "При `how: \"semi\"` остаётся каждая строка слева хотя бы с одной парой. При `how: \"anti\"` остаются строки без пары. Оба режима возвращают `A` в порядке левого входа с учётом повторов. Поля справа не добавляются, поэтому неключевые имена могут совпадать. Сохраняются типы ошибок и сервисов обоих входов."),
        t("For left keys `[1, 1, 2, null]` and right keys `[1, 1, null]` with `many-to-many`, semi yields `[1, 1]` and anti yields `[2, null]`. An empty right side keeps nothing for semi and everything for anti. A required uniqueness check can still fail before either result.",
          "Пусть ключи слева `[1, 1, 2, null]`, а справа `[1, 1, null]`. При `many-to-many` режим semi вернёт `[1, 1]`, а anti вернёт `[2, null]`. С пустым правым входом semi не оставит строк, anti оставит все. Нарушение условия уникальности остановит выдачу в любом режиме.")),
      topic("cardinality", "What cardinality checks", "Как проверяется кратность",
        t("Choose `\"many-to-one\"` for a lookup with unique right keys, `\"one-to-many\"` for unique left keys, `\"one-to-one\"` for both, or `\"many-to-many\"` to allow repeats on both sides. In inner and left joins, two left rows matching three right rows produce six pairs. Input order is left first, then right for each match.",
          "Для справочника с уникальными ключами справа укажите `\"many-to-one\"`. Для уникальных ключей слева — `\"one-to-many\"`, с обеих сторон — `\"one-to-one\"`. Вариант `\"many-to-many\"` разрешает повторы с обеих сторон. В режимах inner и left две строки слева и три справа с одним ключом дадут шесть пар. Сохраняется порядок строк слева, а внутри каждого совпадения — справа."),
        t("`Frame.check` validates the plan without reading keys. When the query runs, even an unmatched duplicate on a constrained side fails with `Frame.DataViolation` (rule `duplicate-join-key`). A subsequent `Frame.preview` or `Frame.limit(0)` does not bypass the check. Check whether the key needs a revision on both sides or select one revision first. Allowing duplicates can multiply rows in pair-producing joins.",
          "`Frame.check` проверяет план без чтения ключей. При запуске дубликат на стороне с ограничением даёт `Frame.DataViolation` с правилом `duplicate-join-key`, даже если у ключа нет пары. Последующие `Frame.preview` и `Frame.limit(0)` не обходят проверку. Уточните ключ с обеих сторон или выберите одну редакцию заранее. При разрешённых дубликатах число строк в режимах inner и left может вырасти.")),
      topic("missing", "Missing keys and empty tables", "Пропуски и пустой вход",
        t("If any key component is absent, `undefined` or `null`, the row can neither match nor violate uniqueness. After validation, an empty left side yields no rows. A left join against an empty lookup needs column names to fill unmatched rows. Use `Frame.fromRows([], { schema })` or a projection on the right. A type annotation alone can lead to `Frame.InvalidPlan` at execution.",
          "Если хотя бы одна часть ключа отсутствует, равна `undefined` или `null`, строка не находит пару и не участвует в проверке уникальности. После успешной проверки пустой левый вход даёт ноль строк. Для левого соединения с пустым справочником нужны имена полей справа, чтобы заполнить их пропусками. Используйте `Frame.fromRows([], { schema })` или проекцию. Одной аннотации типа недостаточно, возможна ошибка `Frame.InvalidPlan` при выполнении.")),
      topic("execution", "Execution cost", "Стоимость выполнения",
        t("The local executor indexes the right side in memory. Semi and anti store only distinct complete right keys. A uniqueness check on the left also buffers seen keys and selected rows before output. On compatible Parquet plans, Polars rejects signed Int64 and nested columns in join keys. Inner and left also reject them outside the key. The JavaScript result boundary still applies to every mode.",
          "Локальный исполнитель строит в памяти индекс правого входа. Для semi и anti он хранит только различные полные ключи справа. При проверке уникальности слева он также хранит встреченные ключи и отобранные строки до выдачи. На совместимых планах Parquet Polars отклоняет знаковый Int64 и вложенные столбцы в ключах. При inner и left ограничение действует и вне ключей. Во всех режимах действуют ограничения выдачи в JavaScript.")),
    ],
  },
  "Frame.collect": {
    summary: t("Describe an Effect that reads the entire result into a readonly array. Set `maxRows` to reject an unexpectedly large result.",
      "Создаёт программу Effect, которая читает весь результат в массив только для чтения. Задайте `maxRows`, чтобы отклонить слишком большой результат."),
    guide: "large-inputs", related: ["Frame.CollectOptions", "Frame.preview", "Frame.limit", "Frame.stream", "Frame.withMaterialized", "Frame.OutputLimitExceeded"],
    forms: "Frame.collect(plan)\nFrame.collect(plan, { maxRows: 100 })\nplan.pipe(Frame.collect({ maxRows: 100 }))\nplan.pipe(Frame.collect)",
    resultType: "Effect.Effect<ReadonlyArray<A>, E | Frame.Failure, R | Frame.Executor>",
    keywords: "maxRows OutputLimitExceeded execute runPromise выполнить запрос лимит строк массив",
    sections: [
      topic("input", "From a plan to an Effect", "От плана к Effect",
        t("For `Frame<A, E, R>` the success value is `ReadonlyArray<A>`. An empty result yields `[]`. No row or cell is dropped because it contains `null` or `undefined`. Use `Frame.requireValues` before collecting if missing cells should exclude rows.",
          "Для `Frame<A, E, R>` тип успешного результата — `ReadonlyArray<A>`. Пустой результат даёт `[]`. Наличие `null` и `undefined` не отбрасывает строки или поля. Если строки с пропусками нужно исключить, примените `Frame.requireValues` до чтения."),
        t("Calling `collect` does no I/O. Running the Effect validates the plan and performs the read. Source failures `E` remain possible alongside `Frame.Failure` (called `FrameError` in the signature). Supply source services `R` and an executor. Choose `Frame.local` for arrays, effects and streams, or `Polars.layerReadOnly` for supported Parquet plans. A file path read with `Source.csv` also requires a file system.",
          "Сам вызов `collect` не читает данные. При запуске Effect исполнитель проверит план и выполнит чтение. В канале ошибок остаются `E` источника и добавляется `Frame.Failure` (в сигнатуре — `FrameError`). Предоставьте сервисы `R` и исполнитель. Для массивов, Effect и потоков подходит `Frame.local`, для поддерживаемых планов Parquet — `Polars.layerReadOnly`. Для чтения пути через `Source.csv` также нужна файловая система.")),
      topic("budget", "A ceiling or a preview?", "Ограничить размер или взять начало?",
        t("Omit `maxRows` to accept the full result without a Foldy row cap. Supply a nonnegative safe integer, including zero. Invalid bounds fail with `Frame.InvalidPlan`. Exactly `maxRows` rows succeed. An extra output row gives `Frame.OutputLimitExceeded` with the requested ceiling and no partial array. The example turns that failure into a tagged result.",
          "Без `maxRows` Foldy не задаёт верхней границы числа строк. Разрешено неотрицательное целое в безопасном диапазоне JavaScript, в том числе ноль. Неверная граница даёт `Frame.InvalidPlan`. Ровно `maxRows` строк допустимы. Ещё одна выходная строка приводит к `Frame.OutputLimitExceeded` с указанным пределом. Частичный массив не возвращается. В примере обработчик превращает ошибку в объект с признаком переполнения."),
        t("`Frame.preview(plan, { rows: 2 })` requests a prefix. `Frame.limit(2)` changes the plan seen by later operations. A collect ceiling checks the output and may have to read further. A malformed third data row in a CSV file can therefore fail a two-row collect before overflow is known. Sorting and joins can still require the whole input.",
          "`Frame.preview(plan, { rows: 2 })` запрашивает начало результата. `Frame.limit(2)` изменяет вход последующих операций. Ограничение у collect проверяет выход и может потребовать чтения дальше. Ошибка в третьей записи данных CSV может прервать чтение с пределом две строки ещё до обнаружения переполнения. Сортировке и соединению может потребоваться весь вход.")),
      topic("repeat", "Repeated reads", "Повторное чтение",
        t("Running the same Effect twice can read the source twice. With `Frame.local`, finish both calculations inside `Frame.withMaterialized` to share the rows. Polars does not support this operation. A readonly array gives compile-time protection only. Treat the original objects as immutable.",
          "Повторный запуск того же Effect может прочитать источник заново. С `Frame.local` можно закончить оба расчёта внутри `Frame.withMaterialized` и прочитать источник один раз. Polars не поддерживает эту операцию. Массив только для чтения защищён на уровне типов. Считайте исходные объекты неизменяемыми.")),
    ],
  },
}
