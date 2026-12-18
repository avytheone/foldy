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

## Учитывайте фазу

Обычный столбец относится к фазе `"row"`. Вызов `Frame.mean($.delay)` сводит несколько наблюдений к одному выражению `Frame.Expr<number | null, "group">`. Его можно сочетать с другими агрегатами в `Frame.summarize`. Чтобы сохранить исходные строки и добавить к каждой сведения о соседях, используйте [окно](/foldy/ru/docs/window.md). Фаза в типе защищает от случайного смешения разных единиц наблюдения.

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`expr.sub`](/foldy/ru/docs/reference/frame/expr.sub.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.ratio`](/foldy/ru/docs/reference/frame/Frame.ratio.md) · [`Frame.ifElse`](/foldy/ru/docs/reference/frame/Frame.ifElse.md) · [`expr.log`](/foldy/ru/docs/reference/frame/expr.log.md)
