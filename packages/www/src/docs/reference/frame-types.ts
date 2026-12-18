import { t } from "../ideas.ts"
import { describe } from "./concise.ts"
import { example, localRows } from "./program.ts"

export const frameTypes = {
  Frame: describe("thinking-in-frames", "Frame.fromRows Frame.Row Frame.where Frame.select Frame.groupBy Frame.collect Frame.local",
    "The type `Frame<A, E, R>` describes a lazy query. The value `Frame` groups the functions that build, inspect and execute it.",
    "Тип `Frame<A, E, R>` описывает ленивый запрос. Значение `Frame` объединяет функции построения, проверки и выполнения запроса.", {
      forms: "const plan: Frame<{ n: number }> = Frame.fromRows([{ n: 1 }])",
      notes: [t("`A` is one result row. `E` contains source errors, `R` the services needed by the source. Both default to `never`. An empty table and a table with many rows have the same type. A nullable cell and an optional property can have different types.",
        "Параметр `A` — строка результата. В `E` входят ошибки источника, в `R` — нужные ему сервисы. По умолчанию оба равны `never`. У пустой и многомиллионной таблицы тип может быть одинаковым. У столбца с `null` и необязательного свойства типы могут отличаться."),
        t("Use `pipe` to compose transformations. `Frame.collect` adds executor requirements and possible `Frame.Failure` errors. The query itself can be reused. For a common snapshot across several reads choose `Frame.withMaterialized`.",
          "Соберите преобразования через `pipe`. При вызове `Frame.collect` добавляются требование исполнителя и возможные ошибки `Frame.Failure`. Сам запрос можно использовать повторно. Для общего снимка нескольких чтений выберите `Frame.withMaterialized`.")],
    }),
  "Frame.Row": describe("type-inference", "Frame Frame.Error Frame.Services Frame.select",
    "Extract the output object type of a frame, including optional and nullable properties. Apply it to `typeof plan` after the step whose result you need.",
    "Извлекает тип выходной строки фрейма, включая необязательные поля и пропуски. Примените к `typeof plan` после нужного шага.", {
      notes: [t("This is a type-only operation. No row is read. A grouped query still needs `Frame.summarize` before it has a frame result. For a non-frame argument the conditional type yields `never`.",
        "Работает только на уровне типов. Данные не читаются. Для сгруппированного запроса сначала нужна сводка `Frame.summarize`. Если аргумент не является фреймом, условный тип даст `never`.")],
    }),
  "Frame.Error": describe("effect-and-errors", "Frame.Services Frame.Failure Frame.collect Frame.Grouped",
    "Extract source failures from a frame type. `Frame.Error<typeof plan>` can be `never` even when executing the plan can fail.",
    "Извлекает ошибки источника из типа фрейма. Даже при `Frame.Error<typeof plan>` равном `never` выполнение запроса может завершиться ошибкой.", {
      notes: [t("A decoding failure belongs here. A duplicate key discovered by a join belongs to `Frame.Failure`. Reading with a sink can also add its own errors.",
        "Ошибка декодирования попадёт сюда. Неуникальный ключ, обнаруженный соединением, относится к `Frame.Failure`. При чтении в приёмник добавляются и его ошибки."),
        t("On the intermediate `Frame.Grouped`, `Frame.Error` yields `never`. Inspect the input or the output of `Frame.summarize` to see the retained error type.",
          "Для промежуточного `Frame.Grouped` тип `Frame.Error` даёт `never`. Чтобы увидеть сохранённый тип ошибок, проверьте вход или результат `Frame.summarize`.")],
    }),
  "Frame.Services": describe("effect-and-errors", "Frame.Error Frame.Executor Frame.local Frame.Grouped",
    "Extract the context required by the source and decoder. Execution needs `Frame.Executor` in addition to this type.",
    "Извлекает требования источника и декодера к контексту. Для выполнения дополнительно нужен `Frame.Executor`.", {
      notes: [t("An array with no decoder has `never` here. A CSV path also needs a file system. For two inputs, requirements are combined as a union and the caller must provide services for both.",
        "Для массива без декодера здесь будет `never`. Для пути к CSV нужна файловая система. У двух входов требования объединяются в тип-объединение. При запуске нужны сервисы обеих сторон."),
        t("On `Frame.Grouped`, `Frame.Services` yields `never` even for a file source. Check before `Frame.groupBy` or after `Frame.summarize` to see the actual requirements.",
          "Для `Frame.Grouped` тип `Frame.Services` даёт `never` даже у файлового источника. Проверяйте требования до `Frame.groupBy` или после `Frame.summarize`.")],
    }),
  "Frame.Transform": describe("reuse-transform", "Frame.select Frame.Filter Frame.derive",
    "A reusable transformation from row type `A` to `B`. Both source parameters stay generic so the same function works with different errors and services.",
    "Повторно используемое преобразование строки `A` в `B`. Оба параметра источника остаются обобщёнными, поэтому функция подходит для разных ошибок и сервисов.", {
      notes: [t("`B` defaults to `A`. For a projection that changes shape, declare the output explicitly. To retain extra fields when filtering wider rows, use a generic input or a named `Frame.Filter`.",
        "По умолчанию `B` совпадает с `A`. Для проекции с изменением формы укажите выход явно. Если фильтр должен сохранить дополнительные поля разных входов, используйте обобщённый вход или именованный `Frame.Filter`.")],
    }),
  "Frame.Grouped": describe("query-shape", "Frame.groupBy Frame.summarize Frame.ExprPhase Frame.Row Frame.Error Frame.Services",
    "The intermediate type between grouping and summarizing. `A` is the original row, `K` the inferred group key object, `E` and `R` the source requirements for errors and services.",
    "Промежуточный тип между группировкой и сводкой. `A` описывает исходную строку, `K` — выведенный объект ключей, `E` и `R` — ошибки и сервисы источника.", {
      notes: [t("Use a summary before collecting, filtering or ordering the result. A grouped query is still a plan. It does not expose a JavaScript collection per key.",
        "Добавьте сводку перед чтением, фильтрацией или сортировкой результата. Сгруппированный запрос остаётся планом. Отдельных коллекций JavaScript по ключам у него нет."),
        t("`Frame.Row`, `Frame.Error` and `Frame.Services` all yield `never` for this intermediate type. `Frame.summarize` returns a frame with the new row shape and the original `E` and `R`.",
          "Для этого промежуточного типа `Frame.Row`, `Frame.Error` и `Frame.Services` дают `never`. После `Frame.summarize` вернётся фрейм с новой формой строки и исходными `E` и `R`.")],
    }),
  "Frame.Expr": describe("expressions", "Frame.Fields Frame.ExprPhase Frame.literal expr.eq expr.fillNull expr.add",
    "An expression representing a value `A` in phase `P`. The phase defaults to `\"row\"`. Aggregates use `\"group\"`.",
    "Выражение со значением типа `A` в фазе `P`. По умолчанию фаза — `\"row\"`. Агрегаты используют `\"group\"`.", {
      notes: [t("Create expressions from `$`, literals and operations. Methods return more expressions. Ordinary JavaScript operators cannot inspect the future row. Build a new expression for each input scope and run the surrounding frame with an executor.",
        "Стройте выражения из `$`, литералов и операций. Методы возвращают новые выражения. Операторы JavaScript не могут прочитать будущую строку. Для каждой области входа постройте выражение заново, затем передайте весь фрейм исполнителю.")],
    }),
  "Frame.ExprPhase": describe("expressions", "Frame.Expr Frame.summarize Frame.count",
    "The distinction between computing once per row and once per group. It prevents a bare row expression from leaking into an aggregate projection.",
    "Разделяет вычисление на строку и вычисление на группу. Защищает от случайного использования поля строки в агрегатной проекции."),
  "Frame.Fields": describe("expressions", "Frame.Expr Frame.select Frame.field",
    "Map the string keys of a row type to expressions. The builder’s `$` has this type.",
    "Отображает строковые ключи типа строки в выражения. Этот тип получает параметр `$` в запросе.", {
      notes: [t("An optional property still has an expression. Its value may be undefined. Nested object properties inherit missing parents. Arrays have no nested field access. Nested names that coincide with expression methods are excluded. `$` is a proxy, so name fields explicitly instead of spreading it.",
        "Для необязательного свойства выражение всё равно существует, но значение может быть `undefined`. У вложенного поля учитывается пропуск у родителя. У массивов вложенные поля недоступны. Имена вложенных свойств, совпадающие с методами выражений, исключены. Объект `$` работает через Proxy. Называйте поля явно, не копируйте его через spread.")],
    }),
  "Frame.SortKey": describe("transform-rows", "expr.asc expr.desc Frame.orderBy Frame.window",
    "A scalar expression and a direction. The phase defaults to row. Return keys in priority order, preferably with a unique tie-breaker. `Frame.orderBy` requires at least one key. When extracting the callback, use `satisfies [Frame.SortKey, ...Frame.SortKey[]]` to retain that guarantee.",
    "Скалярное выражение и направление. По умолчанию фаза — строка. Верните ключи в порядке приоритета, по возможности с уникальным последним ключом. Для `Frame.orderBy` нужен хотя бы один ключ. Если выносите функцию отдельно, сохраните эту гарантию через `satisfies [Frame.SortKey, ...Frame.SortKey[]]`."),
  "Frame.Materialized": describe("streams-and-snapshots", "Frame.materialize Frame.withMaterialized Frame.ExpiredMaterialization",
    "A frame backed by a scoped snapshot. Use `Frame.Materialized<A>` for the snapshot itself or `Frame<A>` to accept it as input to a query. Reading it requires an executor. The original source errors and services were handled at creation.",
    "Фрейм над снимком с ограниченным сроком жизни. Тип самого снимка — `Frame.Materialized<A>`. Функция с аргументом `Frame<A>` тоже примет его. Для чтения нужен исполнитель. Ошибки и требования источника обрабатываются при создании снимка.", {
      notes: [t("Its type does not prevent returning it from a scope. Finish every dependent read before the scope closes. The local executor reports `Frame.ExpiredMaterialization` on a later read.",
        "Тип не запрещает вернуть снимок наружу. Завершите все зависимые чтения до закрытия области. При позднем чтении локальный исполнитель вернёт `Frame.ExpiredMaterialization`.")],
    }),
}

export const frameTypePrograms = [
  localRows("Frame Frame.Row Frame.local", `const source: Frame<{ n: number }> = Frame.fromRows([{ n: 2 }])
const plan = source.pipe(Frame.select($ => ({ twice: $.n.mul(2) })))
type Result = Frame.Row<typeof plan>
const expected: Result = { twice: 4 }`, [{ twice: 4 }]),
  example("Frame.Error Frame.Services", `import { Context, Effect } from "effect"
import { Frame } from "@foldy/frame"

class Feed extends Context.Service<Feed, number>()("Feed") {}
const data = Frame.fromEffect(Effect.gen(function* () {
  const x = yield* Feed
  if (x < 0) return yield* Effect.fail("negative" as const)
  return [{ x }]
}))
type SourceError = Frame.Error<typeof data>      // "negative"
type Services = Frame.Services<typeof data>      // Feed

const read = Frame.collect(data).pipe(
  Effect.provideService(Feed, 4),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))`, [{ x: 4 }]),
  localRows("Frame.Transform", `type Input = { x: number }
type Output = { cost: number }
const price: Frame.Transform<Input, Output> =
  Frame.select($ => ({ cost: $.x.mul(5) }))
const plan = Frame.fromRows([{ x: 2 }]).pipe(price)`, [{ cost: 10 }]),
  localRows("Frame.Grouped", `type Row = { site: string }
const source = Frame.fromRows([{ site: "A" }, { site: "A" }])
const grouped: Frame.Grouped<Row, { site: string }> =
  Frame.groupBy(source, $ => ({ site: $.site }))
const plan = grouped.pipe(Frame.summarize(() => ({ n: Frame.count() })))`, [{ site: "A", n: 2 }]),
  localRows("Frame.Expr Frame.Fields Frame.ExprPhase", `type Row = { x: number }
type Phase = Extract<Frame.ExprPhase, "row">
const above = ($: Frame.Fields<Row>): Frame.Expr<boolean, Phase> =>
  $.x.gt(0)
const plan = Frame.fromRows([{ x: 1 }, { x: 0 }]).pipe(
  Frame.summarize($ => ({ n: Frame.countWhere(above($)) })),
)`, [{ n: 1 }]),
]
