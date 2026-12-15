/// <reference types="astro/client" />
import { examplePath, type Language, type Library } from "./routes.ts"

const sources = import.meta.glob<string>("../../../{frame,io,polars,stats}/examples/*.ts", {
  eager: true, query: "?raw", import: "default",
})

function example(pkg: Library, name: string, guide: string, en: string, ru: string, result: string, translation: string) {
  const file = pkg + "/examples/" + name + ".ts"
  const code = sources["../../../" + file]
  if (!code) throw new Error("Missing example " + file)
  return {
    pkg, name, guide, file, code: code.trimEnd(), path: examplePath(pkg, name),
    title: { en, ru }, result: { en: result, ru: translation },
  }
}

export const chapters = [
  {
    en: "The first order", ru: "Первый заказ",
    examples: [
      example("frame", "shelf", "start", "Which records are running low?", "Что заканчивается на полке?",
        "Relay has one copy left and Orbit has two. Mono is right on the threshold, so it stays off the list.",
        "Осталась одна копия Relay и две Orbit. У Mono ровно три экземпляра, поэтому в списке его нет."),
      example("frame", "join", "combine", "Catch a missing price", "Найти пропущенную цену",
        "A left join exposes the missing quote. A duplicate quote fails with DataViolation before it can double the bill.",
        "Левое соединение показывает пропущенную цену. Две цены на один альбом дают DataViolation до подсчёта суммы."),
      example("frame", "restock", "order", "How much will the order cost?", "Сколько стоит заказ?",
        "Five copies of Relay and four of Orbit cost 11,600 cents. Both the line items and total come from the same snapshot.",
        "Пять экземпляров Relay и четыре Orbit стоят 11 600 центов. Строки и итог получены из одного снимка."),
      example("frame", "delivery", "combine", "Check the delivery", "Сверить поставку",
        "Orbit and Relay are back to six copies, but Mono disappeared and Signals arrived. The unchanged Dunes row is absent from the diff.",
        "У Orbit и Relay снова по шесть экземпляров. Mono исчез, появился Signals. Количество Dunes не изменилось, поэтому в сравнении его нет."),
      example("frame", "catalog", "queries", "Clean up the catalog", "Привести каталог в порядок",
        "Three titles are available. One known label covers two of them. The third gets an explicit fallback for display.",
        "В продаже три альбома. У двух общий лейбл, у третьего вместо отсутствующего названия выводится подсказка."),
    ],
  },
  {
    en: "Closing the till", ru: "Закрытие кассы",
    examples: [
      example("frame", "concat", "combine", "Reconcile a late upload", "Принять выгрузку после сбоя",
        "The second revision replaces receipt 22. Check that the final rows contain three receipts and two copies of Orbit.",
        "Вторая версия заменяет чек 22. В итоге три чека, в одном из них две копии Orbit."),
      example("frame", "groups", "aggregation", "What share of sales came from members?", "Какая доля продаж у участников клуба?",
        "For Relay, one of two known flags is true. Count every receipt and that same sale represents just one third.",
        "У Relay один из двух известных признаков членства равен true. Среди всех чеков та же продажа даёт только треть."),
      example("frame", "indexing", "queries", "Find a requested title", "Найти альбом по заявке",
        "A repeated label repeats the match. A missing label fails. Positions depend on the order of the shelf.",
        "Повторная метка возвращает строку ещё раз. Пропущенная метка даёт ошибку. Позиции зависят от порядка строк."),
      example("frame", "window", "window", "Did stock fall overnight?", "Сколько продали за ночь?",
        "Relay lost four copies since the last count. Tuesday is missing, so the one-day change is unknown.",
        "С последнего подсчёта у Relay стало на четыре экземпляра меньше. За вторник данных нет, изменение за один день неизвестно."),
      example("frame", "pivot", "reshape", "Separate web and shop sales", "Разделить продажи по каналам",
        "Relay sold two copies in each channel. Orbit sold only in the shop, so its web cell is filled with zero.",
        "В каждом канале продано по две копии Relay. Orbit покупали только в магазине, для сайта подставлен ноль."),
      example("frame", "royalties", "arithmetic", "Split a royalty seven ways", "Разделить гонорар на семерых",
        "Binary arithmetic leaves a tiny residual after multiplying by seven. The rational query returns no mismatches.",
        "В обычном режиме после умножения на семь остаётся крошечная разница. В рациональном режиме расхождений нет."),
    ],
  },
  {
    en: "The online store", ru: "Интернет-магазин",
    examples: [
      example("frame", "stream", "results", "A bad receipt after two good ones", "Ошибка в третьем чеке",
        "Preview succeeds. A streaming consumer sees two titles before SchemaError. Collection fails without a partial array.",
        "Предпросмотр проходит. Читатель потока видит два названия до SchemaError. При сборе целиком частичного массива нет."),
      example("io", "jsonl-report", "io", "Locate a broken line", "Найти ошибочную строку",
        "Line three is missing units. Once corrected, the totals are one copy of Orbit and three of Relay.",
        "В третьей строке нет units. После исправления в отчёте одна копия Orbit и три Relay."),
      example("io", "csv-report", "csv", "Read the distributor’s CSV", "Прочитать CSV поставщика",
        "The quoted comma stays inside the title. The same low-stock query matches the in-memory result.",
        "Запятая внутри кавычек остаётся частью названия. Запрос даёт те же остатки, что и на массиве."),
      example("io", "convert", "destinations", "Send the order as CSV", "Вывести заказ в CSV",
        "Read back the quoted title. A second attempt to create the same file reports TargetExists.",
        "Название с запятой проходит обратное чтение. Повторная попытка создания файла даёт TargetExists."),
      example("io", "bytes", "destinations", "Stream a response without a file", "Передать результат без файла",
        "The word Relay spans two chunks and comes back intact as a single CSV cell. No filesystem layer is needed.",
        "Слово Relay разрезано между порциями байтов. В CSV оно попадает целиком, файловая система не нужна."),
      example("frame", "layers", "layers", "Run with a disconnected till", "Подменить отключённую кассу",
        "The check needs only an executor. Switch the till layer to see the report or handle TillOffline.",
        "Для проверки достаточно исполнителя. Слой кассы определяет, получим мы отчёт или обработаем TillOffline."),
      example("frame", "snapshot", "execution", "Get two consistent answers", "Согласовать два расчёта",
        "Two independent reads disagree when a receipt arrives. Sharing a snapshot gives a matching list and total with one read.",
        "Между двумя чтениями приходит чек, и сумма расходится со списком. Общий снимок даёт согласованные результаты за одно чтение."),
    ],
  },
  {
    en: "A year of receipts", ru: "Год продаж",
    examples: [
      example("polars", "parquet-report", "polars", "Move the report to Parquet", "Перенести отчёт на Parquet",
        "A named filter ignores the zero-unit receipt. Both executors report three copies of Relay and two of Orbit.",
        "Именованное правило исключает чек с нулевым количеством. Оба исполнителя вернут три копии Relay и две Orbit."),
      example("polars", "write-parquet", "polars", "Save totals inside Polars", "Сохранить итоги силами Polars",
        "The native write produces a new Parquet file. A separate query checks its two rows.",
        "Движок создаёт файл Parquet. Отдельный запрос проверяет обе строки в нём."),
      example("frame", "quantile", "aggregation", "How long do deliveries take?", "Когда ждать доставку?",
        "The observed 90th percentile is 20 days. Linear interpolation gives 17 days on the same four measurements.",
        "По ближайшему рангу 90-й процентиль равен 20 дням. Линейная интерполяция по тем же четырём наблюдениям даёт 17 дней."),
      example("stats", "lead-times", "stats", "Count slow shipments", "Посчитать долгие доставки",
        "The median is seven days. Two out of four measured shipments took at least ten days.",
        "Медиана равна семи дням. Две из четырёх доставок с известным сроком заняли хотя бы десять дней."),
      example("stats", "weekly-interval", "stats", "Can we rely on a promotion?", "Можно ли положиться на акцию?",
        "The mean daily share is 3/14. Resampling whole weeks shows how much depends on one promotion.",
        "Средняя дневная доля равна 3/14. Выбор целых недель с возвращением показывает, насколько важна единственная акция."),
      example("stats", "release-profile", "stats", "Compare listening and buying", "Сопоставить прослушивания и покупки",
        "The first component contrasts in-store plays and online orders. Relay and Mono land at opposite ends.",
        "Первая компонента противопоставляет прослушивания в магазине заказам на сайте. Relay и Mono оказываются на разных концах оси."),
      example("stats", "source-parity", "source-parity", "Verify four data sources", "Сверить четыре источника",
        "Rows, CSV, JSONL and Parquet agree on the daily shares. The day with no known quantities stays in the table.",
        "Массив, CSV, JSONL и Parquet дают одинаковые дневные доли. День без известных количеств остаётся в таблице."),
    ],
  },
  {
    en: "Custom executors", ru: "Свои исполнители",
    examples: [
      example("frame", "executors", "adapters", "Measure exported rows", "Посчитать выданные строки",
        "Both runs return the same items. Only the decorated executor increments the counter, by two.",
        "Оба запуска возвращают одинаковые позиции. Счётчик растёт на две строки только у исполнителя с обёрткой."),
      example("frame", "executor-errors", "adapters", "Allow a statistic, deny an export", "Разрешить статистику и запретить выгрузку",
        "The archive reports a quantile. Preview fails with ExportDenied and snapshots with UnsupportedOperation.",
        "Архив возвращает квантиль. Предпросмотр даёт ExportDenied, попытка сделать снимок даёт UnsupportedOperation."),
    ],
  },
]

export const examples = chapters.flatMap(chapter => chapter.examples)
if (new Set(examples.map(e => e.path)).size !== Object.keys(sources).length) {
  throw new Error("Every example must have one entry in the reading order")
}
export const exampleTitle = (lang: Language) => lang === "en" ? "Examples" : "Примеры"
