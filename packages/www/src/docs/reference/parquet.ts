import { t } from "../ideas.ts"
import { describe } from "./concise.ts"
import { example } from "./program.ts"

const native = t("Constructing a plan needs no driver. Building the layer loads the native library and can fail with `Frame.ExecutionFailed`. `Frame.check` verifies supported operations and declared fields without opening the file. The driver discovers physical types at execution. There is no automatic fallback to local execution.",
  "Построение плана не требует драйвера. При сборке слоя загружается нативная библиотека, возможна ошибка `Frame.ExecutionFailed`. Вызов `Frame.check` проверяет операции и объявленные поля без открытия файла. Физические типы драйвер обнаруживает при выполнении. Автоматического перехода к локальному исполнению нет.")
const limits = t("For JavaScript output avoid signed Int64, even inside nested values or on empty results. Project the column away or convert it to text. UInt64 is a bigint. Inner and left joins reject signed Int64 and nested fields even outside the key. Semi and anti check only key types. Ordered windows run natively. Streams, snapshots, whole-partition maxima, exact arithmetic and quantiles are local operations.",
  "Для выдачи в JavaScript исключите знаковый Int64, в том числе во вложенных значениях и при пустом результате. Уберите столбец проекцией или преобразуйте его в текст. UInt64 представлен как bigint. При inner и left запрещены знаковый Int64 и вложенные столбцы даже вне ключа. Semi и anti проверяют только типы ключей. Упорядоченные окна выполняются нативно. Потоки, снимки, максимум по всему разделу, точная арифметика и квантили доступны локально.")
const scan = t("Declare every column of `A` with `true`, including optional fields. Use a smaller `A` to select part of a file. Physical types and nullability must already match. This boundary does not decode or coerce values. The Polars driver reads one local file without glob expansion or Hive partition discovery.",
  "Для каждого поля `A` укажите `true`, включая необязательные поля. Чтобы прочитать часть столбцов, сузьте `A`. Физические типы и допустимость пропусков должны соответствовать описанию заранее. Декодирования и приведения на этой границе нет. Драйвер Polars читает один локальный файл без раскрытия шаблонов и поиска разделов Hive.")

export const parquet = {
  Parquet: describe("parquet", "Parquet.scan Parquet.target Polars.layerReadOnly Polars.layer",
    "Declare a single-file Parquet input or output. The IO package describes the file and the selected executor performs the read or write.",
    "Описывает вход или выход Parquet для одного файла. Пакет IO задаёт описание, а чтение или запись выполняет выбранный исполнитель.", { notes: [native] }),
  "Parquet.scan": describe("parquet", "Polars.layerReadOnly Frame.check Parquet.target parquetKind",
    "Build a lazy plan for trusted columns of one local Parquet file. Specify the row type explicitly.",
    "Строит ленивый план для доверенных столбцов одного локального файла Parquet. Задайте тип строки явно.", {
      forms: 'Parquet.scan<{ id: string }>("data.parquet", { id: true })', resultType: "Frame<A>",
      keywords: "read scanParquet load columnar parquet чтение загрузка паркет",
      notes: [scan, native, limits],
    }),
  "Parquet.target": describe("parquet", "Frame.write Frame.Target Polars.layer Frame.TargetExists",
    "Describe a Parquet output for `Frame.write`. Creating the target does not touch the file.",
    "Описывает выходной файл Parquet для `Frame.write`. Создание описания не обращается к файлу.", {
      forms: 'Parquet.target("out.parquet")\nParquet.target("out.parquet", { mode: "replace" })',
      keywords: "write export sinkParquet overwrite записать выгрузить перезапись",
      notes: [t("With the default `\"create\"` mode an existing destination gives `Frame.TargetExists`. `\"replace\"` authorizes overwriting at publication. The parent directory must exist. Provide `Polars.layer` or a native executor with a compatible file writer. A read-only layer refuses the export.",
        "В режиме `\"create\"` по умолчанию существующий файл вызывает `Frame.TargetExists`. Режим `\"replace\"` разрешает замену при публикации. Родительская папка должна существовать. Предоставьте `Polars.layer` или совместимый исполнитель с сервисом записи. Слой только для чтения отклонит выгрузку.")],
    }),
  parquetKind: describe("adapters", "external ExternalSource Parquet.scan",
    "The literal source kind attached to a Parquet scan. Match it on an `External` plan node when implementing an executor.",
    "Строковый идентификатор внешнего источника Parquet. При реализации исполнителя проверяйте его у узла плана `External`."),
  Polars: describe("polars", "Polars.layerReadOnly Polars.layer Polars.layerWithoutDependencies Parquet.scan",
    "Native execution layers for supported Parquet plans. Use `Frame` operations to build the query and choose a layer at execution.",
    "Слои нативного выполнения поддерживаемых планов Parquet. Стройте запрос операциями `Frame` и выбирайте слой при запуске.", { notes: [native, limits] }),
  "Polars.layerReadOnly": describe("polars", "Polars.layer Parquet.scan Frame.collect Frame.ExportDenied",
    "Provide `Frame.Executor` for a Parquet read, preview or plan check. Native writes fail with `Frame.ExportDenied` before opening the input.",
    "Предоставляет `Frame.Executor` для чтения, просмотра и проверки плана Parquet. Попытка нативной записи даёт `Frame.ExportDenied` до открытия входа.", {
      forms: "Frame.collect(plan).pipe(Effect.provide(Polars.layerReadOnly))", notes: [native, limits],
    }),
  "Polars.layer": describe("polars", "Parquet.target Frame.write NodeFiles.layerWriter Polars.layerReadOnly",
    "Run Parquet plans with native output enabled. The layer supplies the standard Node.js file writer internally.",
    "Выполняет планы Parquet с возможностью нативной записи. Слой сам предоставляет стандартный сервис записи Node.js.", {
      forms: "Frame.write(plan, target).pipe(Effect.provide(Polars.layer))",
      notes: [native, t("Native export can retain physical Int64 columns without converting them to JavaScript. The writer stages the file first. The default target mode rejects collisions. A missing input or driver failure can give `Frame.ExecutionFailed`.",
        "При нативной выгрузке можно сохранить физические столбцы Int64 без преобразования в JavaScript. Сервис сначала готовит временный файл. Стандартный режим цели отклоняет конфликт имён. Отсутствие входа и сбой драйвера могут привести к `Frame.ExecutionFailed`."), limits],
    }),
  "Polars.layerWithoutDependencies": describe("polars", "FileWriter FileWriterService Polars.layer Polars.layerReadOnly",
    "Supply your own `FileWriter` to the Polars layer. The writer is a required dependency when the layer is built, even for a read.",
    "Позволяет предоставить собственный `FileWriter` для слоя Polars. Сервис записи требуется при сборке слоя даже для запроса на чтение.", {
      forms: "Polars.layerWithoutDependencies.pipe(Layer.provide(writer))",
      notes: [t("The example provides the standard writer explicitly. A custom writer must supply a staging path visible to the native driver. The driver opens its own input independently of that writer. If writes are unnecessary, use `Polars.layerReadOnly`.",
        "В примере стандартный сервис передан явно. Собственный сервис должен предоставить временный путь, доступный нативному драйверу. Вход драйвер открывает самостоятельно. Если запись не нужна, выберите `Polars.layerReadOnly`."), native],
    }),
}

export const parquetPrograms = [
  example("Parquet.scan Parquet Polars Polars.layerReadOnly", `import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

const dir = await mkdtemp(join(tmpdir(), "foldy-"))
try {
  const path = join(dir, "data.parquet")
  pl.DataFrame({ id: ["A", "B"] }).writeParquet(path)
  const data = Parquet.scan<{ id: string }>(path, { id: true })
  const read = Frame.collect(data).pipe(Effect.provide(Polars.layerReadOnly))
  console.log(JSON.stringify(await Effect.runPromise(read)))
} finally {
  await rm(dir, { recursive: true })
}`, [{ id: "A" }, { id: "B" }]),
  example("parquetKind", `import { Frame } from "@foldy/frame"
import { Parquet, parquetKind } from "@foldy/io/files"

const plan = Parquet.scan<{ id: string }>("data.parquet", { id: true })
console.log(JSON.stringify(Frame.explain(plan).requires.includes(parquetKind)))`, true),
  example("Polars.layerWithoutDependencies", `import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"
import { Polars } from "@foldy/polars"

const layer = Polars.layerWithoutDependencies.pipe(
  Layer.provide(NodeFiles.layerWriter),
)
const plan = Parquet.scan<{ id: string }>("data.parquet", { id: true })
const check = Frame.check(plan).pipe(Effect.as("ok"), Effect.provide(layer))
console.log(JSON.stringify(await Effect.runPromise(check)))`, "ok"),
]
