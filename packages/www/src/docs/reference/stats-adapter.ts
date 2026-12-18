import { t } from "../ideas.ts"
import { describe } from "./concise.ts"
import { example } from "./program.ts"

const numeric = (name: string, operation: string, output: unknown) =>
  example(name, 'import { ' + name + ' } from "@foldy/stats/adapter"\n\n' + operation, output)
export const statsAdapterPrograms = [
  example("calculation fail", `import { Effect } from "effect"
import { calculation, fail } from "@foldy/stats/adapter"

const read = calculation(() => fail("InvalidArgument", "Unknown unit")).pipe(
  Effect.catchTag("StatsError", e => Effect.succeed(e.reason)),
)
console.log(JSON.stringify(await Effect.runPromise(read)))`, "InvalidArgument"),
  example("result atLeast", `import { Effect } from "effect"
import { calculation, result, atLeast } from "@foldy/stats/adapter"

const values = [5, 6]
const read = calculation(() => {
  atLeast(values.length, 2, "Slope")
  return result(values[1]! - values[0]!, "Slope")
})
console.log(JSON.stringify(await Effect.runPromise(read)))`, 1),
  numeric("sum", `const values = [1e16, 1, -1e16]
const total = sum(values.length, i => values[i]!)
console.log(JSON.stringify(total))`, 1),
  numeric("binaryUnit", `const unit = binaryUnit([-9, 3])
console.log(JSON.stringify(unit))`, 8),
  numeric("spaced", `const ok = spaced(0.2, 0.1 + 0.2, 0.1, 0)
console.log(JSON.stringify(ok))`, true),
  numeric("orderedSeries", `const days = orderedSeries([3, 1, 2], [12, 9, 10], 1)
console.log(JSON.stringify(days))`, { time: [1, 2, 3], value: [9, 10, 12] }),
  numeric("leastSquares", `const design = [[1, 1, 1], [1, 2, 3]]
const { beta } = leastSquares(design, [4, 6, 8])
console.log(JSON.stringify(beta.map(x => Number(x.toFixed(2)))))`, [2, 2]),
  example("column", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { column } from "@foldy/stats/adapter"

const data = Frame.fromRows([{ seconds: 90 }, { seconds: 120 }])
type Row = Frame.Row<typeof data>
const plan = data.pipe(Frame.select(fields => {
  const duration = column<Row, number>($ => $.seconds, fields, "duration")
  return { minutes: duration.div(60) }
}))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))`, [{ minutes: 1.5 }, { minutes: 2 }]),
  example("selecting", `import { Effect } from "effect"
import { rowExpressionScope } from "@foldy/frame/adapter"
import { calculation, selecting } from "@foldy/stats/adapter"

const { fields } = rowExpressionScope<{ seconds: number }>()
const duration = (unit: string) => selecting("duration", () => {
  if (unit === "s") return fields.seconds
  if (unit === "min") return fields.seconds.div(60)
  throw new RangeError("Unknown time unit")
})
const attempt = calculation(() => duration("days"))
const error = await Effect.runPromise(Effect.flip(attempt))
console.log(JSON.stringify([error.reason, error.cause instanceof RangeError]))`,
    ["SelectorFailed", true]),
  example("readSample", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { readSample } from "@foldy/stats/adapter"

const data = Frame.fromRows([{ x: 1 }, { x: null }, { x: 3 }])
const read = readSample(data, { x: "number" }, { maxRows: 3 }).pipe(
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))`, { n: 2, dropped: 1, data: { x: [1, 3] } }),
  example("declaration", `import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { declaration } from "@foldy/stats/adapter"

type Row = { x: number }
const Count = declaration<"lab/Count", 1, Row, number, number>(
  ["lab/Count", 1], "count", () => ({
    Fitted: Schema.Number,
    fit: data => Frame.collect(data).pipe(Effect.map(rows => rows.length)),
  }),
)
const data = Frame.fromRows([{ x: 2 }, { x: 4 }])
const read = Count.fit(data).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))`, 2),
  example("codec Identity owner", `import { Effect, Schema } from "effect"
import { codec, owner, type Identity } from "@foldy/stats/adapter"

const identity: Identity<"lab/Count", 1> = ["lab/Count", 1]
type Model = { [owner]: typeof identity, n: number }
const Count = codec(identity, Schema.Number,
  (value: Model) => value.n,
  n => ({ [owner]: identity, n }),
)
const value = await Effect.runPromise(Schema.decodeUnknownEffect(Count)(4))
console.log(JSON.stringify([value[owner], value.n]))`, [["lab/Count", 1], 4]),
  example("fingerprint", `import { Schema } from "effect"
import { rowExpressionScope } from "@foldy/frame/adapter"
import { fingerprint } from "@foldy/stats/adapter"

const { scope, fields } = rowExpressionScope<{ x: number }>()
const formula = (factor: number) => fingerprint(
  { scope, entries: [["size", fields.x.mul(factor)]] },
  { x: Schema.Number }, {}, {},
)
console.log(JSON.stringify([formula(1) === formula(1), formula(1) === formula(2)]))`, [true, false]),
  example("FieldReader FieldRow Focus OlsFields", `import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import type { FieldReader, FieldRow, Focus, OlsFields } from "@foldy/stats/adapter"

const Row = Schema.Struct({ x: Schema.Number, y: Schema.Number })
const x = Frame.field(Row, "x") satisfies Focus<number>
const y = Frame.field(Row, "y") satisfies FieldReader<(fields: Frame.Fields<typeof Row.Type>) => Frame.Expr<number>>
type Input = FieldRow<typeof x | typeof y>
const options: OlsFields<typeof y, { size: typeof x }> = {
  response: y, predictors: { size: x },
}
const data = Frame.fromRows<Input>([
  { x: 1, y: 3 }, { x: 2, y: 4 }, { x: 3, y: 6 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.ols(options), Effect.provide(Frame.local),
))
console.log(JSON.stringify(fit.n))`, 3),
]

export const statsAdapter = {
  calculation: describe("adapters", "fail result StatsError",
    "Suspend a synchronous calculation in an Effect. A thrown `StatsError` goes to the typed error channel. Other thrown values remain defects. No executor or service is required.",
    "Откладывает синхронный расчёт до запуска Effect. Выброшенная `StatsError` попадает в типизированный канал ошибок. Остальные исключения остаются дефектами. Сервисы и исполнитель не требуются."),
  fail: describe("adapters", "calculation StatsErrorReason",
    "Throw a `StatsError` synchronously with a specific reason and message. Use inside `calculation` to expose an expected failure as an Effect.",
    "Синхронно выбрасывает `StatsError` с причиной и сообщением. Используйте внутри `calculation`, чтобы передать ожидаемую ошибку через Effect."),
  result: describe("adapters", "calculation fail",
    "Return a finite number unchanged. Throw `NumericRange` for NaN or infinity, naming the intermediate result that overflowed. Apply after numerical work.",
    "Возвращает конечное число без изменений. Для NaN и бесконечности выбрасывает `NumericRange` с именем промежуточного результата. Применяйте после численного расчёта."),
  atLeast: describe("adapters", "readSample calculation",
    "Check the number of usable observations against an inclusive minimum. Throws `InsufficientData` when `n < min`. Validate the counts before calling.",
    "Проверяет число пригодных наблюдений по включительной нижней границе. При `n < min` выбрасывает `InsufficientData`. До вызова убедитесь в корректности самих счётчиков."),
  readSample: describe("adapters", "SampleOptions atLeast Analysis",
    "Collect a projected frame, validate the roles named in `spec` and transpose complete rows to aligned arrays. The result includes `data`, `n` and `dropped`. A sample can be empty.",
    "Собирает проекцию фрейма, проверяет роли из `spec` и раскладывает полные строки по согласованным массивам. Результат содержит `data`, `n` и `dropped`. Выборка может оказаться пустой.", {
      notes: [t("The executor and source requirements are preserved. `maxRows` applies before exclusions. By default null or absent roles exclude the whole row before other checks. `missing: \"fail\"` and invalid observed values yield `InvalidObservation` with a one-based row and role name.",
        "Сохраняются требования к исполнителю и источнику. Предел `maxRows` действует до исключений. По умолчанию пропуск роли исключает строку до остальных проверок. В режиме `missing: \"fail\"` пропуск, а также некорректное наблюдение дают `InvalidObservation` с номером строки от единицы и именем роли."),
        t("Use `number` for finite numbers, `positive` or `nonnegative` for restricted signs, `fraction` for (0, 1), `count` for nonnegative safe integers, `boolean` for flags, `binary` for flags or 0/1 and `category` for scalar labels.",
          "Вид `number` задаёт конечные числа, `positive` и `nonnegative` ограничивают знак, `fraction` задаёт интервал (0, 1), `count` — неотрицательные безопасные целые, `boolean` — флаги, `binary` — флаги или 0/1, `category` — скалярные метки.")],
    }),
  sum: describe("adapters", "binaryUnit result",
    "Sum terms at indices 0 through `n - 1` with Neumaier compensation. An empty sum is zero. Supply a nonnegative integer count and finite, already scaled terms. Compensation reduces cancellation error but cannot prevent overflow.",
    "Суммирует слагаемые с индексами от 0 до `n - 1` с компенсацией Ноймайера. Пустая сумма равна нулю. Задайте неотрицательное целое число слагаемых и конечные значения, заранее приведённые к нужному масштабу. Компенсация уменьшает потерю точности, но не предотвращает переполнение."),
  binaryUnit: describe("adapters", "sum result",
    "Take the largest absolute input, round its base-2 exponent down and cap the exponent at 1023. Return the corresponding power of two as a scaling unit. Empty and all-zero arrays give 1. Validate finiteness first.",
    "Для наибольшего модуля входа округляет двоичный логарифм вниз и ограничивает показатель сверху числом 1023. Возвращает соответствующую степень двойки для масштабирования. Пустой и нулевой массивы дают 1. Заранее проверьте конечность значений."),
  leastSquares: describe("adapters", "Stats.ols calculation",
    "Solve a full-rank least-squares system by pivoted Householder QR. Provide one array per design column, including your own intercept if needed. The response and all columns must have the same length. Apply weights in advance.",
    "Решает задачу наименьших квадратов полного ранга через QR-разложение Хаусхолдера с выбором ведущего столбца. Передайте массив на каждый столбец, при необходимости добавив единицы для свободного члена. Длина отклика и всех столбцов должна совпадать. Веса примените заранее.", {
      notes: [t("A synchronous helper for checked numerical arrays. It copies inputs and returns `beta` and the inverse information matrix `bread` in the original order. Rank deficiency throws `SingularDesign`. For sample preparation and inference use `Stats.ols`.",
        "Синхронная функция для проверенных числовых массивов. Копирует входы и возвращает `beta` и обратную информационную матрицу `bread` в исходном порядке. Недостаток ранга даёт `SingularDesign`. Для подготовки выборки и статистического вывода используйте `Stats.ols`.")],
    }),
  orderedSeries: describe("adapters", "spaced Stats.autocorrelation Forecast.series",
    "Sort paired time keys and measurements together without mutating either array. Duplicate or irregular adjacent keys throw `InvalidObservation`. Empty input yields two empty arrays.",
    "Сортирует ключи времени вместе с соответствующими измерениями, сохраняя исходные массивы. Одинаковые ключи или неравномерный шаг дают `InvalidObservation`. Для пустого входа получаются два пустых массива.", {
      notes: [t("Pass complete, finite arrays of equal length and a positive finite step. The helper assumes these checks were already done by the sample reader.",
        "Передавайте полные конечные массивы равной длины и положительный конечный шаг. Функция предполагает, что эти проверки уже выполнило чтение выборки.")],
    }),
  spaced: describe("adapters", "orderedSeries Forecast.series",
    "Check one increasing time step with a rounding tolerance based on the original series start and neighboring keys. Tolerance is capped at one quarter of a step. Repeated keys always return false.",
    "Проверяет один возрастающий шаг с допуском на округление, зависящим от начала ряда и соседних ключей. Допуск ограничен четвертью шага. Для одинаковых ключей всегда возвращает false."),
  column: describe("adapters", "Column selecting Frame.select rowExpressionScope",
    "Resolve a selector or field optic against the supplied field expressions. Give the input role a name for error reporting. Invalid inputs and missing expression nodes throw `InvalidArgument`.",
    "Применяет селектор или оптику к переданным выражениям полей. Задайте имя роли для диагностики. Неверный вход или отсутствие узла выражения дают `InvalidArgument`.", {
      notes: [t("Use the fields of the current projection. An expression created in an unrelated `rowExpressionScope` can have the right TypeScript type and still fail the plan check. The selector runs while building the projection. Division runs when reading it.",
        "Используйте поля текущей проекции. Выражение из другой области `rowExpressionScope` может подходить по типу и всё же не пройти проверку плана. Селектор вызывается при построении проекции. Деление происходит при чтении.")],
    }),
  selecting: describe("adapters", "column calculation",
    "Run a synchronous selector. Preserve existing `StatsError` instances. Wrap other exceptions in `SelectorFailed`, keeping the cause and naming the role. Use `calculation` to handle the result through Effect.",
    "Запускает синхронный селектор. Сохраняет существующие ошибки `StatsError`. Другие исключения оборачивает в `SelectorFailed` с исходной причиной и именем роли. Используйте `calculation` для обработки через Effect."),
  declaration: describe("statistical-models", "ModelDefinition Definition Identity codec",
    "Build a versioned class with static `fit`, `Fitted` and `Current`. Choose a distinct kind and identity. The service key includes the kind, identifier and version.",
    "Создаёт версионируемый класс со статическими `fit`, `Fitted` и `Current`. Выберите отдельный вид и идентификатор. В ключ сервиса входят вид, идентификатор и версия.", {
      notes: [t("Invalid identity throws synchronously. The adapter caches a successfully prepared formula and codec. Each fit still reads its own frame. Preparation can throw through the `Fitted` getter. During fit a thrown `StatsError` becomes a typed failure.",
        "Неверная идентичность синхронно выбрасывает исключение. Адаптер кеширует успешно подготовленные формулу и кодек. Каждый подбор заново читает свой фрейм. Подготовка при чтении `Fitted` может выбросить исключение. При обучении `StatsError` становится типизированной ошибкой.")],
    }),
  Identity: describe("statistical-models", "declaration codec owner",
    "A readonly tuple containing a nonblank id and a positive safe integer version. Reuse the same tuple object when binding a codec to live values.",
    "Неизменяемый кортеж из непустого идентификатора и положительной безопасной целочисленной версии. Для привязки кодека к готовым значениям используйте тот же объект кортежа."),
  owner: describe("statistical-models", "Identity codec",
    "Symbol for the identity of a live model value. `codec` tests the tuple by reference. Recreate this property on decode. JSON serialization alone cannot preserve symbol keys.",
    "Символьный ключ идентичности готовой модели. Функция `codec` сравнивает кортежи по ссылке. Восстановите свойство при декодировании. Сериализация JSON не сохраняет символьные ключи."),
  codec: describe("statistical-models", "owner Identity fingerprint ModelDefinition",
    "Connect an owned fitted value to a wire schema. The encoder extracts portable parameters. The decoder reconstructs local methods and attaches the original identity under `owner`.",
    "Связывает готовую модель со схемой хранения. Кодировщик извлекает переносимые параметры. Декодировщик восстанавливает локальные методы и добавляет исходный кортеж идентичности под ключом `owner`.", {
      notes: [t("Include identity, binding checks and parameter constraints in the wire schema for persistent models. A decoder’s `StatsError` becomes a schema issue. Other thrown errors remain defects.",
        "Для сохраняемых моделей включите в схему идентичность, проверки привязок и ограничения параметров. Ошибка `StatsError` при восстановлении становится ошибкой схемы. Другие исключения остаются дефектами.")],
    }),
  fingerprint: describe("statistical-models", "codec declaration ScopedColumns",
    "Compute a portable drift check over declared field names, scoped feature expressions and optional response, exposure, order and configuration. It checks names and expression structure. Schema internals and application units are outside this check.",
    "Вычисляет переносимую контрольную сумму имён полей, выражений признаков и при наличии отклика, экспозиции, порядка и конфигурации. Проверяются имена и структура выражений. Внутренности схем и единицы измерения приложения в эту проверку не входят.", {
      notes: [t("Provide disjoint input maps and use a single expression scope. Undeclared fields, invalid order keys or expressions outside the allowed row scope throw `InvalidArgument`. This check cannot establish snapshot authenticity.",
        "Задайте непересекающиеся наборы входов и единую область выражений. Необъявленные поля, неверные ключи порядка или выражения за пределами допустимой строки дают `InvalidArgument`. Такая проверка не подтверждает подлинность снимка.")],
    }),
  FieldReader: describe("optics", "Focus FieldRow Frame.field",
    "Structural type for a named field with a lens and a read function `F`. Pass a field returned by `Frame.field`. The signature of `read` must fit the caller’s input.",
    "Структурный тип именованного поля с линзой и функцией чтения `F`. Передавайте результат `Frame.field`. Сигнатура `read` должна соответствовать входу вызывающего кода."),
  Focus: describe("optics", "FieldReader FieldRow Frame.field",
    "Constrain a field by the value returned from its lens. Overloads use this type to reject incompatible roles before a frame is available.",
    "Ограничивает поле по типу значения, которое возвращает линза. Перегрузки используют этот тип для проверки совместимости ролей ещё до появления фрейма."),
  FieldRow: describe("optics", "Focus Frame.field Stats.describe",
    "Turn a union of fields into one required row shape. Literal names become keys and lens results their value types. This lets a pipeable analysis infer input requirements from fields alone.",
    "Преобразует объединение полей в единую требуемую форму строки. Литеральные имена становятся ключами, результаты линз — типами значений. Так анализ в конвейере выводит требования к входу по одним полям."),
  Definition: describe("statistical-models", "Stats.fit ModelDefinition Analysis",
    "Minimal fit protocol. Accept a frame of training rows `A` and preserve its failures and services in `Analysis<M, E, R>`. An adapter implementing this interface can be passed to `Stats.fit`.",
    "Минимальный протокол обучения. Принимает фрейм обучающих строк `A` и сохраняет его ошибки и сервисы в `Analysis<M, E, R>`. Адаптер с таким интерфейсом подходит для `Stats.fit`."),
  Fresh: describe("statistical-models", "Stats.predict Stats.project Scored",
    "A type-level guard intersected with a scoring argument. Returns `never` if an output name already exists on any input union variant, otherwise `unknown`. Keep output names literal.",
    "Проверка типов, пересекаемая с аргументом применения модели. Если имя результата уже встречается в любом варианте объединения входных строк, получается `never`, иначе `unknown`. Сохраняйте имена литеральными."),
  ModelOptions: describe("regression", "Stats.ols Stats.glm SampleOptions",
    "Shared regression settings. `predictors` supplies named numeric expressions. Include an intercept by default and use 0.95 confidence unless overridden. Missing-row and input limits come from `SampleOptions`.",
    "Общие настройки регрессии. Поле `predictors` задаёт именованные числовые выражения. По умолчанию включён свободный член, доверительный уровень равен 0,95. Пропуски и лимит входа настраиваются через `SampleOptions`."),
  OlsFields: describe("optics", "Stats.ols OlsOptions FieldRow",
    "The OLS overload with a response field `V` and a predictor dictionary `P`. Field names constrain training rows. Dictionary keys name the resulting coefficients.",
    "Параметры перегрузки МНК с полем отклика `V` и словарём признаков `P`. Имена полей ограничивают обучающие строки. Ключи словаря дают имена коэффициентам."),
  PcaInput: describe("resampling", "Stats.pca PcaOptions WithFields",
    "PCA options with field support. Columns can use a dictionary of fields, and order keys may use matching field optics. The fitted features and axes keep their own names.",
    "Параметры PCA с поддержкой полей. Для столбцов можно задать словарь полей, для порядка — оптики с подходящими именами. Обученные признаки и оси сохраняют собственные имена."),
}
