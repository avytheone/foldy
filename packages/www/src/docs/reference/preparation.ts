import { t } from "../ideas.ts"
import { describe } from "./concise.ts"
import type { Contract } from "./contracts.ts"
import { example } from "./program.ts"

const missing = t(
  "The expression keeps its row or group phase. A missing property, `undefined` or `null` produces `null`. A present input gives a present result.",
  "Фаза строки или группы сохраняется. Отсутствующее свойство, `undefined` и `null` дают `null`. При известном входе результат известен.")
const casing = t(
  "Case conversion can change the length of the string. It uses no locale or Unicode normalization. Polars uses its own Unicode tables. Test the alphabets used in your keys on both engines.",
  "Регистр меняется без привязки к языку и без нормализации Unicode. Длина строки может измениться. У Polars свои таблицы Unicode. Сверьте на обоих исполнителях алфавиты, которые входят в ваши ключи.")
const parsing = t(
  "A missing input produces null. Malformed text, including an empty string, fails during local evaluation by default. With `{ onInvalid: \"null\" }` the type includes null even for required text. Keep the original field to distinguish the two cases. Polars supports only this explicit soft mode.",
  "Пропуск даёт null. При локальном выполнении испорченная строка, включая пустую, по умолчанию вызывает ошибку. С `{ onInvalid: \"null\" }` даже для обязательного текста тип допускает null. Сохраните исходное поле, чтобы различать эти случаи. Polars поддерживает только явно выбранный мягкий режим.")

export const preparation: Record<string, Contract> = {
  Text: describe("expressions", "Text.trim Text.upper Text.lower",
    "Build text expressions for columns and summaries. Call these functions on the expression for a field.",
    "Строит текстовые выражения для столбцов и сводок. Передайте функции выражение поля."),
  "Text.trim": describe("expressions", "Text.upper Frame.ifElse expr.isNull",
    "Remove ECMAScript whitespace and line terminators from both ends of a string. Internal spaces stay in place.",
    "Убирает по краям строки пробельные символы и переводы строк по правилам ECMAScript. Внутренние пробелы сохраняет.", {
      forms: "Text.trim($.sku)", keywords: "whitespace пробелы обрезать", notes: [missing, t(
        "An all-space value becomes `\"\"`. Use `Frame.ifElse` in another projection if your application counts it as missing. Both engines strip U+FEFF and keep U+0085.",
        "Из одних пробелов получается `\"\"`. Если в приложении это пропуск, примените `Frame.ifElse` в следующей проекции. Оба исполнителя удаляют U+FEFF и сохраняют U+0085.")],
    }),
  "Text.upper": describe("expressions", "Text.trim Text.lower Frame.nUnique",
    "Convert text to uppercase. Distinct input keys can become equal.",
    "Переводит текст в верхний регистр. Разные ключи после преобразования могут совпасть.",
    { forms: "Text.upper($.sku)", keywords: "uppercase верхний регистр", notes: [missing, casing] }),
  "Text.lower": describe("expressions", "Text.trim Text.upper",
    "Convert text to lowercase, including context-sensitive letters such as Greek sigma.",
    "Переводит текст в нижний регистр с учётом позиции буквы, например греческой сигмы.",
    { forms: "Text.lower($.code)", keywords: "lowercase нижний регистр", notes: [missing, casing] }),
  Num: describe("expressions", "Num.abs Frame.ratio",
    "Numeric operations on Frame expressions. Use the existing expression methods for arithmetic.",
    "Числовые преобразования выражений Frame. Для арифметики используйте методы выражений."),
  "Num.abs": describe("expressions", "Frame.withArithmetic expr.toFloat64",
    "Return a number’s magnitude. A required number stays a number. The operation accepts no bigint.",
    "Возвращает модуль числа. Для обязательного числа результат имеет тип number. Операция не принимает bigint.", {
      forms: "Num.abs($.delta)", keywords: "absolute value magnitude модуль числа", notes: [missing, t(
        "Local exact arithmetic keeps the numerator and denominator exact. Polars widens supported numbers to Float64 before taking the magnitude and rejects physical Int64 and UInt64.",
        "При точном локальном расчёте сохраняется точность числителя и знаменателя. Polars сначала расширяет поддерживаемые числа до Float64. Физические Int64 и UInt64 отклоняются.")],
    }),
  Time: describe("expressions", "Time.parseDate Time.parseInstant Time.localDate",
    "Separate a civil date from an instant. Converting an instant to a day requires a named time zone.",
    "Различает календарную дату и момент времени. Чтобы определить день по моменту, укажите часовой пояс."),
  "Time.CalendarDate": describe("expressions", "Time.parseDate Time.localDate",
    "A branded `YYYY-MM-DD` string in the Gregorian calendar. It carries no time of day or offset.",
    "Маркированная строка `YYYY-MM-DD` григорианского календаря. В ней нет времени суток и смещения."),
  "Time.Instant": describe("expressions", "Time.parseInstant Time.localDate",
    "A branded number of whole milliseconds from 1970-01-01T00:00:00Z. Earlier instants are negative.",
    "Маркированное число целых миллисекунд от 1970-01-01T00:00:00Z. Для более ранних моментов оно отрицательно."),
  "Time.ParseOptions": describe("expressions", "Time.parseDate Time.parseInstant Frame.DataViolation",
    "Choose what happens to malformed text. A null or absent cell always remains missing.",
    "Определяет поведение при испорченном тексте. Пропущенная ячейка всегда остаётся пропуском."),
  "Time.LocalDateOptions": describe("expressions", "Time.localDate Frame.InvalidPlan",
    "Select the named time zone whose calendar defines a day. There is no system default.",
    "Задаёт часовой пояс, по которому определяется дата. Системная зона не подставляется."),
  "Time.parseDate": describe("expressions", "Time.CalendarDate Time.ParseOptions Time.parseInstant Frame.DataViolation",
    "Parse exactly `YYYY-MM-DD` with a year from 0001 to 9999. A nonexistent day such as 2026-02-30 gives `invalid-date` in strict mode.",
    "Разбирает ровно `YYYY-MM-DD` с годом от 0001 до 9999. В строгом режиме несуществующий день, например 2026-02-30, даёт `invalid-date`.",
    { forms: "Time.parseDate($.date, { onInvalid: \"null\" })", resultType: "Time.CalendarDate", keywords: "ISO leap year високосный календарная дата", notes: [parsing] }),
  "Time.parseInstant": describe("expressions", "Time.Instant Time.ParseOptions Time.localDate Frame.DataViolation",
    "Parse an ISO timestamp into Unix milliseconds. Invalid text gives `invalid-instant` in strict mode.",
    "Разбирает метку времени ISO в миллисекунды Unix. В строгом режиме ошибка в тексте даёт `invalid-instant`.", {
      forms: "Time.parseInstant($.at)\nTime.parseInstant($.at, { onInvalid: \"null\" })", keywords: "timestamp UTC метка времени смещение",
      notes: [t("Supply `YYYY-MM-DDTHH:mm:ss` with year 0001–9999, optionally a dot and 1–3 digits, then `Z` or `±HH:mm`. Hours run from 00 to 23, minutes and seconds from 00 to 59. Extra precision is rejected.",
        "Формат начинается с `YYYY-MM-DDTHH:mm:ss`, год от 0001 до 9999. Допустимы точка и 1–3 цифры. В конце обязательны `Z` или `±HH:mm`. Часы от 00 до 23, минуты и секунды от 00 до 59. Лишние знаки дробной части вызывают ошибку."), parsing],
    }),
  "Time.localDate": describe("expressions", "Time.Instant Time.CalendarDate Time.LocalDateOptions Time.parseInstant Frame.check",
    "Find the Gregorian date of an instant in the selected zone. Missing instants give null.",
    "Определяет григорианскую дату момента в выбранной зоне. Пропущенный момент даёт null.", {
      forms: 'Time.localDate($.instant, { timeZone: "Europe/Moscow" })', keywords: "timezone midnight local day часовой пояс полночь местная дата",
      notes: [t("An invalid zone fails `Frame.check` with `InvalidPlan`. A local year outside 0001–9999 gives `local-date-range`. Polars checks the range separately and supports row expressions. For summaries add a subsequent projection. Zone database versions can differ.",
        "При неверной зоне `Frame.check` даёт `InvalidPlan`. Местный год вне 0001–9999 даёт `local-date-range`. Polars отдельно проверяет диапазон и поддерживает выражения строк. Для сводки добавьте следующую проекцию. Версии баз часовых поясов могут отличаться.")],
    }),
  validateTime: describe("adapters", "ScalarNode Time.parseDate Time.parseInstant Time.localDate Frame.InvalidPlan",
    "Check the static settings of a time node. Returns its anchored pattern and policy or its date formatter. Throws `InvalidPlan` synchronously. The pattern checks syntax only. Validate the calendar as well.",
    "Проверяет параметры узла времени и возвращает шаблон с режимом разбора либо форматтер даты. Синхронно выбрасывает `InvalidPlan`. Шаблон проверяет только запись. Исполнителю нужно дополнительно проверить календарь."),
}

export const preparationPrograms = [
  example("Text.trim Text Text.upper Text.lower", `import { Effect } from "effect"
import { Frame, Text } from "@foldy/frame"

const rows = Frame.fromRows([{ sku: " ß " }, { sku: " " }, { sku: null }])
const plan = rows.pipe(Frame.select($ => {
  const clean = Text.trim($.sku)
  return { upper: Text.upper(clean), lower: Text.lower(clean) }
}))
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))))`,
    [{ upper: "SS", lower: "ß" }, { upper: "", lower: "" }, { upper: null, lower: null }]),
  example("Num.abs Num", `import { Effect } from "effect"
import { Frame, Num } from "@foldy/frame"

const rows = Frame.fromRows([{ delta: -2 }, { delta: 0 }, { delta: null }])
const plan = rows.pipe(Frame.select($ => ({ size: Num.abs($.delta) })))
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))))`,
    [{ size: 2 }, { size: 0 }, { size: null }]),
  example("Time.parseDate Time.CalendarDate Time.ParseOptions", `import { Effect } from "effect"
import { Frame, Time } from "@foldy/frame"

const rows = Frame.fromRows([{ day: "2024-02-29" }, { day: "2026-02-29" }])
const options = { onInvalid: "null" } satisfies Time.ParseOptions
const plan = rows.pipe(Frame.select($ => ({ day: Time.parseDate($.day, options) })))
const result: readonly { day: Time.CalendarDate | null }[] =
  await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))`, [{ day: "2024-02-29" }, { day: null }]),
  example("Time.parseInstant Time Time.Instant Time.localDate Time.LocalDateOptions", `import { Effect } from "effect"
import { Frame, Time } from "@foldy/frame"

const rows = Frame.fromRows([{ at: "2026-03-01T21:00:00Z" }])
const zone: Time.LocalDateOptions = { timeZone: "Europe/Moscow" }
const plan = rows.pipe(Frame.select($ => {
  const instant: Frame.Expr<Time.Instant> = Time.parseInstant($.at)
  return { instant, day: Time.localDate(instant, zone) }
}))
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))))`,
    [{ instant: 1772398800000, day: "2026-03-02" }]),
  example("validateTime", `import { Frame, Time } from "@foldy/frame"
import { expressionNode, validateTime } from "@foldy/frame/adapter"

const node = Time.parseDate(Frame.literal("2024-02-29"))[expressionNode]
if (node._tag === "Time") console.log(JSON.stringify(validateTime(node).operator))`, "parseDate"),
]
