import { t, type Text } from "../ideas.ts"
import type { Contract } from "./contracts.ts"
import { describe } from "./concise.ts"
import { localRows, type Program } from "./program.ts"

export const expressions: Record<string, Contract> = {}
export const expressionPrograms: Program[] = []

// Each case is both the displayed call and an executable projection on the same three cells.
function project(name: string, call: string, output: unknown[], summary: Text, related: string, ...notes: Text[]) {
  expressions[name] = describe("expressions", "Frame.Expr " + related, summary.en, summary.ru, { forms: call, notes })
  expressionPrograms.push(localRows(name, `const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: ` + call + `,
})))`, output.map(result => ({ result }))))
}

const comparison = t("Compare like scalar types. If either operand is null or undefined, the result is null. A filter keeps only true. The comparison inherits the expression’s phase, so it can also compare aggregate results in a summary.",
  "Сравнивайте скалярные значения одного типа. Если один из операндов равен `null` или `undefined`, результат — `null`. Фильтр оставит только истинные ответы. Сравнение сохраняет фазу выражения, поэтому в сводке можно сопоставить результаты агрегатов.")

project("expr.eq", "$.x.eq(4)", [false, true, null], t("Test equality without converting between strings, numbers, booleans and bigints.",
  "Проверяет равенство без преобразования между строками, числами, логическими значениями и bigint."), "expr.isNull expr.isIn", comparison,
  t("Use `expr.isNull` to find missing values. A comparison with null is itself unknown.", "Для поиска пропусков используйте `expr.isNull`. Само сравнение с `null` даёт неизвестный ответ."))
project("expr.gt", "$.x.gt(0)", [false, true, null], t("Select values strictly above a threshold. Equality is false.",
  "Проверяет, что значение строго выше порога. Равенство даёт `false`."), "expr.gte expr.lt Frame.where", comparison)
project("expr.gte", "$.x.gte(0)", [true, true, null], t("Test a lower bound including its endpoint.", "Проверяет нижнюю границу, включая саму границу."), "expr.gt expr.lt", comparison)
project("expr.lt", "$.x.lt(4)", [true, false, null], t("Test an upper bound excluding its endpoint.", "Проверяет верхнюю границу, исключая саму границу."), "expr.lte expr.gte", comparison)
project("expr.lte", "$.x.lte(4)", [true, true, null], t("Test whether a value is less than or equal to the argument.",
  "Проверяет, что значение меньше или равно аргументу."), "expr.lt expr.gte", comparison)

project("expr.isIn", "$.x.isIn([0, 1])", [true, false, null], t("Test membership in a fixed list of scalar values. The plan copies the list when you build the expression.",
  "Проверяет принадлежность к заданному списку скалярных значений. План копирует список при построении выражения."), "expr.eq expr.isNull Frame.where",
  t("Duplicates have no effect. For an empty list every known input gives false. A missing input still gives null. Null, sparse entries, undefined and nonfinite numbers in the candidate list fail validation with `Frame.InvalidPlan` even on empty input.",
    "Повторы ничего не меняют. С пустым списком любое известное значение даёт `false`, а пропуск по-прежнему даёт `null`. Пропущенный элемент массива, `null`, `undefined` или неконечное число в списке кандидатов приводят к `Frame.InvalidPlan` даже на пустом входе."))

const boolean = t("Both operands are evaluated locally. A hidden division by zero can still fail. Guard such an expression with `Frame.ifElse`. To combine several conditions, chain methods on a predicate in the same row or group phase.",
  "Локально вычисляются оба операнда. Даже скрытое деление на ноль может завершиться ошибкой. Защитите выражение через `Frame.ifElse`. Несколько условий соединяйте цепочкой вызовов в пределах одной фазы строки или группы.")
project("expr.and", "$.x.gt(0).and($.x.lt(5))", [false, true, null],
  t("Combine predicates. False on either side decides the result. Two true answers give true. Every remaining case is null.",
    "Соединяет условия. Достаточно одного ложного ответа, чтобы получить `false`. Два истинных дают `true`. Во всех остальных случаях получается `null`."), "expr.or Frame.ifElse", boolean)
project("expr.or", "$.x.eq(0).or($.x.isNull())", [true, false, true],
  t("Accept either predicate. True on either side decides the result. Two false answers give false. Every remaining case is null.",
    "Проверяет альтернативы. Достаточно одного истинного ответа, чтобы получить `true`. Два ложных дают `false`. В остальных случаях получается `null`."), "expr.and Frame.ifElse", boolean)
project("expr.isNull", "$.x.isNull()", [false, false, true],
  t("Return true for null, undefined or an absent property. Zero, false, an empty string and NaN are present.",
    "Даёт `true` для `null`, `undefined` и отсутствующего поля. Ноль, `false`, пустая строка и `NaN` считаются известными значениями."), "expr.isNotNull expr.fillNull")
project("expr.isNotNull", "$.x.isNotNull()", [true, true, false],
  t("Return a definite boolean, false for null, undefined or an absent property.", "Возвращает логическое значение. Для `null`, `undefined` или отсутствующего поля оно равно `false`."), "expr.isNull Frame.requireValues",
  t("A `Frame.where` predicate does not change the row type. For a required and non-nullable field downstream use `Frame.requireValues`.", "Условие в `Frame.where` сохраняет тип строки. Чтобы дальше работать с обязательным полем без пропусков, используйте `Frame.requireValues`."))
project("expr.fillNull", "$.x.fillNull(-1)", [0, 4, -1],
  t("Substitute a compatible literal or expression for a missing value. Zero, false and empty strings survive.",
    "Подставляет совместимый литерал или выражение вместо пропуска. Ноль, `false` и пустая строка сохраняются."), "expr.isNull Frame.requireValues Frame.ifElse",
  t("The local evaluator computes the fallback only for null or undefined inputs. The output type keeps known input values and includes the fallback type only when the input permits a missing value. A nullable fallback can still return null.",
    "Локальный исполнитель вычисляет подстановку только при `null` или `undefined`. Тип результата сохраняет известные значения входа и включает тип подстановки, только если вход допускает пропуск. Подстановка тоже может вернуть `null`."))

const numeric = t("The right operand can be a number or a numeric expression in the same phase. Missing on either side yields null, including an absent optional field. Standard local arithmetic uses binary64. For exact local intermediates see `Frame.withArithmetic`.",
  "Справа можно передать число или числовое выражение в той же фазе. Пропуск с любой стороны, включая отсутствие необязательного поля, даёт `null`. Локально по умолчанию используется binary64. Для точных промежуточных вычислений есть `Frame.withArithmetic`.")
project("expr.add", "$.x.add(3)", [3, 7, null], t("Add a number to the current expression.", "Прибавляет число к текущему выражению."), "expr.sub Frame.sum", numeric)
project("expr.sub", "$.x.sub(3)", [-3, 1, null], t("Subtract the argument from the current expression. For the reverse order use `Frame.literal(3).sub($.x)`.", "Вычитает аргумент из текущего выражения. Для обратного порядка используйте `Frame.literal(3).sub($.x)`."), "expr.add Frame.literal", numeric)
project("expr.mul", "$.x.mul(3)", [0, 12, null], t("Multiply two numeric values in one row or summary.", "Перемножает два числовых значения в строке или сводке."), "expr.div Frame.weightedMean", numeric)
project("expr.div", "$.x.div(2)", [0, 2, null], t("Divide by the argument. Use this operation when a zero divisor indicates bad data.",
  "Делит значение на аргумент. Выберите деление, если нулевой знаменатель означает ошибку данных."), "Frame.ratio Frame.DataViolation", numeric,
  t("With a known numerator, division by zero fails locally with `Frame.DataViolation` (rule `division-by-zero`). For ordinary Polars projections supply a nonzero constant divisor. Use `Frame.ratio` for a nullable answer with a variable denominator.",
    "При известном числителе деление на ноль локально приводит к `Frame.DataViolation` с правилом `division-by-zero`. Для обычной проекции Polars нужен постоянный ненулевой делитель. Если делитель переменный и допустим пропуск, используйте `Frame.ratio`."))

const domain = t("Missing values yield null. A nonfinite or out-of-domain input causes `Frame.DataViolation` with `numeric-domain`. A nonfinite result gives `numeric-range`. Locally the result crosses a Float64 boundary even in exact mode. In Polars apply the function to rows, with a separate projection after a summary.",
  "Пропуск даёт `null`. Неконечный аргумент или выход за область определения приводит к `Frame.DataViolation` с правилом `numeric-domain`. Для неконечного результата правило — `numeric-range`. Локально результат переходит в Float64 даже в точном режиме. В Polars применяйте функцию к строкам, а после сводки добавьте отдельную проекцию.")
project("expr.sqrt", "$.x.sqrt()", [0, 2, null], t("Compute the nonnegative square root. Zero is allowed.", "Вычисляет неотрицательный квадратный корень. Ноль допустим."), "expr.exp expr.log Frame.ifElse", domain)
project("expr.exp", "$.x.exp()", [1, Math.exp(4), null], t("Compute e raised to the given power. A large positive value can overflow.", "Возводит число e в указанную степень. Большая положительная степень может привести к переполнению."), "expr.log Frame.DataViolation", domain)
project("expr.log", "Frame.ifElse($.x.gt(0), $.x.log(), null)", [null, Math.log(4), null],
  t("Take the natural logarithm of a positive number. The example explicitly maps nonpositive values to null.", "Вычисляет натуральный логарифм положительного числа. В примере неположительные значения явно заменены на `null`."), "expr.exp Frame.ifElse", domain)
project("expr.asString", "$.x.asString()", ["0", "4", null], t("Convert a scalar to text. A missing value stays null.", "Преобразует скаляр в текст. Пропуск остаётся `null`."), "expr.toFloat64 expr.fillNull",
  t("Local conversion uses JavaScript `String`. Exact fractions are rounded to binary64 first. Use a presentation formatter after collection for currency or locale-specific text.", "Локальное преобразование использует `String` из JavaScript. Точные дроби сначала округляются до binary64. Для валюты и регионального формата оформите текст после чтения."))
project("expr.toFloat64", "$.x.div(3).toFloat64()", [0, 4 / 3, null],
  t("Round the current numeric expression to binary64 before further operations. Keeps undefined and null distinct locally.",
    "Округляет текущее числовое выражение до binary64 перед следующими операциями. Локально различие `undefined` и `null` сохраняется."), "Frame.withArithmetic expr.asString",
  t("Useful for choosing the rounding point in an exact local plan. Ordinary numbers are already binary64. A later exact operation starts from the rounded number.",
    "В точном локальном плане так можно выбрать момент округления. Обычные числа уже представлены в binary64. Следующая точная операция отталкивается от округлённого числа."))

project("Frame.literal", 'Frame.literal("ok")', ["ok", "ok", "ok"],
  t("Use a scalar constant where a projection expects an expression. Its literal type is preserved.", "Помещает скалярную константу в проекцию, которая ожидает выражение. Тип литерала сохраняется."), "Frame.select Frame.ifElse Literal",
  t("Valid literals are numbers, strings, booleans, bigints and null. The default phase is row. A group context can infer a group literal. A constant does not create rows on empty input.",
    "Допустимы числа, строки, логические значения, bigint и `null`. По умолчанию фаза — строка. В групповом контексте фаза может быть выведена как групповая. На пустом входе константа сама строк не создаёт."))
project("Frame.ifElse", 'Frame.ifElse($.x.gt(0), "up", "other")', ["other", "up", "other"],
  t("Choose the first branch when the predicate is true. Both false and missing conditions take the fallback.",
    "Выбирает первую ветвь при истинном условии. Ложь и пропуск ведут во вторую ветвь."), "expr.fillNull expr.and expr.log",
  t("Pass literals or expressions in the predicate’s phase. TypeScript infers the union of branch values. Locally only the selected branch is evaluated for the row, so you can guard a logarithm. Both branches must still form a valid plan. Polars also requires compatible physical types.",
    "Ветви принимают литералы или выражения в фазе условия. TypeScript выводит объединение типов обеих ветвей. Локально для строки вычисляется только выбранная ветвь, что позволяет защитить логарифм. Обе ветви должны пройти проверку плана. В Polars также нужны совместимые физические типы."))
project("Frame.ratio", "Frame.ratio(Frame.literal(8), $.x)", [null, 2, null],
  t("Compute a ratio with an explicit null result when the denominator is zero or either value is missing.",
    "Вычисляет отношение. При нулевом знаменателе или пропуске любого из операндов возвращает `null`."), "expr.div Frame.sum Frame.share",
  t("The numerator must be an expression. The denominator accepts a number or an expression in the same phase. The type always includes null. In a summary, divide totals for a ratio of sums. Taking the mean of per-row ratios gives equal weight to each known ratio instead.",
    "Числитель должен быть выражением. В знаменателе допустимо число или выражение той же фазы. Тип всегда включает `null`. Для отношения сумм разделите итоги в сводке. Среднее по отношениям отдельных строк даст каждому известному отношению одинаковый вес."))

for (const direction of ["asc", "desc"] as const) {
  const name = "expr." + direction
  const ascending = direction === "asc"
  const call = "$.x." + direction + "()"
  expressions[name] = describe("queries", "Frame.SortKey Frame.orderBy Frame.window",
    ascending ? "Create an ascending sort key. Smaller values come first." : "Create a descending sort key. Larger values come first.",
    ascending ? "Создаёт ключ сортировки по возрастанию. Меньшие значения идут первыми." : "Создаёт ключ сортировки по убыванию. Большие значения идут первыми.",
    { forms: call, notes: [t("The method returns a key and does no sorting. Supply it to `Frame.orderBy` or to window ordering. Missing values sort last locally in either direction. Normalize optional fields with `expr.fillNull(null)` before ordering. A NaN key gives `Frame.DataViolation` (rule `unordered-sort-key`).",
      "Метод возвращает ключ. Для сортировки передайте его в `Frame.orderBy` или в порядок окна. Локально пропуски идут в конце при обоих направлениях. Перед сортировкой нормализуйте необязательные поля через `expr.fillNull(null)`. Ключ `NaN` приводит к `Frame.DataViolation` с правилом `unordered-sort-key`.")] })
  expressionPrograms.push(localRows(name, `const plan = Frame.fromRows([{ x: null }, { x: 2 }, { x: 1 }]).pipe(
  Frame.orderBy($ => [` + call + `]),
)`, (ascending ? [1, 2, null] : [2, 1, null]).map(x => ({ x }))))
}
