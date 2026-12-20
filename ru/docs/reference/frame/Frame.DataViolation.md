# Frame.DataViolation

`@foldy/frame` · class

При выполнении данные нарушили правило. Поле `rule` указывает нарушенное условие, `message` даёт подробности.

```ts
import { Frame } from "@foldy/frame"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }])
const failure = Frame.collect(Frame.select(data, $ => ({ bad: $.x.div(0) }))).pipe(
  Effect.flip,
  Effect.provide(Frame.local),
)
const error: Frame.Failure = await Effect.runPromise(failure)
console.log(JSON.stringify(error instanceof Frame.DataViolation ? error.rule : error._tag))
```

Результат

```json
"division-by-zero"
```

## Поведение

Нулевой делитель может быть допустим по смыслу. Тогда используйте `Frame.ratio` и сохраните `null`. Если ноль означает ошибку данных, оставьте `expr.div` и отклоните загрузку. Успешный просмотр начала не проверяет оставшиеся записи.

## TypeScript

```ts
new (args: { readonly rule: string; readonly message: string; }): DataViolation
```

```ts
message: string
_tag: "DataViolation"
rule: string
```

- [`Frame.DataViolation._tag`](/foldy/ru/docs/reference/frame/Frame.DataViolation/#member-_tag) — По этому полю `Effect.catchTag` выбирает обработчик. Используйте литерал из типа.
- [`Frame.DataViolation.message`](/foldy/ru/docs/reference/frame/Frame.DataViolation/#member-message) — Текст для диагностики. В программе выбирайте обработчик по тегу и структурированным полям.
- [`Frame.DataViolation.rule`](/foldy/ru/docs/reference/frame/Frame.DataViolation/#member-rule) — Нарушенное условие, например `duplicate-join-key`. По коду можно найти способ проверки и исправления.

### Другие пути импорта

- `import type { DataViolation } from "@foldy/frame/adapter"` · `DataViolation`

## Диагностика

- [`duplicate-join-key`](/foldy/ru/docs/troubleshooting/#duplicate-join-key) — В `Frame.join` повторился ключ на стороне с ограничением. Проверьте версии и состав ключа, прежде чем менять кратность.
- [`duplicate-diff-key`](/foldy/ru/docs/troubleshooting/#duplicate-diff-key) — Для `Frame.diff` нужна одна строка на ключ в каждом снимке. Уточните ключ или предварительно сверните строки.
- [`missing-diff-key`](/foldy/ru/docs/troubleshooting/#missing-diff-key) — В ключе сравнения есть пропуск. Исправьте или отклоните неполные идентификаторы до `Frame.diff`.
- [`missing-index-key`](/foldy/ru/docs/troubleshooting/#missing-index-key) — Для `Frame.indexBy` не нашлось запрошенного ключа. Проверьте написание, типы значений и режим отсутствующих ключей.
- [`position-out-of-bounds`](/foldy/ru/docs/troubleshooting/#position-out-of-bounds) — Позиция `Frame.takeAt` вне результата. Проверьте предыдущие фильтры и число строк после сортировки.
- [`unknown-pivot-category`](/foldy/ru/docs/troubleshooting/#unknown-pivot-category) — В `Frame.pivot` встретилась необъявленная категория. Задайте явное соответствие или обновите выходные столбцы.
- [`duplicate-pivot-cell`](/foldy/ru/docs/troubleshooting/#duplicate-pivot-cell) — В одну ячейку попало несколько значений. Уточните ключ или агрегируйте их перед `Frame.pivot`.
- [`invalid-date`](/foldy/ru/docs/troubleshooting/#invalid-date) — Проверьте григорианскую дату целиком, включая високосный день. Для разбора ошибок используйте `Time.parseDate` с `onInvalid: "null"` и сохраните исходный текст.
- [`invalid-instant`](/foldy/ru/docs/troubleshooting/#invalid-instant) — Проверьте дату, секунды, точность, Z или явное смещение. Для `Time.localDate` нужны целые миллисекунды Unix.
- [`local-date-range`](/foldy/ru/docs/troubleshooting/#local-date-range) — В выбранном часовом поясе год вышел за пределы 0001–9999. Проверьте исходный момент и зону.
- [`non-text-operand`](/foldy/ru/docs/troubleshooting/#non-text-operand) — В операцию над текстом попало значение другого типа. Декодируйте поле и проверьте его на входе.
- [`division-by-zero`](/foldy/ru/docs/troubleshooting/#division-by-zero) — Делитель равен нулю. Используйте `Frame.ratio`, если ожидаете пропуск, либо отклоните наблюдение.
- [`numeric-domain`](/foldy/ru/docs/troubleshooting/#numeric-domain) — Проверьте конечность операндов. Для `expr.log` нужен положительный аргумент, для `expr.sqrt` — неотрицательный. Используйте `Frame.ifElse`.
- [`numeric-range`](/foldy/ru/docs/troubleshooting/#numeric-range) — Численная функция дала неконечное значение. Проверьте порядок величин, единицы и особенно вход `expr.exp`.
- [`non-numeric-operand`](/foldy/ru/docs/troubleshooting/#non-numeric-operand) — В точной арифметике или `Num.abs` встретился нечисловой операнд. Декодируйте текст с числом на входе.
- [`non-finite-arithmetic-input`](/foldy/ru/docs/troubleshooting/#non-finite-arithmetic-input) — В точную арифметику попала бесконечность или NaN. Убедитесь, что входная схема требует конечных чисел.
- [`incompatible-scalar-types`](/foldy/ru/docs/troubleshooting/#incompatible-scalar-types) — Рациональное число нельзя упорядочить относительно нечислового значения. Приведите обе стороны к одному числовому типу.
- [`unordered-arithmetic-input`](/foldy/ru/docs/troubleshooting/#unordered-arithmetic-input) — При точном сравнении встретилось NaN. Проверьте данные до вычисления условия.
- [`unordered-sort-key`](/foldy/ru/docs/troubleshooting/#unordered-sort-key) — Ключ сортировки дал NaN. Проверьте или исправьте выражение перед `Frame.orderBy`.
- [`negative-weight`](/foldy/ru/docs/troubleshooting/#negative-weight) — В `Frame.weightedMean` встретился отрицательный вес. Проверьте единицы и смысл весов.
- [`non-finite-aggregate-input`](/foldy/ru/docs/troubleshooting/#non-finite-aggregate-input) — В агрегат, требующий конечных чисел, попали NaN или бесконечность. Проверьте участвующие ячейки и расчёт признаков.
- [`non-numeric-aggregate-input`](/foldy/ru/docs/troubleshooting/#non-numeric-aggregate-input) — В `Stats.histogram` попало нечисловое значение, отличное от null. Явно нормализуйте необязательные поля.
- [`non-scalar-aggregate-input`](/foldy/ru/docs/troubleshooting/#non-scalar-aggregate-input) — Для `Frame.nUnique` нужны скалярные значения. Выберите идентификатор внутри объекта.
- [`unordered-aggregate-input`](/foldy/ru/docs/troubleshooting/#unordered-aggregate-input) — При агрегировании с упорядочением встретилось NaN. Проверьте значения до поиска экстремумов или квантилей.
- [`indeterminate-quantile`](/foldy/ru/docs/troubleshooting/#indeterminate-quantile) — Потребовалась интерполяция от минус до плюс бесконечности. Проверьте наблюдения, прежде чем выбирать правило квантиля.
- [`unsafe-count`](/foldy/ru/docs/troubleshooting/#unsafe-count) — Счётчик превысил `Number.MAX_SAFE_INTEGER`. Разделите расчёт и объединяйте счётчики в точном представлении.
- [`projection-column-collision`](/foldy/ru/docs/troubleshooting/#projection-column-collision) — В строке уже есть поле с именем результата модели. Задайте свободное имя в `as` или имени оси.
- [`finite-projection-binding`](/foldy/ru/docs/troubleshooting/#finite-projection-binding) — Признак модели дал пропуск, нечисловое или неконечное значение. Проверьте выражения и данные при применении.
- [`finite-projection-result`](/foldy/ru/docs/troubleshooting/#finite-projection-result) — Прогноз или координата по оси не конечны. Проверьте масштаб, экспозицию и экстраполяцию.

## См. также

- [Найти причину ошибки запроса](/foldy/ru/docs/troubleshooting.md)

[`Frame.Failure`](/foldy/ru/docs/reference/frame/Frame.Failure.md) · [`Frame.InvalidPlan`](/foldy/ru/docs/reference/frame/Frame.InvalidPlan.md) · [`Frame.join`](/foldy/ru/docs/reference/frame/Frame.join.md) · [`Frame.ratio`](/foldy/ru/docs/reference/frame/Frame.ratio.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/errors.ts#L5)
