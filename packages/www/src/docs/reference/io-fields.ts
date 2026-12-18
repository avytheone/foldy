import { note } from "./field.ts"
import { file } from "./frame-results.ts"

const error = {
  _tag: note("Discriminant for `Effect.catchTag`. Match the literal shown in the type.",
    "По этому полю `Effect.catchTag` выбирает обработчик. Используйте литерал из типа."),
  message: note("Text for a diagnostic. Base program logic on the tag and any structured fields.",
    "Текст для диагностики. В программе выбирайте обработчик по тегу и структурированным полям."),
}
const cause = note("Original failure. Narrow this value before inspecting it. It may contain input data or local paths.",
  "Исходная ошибка. Перед разбором уточните тип значения. В нём могут быть входные данные или локальные пути.")
const destination = note("Requested destination path, including when a temporary file was in use.",
  "Запрошенный путь назначения, в том числе при работе через временный файл.")

export const ioFields = {
  "Frame.Failure": error, "Frame.InvalidPlan": error, "Frame.ExpiredMaterialization": error, "Frame.ExportDenied": error,
  "Frame.DataViolation": {
    ...error,
    rule: note("Failed invariant such as `duplicate-join-key`. Search for the code to find a check and a remedy.",
      "Нарушенное условие, например `duplicate-join-key`. По коду можно найти способ проверки и исправления."),
  },
  "Frame.ExecutionFailed": { ...error, cause },
  "Frame.OutputLimitExceeded": {
    ...error, maxRows: note("The bound supplied by the caller. The actual row count can be any number above it.",
      "Лимит, заданный при вызове. Фактическое число строк может быть любым числом выше лимита."),
  },
  "Frame.TargetExists": { ...error, path: destination },
  "Frame.UnsupportedOperation": {
    ...error,
    operation: note("Name of the unsupported operation reported by the selected executor.",
      "Название операции, об отсутствии поддержки которой сообщил выбранный исполнитель."),
  },
  ByteSource: {
    name: note("Nonempty diagnostic label. A URI can serve as a label. The caller must supply the actual bytes.",
      "Непустое имя для диагностики. Можно указать URI. Сами байты передаёт вызывающая сторона."),
    bytes: note("Stream of chunks. A chunk can cross a record or UTF-8 character boundary. Stream errors and services stay in the frame type.",
      "Поток фрагментов. Граница может пройти внутри записи или символа UTF-8. Ошибки и требования потока сохраняются в типе фрейма."),
  },
  ByteDestination: {
    name: note("Nonempty output label for encoding diagnostics. Supply no filesystem mode for a byte sink.",
      "Непустое имя приёмника для диагностики кодирования. Для байтового приёмника режим записи в файл не указывается."),
    sink: note("Consumer of encoded byte chunks. `Frame.run` returns its result and preserves its failures and required services.",
      "Приёмник фрагментов закодированных данных. `Frame.run` возвращает его результат и сохраняет ошибки и требования к сервисам."),
  },
  FileTarget: file,
  StagedFile: {
    path: note("Temporary path for a native writer. Use it only within the staging callback. `FileWriterService.publish` owns the final move.",
      "Временный путь для нативной записи. Используйте его только внутри функции подготовки. За публикацию отвечает `FileWriterService.publish`."),
    sink: note("Byte sink for the same temporary file. Choose this or the native path as the writer for one staged result.",
      "Байтовый приёмник для того же временного файла. Выберите один способ записи результата — этот приёмник или нативную запись по пути."),
  },
  RecordAddress: {
    file: note("Path or application-supplied byte stream label.", "Путь или имя байтового потока, заданное приложением."),
    record: note("One-based logical record number. In CSV the header counts as record 1. In JSON Lines the number is the line number.",
      "Номер логической записи с единицы. В CSV запись номер 1 — заголовок. В JSON Lines это номер строки."),
    line: note("Starting physical line of an input CSV record, counted from one. Quoted newlines can separate it from `record`.",
      "Номер первой физической строки входной CSV-записи с единицы. Из-за переводов строк в кавычках он может отличаться от `record`."),
  },
  FileError: error,
  RecordError: {
    ...error, cause,
    address: note("Location in the input or encoded output. Use `RecordAddress.record` even when no physical line is available.",
      "Место во входных или выходных данных. Используйте `RecordAddress.record` даже при отсутствии номера физической строки."),
    reason: note("Distinguishes encoding, syntax, record shape, schema and byte limit failures. For `RecordError.schema` inspect the codec and the original cause.",
      "Различает ошибку кодировки, синтаксиса, формы записи, схемы и превышение лимита байтов. При `RecordError.schema` проверьте кодек и исходную причину."),
  },
  SourceError: {
    ...error, cause,
    file: note("Input path or stream name. Malformed input options can leave the label empty.",
      "Путь ввода или имя потока. При неверных параметрах источника имя может оказаться пустым."),
    operation: note("The built-in reader reports `options`, `open` or `read`. Although `close` is in the type, a failure of its stream finalizer is a defect.",
      "Встроенный источник сообщает `options`, `open` или `read`. В типе есть также `close`, но сбой финализатора потока относится к дефектам Effect."),
  },
  WriteError: {
    ...error, cause, file: destination,
    operation: note("Distinguish staging, writing, publication and cleanup. After `WriteError.cleanup` the new file may already be visible. Check it before retrying.",
      "Показывает этап подготовки, записи, публикации или очистки. При `WriteError.cleanup` новый файл уже может быть доступен. Проверьте его перед повторной попыткой."),
  },
  StatsError: {
    ...error,
    reason: note("Analysis failure code. For example, `InsufficientData` calls for checking complete cases, while `SingularDesign` points to redundant predictor information.",
      "Код ошибки анализа. При `InsufficientData` проверьте число полных наблюдений, при `SingularDesign` — зависимость признаков."),
    row: note("When supplied by the sample reader, one-based position in the projected input before dropping missing rows. Earlier filters can change the position.",
      "Если поле заполнил считыватель выборки, это позиция во входной проекции до исключения пропусков, начиная с единицы. Более ранние фильтры могут менять позицию."),
    column: note("Name used by the projection. When omitted, Bun can expose a numeric source-code column on the error object. Guard with `typeof error.column === \"string\"`.",
      "Имя столбца в проекции. Если поле не задано, Bun может вернуть на объекте ошибки числовую позицию в исходном коде. Проверяйте `typeof error.column === \"string\"`."),
    cause: note("Optional original exception, for example when a user selector throws.",
      "Необязательное исходное исключение, например при сбое в пользовательской функции выбора."),
  },
}
