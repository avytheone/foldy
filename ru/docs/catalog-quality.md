# Можно ли загрузить каталог Side B?

Поставщик обещает одну строку на артикул. Для загрузки нужен непустой каталог с уникальным артикулом в каждой строке. По договорённости с этим поставщиком пропуск комиссии означает ноль. Выполнятся ли требования после очистки?

После нормализации разные идентификаторы могут совпасть. Сохраните устойчивый номер строки рядом с ключом, который меняете. Тогда от числа повторов можно будет перейти к конкретным записям.

**Совпадения после очистки**. В реестре у строк 11, 12 и 13 коды « ab », «AB» и «ac». Сколько разных ключей останется?

- Убрать пробелы → Три ключа. Коды ab и AB по-прежнему отличаются регистром.
- Ещё и сменить регистр → Два ключа. У строк 11 и 12 теперь общий код AB. Сохраните оба идентификатора до разрешения конфликта.

## Запустите проверку

В корне репозитория запустите [полный пример](/foldy/ru/docs/examples/quality/catalog.md). Он выведет оба профиля, все проверки и идентификаторы строк, которые стоит изучить.

```sh
bun packages/quality/examples/catalog.ts
```

| Величина | До | После |
| --- | ---: | ---: |
| Строк | 5 | 5 |
| Известных SKU | 4 | 3 |
| Пропусков SKU | 1 | 2 |
| Доля пропусков | 20% | 40% |
| Различных известных SKU | 4 | 2 |
| Повторов сверх первого | 0 | 1 |
| Пропусков комиссии | 1 | 0 |

**Загрузку стоит остановить.** В строке 4 были пробелы. После их удаления приложение считает пустой код пропуском. В строке 5 артикул отсутствовал с самого начала. У строк 1 и 2 теперь один код `RL-7`. Попросите поставщика разрешить конфликт и указать два отсутствующих кода. Комиссии заполнены, число строк сохранилось, но однозначно определить каждую позицию по артикулу нельзя.

## Проверьте и запишите одни и те же строки

Ниже самостоятельная программа с приёмником в памяти. Он сохраняет идентификаторы строк, которые попали бы в выгрузку. Первый `derive` убирает пробелы и разбирает время. Второй уже видит новые столбцы. Все поля внутри одной проекции читают один и тот же вход.

```ts
import { Effect, Sink } from "effect"
import { Frame, Num, Text, Time } from "@foldy/frame"
import { Quality } from "@foldy/quality"

const raw = Frame.fromRows([
  { id: 1, sku: " rl-7 ", delta: -2, fee: 0, at: "2026-03-01T20:59:00Z" },
  { id: 2, sku: "RL-7", delta: 0, fee: null, at: "2026-03-01T21:00:00Z" },
  { id: 3, sku: "ORB", delta: 1, fee: 25, at: "2026-02-30T12:00:00Z" },
  { id: 4, sku: "   ", delta: null, fee: 0, at: null },
  { id: 5, sku: null, delta: 3, fee: 10, at: "2026-03-02T03:00:00+03:00" },
])

const program = Frame.withMaterialized(raw, snapshot => Effect.gen(function*() {
  const before = yield* snapshot.pipe(Quality.profile("sku", "fee"))
  const clean = snapshot.pipe(
    Frame.derive($ => ({
      sku: Text.upper(Text.trim($.sku)),
      magnitude: Num.abs($.delta),
      fee: $.fee.fillNull(0),
      instant: Time.parseInstant($.at, { onInvalid: "null" }),
    })),
    Frame.derive($ => ({
      sku: Frame.ifElse($.sku.eq(""), null, $.sku),
      invalidAt: $.at.isNotNull().and($.instant.isNull()),
      day: Time.localDate($.instant, { timeZone: "Europe/Moscow" }),
    })),
  )
  const after = yield* clean.pipe(Quality.profile("sku", "fee"))
  const impact = Quality.diff(before, after)
  if (impact._tag === "IncompatibleProfiles") return impact
  const report = Quality.assess(after, {
    minRows: 1,
    columns: { sku: { required: true, unique: true } },
  })

  const known = clean.pipe(Frame.requireValues("sku"))
  const repeated = known.pipe(
    Frame.groupBy($ => ({ sku: $.sku })),
    Frame.summarize(() => ({ copies: Frame.count() })),
    Frame.where($ => $.copies.gt(1)),
  )
  const conflicts = yield* known.pipe(
    Frame.join(repeated, { on: ["sku"], how: "inner", cardinality: "many-to-one" }),
    Frame.select($ => ({ id: $.id })),
    Frame.orderBy($ => [$.id.asc()]),
    Frame.collect,
  )
  const invalid = yield* clean.pipe(
    Frame.where($ => $.invalidAt),
    Frame.select($ => ({ id: $.id })),
    Frame.collect,
  )

  const written: number[] = []
  const approval = yield* Effect.result(Quality.enforce(report))
  if (approval._tag === "Success") {
    yield* Frame.run(clean, Sink.forEach(row => Effect.sync(() => { written.push(row.id) })))
  }
  return {
    change: impact.columns.sku,
    conflicts, invalid,
    violations: report.violations,
    decision: approval._tag === "Failure" ? approval.failure._tag : "accepted",
    written,
  }
}))

console.log(JSON.stringify(await Effect.runPromise(program.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "change": { "known": -1, "missing": 1, "missingRate": 0.2, "distinctKnown": -2, "duplicates": 1 },
  "conflicts": [{ "id": 1 }, { "id": 2 }],
  "invalid": [{ "id": 3 }],
  "violations": [
    { "rule": "required", "column": "sku", "status": "fail", "actual": 2, "expected": 0 },
    { "rule": "unique", "column": "sku", "status": "fail", "actual": 1, "expected": 0 }
  ],
  "decision": "QualityRejected",
  "written": []
}
```

`Quality.diff` показывает, что разных известных кодов стало на два меньше. Один исчез при замене пустой строки на пропуск, второй совпал с другим известным значением. Изменение доли пропусков на `0.2` означает рост на **20 процентных пунктов**. По одним счётчикам нельзя определить участников конфликта.

`Frame.requireValues` отбирает известные ключи только для диагностики. После группировки и подсчёта у каждого ключа одна строка. [Соединение «многие к одному»](/foldy/ru/docs/combine.md) связывает повторяющиеся ключи с исходными идентификаторами. Обе конфликтующие записи остаются доступны. На запись пошёл бы весь результат `clean`.

## Проверьте границу суток

| ID | SKU | Модуль изменения | Комиссия | Московский день | Ошибка времени |
| --- | --- | ---: | ---: | --- | --- |
| 1 | RL-7 | 2 | 0 | 2026-03-01 | false |
| 2 | RL-7 | 0 | 0 | 2026-03-02 | false |
| 3 | ORB | 1 | 25 | null | true |
| 4 | null | null | 0 | null | false |
| 5 | null | 3 | 10 | 2026-03-02 | false |

Первые два момента разделяет минута. В Москве за 23:59 первого марта наступает 00:00 второго. В строке 5 явно указано смещение +03:00. В строке 3 невозможная дата 30 февраля. В строке 4 время отсутствовало. Исходное поле `at` позволяет различить эти случаи, хотя оба результата разбора равны `null`. [Выражения для работы со временем](/foldy/ru/docs/expressions.md) представляют момент целым числом миллисекунд Unix.

Здесь ошибка времени нужна для диагностики. Решение о загрузке зависит от артикула и числа строк. Чтобы проверить успешную загрузку, в строках 2, 4 и 5 замените артикулы на `RL-8`, `M-4` и `M-5`, а 30 февраля исправьте на 28 февраля. При тех же правилах приёмник получит строки с идентификаторами от 1 до 5.

## Посчитайте обращения к данным

Отдельный [профиль](/foldy/ru/docs/quality.md) открывает простой источник один раз и получает одну итоговую строку. В этом примере исходные данные один раз читаются в [локальный снимок](/foldy/ru/docs/streams-and-snapshots.md). Его используют два профиля и два диагностических запроса. При соединении обе стороны могут читать снимок. Успешная запись читает его ещё раз. Списки идентификаторов запрошены явно и рассчитаны на эту небольшую выгрузку.

`Effect.result` перехватывает только решение о допуске. Ошибки чтения и записи остаются в канале ошибок. Чтобы передать `QualityRejected` вызывающему коду, выполните `yield* Quality.enforce(report)` перед `Frame.run`. Снимок закрывается при выходе из функции, ошибке и прерывании. Выполните зависимые запросы и разрешённую запись внутри этой области.

Для большого потока понадобится память под весь снимок и точный подсчёт различных значений. Если достаточно одного профиля, снимок можно опустить. [Polars](/foldy/ru/docs/polars.md) выполняет проекции с мягким разбором, сводки и поиск конфликтов на Parquet. Для `Frame.withMaterialized` и строгого разбора времени нативный исполнитель вернёт `UnsupportedOperation`. Независимые измерения на этом исполнителе запускайте по одной неизменной версии файла.

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Quality.profile`](/foldy/ru/docs/reference/quality/Quality.profile.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`Text.upper`](/foldy/ru/docs/reference/frame/Text.upper.md) · [`Text.trim`](/foldy/ru/docs/reference/frame/Text.trim.md) · [`Num.abs`](/foldy/ru/docs/reference/frame/Num.abs.md) · [`expr.fillNull`](/foldy/ru/docs/reference/frame/expr.fillNull.md) · [`Time.parseInstant`](/foldy/ru/docs/reference/frame/Time.parseInstant.md) · [`Frame.ifElse`](/foldy/ru/docs/reference/frame/Frame.ifElse.md) · [`expr.eq`](/foldy/ru/docs/reference/frame/expr.eq.md) · [`expr.isNotNull`](/foldy/ru/docs/reference/frame/expr.isNotNull.md) · [`expr.and`](/foldy/ru/docs/reference/frame/expr.and.md) · [`expr.isNull`](/foldy/ru/docs/reference/frame/expr.isNull.md) · [`Time.localDate`](/foldy/ru/docs/reference/frame/Time.localDate.md) · [`Quality.diff`](/foldy/ru/docs/reference/quality/Quality.diff.md) · [`Quality.assess`](/foldy/ru/docs/reference/quality/Quality.assess.md) · [`Frame.requireValues`](/foldy/ru/docs/reference/frame/Frame.requireValues.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/ru/docs/reference/frame/Frame.count.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`Frame.join`](/foldy/ru/docs/reference/frame/Frame.join.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Quality.enforce`](/foldy/ru/docs/reference/quality/Quality.enforce.md) · [`Frame.run`](/foldy/ru/docs/reference/frame/Frame.run.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
