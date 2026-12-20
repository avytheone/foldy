# Качество данных перед загрузкой

Можно ли загружать список устройств после очистки идентификаторов? Каждый известный идентификатор должен быть уникальным. Допускается не больше четверти пропусков. У каждого устройства должен быть признак активности.

## Измерьте результат очистки

Этот небольшой массив можно прочитать дважды. Чтобы повторить пример [в своём проекте](/foldy/ru/docs/start.md), установите Quality, Frame и Effect. Для профиля не нужны нативный движок и статистические модели.

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0 @foldy/quality@0.1.0
```

```ts
import { Effect } from "effect"
import { Frame, Text } from "@foldy/frame"
import { Quality } from "@foldy/quality"

const devices = Frame.fromRows([
  { code: " a ", active: false },
  { code: "A", active: true },
  { code: null, active: false },
  { code: "B", active: true },
])

const program = Effect.gen(function*() {
  const before = yield* Quality.profile(devices, "code", "active")
  const after = yield* devices.pipe(
    Frame.derive($ => ({ code: Text.upper(Text.trim($.code)) })),
    Quality.profile("code", "active"),
  )
  const report = Quality.assess(after, {
    minRows: 1,
    columns: { code: { unique: true, maxMissingRate: 0.25 }, active: { required: true } },
  })
  const impact = Quality.diff(before, after)
  if (impact._tag === "IncompatibleProfiles") return impact
  return {
    code: after.columns.code,
    distinctChange: impact.columns.code.distinctKnown,
    violations: report.violations,
  }
})

console.log(JSON.stringify(await Effect.runPromise(program.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "code": { "known": 3, "missing": 1, "missingRate": 0.25, "distinctKnown": 2, "duplicates": 1 },
  "distinctChange": -1,
  "violations": [
    { "rule": "unique", "column": "code", "status": "fail", "actual": 1, "expected": 0 }
  ]
}
```

Один пропуск на четыре строки попадает точно на допустимую границу. Оба значения `false` известны. Проблема в новом совпадении. После удаления пробелов и перевода в верхний регистр два разных кода превратились в `"A"`. Если сделать идентификатор обязательным, появится второе нарушение.

## Как читать счётчики

Повторяющееся значение учитывается один раз среди различных значений. Каждое последующее вхождение даёт один повтор. Пропуски считаются отдельно. Поэтому можно сделать идентификатор необязательным и при этом требовать уникальности каждого указанного кода.

**Известные значения и повторы**. Четыре устройства передали серийные номера X, X, X и один пропуск. Что покажут проверки?

- Обязательность → Один пропуск. Три устройства сообщили номер. У четвёртого он отсутствует.
- Уникальность → Два повтора. Три известных номера совпали. После первого вхождения остаются ещё два.

Укажите хотя бы один скалярный столбец. Передайте разные непустые имена литералами или фиксированным кортежем. TypeScript сверит их с типом строки. Именно эти имена будут в `profile.columns` даже для пустого входа. Вложенное значение сначала [вынесите в отдельный столбец](/foldy/ru/docs/transform-rows.md). Отсутствующее свойство, `undefined` и `null` считаются пропуском. Ноль, `false` и `""` известны. Если нужно заменить пустые строки на пропуски, задайте это в запросе.

| Величина | Определение | Четыре строки с A, A, A и null |
| --- | --- | --- |
| `rows` | Строки результата запроса | 4 |
| `known` | Ячейки со значением | 3 |
| `missing` | `rows − known` | 1 |
| `missingRate` | `missing / rows`, при нуле строк `null` | 0,25 |
| `distinctKnown` | Число различных известных значений | 1 |
| `duplicates` | `known − distinctKnown` | 2 |

[Запустите проверку четырёх строк](/foldy/ru/docs/examples/quality/profile.md). На пустом входе все счётчики равны нулю. Если строки есть, а столбец целиком состоит из пропусков, их доля равна 1 и повторов нет.

## Примените правила и решите, продолжать ли работу

`Quality.assess(profile, rules)` — чистая функция. Сначала идёт проверка `minRows`. Затем идут столбцы по возрастанию имён. Для каждого столбца проверяются `required`, `unique` и `maxMissingRate` в этом порядке. В отчёт входят только включённые проверки. У каждой указаны правило, столбец при наличии, фактическое значение, ожидаемая граница и статус.

- `minRows` задаёт включительную нижнюю границу. Укажите 1, чтобы запретить пустой вход.
- `required` допускает ноль пропусков. `unique` допускает ноль повторов среди известных значений.
- `maxMissingRate` принимает долю от 0 до 1 включительно. Равенство с порогом допустимо. Если строк нет, статус `"no-data"` остаётся в `checks` и не добавляет нарушения.

В `violations` входят все проваленные проверки. При пустом списке `passed` равен `true`. Ошибка настройки, например неизвестный столбец или доля больше 1, вызывает синхронное исключение `TypeError` или `RangeError`. Ошибка чтения или [декодирования записи](/foldy/ru/docs/validate-input.md) прерывает само измерение. `Frame.check` проверяет план без чтения и оценки строк.

Поставьте `yield* Quality.enforce(report)` перед записью в `Effect.gen`. При успехе результат имеет тип `void`. При отказе [`QualityRejected`](/foldy/ru/docs/troubleshooting/#QualityRejected) содержит тот же отчёт. Отчёт можно показать и без блокировки.

## Сравните одинаковые измерения

`Quality.diff(before, after)` вычисляет **после минус до** для числа строк и всех показателей столбцов. Рост с 0,2 до 0,4 даёт +0,2 в долях, или +20 процентных пунктов. При отсутствии знаменателя хотя бы с одной стороны изменение доли равно `null`. Порядок имён может отличаться. При несовпадении имён, политики пропусков или области измерения `IncompatibleProfiles` сообщает причину и оба значения.

`scope: "all"` охватывает все строки переданного запроса с учётом явных фильтров и ограничений. `missingPolicy: "nullish"` объединяет отсутствующие свойства, `undefined` и `null`. Проверьте, что запросы описывают сопоставимые наборы данных. По счётчикам нельзя определить, какие строки совпали. Для частот [сгруппируйте строки по очищенному ключу](/foldy/ru/docs/group-report.md) и [соедините](/foldy/ru/docs/join-tables.md) повторяющиеся группы с исходными строками по очищенному ключу. Выведите устойчивые идентификаторы этих строк. Для описания распределения чисел есть [`Stats.describe`](/foldy/ru/docs/describe-sample.md).

[Проверьте, для каждой ли продажи нашлась цена](/foldy/ru/docs/prices-at-sale.md). Профиль признака пары отличит отсутствие записи о цене от известной нулевой цены.

[Найдите конфликт в каталоге Side B](/foldy/ru/docs/catalog-quality.md) и проследите, что произошло с пропусками комиссии и неверными датами.

## Учтите стоимость чтения

`Quality.profile` возвращает ленивый Effect. К ошибкам и сервисам источника добавляются `Frame.Failure` и `Frame.Executor`. Каждый запуск запрашивает одну общую сводку `Frame.summarize` с `Frame.count`, `Frame.countWhere` и `Frame.nUnique`. Исполнитель возвращает одну итоговую строку. В профиле только счётчики и доли. Скрытой выборки нет.

Один профиль открывает простой локальный поток один раз. Объём работы растёт как число строк, умноженное на число выбранных столбцов. Для точного подсчёта разных значений нужно множество на каждый столбец. Чем больше разных значений в выбранных столбцах, тем больше памяти нужно для этих множеств. У сортировки, соединений и других предыдущих шагов своя стоимость. [Polars](/foldy/ru/docs/polars.md) выполняет поддерживаемые агрегаты нативно и явно сообщает о неподдерживаемых операциях.

`assess`, `diff` и `enforce` не требуют повторного чтения. Два профиля выполняют два запроса. Чтобы один раз открыть меняющийся или одноразовый источник, поместите оба анализа и разрешённую запись внутрь [`Frame.withMaterialized`](/foldy/ru/docs/streams-and-snapshots.md). Локальный снимок намеренно хранит весь вход в памяти. Каждый запрос может перечитать его. Возвращайте из этой области готовые результаты.

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Quality.profile`](/foldy/ru/docs/reference/quality/Quality.profile.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`Text.upper`](/foldy/ru/docs/reference/frame/Text.upper.md) · [`Text.trim`](/foldy/ru/docs/reference/frame/Text.trim.md) · [`Quality.assess`](/foldy/ru/docs/reference/quality/Quality.assess.md) · [`Quality.diff`](/foldy/ru/docs/reference/quality/Quality.diff.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
