import { t, type Text } from "../ideas.ts"
import type { Contract } from "./contracts.ts"
import { describe } from "./concise.ts"
import { example } from "./program.ts"

const sample = t("A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: \"drop\"` (default), a missing cell excludes its whole row. Choose `\"fail\"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.",
  "При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: \"drop\"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `\"fail\"`. Подробности в `SampleOptions` и `Analysis`.")
export function analysis(key: string, guide: string, related: string, summary: Text, result: string, ...notes: Text[]): Contract {
  const name = "Stats." + key
  return describe(guide, related + " Analysis SampleOptions StatsError", summary.en, summary.ru, {
    forms: name + "(data, options)\ndata.pipe(" + name + "(options))",
    resultType: "Analysis<" + result + ", E, R>",
    notes: [...notes, sample],
  })
}
export function report(symbols: string, rows: string, args: string, print: string, expected: unknown,
  typing: { result?: string; options?: string; settings?: string } = {}) {
  const [name, ...types] = symbols.split(" ")
  const imports = ["Stats", ...types.map(t => "type " + t)]
  const list = imports.join(", ").length > 58 ? "\n  " + imports.join(", ") + ",\n" : " " + imports.join(", ") + " "
  const intro = typing.settings ? typing.settings + "\n" : ""
  const options = typing.options ? "const options: " + typing.options + " = " + args + "\n" : ""
  const result = typing.result ?? types[0]
  return example(symbols, `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {` + list + `} from "@foldy/stats"

const data = ` + rows + "\n" + intro + options + `const read = data.pipe(
  ` + name + "(" + (options ? "options" : args) + `),
  Effect.provide(Frame.local),
)
const result` + (result ? ": " + result : "") + ` = await Effect.runPromise(read)
console.log(JSON.stringify(` + print + `))`, expected)
}

export const statsCore = {
  Stats: describe("stats-api", "Stats.describe Stats.tTest Stats.Ols Distribution Forecast",
    "Functions for analyzing a frame, testing hypotheses and fitting statistical models. Begin with the measurement and the unit of observation.",
    "Функции для анализа фрейма, проверки гипотез и подбора статистических моделей. Начните с измеряемой величины и единицы наблюдения.", {
      notes: [t("Most analyses return an `Analysis` Effect. `Stats.histogram` builds a group expression. `Stats.Ols`, `Stats.Glm` and `Stats.Pca` declare model classes. Scoring an explicit fitted model with `Stats.predict` or `Stats.project` returns a lazy frame.",
        "Большинство расчётов возвращают Effect типа `Analysis`. Метод `Stats.histogram` строит групповое выражение. Функции `Stats.Ols`, `Stats.Glm` и `Stats.Pca` объявляют классы моделей. Применение готовой модели через `Stats.predict` или `Stats.project` даёт ленивый фрейм."), sample],
    }),
  "Stats.Engine": describe("stats-api", "Stats Stats.describe Stats.pca Stats.bootstrapMean",
    "Select a subset of the `Stats` functions for a typed dependency. With no type arguments the subset contains `bootstrapMean` and `pca`.",
    "Выбирает подмножество функций `Stats` для типизированной зависимости. По умолчанию включает `bootstrapMean` и `pca`.", {
      notes: [t("The alias is a TypeScript `Pick`. No Effect service is installed and execution still needs the ordinary frame dependencies.",
        "Псевдоним использует `Pick` из TypeScript. Сервис в Effect не устанавливается, выполнение расчёта требует обычных зависимостей фрейма.")],
    }),
  Analysis: describe("stats-api", "StatsError Frame.Failure Frame.Executor SampleOptions",
    "An Effect yielding an analysis result `B`. Keeps source errors `E` and services `R` while adding `StatsError`, `Frame.Failure` and the executor.",
    "Effect с результатом анализа `B`. Сохраняет ошибки `E` и сервисы `R` источника, добавляет `StatsError`, `Frame.Failure` и исполнитель.", {
      notes: [t("Run with a layer suitable for the source. Array input usually needs just `Frame.local`. A CSV path also needs a file system. For Parquet, the selected features must be supported by Polars. The numerical fit runs in memory.",
        "Предоставьте слой, подходящий источнику. Для массива обычно достаточно `Frame.local`. Пути CSV нужна и файловая система. Для Parquet выбранные признаки должны поддерживаться в Polars. Численный расчёт проходит в памяти.")],
    }),
  Statistic: describe("stats-api", "Stats.describe Analysis Column",
    "Callable protocol for statistics with fixed roles. `S` binds role names to observation kinds, `O` adds method-specific options and `B` is the result.",
    "Тип вызываемой функции для статистик с фиксированными ролями. Параметр `S` связывает имена ролей с видами наблюдений, `O` добавляет параметры метода, `B` задаёт результат.", {
      notes: [t("The overloads cover a frame and options, pipeable options, field optics and, for single measurements without other required settings, a bare field. Prefer the actual methods on `Stats` for application code.",
        "Перегрузки принимают фрейм с настройками, настройки для конвейера и оптики. Для одного измерения без других обязательных настроек можно передать только поле. В приложении используйте соответствующий метод `Stats`.")],
    }),
  SampleOptions: describe("stats-api", "SampleSize Analysis Stats.describe Frame.OutputLimitExceeded",
    "Control missing values and the number of input rows retained for a frame analysis.",
    "Управляет обработкой пропусков и ограничением числа входных строк при анализе фрейма.", {
      notes: [t("Only selected cells participate. If any is absent, null or undefined, `\"drop\"` excludes the observation from every selected column. With `\"fail\"` the first invalid observation stops validation after the projection has been collected. A source error or row limit can surface earlier. Zero is observed. A nonfinite participating number is invalid under either policy.",
        "Учитываются только выбранные ячейки. При отсутствии поля, `null` или `undefined` режим `\"drop\"` исключает наблюдение из всех выбранных столбцов. При `\"fail\"` проверка остановится на первом некорректном элементе после сбора проекции. Ошибка чтения или превышение лимита строк могут возникнуть раньше. Ноль считается наблюдением. Неконечное участвующее число недопустимо в обоих режимах."),
        t("`maxRows` defaults to unbounded and accepts nonnegative safe integers. An extra projected row gives `Frame.OutputLimitExceeded` before dropping missing data. To restrict the population intentionally, use a filter or a limit on the frame.",
          "Без `maxRows` верхней границы нет. Допустимы неотрицательные безопасные целые числа. Лишняя строка проекции даёт `Frame.OutputLimitExceeded` до исключения пропусков. Для намеренного ограничения выборки примените фильтр или лимит к фрейму.")],
    }),
  SampleSize: describe("stats-api", "SampleOptions Stats.describe Stats.correlation",
    "`n` counts complete observations used by the calculation. `dropped` counts rows excluded for missing selected cells. Rows filtered out before the analysis are outside both counts.",
    "Поле `n` считает полные наблюдения в расчёте. В `dropped` входят строки, исключённые из-за пропусков выбранных полей. Строки, отфильтрованные до анализа, в эти счётчики не попадают."),
  Category: describe("stats-api", "Stats.anova Stats.chiSquareTest Stats.bootstrapMean",
    "A group label may be a string, boolean, bigint or finite number. Keep a single representation across inputs. Null can be handled by the sample policy.",
    "Метка группы может быть строкой, логическим значением, bigint или конечным числом. Придерживайтесь одного представления на всех входах. Для пропуска действует правило обработки выборки."),
  Selector: describe("stats-api", "Column Frame.Fields Stats.describe",
    "A function from a row’s field expressions to a measurement expression. It can return a nullable or optional cell. Use expression methods in the function.",
    "Функция от выражений полей строки к выражению измерения. Ячейка может быть необязательной или допускать пропуск. Используйте методы выражений."),
  Column: describe("optics", "Selector Frame.field Columns",
    "A compatible field optic or selector for a single role of type `V` on rows `A`. A field uses its decoded type without revalidating the data.",
    "Совместимая оптика поля или селектор для одной роли типа `V` у строк `A`. Поле использует декодированный тип без повторной валидации."),
  Columns: describe("stats-api", "Column NumericColumns Stats.correlationMatrix",
    "A group of named numeric inputs. Supply one projection function or a dictionary of fields and selectors. The keys become feature or matrix names.",
    "Группа именованных числовых входов. Передайте одну функцию проекции или словарь полей и селекторов. Ключи станут именами признаков или столбцов матрицы."),
  NumericColumns: describe("stats-api", "Columns Column Stats.covarianceMatrix",
    "The expression projection for a set of numeric columns. The type parameter `K` keeps the result keys literal for later lookup.",
    "Проекция выражений числовых столбцов. Параметр `K` сохраняет литеральные имена для дальнейшего обращения."),
  WithFields: describe("optics", "Column Columns Stats.ols Stats.pca",
    "Adapt supported option roles to accept field optics alongside selector functions. Useful for annotating a reusable model or matrix configuration.",
    "Расширяет поддерживаемые роли опций, позволяя использовать оптики вместе с функциями выбора. Подходит для аннотации настроек модели или матрицы."),
  Scored: describe("statistical-models", "Stats.predict Stats.project Fresh",
    "Row type `A` augmented with readonly numeric predictions or component scores named by `N`. Choose names absent from the input.",
    "Тип строки `A` после добавления доступных только для чтения числовых прогнозов или координат по осям с именами `N`. Используйте новые имена."),
  StatsError: describe("troubleshooting", "StatsErrorReason SampleOptions Frame.Failure",
    'Match the `StatsError` tag and inspect `reason`. Optional `row` is one-based. For the selected role or feature, check `typeof error.column === "string"` first. On Bun 1.4.4 an omitted column can expose a numeric Error location despite the declared `column?: string`.',
    'Обработайте тег `StatsError` и проверьте `reason`. Необязательный номер `row` начинается с единицы. Перед чтением имени роли или признака проверьте `typeof error.column === "string"`. Когда поле не задано, Bun 1.4.4 может вернуть числовую позицию из Error вопреки объявлению `column?: string`.', {
      notes: [t("Keep source and executor errors separate. An invalid probability is `InvalidArgument`, a nonfinite observation is `InvalidObservation` and too few complete rows give `InsufficientData`. A selector throwing during preparation can preserve the original error in `cause`.",
        "Отдельно обработайте ошибки источника и исполнителя. Неверная вероятность даёт `InvalidArgument`, неконечное наблюдение — `InvalidObservation`, слишком мало полных строк — `InsufficientData`. При исключении в селекторе исходная ошибка может сохраниться в `cause`.")],
    }),
  StatsErrorReason: describe("troubleshooting", "StatsError Analysis",
    "The finite set of statistical failure reasons. Use it for an exhaustive switch on `error.reason`, independently of the human-readable message.",
    "Конечный набор причин статистических ошибок. Используйте для исчерпывающего разбора `error.reason` независимо от текста сообщения.", {
      keywords: "SelectorFailed InvalidArgument InvalidObservation InsufficientData SingularDesign NumericRange NoConvergence ConstantSample",
      notes: [t("Check arguments and selected roles first. `ConstantSample` requires variation. `SingularDesign` points to dependent predictors or constraints. `NoConvergence` can indicate separation or an exhausted iteration budget. `NumericRange` calls for checking units, scales and finite results.",
        "Сначала проверьте аргументы и выбор полей. При `ConstantSample` нужен разброс. Причина `SingularDesign` указывает на зависимые признаки или ограничения. При `NoConvergence` возможны разделимость классов или исчерпание числа итераций. При `NumericRange` проверьте единицы, масштабы и конечность результата.")],
    }),
}

export const statsCorePrograms = [
  example("Stats Stats.Engine Column Statistic", `import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Column, type Statistic, type Description, type DescribeOptions } from "@foldy/stats"

const Row = Schema.Struct({ x: Schema.Number })
const field = Frame.field(Row, "x")
const value: Column<typeof Row.Type, number> = field
const engine: Stats.Engine<"describe"> = Stats
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const describe: Statistic<{ value: "number" }, DescribeOptions, Description> =
  engine.describe
const read = describe(data, { value }).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify((await Effect.runPromise(read)).mean))`, 2),
  example("StatsError StatsErrorReason", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type StatsError, type StatsErrorReason } from "@foldy/stats"

const data = Frame.fromRows<{ x: number }>([])
const read = data.pipe(
  Stats.describe({ value: $ => $.x }),
  Effect.catchTag("StatsError", (e: StatsError) => {
    const reason: StatsErrorReason = e.reason
    return Effect.succeed(reason)
  }),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))`, "InsufficientData"),
  example("Selector Analysis SampleOptions SampleSize", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type Analysis, type Description, type Selector, type SampleOptions, type SampleSize,
} from "@foldy/stats"

type Row = { x: number | null }
const value: Selector<Row, number> = $ => $.x
const options: SampleOptions = { missing: "drop", maxRows: 2 }
const data = Frame.fromRows<Row>([{ x: 1 }, { x: null }])
const read: Analysis<Description, never, never> =
  Stats.describe(data, { value, ...options })
const { n, dropped }: SampleSize = await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))
console.log(JSON.stringify({ n, dropped }))`, { n: 1, dropped: 1 }),
]
