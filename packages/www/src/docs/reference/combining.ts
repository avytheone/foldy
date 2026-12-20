import { t } from "../ideas.ts"
import { describe, dual } from "./concise.ts"
import { example, localRows } from "./program.ts"

export const combining = {
  "Frame.JoinCardinality": describe("join-tables", "Frame.join Frame.DataViolation",
    "Declare the key multiplicity that a join must enforce. Choose explicitly for each join.",
    "Описывает ограничения на повторы ключей при соединении. Для каждого соединения выберите кратность явно.", {
      notes: [t("All four join modes check the promised inputs, including unmatched keys. Read the names left to right. `\"one-to-many\"` requires unique keys on the left. `\"many-to-one\"` requires them on the right. `\"one-to-one\"` checks both and `\"many-to-many\"` permits repeats on both. Rows with any missing key component do not match or count toward uniqueness.",
        "Все четыре режима соединения проверяют обещания по входам, включая ключи без пары. Читайте имена слева направо. При `\"one-to-many\"` нужны уникальные ключи слева, при `\"many-to-one\"` — справа. Вариант `\"one-to-one\"` проверяет обе стороны, `\"many-to-many\"` допускает повторы на обеих. Если в ключе есть пропуск, строка не находит пару и не участвует в проверке уникальности.")],
    }),
  "Frame.concat": describe("combine", "Frame.join Frame.distinct Frame.dropDuplicates",
    "Append one or more compatible frames in argument order, keeping repeated rows. Pass all frames to one call.",
    "Складывает строки одного или нескольких совместимых фреймов в порядке аргументов, сохраняя повторы. Передайте все фреймы в один вызов.", {
      forms: "Frame.concat(a, b, c)", resultType: "Frame<RowA | RowB | RowC, EA | EB | EC, RA | RB | RC>",
      keywords: "append union all concatenate vertical склеить объединить вертикально",
      notes: [t("The column names must agree, but their order may differ. There is no coercion or automatic fill. Normalize names and types with `Frame.select` first. The row type is a union. Each input contributes errors and services. Empty compatible inputs contribute no rows.",
        "Имена столбцов должны совпасть, их порядок может отличаться. Автоматического приведения и заполнения нет. Согласуйте имена и типы через `Frame.select`. Тип строки — объединение. Каждый вход добавляет свои ошибки и сервисы. Пустой совместимый вход не добавляет строк."),
        t("`Frame.check` can compare declared names. With unknown columns, mismatches can appear when reading, even at the end of a stream. Declare optional fields in the schema if an entire batch may omit one. Polars also requires compatible physical types.",
          "Вызов `Frame.check` может сопоставить объявленные имена. Если имена неизвестны, расхождение обнаружится при чтении, иногда в конце потока. Объявите необязательные поля в схеме, если в целой порции может не оказаться одного из них. В Polars нужны и совместимые физические типы.")],
    }),
  "Frame.diff": describe("compare-snapshots", "Frame.DiffRow Frame.join Frame.withMaterialized Frame.DataViolation",
    "Compare two versions using a stable key. Emit additions, removals and changes to the chosen fields. Omit unchanged records.",
    "Сравнивает две версии по устойчивому ключу. Возвращает добавленные и удалённые записи, а также изменения выбранных полей. Совпадающие записи пропускает.", {
      forms: "Frame.diff(before, after, options)\nbefore.pipe(Frame.diff(after, options))",
      keywords: "compare snapshots changes difference audit сравнить версии снимки изменения разница",
      notes: [t("Use a nonempty `key` and a `compare` list of shared field names. An empty comparison list detects only additions and removals. Compared values use Effect equality. For an optional field, absence differs from explicit undefined or null. JSON serialization can hide that distinction.",
        "В `key` нужен непустой список, в `compare` — список общих полей для сравнения. Пустой список сравнения выявит только добавления и удаления. Значения сравниваются по правилам Effect. Отсутствие необязательного поля отличается от явных `undefined` и `null`. В JSON эта разница может потеряться."),
        t("The local executor reads both sides and requires unique, present keys before yielding a difference. Missing key values give `missing-diff-key`. Repeats give `duplicate-diff-key`. Comparing with an empty version yields only additions or removals. Both errors and services are combined. Polars has no diff operation.",
          "Локальный исполнитель проверяет обе стороны на уникальность и наличие ключей до выдачи различий. Пропущенный ключ даёт `missing-diff-key`, повтор — `duplicate-diff-key`. Сравнение с пустой версией даёт только добавления или удаления. Ошибки и сервисы объединяются. Polars не поддерживает эту операцию.")],
    }),
  "Frame.DiffRow": describe("compare-snapshots", "Frame.diff",
    "A discriminated union for one changed key. Check `kind` before reading the matching version.",
    "Объединение с признаком `kind` для одного изменившегося ключа. Проверьте признак перед обращением к соответствующей версии.", {
      notes: [t("`key` holds the identifying fields. For `added` the `before` side is null. For `removed` the `after` side is null. For `changed` both sides hold just the comparison fields. `After` defaults to `Before` if the shapes agree.",
        "Объект `key` содержит ключевые поля. При `added` значение `before` равно `null`. При `removed` пропущено значение `after`. При `changed` обе стороны содержат только сравниваемые поля. По умолчанию тип `After` совпадает с `Before`.")],
    }),
  "Frame.pivot": describe("reshape", "Frame.unpivot Frame.groupBy Frame.summarize",
    "Turn the declared string categories into columns. Keep one row per observed index, filling only absent cells.",
    "Разворачивает перечисленные строковые категории в столбцы. Для каждого встретившегося индекса оставляет строку и заполняет только отсутствующие ячейки.", {
      forms: dual("Frame.pivot", "options"), keywords: "wide pivot table сводная таблица развернуть",
      notes: [t("List identifying fields in `index`. An empty list makes one group if there are rows. `columns` names the category field, `values` the measurement. The nonempty tuple `levels` determines output keys. Their types combine the measurement and the required `fill` literal. A recorded null stays null even with a fill of zero.",
        "В `index` перечислите ключевые поля. Пустой список образует одну группу при наличии строк. Поле `columns` называет категорию, `values` — измерение. Непустой кортеж `levels` задаёт выходные ключи. Их типы объединяют тип измерения и обязательный литерал `fill`. Записанный `null` сохранится даже при заполнении нулём."),
        t("Local execution buffers groups. Duplicate cells give `duplicate-pivot-cell`. Summarize them first. Unknown or missing categories give `unknown-pivot-category`. Repeated output names fail with `Frame.InvalidPlan`. Empty input yields no rows. Polars does not support this step.",
          "Локальный исполнитель хранит группы. Повтор ячейки даёт `duplicate-pivot-cell`. Объедините повторы заранее в сводке. Неизвестная или пропущенная категория даёт `unknown-pivot-category`. Повтор выходных имён вызывает `Frame.InvalidPlan`. Пустой вход даёт ноль строк. Polars не поддерживает этот шаг.")],
    }),
  "Frame.unpivot": describe("reshape", "Frame.pivot Frame.select",
    "Turn selected columns into name and value pairs in the supplied order, retaining the other fields.",
    "Преобразует выбранные столбцы в пары имени и значения в заданном порядке. Остальные поля остаются в каждой строке.", {
      forms: dual("Frame.unpivot", "options"), keywords: "melt long reshape развернуть в строки",
      notes: [t("Supply a nonempty `columns` list. `namesTo` gets a union of those names. `valuesTo` gets a union of their types. Each input row yields one row per named column, including null values. Empty input yields no rows. Local execution can emit incrementally. Polars rejects this step.",
        "Укажите непустой список `columns`. Тип поля `namesTo` — объединение этих имён, тип `valuesTo` — объединение типов значений. На каждую входную строку получится по строке на выбранное поле, включая `null`. На пустом входе их нет. Локально возможна постепенная выдача. Polars отклоняет этот шаг."),
        t("Choose different nonempty output names that do not overwrite retained columns. A collision gives `Frame.InvalidPlan`. With an unknown schema a collision can surface only when a row is read.",
          "Выберите разные непустые имена, которые не перезаписывают сохраняемые столбцы. При совпадении имён возникнет `Frame.InvalidPlan`. Если схема неизвестна, совпадение может обнаружиться только при чтении строки.")],
    }),
}

export const combiningPrograms = [
  localRows("Frame.concat", `const a = Frame.fromRows([{ id: 1 }])
const b = Frame.fromRows([{ id: 2 }])
const plan = Frame.concat(a, b, a)`, [{ id: 1 }, { id: 2 }, { id: 1 }]),
  localRows("Frame.diff", `const before = Frame.fromRows([{ id: 1, n: 5 }])
const after = Frame.fromRows([{ id: 1, n: 8 }, { id: 2, n: 4 }])
const plan = Frame.diff(before, after, {
  key: ["id"], compare: ["n"],
})`, [{ kind: "changed", key: { id: 1 }, before: { n: 5 }, after: { n: 8 } },
    { kind: "added", key: { id: 2 }, before: null, after: { n: 4 } }]),
  localRows("Frame.pivot", `const data = Frame.fromRows([{ id: 1, slot: "am", n: null }])
const plan = data.pipe(Frame.pivot({
  index: ["id"], columns: "slot", values: "n",
  levels: ["am", "pm"], fill: 0,
}))`, [{ id: 1, am: null, pm: 0 }]),
  localRows("Frame.unpivot", `const data = Frame.fromRows([{ id: 1, am: null, pm: 0 }])
const plan = data.pipe(Frame.unpivot({
  columns: ["am", "pm"], namesTo: "slot", valuesTo: "n",
}))`, [{ id: 1, slot: "am", n: null }, { id: 1, slot: "pm", n: 0 }]),
  example("Frame.DiffRow", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"

type Change = Frame.DiffRow<{ id: number }, { units: number }>
function delta(row: Change) {
  switch (row.kind) {
    case "added": return row.after.units
    case "removed": return -row.before.units
    case "changed": return row.after.units - row.before.units
  }
}

const changes = Frame.diff(
  Frame.fromRows([{ id: 1, units: 7 }, { id: 2, units: 3 }]),
  Frame.fromRows([{ id: 2, units: 4 }, { id: 3, units: 5 }]),
  { key: ["id"], compare: ["units"] },
)
const read = Frame.collect(changes).pipe(Effect.provide(Frame.local))
const rows = await Effect.runPromise(read)
console.log(JSON.stringify(rows.map(delta)))`, [-7, 1, 5]),
]
