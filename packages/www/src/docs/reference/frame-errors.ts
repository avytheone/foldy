import { t } from "../ideas.ts"
import { describe } from "./concise.ts"

export const frameErrors = {
  "Frame.Failure": describe("troubleshooting", "Frame.Error Frame.InvalidPlan Frame.DataViolation Frame.UnsupportedOperation",
    "The union of failures introduced by execution. Match on `_tag` in Effect. Source and sink errors retain their own types.",
    "Объединение ошибок, добавляемых исполнением. Выбирайте обработчик в Effect по `_tag`. Ошибки источника и приёмника сохраняют свои типы.", {
      notes: [t("`Frame.Error<typeof plan>` covers only the source. A read adds this union, which is called `FrameError` in the underlying signatures. The test uses `Effect.flip` to inspect a known failure. If the read succeeds instead, the entire array becomes the error of the flipped Effect and of any surrounding `Effect.gen` that yields it. When both outcomes are possible, prefer `Effect.catchTag` or `Effect.result`.",
        "Тип `Frame.Error<typeof plan>` описывает только источник. Чтение добавляет это объединение, в сигнатурах оно называется `FrameError`. В тесте `Effect.flip` извлекает ожидаемую ошибку. При успешном чтении весь массив строк попадёт в канал ошибок перевёрнутого Effect. Тот же тип ошибки получит внешний `Effect.gen` при вызове через `yield*`. Если допустимы оба исхода, используйте `Effect.catchTag` или `Effect.result`.")],
    }),
  "Frame.InvalidPlan": describe("execution-model", "Frame.check Frame.DataViolation Frame.explain",
    "The query or its options are invalid. Inspect `message` and repair the plan before retrying.",
    "План или его параметры некорректны. Прочитайте `message` и исправьте план перед повторным запуском.", {
      notes: [t("Examples include a negative limit, reusing an expression from another query or colliding join columns. `Frame.check` catches known structural problems with no source read. With unknown columns a conflict may only become visible during execution.",
        "Причиной может быть отрицательный лимит, выражение другого запроса или совпадение имён при соединении. Вызов `Frame.check` ловит известные структурные проблемы без чтения. При неизвестных столбцах конфликт может стать виден только при выполнении.")],
    }),
  "Frame.DataViolation": describe("troubleshooting", "Frame.Failure Frame.InvalidPlan Frame.join Frame.ratio",
    "The data violates a rule during execution. Check `rule` for the failed invariant and `message` for context.",
    "При выполнении данные нарушили правило. Поле `rule` указывает нарушенное условие, `message` даёт подробности.", {
      keywords: "division-by-zero negative-weight duplicate-join-key finite-projection-binding numeric-domain numeric-range",
      notes: [t("A zero divisor is valid data in some domains. In that case choose `Frame.ratio` and preserve a null result. If it indicates corruption, keep `expr.div` and reject the batch. A clean preview cannot certify the remaining records.",
        "Нулевой делитель может быть допустим по смыслу. Тогда используйте `Frame.ratio` и сохраните `null`. Если ноль означает ошибку данных, оставьте `expr.div` и отклоните загрузку. Успешный просмотр начала не проверяет оставшиеся записи.")],
    }),
  "Frame.UnsupportedOperation": describe("polars", "Frame.check Frame.Executor.make Frame.local Polars.layer",
    "The selected executor has no implementation for `operation`. Foldy does not switch automatically.",
    "Выбранный исполнитель не поддерживает операцию из поля `operation`. Автоматического переключения нет.", {
      notes: [t("Check the source as well as the final operation. `Frame.local` can read arrays but cannot write a native Parquet target. Polars handles Parquet but has no snapshot or row stream. Switch only if the new executor supports the entire plan.",
        "Проверьте источник и конечную операцию. Слой `Frame.local` читает массивы, но не умеет записывать Parquet напрямую. Polars работает с Parquet, но не выдаёт снимок или поток строк. Для смены исполнителя нужна поддержка всего плана.")],
    }),
  "Frame.ExportDenied": describe("adapters", "Frame.write Polars.layerReadOnly Frame.UnsupportedOperation",
    "The executor’s policy forbids this export. The `message` explains the restriction.",
    "Политика исполнителя запрещает такую выгрузку. Причина описана в `message`.", {
      notes: [t("A successful `Frame.check` does not grant export permission. For example, `Polars.layerReadOnly` allows supported reads but refuses native writes before opening the input. Request an authorized output or change the operation.",
        "Успех `Frame.check` не даёт разрешения на выгрузку. Например, `Polars.layerReadOnly` разрешает поддерживаемое чтение и отклоняет запись до открытия входа. Выберите разрешённый способ получения результата.")],
    }),
  "Frame.ExecutionFailed": describe("polars", "Frame.check Frame.Failure SourceError",
    "A backend or driver failed. Inspect the original `cause` in a trusted diagnostic context.",
    "Ошибка исполнителя или драйвера. Исходная причина доступна в `cause` для диагностики.", {
      notes: [t("The Polars driver can fail to load when building the layer. A missing or unreadable Parquet file can fail later at execution. The example deliberately reads a JSON file as Parquet. Check the path, file format and driver availability before deciding whether to retry.",
        "Драйвер Polars может не загрузиться при сборке слоя. Отсутствие или нечитаемость файла Parquet обнаружится позже при выполнении. В примере файл JSON намеренно читается как Parquet. Проверьте путь, формат файла и доступность драйвера перед решением о повторе.")],
    }),
  "Frame.ExpiredMaterialization": describe("streams-and-snapshots", "Frame.materialize Frame.withMaterialized Frame.Materialized",
    "A read tried to open a snapshot after the owning scope closed. It has no additional payload.",
    "Попытка чтения снимка после закрытия его области. Дополнительных данных у ошибки нет.", {
      notes: [t("The example deliberately leaks a snapshot. To fix it, move `Frame.collect` inside the scope or use `Frame.withMaterialized`. A derived plan or stream can retain the same expired reference.",
        "В примере снимок намеренно вынесен наружу. Перенесите `Frame.collect` внутрь области или примените `Frame.withMaterialized`. План или поток, построенный от снимка, тоже может сохранить устаревшую ссылку.")],
    }),
  "Frame.OutputLimitExceeded": describe("large-inputs", "Frame.CollectOptions Frame.preview Frame.limit",
    "The result exceeds `maxRows`. Collection fails without a partial array. The error carries the requested bound, not a row count.",
    "Результат превысил `maxRows`. Чтение завершается без частичного массива. В ошибке хранится заданный предел, точное число строк неизвестно.", {
      notes: [t("Check whether an unexpected join multiplied rows. If the task really needs just the first few rows, use `Frame.preview`. An empty result fits a ceiling of zero.",
        "Проверьте, не умножило ли соединение число строк. Если для задачи достаточно начала результата, примените `Frame.preview`. Пустой результат укладывается в нулевой предел.")],
    }),
  "Frame.TargetExists": describe("destinations", "Frame.write Frame.run Parquet.target Destination.csv Destination.jsonl WriteError",
    "A file already exists at `path` in create mode. Both `Frame.run` with a CSV or JSONL file sink and `Frame.write` with a Parquet target preserve the existing file.",
    "В режиме создания по указанному пути `path` уже есть файл. Существующий файл сохраняется и при вызове `Frame.run` для CSV или JSONL, и при вызове `Frame.write` для Parquet.", {
      keywords: "file exists already файл существует уже есть EEXIST",
      notes: [t("Choose a fresh name, or request replacement explicitly if overwriting is intended. A separate existence check cannot prevent concurrent writers from racing. The example attempts the same export twice in a temporary directory.",
        "Выберите свободное имя или явно запросите замену, если перезапись уместна. Предварительная проверка наличия файла не защищает от одновременной записи. В примере одна выгрузка повторяется во временной папке.")],
    }),
}
