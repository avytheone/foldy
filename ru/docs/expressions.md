# Выражения

Что такое `$` в `Frame.where($ => $.delay.gt(5))`? Если представить на его месте рейс с опозданием на семь минут, захочется написать `$.delay > 5`. На деле функция получает **выражения для столбцов**. Вызов `.gt(5)` описывает сравнение, которое исполнитель проведёт позже.

## Значение или решение?

Используем сравнение из [отчёта по маршрутам](/foldy/ru/docs/thinking-in-frames.md) дважды. Сначала сохраним его результат в каждой строке. Затем оставим только строки, где условие выполнено.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const arrivals = Frame.fromRows([{ delay: 7 }, { delay: 5 }, { delay: null }])
const marked = arrivals.pipe(Frame.derive($ => ({
  late: $.delay.gt(5),
  extra: $.delay.sub(5),
})))
const late = marked.pipe(Frame.where($ => $.late))
const read = Effect.all({
  all: Frame.collect(marked),
  late: Frame.collect(late),
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "all": [
    { "delay": 7, "late": true, "extra": 2 },
    { "delay": 5, "late": false, "extra": 0 },
    { "delay": null, "late": null, "extra": null }
  ],
  "late": [{ "delay": 7, "late": true, "extra": 2 }]
}
```

У `$.delay` тип `Frame.Expr<number | null>`. После `.gt(5)` получаем `Frame.Expr<boolean | null>`. В строке результата поле `late` уже имеет обычный тип `boolean | null`. Фильтр отбрасывает ложные и неизвестные ответы. В типе строки возможность пропуска сохраняется. Чтобы одновременно убрать пропуски и сузить тип поля, используйте `Frame.requireValues("delay")`.

Сравнение через `.eq(null)` тоже даст неизвестный ответ. Пропуски проверяют через `.isNull()`. Подстановка `.fillNull(0)` уместна, только если пропуск действительно означает ноль. Автобус без замера мог прийти и раньше, и позже расписания.

## Когда вызывается функция?

Foldy вызывает функцию построения выражений в момент применения преобразования к фрейму. У каждого шага свой `$`. Все выражения одного вызова `Frame.derive` видят одни и те же исходные поля. Чтобы обратиться к `extra` в другом выражении, добавьте второй шаг. В `Frame.select` возвращённые ключи определяют **всю** строку. Для постоянного столбца верните `Frame.literal(5)`.

Сохраняйте обычные числа вроде порога или вынесите в функцию правило, которое принимает текущие поля. Если сохранить `$.delay` и передать его в другой план, возможна ошибка `InvalidPlan`. Вызов `Date.now()` внутри функции зафиксирует одно время построения. Если у каждой записи своё время, прочитайте его из столбца.

## Защитите вычисление

Для пустой партии доля завершённых работ не определена. Это правило уже заложено в `Frame.ratio`. Для логарифма надо выбрать, что вернуть в таком случае.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const batches = Frame.fromRows([{ done: 8, total: 10 }, { done: 0, total: 0 }])
const rates = batches.pipe(Frame.select($ => ({
  fraction: Frame.ratio($.done, $.total),
  logSize: Frame.ifElse($.total.gt(0), $.total.log(), null),
})))
const rows = await Effect.runPromise(Frame.collect(rates).pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(rows.map(r => [r.fraction, r.logSize?.toFixed(2) ?? null])))
```

```json
[[0.8,"2.30"],[null,null]]
```

Локальный исполнитель вычисляет только выбранную ветвь `Frame.ifElse`. Ложное или неизвестное условие выбирает последний аргумент. У логических `.and` и `.or` могут вычисляться оба операнда. Защита вида `$.total.gt(0).and($.total.log().gt(1))` всё равно может привести к `DataViolation` с правилом `numeric-domain`. У [Polars](/foldy/ru/docs/polars.md) свои ограничения на выражения.

## В какой день попало измерение?

Прибор передаёт время в UTC. В отчёте нужны измерения за московские сутки. Сохраним исходный текст, чтобы отличить невозможную дату от пропущенного измерения.

**Местные даты**. Датчик передал показания 1 марта 2026 года в 20:59 и 21:00 UTC. За сколько дней есть данные?

- UTC → Один день. В UTC оба измерения относятся к 1 марта.
- Europe/Moscow → Два дня. По местному времени за 23:59 первого марта наступило 00:00 второго.

```ts
import { Effect } from "effect"
import { Frame, Num, Text, Time } from "@foldy/frame"

const readings = Frame.fromRows([
  { code: " a ", change: -1, at: "2026-03-01T21:00:00Z" },
  { code: " ", change: null, at: "2026-02-30T12:00:00Z" },
  { code: null, change: 0, at: null },
])
const plan = readings.pipe(
  Frame.derive($ => ({ instant: Time.parseInstant($.at, { onInvalid: "null" }) })),
  Frame.select($ => ({
    code: Text.upper(Text.trim($.code)),
    size: Num.abs($.change),
    day: Time.localDate($.instant, { timeZone: "Europe/Moscow" }),
    invalid: $.at.isNotNull().and($.instant.isNull()),
  })),
)
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))))
```

```json
[
  { "code": "A", "size": 1, "day": "2026-03-02", "invalid": false },
  { "code": "", "size": null, "day": null, "invalid": true },
  { "code": null, "size": 0, "day": null, "invalid": false }
]
```

1 марта в 21:00 UTC в Москве наступает полночь 2 марта. Сравните [две поправки с разницей в минуту](/foldy/ru/docs/examples/frame/preparation.md). По времени без смещения определить этот день нельзя.

- `Time.parseDate` читает григорианскую дату `YYYY-MM-DD` с годом от 0001 до 9999. Результат — маркированная строка `Time.CalendarDate`. У календарной даты нет часового пояса.
- Для `Time.parseInstant` нужны такая же дата, `T`, `HH:mm:ss`, при необходимости точка и от одной до трёх цифр, затем `Z` или `±HH:mm`. Часы от 00 до 23, минуты и секунды от 00 до 59. `Time.Instant` — маркированное число целых миллисекунд Unix. Лишние знаки дробной части считаются ошибкой.
- По умолчанию испорченное значение, в том числе `""`, при локальном выполнении даёт `DataViolation` с кодом `invalid-date` или `invalid-instant`. В мягком режиме из примера результат равен null. Пропущенный вход всегда даёт null. 30 февраля не переносится на март.
- `Time.localDate` требует имени часового пояса. При неизвестной зоне проверка даёт `InvalidPlan` до чтения данных. Если смещение вывело местный год за пределы 0001–9999, возникает `local-date-range`. Часовой пояс компьютера на расчёт не влияет.

`Text.trim` удаляет по краям пробельные символы по правилам ECMAScript. `Text.upper` и `Text.lower` меняют регистр Unicode без привязки к языку. Из одних пробелов получается `""`. Если в приложении это пропуск, во втором шаге используйте `Frame.ifElse($.code.eq(""), null, $.code)`. В [точном режиме](/foldy/ru/docs/arithmetic.md) `Num.abs` сохраняет точность промежуточных дробей. Все эти выражения сохраняют фазу. В [руководстве по Polars](/foldy/ru/docs/polars.md) перечислены поддержанные операции и описана дополнительная проверка даты.

## Учитывайте фазу

Обычный столбец относится к фазе `"row"`. Вызов `Frame.mean($.delay)` сводит несколько наблюдений к одному выражению `Frame.Expr<number | null, "group">`. Его можно сочетать с другими агрегатами в `Frame.summarize`. Чтобы сохранить исходные строки и добавить к каждой сведения о соседях, используйте [окно](/foldy/ru/docs/window.md). Фаза в типе защищает от случайного смешения разных единиц наблюдения.

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`expr.sub`](/foldy/ru/docs/reference/frame/expr.sub.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.ratio`](/foldy/ru/docs/reference/frame/Frame.ratio.md) · [`Frame.ifElse`](/foldy/ru/docs/reference/frame/Frame.ifElse.md) · [`expr.log`](/foldy/ru/docs/reference/frame/expr.log.md) · [`Time.parseInstant`](/foldy/ru/docs/reference/frame/Time.parseInstant.md) · [`Text.upper`](/foldy/ru/docs/reference/frame/Text.upper.md) · [`Text.trim`](/foldy/ru/docs/reference/frame/Text.trim.md) · [`Num.abs`](/foldy/ru/docs/reference/frame/Num.abs.md) · [`Time.localDate`](/foldy/ru/docs/reference/frame/Time.localDate.md) · [`expr.isNotNull`](/foldy/ru/docs/reference/frame/expr.isNotNull.md) · [`expr.and`](/foldy/ru/docs/reference/frame/expr.and.md) · [`expr.isNull`](/foldy/ru/docs/reference/frame/expr.isNull.md)
