import { t } from "../ideas.ts"
import { describe, dual } from "./concise.ts"

const preview = t("`rows` is a required nonnegative safe integer. Invalid bounds give `Frame.InvalidPlan`. Zero or an empty result gives an empty array. A shorter result is returned as is, including missing cells.",
  "Поле `rows` обязательно. Допустимо неотрицательное целое число в безопасном диапазоне. Неверный предел даёт `Frame.InvalidPlan`. Ноль или пустой результат дают пустой массив. Более короткий результат возвращается как есть, включая пропуски.")
const native = t("The executor must support both the plan and the target. For a Parquet write provide `Polars.layer`. The read-only layer reports `Frame.ExportDenied`. `Frame.local` has no native writer. For CSV or JSON Lines use `Frame.run` with a destination sink.",
  "Исполнитель должен поддерживать и план, и цель. Для записи Parquet предоставьте `Polars.layer`. Слой только для чтения даёт `Frame.ExportDenied`. В `Frame.local` нет собственного экспорта. Для CSV или JSON Lines есть `Frame.run` и приёмники Destination.")
const mode = t("The default `\"create\"` rejects an existing path with `Frame.TargetExists`. Pass `mode: \"replace\"` only to replace an existing file intentionally. Describing a target does no I/O.",
  "Режим по умолчанию `\"create\"` отклоняет существующий путь с `Frame.TargetExists`. Передавайте `mode: \"replace\"` только для намеренной замены файла. Описание цели не обращается к файлу.")
const executor = t("When implementing a backend, preserve the `E` and `R` of each input plan. Capture backend dependencies in the layer. Unsupported operations should fail explicitly. The same plan may pass `check` and still fail on data, physical types or export policy.",
  "При реализации исполнителя сохраняйте `E` и `R` входного плана. Зависимости самого исполнителя предоставьте при сборке слоя. Для неподдерживаемой операции верните явную ошибку. Даже после успешного `check` возможны ошибки данных, физических типов или политики выгрузки.")

export const execution = {
  "Frame.explain": describe("execution-model", "Frame.check Frame.PlanView Frame.PlanNodeView",
    "Inspect the logical plan synchronously. No source, decoder, layer or executor is opened.",
    "Синхронно показывает логический план. Источники и декодеры не запускаются, слои и исполнитель не нужны.", {
      forms: "Frame.explain(plan)\nplan.pipe(Frame.explain)", resultType: "Frame.PlanView",
      notes: [t("Read `root` as a node ID and follow `inputs` backward. The same input reused twice has a single node. `requires` lists plan capabilities such as `agg.mean`. It is not a list of Effect services. Use `Frame.Services` for source requirements.",
        "Начните с идентификатора узла `root` и двигайтесь по `inputs` к входам. Один и тот же вход, использованный дважды, представлен одним узлом. В `requires` перечислены операции плана, например `agg.mean`. Сервисы источника показывает тип `Frame.Services`."),
        t("No sample is taken. Fields may be unknown even on a nonempty array. Neither successful inspection nor a printed field name guarantees executor support or data validity.",
          "Чтения образца нет. Поля могут быть неизвестны даже для непустого массива. Успешный разбор плана и наличие имени поля не гарантируют поддержки исполнителем и корректности данных.")],
    }),
  "Frame.PlanView": describe("execution-model", "Frame.explain Frame.PlanNodeView Frame.check",
    "A read-only graph description. `root` names the last node, `nodes` lists input nodes before consumers and `requires` lists execution capabilities.",
    "Описание графа только для чтения. Поле `root` называет конечный узел. В `nodes` входы идут раньше потребителей. В `requires` перечислены необходимые операции исполнителя."),
  "Frame.PlanNodeView": describe("execution-model", "Frame.explain Frame.PlanView Frame.Filter",
    "One operation in an explanation. IDs are local to the explanation. Named filters can contribute `name`. `fields` lists known columns without reading a source.",
    "Одна операция в описании плана. Идентификаторы действуют в пределах этого описания. Именованный фильтр может добавить `name`. В `fields` попадают известные без чтения столбцы."),
  "Frame.check": describe("execution-model", "Frame.explain Frame.Executor Frame.InvalidPlan Frame.UnsupportedOperation",
    "Ask the selected executor whether it can prepare this plan. No rows are read and no source service is needed.",
    "Проверяет, может ли выбранный исполнитель подготовить план. Строки не читаются, сервисы источника не нужны.", {
      forms: "Frame.check(plan)\nplan.pipe(Frame.check)", resultType: "Effect.Effect<void, Frame.Failure, Frame.Executor>",
      notes: [t("Run with the same executor intended for the query. A missing file, a bad CSV record, duplicate join keys or an export restriction can surface later. Known invalid options and unsupported plan steps can fail now, including on an empty source.",
        "Предоставьте тот же исполнитель, что и при чтении. Отсутствие файла, ошибка записи CSV, дубликат ключа соединения или запрет выгрузки могут обнаружиться позже. Неверные параметры и неподдерживаемые шаги плана могут обнаружиться уже здесь, в том числе на пустом входе.")],
    }),
  "Frame.preview": describe("streams-and-snapshots", "Frame.PreviewOptions Frame.collect Frame.limit Frame.stream",
    "Read up to the requested number of rows into a readonly array. Longer results are truncated without an overflow error.",
    "Читает не более заданного числа строк в массив только для чтения. Лишние строки отбрасываются без ошибки переполнения.", {
      forms: dual("Frame.preview", "{ rows: 5 }"), resultType: "Effect.Effect<ReadonlyArray<A>, E | Frame.Failure, R | Frame.Executor>",
      notes: [preview, t("Execution can stop before the end of a stream, leaving later data unchecked. A sort or join may still require a full read, even at zero. Local and Polars executors support previews. Specify `Frame.limit` if later operations should see the truncated input.",
        "Исполнение может остановиться до конца потока, оставив поздние данные без проверки. Сортировке и соединению может потребоваться полное чтение даже при нуле. Начало результата можно получить локально и в Polars. Для ограничения входа следующих шагов используйте `Frame.limit`.")],
    }),
  "Frame.PreviewOptions": describe("streams-and-snapshots", "Frame.preview Frame.CollectOptions",
    "Set the length of the requested prefix for a preview.", "Задаёт длину запрашиваемого начала результата.", { notes: [preview] }),
  "Frame.CollectOptions": describe("large-inputs", "Frame.collect Frame.OutputLimitExceeded Frame.preview",
    "Set a ceiling on the number of output rows accepted by a full read. Omitting `maxRows` removes the ceiling.",
    "Задаёт верхнюю границу числа выходных строк при полном чтении. Без `maxRows` ограничения нет.", {
      notes: [t("Use a nonnegative safe integer. Exactly that many rows succeed. One more gives `Frame.OutputLimitExceeded`. The bound does not restrict the size of upstream joins or sets.",
        "Используйте неотрицательное целое в безопасном диапазоне. Ровно столько строк допустимо. Ещё одна даёт `Frame.OutputLimitExceeded`. Предел не ограничивает размер предыдущих соединений или множеств.")],
    }),
  "Frame.run": describe("destinations", "Frame.stream Frame.write Destination.csv Destination.jsonl",
    "Consume the row stream using an Effect sink. The sink determines the success value and may stop early.",
    "Передаёт поток строк приёмнику Effect. Приёмник определяет результат успешного запуска и может остановить чтение раньше.", {
      forms: dual("Frame.run", "sink"), resultType: "Effect.Effect<B, E | E2 | Frame.Failure, R | R2 | Frame.Executor>",
      notes: [t("`A` is the row accepted by the sink, `B` its result. Leftover values `L` are not returned. On empty input the sink decides the result. Missing cells reach the sink as they appear in the rows. A schema-aware writer can reject them.",
        "Приёмник читает строку `A` и выдаёт результат `B`. Остатки `L` наружу не возвращаются. На пустом входе ответ зависит от приёмника. Пропуски поступают к нему как есть. При записи по схеме они могут вызвать ошибку."),
        t("Provide `Frame.local`, the source services and the sink’s `R2`. Both error channels survive. The Polars executor does not expose a row stream. Use native `Frame.write` there.",
          "Предоставьте `Frame.local`, сервисы источника и `R2` приёмника. Оба канала ошибок сохранятся. Исполнитель Polars не выдаёт поток строк. Для него есть `Frame.write`.")],
    }),
  "Frame.write": describe("parquet", "Frame.Target Parquet.target Frame.run Polars.layer Frame.TargetExists",
    "Ask the executor to export the plan directly to a native target. No row array crosses into JavaScript.",
    "Поручает исполнителю выгрузить план прямо в поддерживаемую им цель. Массив строк в JavaScript не передаётся.", {
      forms: dual("Frame.write", "target"), resultType: "Effect.Effect<void, E | Frame.Failure, R | Frame.Executor>",
      notes: [native, mode, t("Writing does not drop missing values or skip an empty result. The driver determines the physical representation and can fail with `Frame.ExecutionFailed`. The example uses a temporary directory.",
        "Запись не удаляет пропуски и не пропускает пустой результат. Физическое представление определяет драйвер. Возможна ошибка `Frame.ExecutionFailed`. Пример использует временную папку.")],
    }),
  "Frame.fileTarget": describe("parquet", "Frame.Target Parquet.target Frame.write",
    "Build a frozen file target with a format name, path and publication mode. For Parquet use the specialized `Parquet.target`.",
    "Создаёт неизменяемое описание файловой цели с именем формата, путём и режимом записи. Для Parquet есть `Parquet.target`.", {
      forms: 'Frame.fileTarget("parquet", "result.parquet")', notes: [mode, native],
    }),
  "Frame.Target": describe("parquet", "Frame.fileTarget Parquet.target Frame.write",
    "The destination description passed to an executor’s native write operation. The only target kind is currently `\"file\"`.",
    "Описание места назначения для записи силами исполнителя. Сейчас доступен вид цели `\"file\"`.", { notes: [mode] }),
  "Frame.materialize": describe("streams-and-snapshots", "Frame.withMaterialized Frame.Materialized Frame.ExpiredMaterialization",
    "Read once into a snapshot owned by the caller’s Effect scope. Finish dependent reads before that scope closes.",
    "Создаёт снимок за одно чтение в области Effect вызывающего кода. Все зависимые чтения должны завершиться до её закрытия.", {
      forms: "Frame.materialize(plan)\nplan.pipe(Frame.materialize)",
      resultType: "Effect.Effect<Frame.Materialized<A>, E | Frame.Failure, R | Frame.Executor | Scope.Scope>",
      notes: [t("Use `Effect.scoped` around both creation and use. Even an empty snapshot has a lifetime. A leaked snapshot gives `Frame.ExpiredMaterialization` on read. `Frame.withMaterialized` supplies the scope if one callback can own the work.",
        "Оберните в `Effect.scoped` и создание, и использование. Даже у пустого снимка есть срок жизни. Позднее чтение даёт `Frame.ExpiredMaterialization`. Если работа помещается в одну функцию, область предоставит `Frame.withMaterialized`."),
        t("`Frame.local` keeps the entire result in memory, retaining missing values and exact arithmetic. Objects can still be shared with the source. Polars rejects materialization.",
          "Исполнитель `Frame.local` хранит весь результат в памяти, включая пропуски и точные значения. Объекты могут оставаться общими с источником. Polars отклоняет материализацию.")],
    }),
  "Frame.local": describe("layers", "Frame.Executor Frame.collect Frame.run Polars.layerReadOnly",
    "A ready-made layer providing `Frame.Executor` for array, Effect and Stream sources. No driver setup is needed.",
    "Готовый слой `Frame.Executor` для массивов, Effect и Stream. Настраивать драйвер не нужно.", {
      forms: "Frame.collect(plan).pipe(Effect.provide(Frame.local))",
      notes: [t("The layer supports row streaming, snapshots, exact arithmetic and quantiles. Source and sink services must be provided separately. The local executor rejects an external Parquet scan or a native write. For CSV or JSON Lines use sources and sinks from `@foldy/io`.",
        "Слой поддерживает потоки строк, снимки, точную арифметику и квантили. Сервисы источника и приёмника предоставляются отдельно. Локальный исполнитель отклонит внешний план Parquet и собственную выгрузку. Для CSV и JSON Lines используйте источники и приёмники из `@foldy/io`.")],
    }),
  "Frame.Executor": describe("adapters", "Frame.ExecutorService Frame.Executor.make Frame.Executor.of Frame.local",
    "Effect service key used when a frame is checked or executed. Supply a layer at the application boundary.",
    "Ключ сервиса Effect для проверки и выполнения фрейма. Предоставьте слой на границе приложения.", {
      forms: "Effect.provide(Frame.local)\nFrame.Executor.useSync(base => Frame.Executor.of({ ...base }))",
      notes: [t("Query construction and `Frame.explain` need no layer. `Frame.local` and `Polars.layerReadOnly` supply the same key with different capabilities. Inside `Effect.gen` read the current service using `yield* Frame.Executor`.",
        "Построение запроса и `Frame.explain` не требуют слоя. Слои `Frame.local` и `Polars.layerReadOnly` предоставляют один ключ с разными возможностями. Внутри `Effect.gen` текущий сервис доступен через `yield* Frame.Executor`.")],
    }),
  "Frame.ExecutorService": describe("adapters", "Frame.Executor.make Frame.Executor.of Plan Output",
    "The complete backend protocol. `check` prepares, `execute` collects or previews, `stream` returns rows, `write` exports, `quantile` evaluates a series and `materialize` owns a scoped snapshot.",
    "Полный протокол исполнителя. Метод `check` готовит план, `execute` читает массив или начало результата, `stream` выдаёт поток, `write` выгружает данные, `quantile` вычисляет квантиль серии, `materialize` создаёт снимок.", { notes: [executor] }),
  "Frame.Executor.make": describe("adapters", "Frame.Executor.of Frame.ExecutorService Frame.UnsupportedOperation",
    "Build an executor from required `check` and `execute` methods. Omitted `stream`, `write`, `materialize` and `quantile` fail with `Frame.UnsupportedOperation` when requested.",
    "Создаёт исполнитель по обязательным методам `check` и `execute`. Пропущенные `stream`, `write`, `materialize` и `quantile` при обращении дают `Frame.UnsupportedOperation`.", {
      forms: "Frame.Executor.make({ check, execute })", notes: [executor],
    }),
  "Frame.Executor.of": describe("adapters", "Frame.Executor.make Frame.ExecutorService",
    "Type-check a complete executor implementation using Effect’s service helper. Every method must already exist.",
    "Проверяет полноту реализации исполнителя средствами типов сервиса Effect. Все методы должны быть заданы.", {
      forms: "Frame.Executor.of({ ...base, execute })",
      notes: [t("Returns the supplied implementation. Use this when decorating a service to keep all its capabilities. Use `Frame.Executor.make` if you need unsupported-operation defaults.",
        "Возвращает переданную реализацию. Подходит для обёртки сервиса с сохранением всех возможностей. Чтобы получить обработчики неподдерживаемых операций по умолчанию, используйте `Frame.Executor.make`."), executor],
    }),
}
