# Строки, столбцы и схемы

Транспортная система прислала `"7"`. Это номер маршрута, опоздание в минутах или код пропуска? Для TypeScript это строка текста. Схема задаёт способ чтения. Смысл числа остаётся за вами.

## Преобразуйте данные на входе

Для отчёта об опозданиях понадобятся арифметические операции, а источник передаёт текст. Преобразуем его при чтении, чтобы дальше работать с числовыми выражениями. Измеренное опоздание приходит в виде числа в формате JSON внутри строки. Пустая строка считается ошибкой. Если приёмник был выключен, источник передаёт `null`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Arrival = Schema.Struct({
  route: Schema.String,
  delay: Schema.NullOr(Schema.fromJsonString(Schema.Finite)),
})
const payload: unknown = [
  { route: "T7", delay: "7" },
  { route: "M2", delay: null },
  { route: "T7", delay: "0" },
]
const calls = Frame.fromEffect(Effect.succeed(payload), { schema: Arrival })
const measured = calls.pipe(Frame.requireValues("delay"))

type ArrivalRow = Frame.Row<typeof calls>
type Measured = Frame.Row<typeof measured>
const read = Frame.collect(measured).pipe(Effect.provide(Frame.local))
const rows: ReadonlyArray<Measured> = await Effect.runPromise(read)
console.log(JSON.stringify(rows))
```

```json
[{"route":"T7","delay":7},{"route":"T7","delay":0}]
```

У одной записи есть три полезных описания.

| Где | Тип `delay` | Откуда это известно |
| --- | --- | --- |
| На входе, `typeof Arrival.Encoded` | `string \| null` | Такой формат ожидает декодер |
| В `ArrivalRow` | `number \| null` | Схема приняла данные и преобразовала текст в число |
| В `Measured` | `number` | `Frame.requireValues` отбросил строки без измерения |

Строка — объект, который мы в итоге получим. Столбец объединяет значения одноимённого поля в разных строках. Функция построения преобразования получает `Frame.Fields<ArrivalRow>`, поэтому `$.delay` ссылается на столбец как на [выражение](/foldy/ru/docs/expressions.md). С ним можно составлять вычисления ещё до чтения первой строки.

## Определите смысл пропуска

Ноль означает, что прибытие зафиксировано точно по расписанию. Замена пропусков нулями улучшит показатели перевозчика. Если исключить пропуски, ответ будет относиться только к измеренным прибытиям. Если приёмник чаще отказывает именно при опозданиях, такая выборка может оказаться смещённой.

В нашей схеме ключ обязателен. Допускается `null`, однако отсутствие ключа, `undefined` и нечисловой текст считаются ошибкой. Попробуйте удалить `delay` у M2. Декодирование завершится ошибкой раньше, чем фильтр успеет исключить строку. Необязательность ключа нужно указать в схеме явно. На доверенных объектах TypeScript без декодирования `Frame.requireValues` также исключает отсутствующие поля и значения `undefined`.

## Что может доказать статический тип

Вызов `Frame.fromRows` без схемы доверяет массиву. Имена полей и типы значений выводятся без проверки содержимого во время выполнения. Аннотация `Frame.fromRows<ArrivalRow>([])` помогает компилятору. Исполнителю, которому нужны имена полей полностью пустого входа, всё ещё может понадобиться `{ schema: Arrival }`. Например, чтобы заполнить пропуски справа при левом соединении.

Схема проверяет каждую строку. Она не докажет, что поступили данные за весь месяц, две метки времени используют один часовой пояс или каждый идентификатор встретился один раз. Размещайте проверку там, где есть нужная информация. При соединении можно проверить кратность ключей, при прогнозировании — шаг всего временного ряда. Подтвердить полноту файла иногда может только поставщик.

Пример сбоя и обработки ошибки есть в [проверке входных данных](/foldy/ru/docs/validate-input.md). Чтобы разобраться со следующим шагом запроса, перейдите к [выражениям](/foldy/ru/docs/expressions.md).

## API в коде

[`Frame.fromEffect`](/foldy/ru/docs/reference/frame/Frame.fromEffect.md) · [`Frame.requireValues`](/foldy/ru/docs/reference/frame/Frame.requireValues.md) · [`Frame.Row`](/foldy/ru/docs/reference/frame/Frame.Row.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
