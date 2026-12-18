# Описать выборку с пропусками

Сервис обычно отвечает быстро. Может ли один медленный запрос заметно увеличить среднее? Получим объём выборки, медиану, квартили и максимум за одно чтение источника. После [подготовки](/foldy/ru/docs/start.md) сохраните программу в корне и запустите `bun sample.ts`.

## Сначала посмотрите на размер выборки

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const calls = Frame.fromRows([
  { ms: 10 }, { ms: 12 }, { ms: 14 }, { ms: 84 }, { ms: null },
])
const read = calls.pipe(
  Stats.describe({ value: $ => $.ms, maxRows: 1000 }),
  Effect.provide(Frame.local),
)
const { n, dropped, mean, median, q1, q3, max } = await Effect.runPromise(read)
console.log(JSON.stringify({ n, dropped, mean, median, q1, q3, max }))
```

```json
{"n":4,"dropped":1,"mean":30,"median":13,"q1":11.5,"q3":31.5,"max":84}
```

На вход поступило пять запросов. Все показатели вычислены по четырём из них. Среднее 30 мс больше чем вдвое превышает медиану 13 мс. Стоит проследить запрос длительностью 84 мс. По четырём наблюдениям трудно судить о хвосте распределения за длительный период.

## Проверьте два предположения

**За пропуском может скрываться тайм-аут.** По умолчанию `missing: "drop"` исключит его. Если так исчезнут самые серьёзные задержки, выберите `missing: "fail"`, чтобы остановиться с `StatsError`. Выясните причину пропуска и решите, какие запросы должен охватывать отчёт.

**Процентиль может лежать между измерениями.** Здесь Foldy интерполирует квартили. Если порог должен быть наблюдавшимся значением, используйте `Stats.empirical` и выполните Effect метода `quantile`. На этих данных 50-й процентиль по такому правилу равен 12 мс.

Измените `maxRows` на 4. Пятая строка превысит предел входа ещё до исключений. Пустое множество полных наблюдений даёт `InsufficientData`. Для единственного измерения есть среднее, но выборочная дисперсия с настройками по умолчанию равна `null`. Чтобы сравнить несколько сервисов, [сгруппируйте запросы](/foldy/ru/docs/group-report.md) и сохраните знаменатели.

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
