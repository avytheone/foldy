import { t } from "../ideas.ts"
import { describe, dual } from "./concise.ts"
import { example, localRows } from "./program.ts"

const fields = t("Pick one required scalar property of a decoded Effect struct. A nullable value is fine. An optional property, a nested object or a union of possible property names cannot identify one writable column. The schema describes types here. It does not decode or revalidate replacements.",
  "Выберите одно обязательное скалярное свойство декодированной структуры Effect. Значение может допускать `null`. Необязательное поле, вложенный объект или объединение нескольких имён не подойдут для записи в один столбец. Здесь схема описывает типы и не декодирует данные заново.")
const conditional = t("The change receives a field expression. Return an expression compatible with that field’s decoded type. The original value remains when the predicate is false or unknown. Every other field survives and empty input stays empty. The plan retains the source’s errors and services.",
  "Функция изменения получает выражение поля. Верните выражение, совместимое с декодированным типом поля. При ложном или неизвестном условии остаётся старое значение. Остальные поля сохраняются, пустой вход остаётся пустым. План сохраняет ошибки и сервисы источника.")
const selection = t("Pass the selection to `Frame.select` to apply it to a compatible frame. A field list must be a fixed nonempty tuple. Repeating the same field selects it once. A predicate paired with exactly one field is also a target for `Frame.update`. A positional selection is read-only.",
  "Передайте выборку в `Frame.select` для применения к совместимому фрейму. Список полей должен быть фиксированным непустым кортежем. Повтор поля оставит его один раз. Условие с одним полем подходит и для `Frame.update`. Выборка по позициям доступна только для чтения.")

export const optics = {
  "Frame.field": describe("optics", "Frame.Field Selection.withOptics field.read field.when",
    "Focus on one column before choosing a data source. Use the same field to read records, build expressions or select columns.",
    "Задаёт оптику столбца до выбора источника. Одно поле можно использовать для чтения записей, построения выражений и проекций.", {
      forms: 'Frame.field(Row, "x")', notes: [fields],
    }),
  "Frame.Field": describe("optics", "Frame.field field.name field.lens field.read field.over field.when",
    "A field optic for a property `K` of row `S`. Carries the key and an Effect lens, and can build typed row expressions.",
    "Оптика свойства `K` строки `S`. Хранит имя поля и линзу Effect, позволяет строить типизированные выражения строки.", { notes: [fields] }),
  "field.name": describe("optics", "Frame.field Frame.distinct Frame.requireValues",
    "The literal key of a field optic. Pass it to operations taking names, especially when extracting reusable keys.",
    "Имя поля оптики с типом строкового литерала. Подходит для операций по именам, в частности для повторного использования ключей.", { forms: "Frame.requireValues(x.name)" }),
  "field.read": describe("optics", "Frame.field Frame.select field.lens Frame.Fields",
    "Read the property from a record or take its expression from a row builder. The result type follows the actual argument.",
    "Читает свойство записи или получает выражение поля внутри запроса. Тип результата зависит от переданного аргумента.", {
      forms: "x.read(row)\nFrame.select(plan, $ => ({ value: x.read($) }))",
      notes: [t("Only the chosen property is required. Row access returns the value unchanged, including null. Reading `$` builds the expression for that scope. Reuse the optic across queries and read it again inside each builder.",
        "Нужно только выбранное свойство. У записи значение возвращается как есть, включая `null`. Чтение из `$` даёт выражение текущей области. Оптику можно переносить между запросами. Читайте её внутри каждой функции заново.")],
    }),
  "field.lens": describe("optics", "Frame.vary field.read field.over",
    "An Effect `Optic.Lens` for getting, replacing or modifying the property on a decoded record in memory.",
    "Линза Effect `Optic.Lens` для чтения, замены и изменения свойства декодированной записи в памяти.", {
      forms: "x.lens.get(row)\nx.lens.replace(8, row)",
      notes: [t("Lens replacement produces a new record without schema validation. Use `field.over` for an operation that must be represented in a query plan. A general JavaScript function on a lens cannot automatically become an executor expression.",
        "Замена через линзу создаёт новую запись без проверки схемы. Для изменения в плане запроса есть `field.over`. Произвольная JavaScript-функция на линзе автоматически в выражение исполнителя не превращается.")],
    }),
  "Frame.vary": describe("optics", "field.lens Frame.fromRows",
    "Create a local scenario table by replacing one lens focus with each supplied value. Every replacement starts from the original record.",
    "Строит локальную таблицу сценариев, по очереди подставляя значения через линзу. Каждая подстановка начинается с исходной записи.", {
      forms: "Frame.vary(base, x.lens, [2, 4])",
      notes: [t("The array is built immediately, in the supplied order, with repeats. An empty list yields no rows. The lens fixes the accepted type, including nullability. There is no decoder or service during construction. Read the resulting array plan with `Frame.local`.",
        "Массив строится сразу в заданном порядке с повторами. Пустой список даст ноль строк. Линза задаёт допустимый тип, включая возможность пропуска. Созданию не нужны декодер и сервисы. Результат читается через `Frame.local`.")],
    }),
  "field.over": describe("optics", "Frame.derive Frame.FieldUpdate selection.over",
    "Build an unconditional single-column update for `Frame.derive`. The rest of the input row survives.",
    "Строит безусловное изменение одного столбца для `Frame.derive`. Остальные поля входной строки сохраняются.", {
      forms: "plan.pipe(Frame.derive(x.over(n => n.add(1))))",
      notes: [t("The callback transforms the current field expression. Its output can narrow the field, for instance by filling null. To change to an unrelated type, return a named column from a regular `Frame.derive` builder.",
        "Функция преобразует выражение текущего поля. Результат может сузить тип, например после заполнения пропусков. Для перехода к несвязанному типу верните именованный столбец из обычного вызова `Frame.derive`.")],
    }),
  "field.when": describe("optics", "Frame.FieldSelection selection.over Selection.where Frame.update",
    "Describe a predicate on the field. The returned function can filter rows or select cells for an update.",
    "Задаёт условие на поле. Полученная функция подходит для фильтрации строк или выбора ячеек для изменения.", {
      forms: "const low = x.when(n => n.lt(2))\nplan.pipe(Frame.where(low))",
      notes: [t("The callback receives a column expression and returns a boolean or nullable boolean expression. `Frame.where` drops false and unknown rows. `Frame.update` preserves those rows unmodified.",
        "Функция получает выражение столбца и возвращает логическое выражение, которое может допускать пропуск. `Frame.where` исключает строки с ложным и неизвестным ответом. `Frame.update` сохраняет такие строки без изменений.")],
    }),
  "Frame.FieldSelection": describe("optics", "field.when Frame.where Frame.countWhere selection.over",
    "A callable test on one field. Apply it to `$` inside a builder for a fresh predicate, or pass it directly to `Frame.where` in a pipeline.",
    "Вызываемое условие на одно поле. Примените его к `$` внутри функции запроса, чтобы получить свежее выражение, или передайте прямо в `Frame.where` в конвейере."),
  "selection.over": describe("optics", "field.when Frame.derive Frame.update",
    "Build a conditional update for the same field that supplied the predicate.",
    "Строит условное изменение поля, по которому задано условие.", {
      forms: "const low = x.when(n => n.lt(2))\nplan.pipe(Frame.derive(low.over(n => n.add(1))))", notes: [conditional],
    }),
  "Frame.FieldUpdate": describe("optics", "field.over selection.over Frame.derive",
    "A callable projection that replaces field `K`. `V` describes its original type. `Out` defaults to `V` and can narrow it. The `field` property names the target.",
    "Вызываемая проекция, заменяющая поле `K`. Параметр `V` описывает исходный тип. По умолчанию `Out` равен `V` и может его сузить. Свойство `field` называет изменяемое поле."),
  "Frame.update": describe("optics", "field.when condition.select Frame.derive Frame.select",
    "Update exactly one field on matching rows. Use a field predicate or a condition paired with one field.",
    "Меняет ровно одно поле у подходящих строк. Укажите условие поля или выборку из условия и одного поля.", {
      forms: dual("Frame.update", "target, n => n.add(1)"), notes: [conditional,
        t("Use `Frame.derive` for unconditional changes. A positional or multi-column target is rejected by TypeScript. Bypassing the types can cause a synchronous `TypeError` during construction. Executor support follows the generated conditional expression.",
          "Для безусловного изменения используйте `Frame.derive`. Позиционную выборку и несколько целевых столбцов TypeScript отклонит. Обход типов может привести к синхронному `TypeError` при построении. Поддержка исполнителем зависит от получившегося условного выражения.")],
    }),
  Selection: describe("optics", "Selection.withOptics Selection.where Selection.slice Selection.takeAt Frame.select",
    "Build reusable row and column selections. The same name also describes the pair of row rule and fixed field list in TypeScript.",
    "Строит повторно используемые выборки строк и столбцов. В TypeScript это же имя обозначает пару из правила выбора строк и фиксированного списка полей.", { notes: [selection] }),
  "Selection.withOptics": describe("optics", "WithOptics Frame.field Selection.where",
    "Return a new Effect struct with a typed `optic` lookup. The input schema keeps its original interface.",
    "Возвращает новую структуру Effect с типизированным методом `optic`. Интерфейс исходной схемы сохраняется.", {
      forms: 'const Row = Schema.Struct(fields).pipe(Selection.withOptics)\nRow.optic("x")\nRow.optic($ => $.x)', notes: [fields,
        t("The lookup callback receives field names for completion. There are no row values or expressions in that callback. Selecting a nonexistent key at runtime throws a synchronous `TypeError`.",
          "Функция выбора получает имена полей для автодополнения. Значений строк и выражений в ней нет. При выборе несуществующего ключа во время выполнения возникнет синхронный `TypeError`.")],
    }),
  WithOptics: describe("optics", "Selection.withOptics Frame.Field",
    "The struct type returned by `Selection.withOptics`. Schema decoding and checks are retained. The added `optic` lookup infers a field from a literal name or key selector.",
    "Тип структуры после `Selection.withOptics`. Декодирование и проверки схемы сохраняются. Дополнительный метод `optic` выводит поле по имени или функции выбора ключа."),
  "Selection.where": describe("optics", "Condition condition.select field.when Frame.where",
    "Prepare a reusable condition on the schema’s decoded fields, or adapt an existing one-field predicate.",
    "Создаёт повторно используемое условие на декодированные поля схемы или принимает готовое условие одного поля.", {
      forms: "Selection.where(Row, $ => $.x.gt(0))\nSelection.where(x.when(n => n.gt(0)))",
      notes: [t("The schema form requires the full decoded shape at the point of use. The field form requires only that one field. Neither validates data. Supply a predicate returning a boolean expression, possibly nullable. False and unknown do not match.",
        "Форма со схемой требует полной декодированной структуры при применении. Форме с полем достаточно одного поля. Валидации данных нет. Предикат должен вернуть логическое выражение, возможно с пропуском. Ложь и неизвестный ответ не подходят."), selection],
    }),
  Condition: describe("optics", "Selection.where condition.select Frame.where",
    "A callable row predicate with a `select` method. Its type parameter specifies what the input must contain.",
    "Вызываемое условие строки с методом `select`. Параметр типа определяет требования к входу.", { notes: [selection] }),
  "condition.select": describe("optics", "Selection.where Matching Frame.select Frame.update",
    "Pair a condition with field optics. Filtering happens before projection, so the condition may read columns that will be dropped.",
    "Соединяет условие и оптики полей. Фильтрация идёт до проекции, поэтому в условии можно читать столбцы, которые затем исчезнут.", {
      forms: "const target = condition.select(x)\nplan.pipe(Frame.select(target))", notes: [selection],
    }),
  Matching: describe("optics", "Condition Frame.update Selection",
    "A selection whose rows are chosen by a predicate. With exactly one field this is a valid update target.",
    "Выборка строк по условию. Если поле одно, такую выборку можно использовать для изменения."),
  SelectFields: describe("optics", "condition.select Selection Matching",
    "The callable type behind `.select`. A true `Filtered` parameter produces `Matching` and a false one produces a read-only positional selection.",
    "Тип функции `.select`. При `Filtered` равном `true` получается `Matching`, а при `false` — позиционная выборка только для чтения.", { notes: [selection] }),
  PositionSelection: describe("optics", "Selection.slice Selection.takeAt Frame.select",
    "A position request waiting for field optics. Call `.select` and apply with `Frame.select`. Positions refer to the current input order.",
    "Запрос позиций до выбора полей. Вызовите `.select` и примените через `Frame.select`. Позиции относятся к текущему порядку строк."),
  "Selection.slice": describe("optics", "Frame.slice PositionSelection Selection.takeAt",
    "Describe a range and then pick its fields. The start is included, the end is excluded and defaults to the end of the input.",
    "Задаёт диапазон для последующего выбора полей. Начало включено, конец исключён. Без правой границы выбирается остаток.", {
      forms: "Selection.slice(1, 3).select(x)", notes: [selection, t("Negative offsets count from the end. Safe integer bounds outside the table are clipped when `Frame.slice` runs. An empty range yields no rows.",
        "Отрицательные смещения считаются с конца. Безопасные целые границы за пределами таблицы обрезаются при выполнении `Frame.slice`. Пустой диапазон даёт ноль строк.")],
    }),
  "Selection.takeAt": describe("optics", "Frame.takeAt Selection.slice PositionSelection",
    "Capture a list of positions, then choose the fields to read. Repeated and negative positions work as in `Frame.takeAt`.",
    "Запоминает список позиций для последующего выбора полей. Повторы и отрицательные позиции работают как в `Frame.takeAt`.", {
      forms: "Selection.takeAt([-1, 0]).select(x)", notes: [selection, t("Positions are copied at construction. An out-of-range position fails during execution, even on empty input. An empty request is valid.",
        "Позиции копируются при построении. Выход за границы приводит к ошибке при выполнении, в том числе на пустом входе. Пустой запрос допустим.")],
    }),
}

const row = `const Row = Schema.Struct({ x: Schema.Number })
const x: Frame.Field<typeof Row.Type, "x"> = Frame.field(Row, "x")
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])`
const setup = `import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"

const Row = Schema.Struct({ x: Schema.Number }).pipe(Selection.withOptics)
const x = Row.optic($ => $.x)
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])`
const select = (names: string, code: string, expected: unknown) =>
  example(names, setup + "\n" + code + `
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))`, expected)
export const opticPrograms = [
  localRows("Frame.field Frame.Field field.read", row + `
const plan = data.pipe(Frame.select($ => ({ value: x.read($) })))`, [{ value: 1 }, { value: 3 }], "Effect, Schema"),
  example("field.name field.lens", `import { Schema } from "effect"
import { Frame } from "@foldy/frame"

const Row = Schema.Struct({ x: Schema.Number })
const x = Frame.field(Row, "x")
const record = { x: 1 }
const next = x.lens.replace(8, record)
console.log(JSON.stringify([x.name, x.lens.get(record), x.read(next)]))`, ["x", 1, 8]),
  localRows("Frame.vary", `const Row = Schema.Struct({ x: Schema.Number })
const x = Frame.field(Row, "x")
const plan = Frame.vary({ x: 1 }, x.lens, [2, 4])`, [{ x: 2 }, { x: 4 }], "Effect, Schema"),
  localRows("field.over Frame.FieldUpdate", row + `
const raise: Frame.FieldUpdate<"x", number> = x.over(n => n.add(1))
const plan = data.pipe(Frame.derive(raise))`, [{ x: 2 }, { x: 4 }], "Effect, Schema"),
  localRows("field.when Frame.FieldSelection", row + `
const low: Frame.FieldSelection<"x", number> = x.when(n => n.lt(2))
const plan = data.pipe(Frame.where(low))`, [{ x: 1 }], "Effect, Schema"),
  localRows("selection.over", row + `
const low = x.when(n => n.lt(2))
const plan = data.pipe(Frame.derive(low.over(n => n.add(1))))`, [{ x: 2 }, { x: 3 }], "Effect, Schema"),
  select("Frame.update", `const target = Selection.where(Row, $ => $.x.lt(2)).select(x)
const plan = data.pipe(Frame.update(target, n => n.add(1)))`, [{ x: 2 }, { x: 3 }]),
  select("Selection Selection.withOptics Selection.where condition.select",
    `const condition = Selection.where(Row, $ => $.x.gt(1))
const plan = data.pipe(Frame.select(condition.select(x)))`, [{ x: 3 }]),
  select("Selection.takeAt", `const plan = data.pipe(Frame.select(Selection.takeAt([-1, 0]).select(x)))`,
    [{ x: 3 }, { x: 1 }]),
  select("Selection.slice", `const plan = data.pipe(Frame.select(Selection.slice(1, 3).select(x)))`, [{ x: 3 }]),
  example("WithOptics Condition SelectFields Matching", `import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import {
  Selection, type WithOptics, type Condition, type SelectFields, type Matching,
} from "@foldy/frame/selection"

const fields = { stock: Schema.Number }
const Row: WithOptics<typeof fields> =
  Schema.Struct(fields).pipe(Selection.withOptics)
type Row = typeof Row.Type
const stock = Row.optic($ => $.stock)
const low: Condition<Row> = Selection.where(Row, $ => $.stock.lt(2))
const choose: SelectFields<Row, true> = low.select
const target: Matching<Row, readonly [typeof stock]> = choose(stock)

const read = Frame.fromRows([{ stock: 1 }, { stock: 4 }]).pipe(
  Frame.update(target, n => n.add(2)), Frame.collect,
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))`,
    [{ stock: 3 }, { stock: 4 }]),
  example("PositionSelection", `import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection, type PositionSelection } from "@foldy/frame/selection"

const Row = Schema.Struct({ id: Schema.Number }).pipe(Selection.withOptics)
const id = Row.optic($ => $.id)
const input = Frame.fromRows([{ id: 1 }, { id: 2 }])
const pick = (rows: PositionSelection) =>
  input.pipe(Frame.select(rows.select(id)), Frame.collect)
const read = Effect.all([
  pick(Selection.slice(0, 1)), pick(Selection.takeAt([-1])),
]).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))`,
    [[{ id: 1 }], [{ id: 2 }]]),
]
