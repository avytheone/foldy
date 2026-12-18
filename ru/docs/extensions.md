# Расширение запросов

Перевозчик платит штраф за каждую минуту опоздания сверх допустимого предела. В отчёте, выгрузке и тестах нужно одно и то же правило. Начнём с обычной функции TypeScript, которая принимает выражение.

## Что увидит исполнитель

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const overdue = (minutes: Frame.Expr<number>, grace: number) =>
  Frame.ifElse(minutes.gt(grace), minutes.sub(grace), 0)

const calls = Frame.fromRows([{ planned: 5, actual: 8 }, { planned: 6, actual: 5 }])
const report = calls.pipe(Frame.select($ => ({
  chargeable: overdue($.actual.sub($.planned), 1),
})))
const read = Frame.collect(report).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

```json
[{"chargeable":2},{"chargeable":0}]
```

В первой строке разница равна трём минутам, одна из них допустима. Во второй автобус пришёл раньше времени. Для обеих строк действует выражение, собранное один раз при построении плана. Исполнитель видит вычитание, сравнение и выбор ветви. Ему не нужно знать о функции `overdue`.

Параметр `Frame.Expr<number>` принимает выражение строки с обязательным числовым значением. Если измерения могут отсутствовать, придётся решить, удалить ли строку, подставить значение или сохранить пропуск в результате. Тип делает это решение видимым в месте вызова. Обычный `if` в TypeScript проверил бы сам объект выражения один раз при построении плана.

## Где выполнится ваш код

| Расширение | Граница | Следствие |
| --- | --- | --- |
| Функция, возвращающая выражения | Построение плана | Достаточно поддержки операций, из которых составлено выражение |
| `Frame.Filter` или `Frame.Transform` | Один или несколько шагов | При [повторном использовании](/foldy/ru/docs/reuse-transform.md) сохраняются ошибки и зависимости входа |
| Effect или Stream со своим разбором данных | До фрейма | Приложение отвечает за декодирование, ошибки и срок жизни ресурсов |
| `Frame.run` с приёмником | По мере поступления результата | Приложение получает строки у исполнителя с поддержкой потоков |
| `Frame.Executor` | Сервис выполнения | Исполнитель отвечает за трансляцию, лимиты и набор операций |

Если для каждого элемента нужен HTTP-запрос, запустить его внутри проекции не получится. Для небольшого справочника загрузите соответствия один раз в Effect и [соедините](/foldy/ru/docs/join-tables.md) с исходной таблицей. Для большой внешней системы рассмотрите отдельный источник или [адаптер исполнителя](/foldy/ru/docs/adapters.md).

## Как проверить выбранную границу

Соберите маленький пример со значением на самом пороге, на минуту раньше и на минуту позже. Если допустим пропуск, включите и его. Повторите план для каждого поддерживаемого источника. `Frame.check` может выявить неподдерживаемую операцию до чтения. Проверьте и сам результат. По успешной проверке плана нельзя судить о совпадении чисел у разных исполнителей.

## API в коде

[`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.ifElse`](/foldy/ru/docs/reference/frame/Frame.ifElse.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`expr.sub`](/foldy/ru/docs/reference/frame/expr.sub.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
