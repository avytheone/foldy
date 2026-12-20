# `@foldy/stats`

Начните со сводки по столбцу и проверьте, достаточно ли данных для решения. Сравнивайте группы, оценивайте неопределённость, подбирайте распределения и обучайте модели регрессии. Для выбора данных подходят знакомые по запросам выражения и оптики полей.

[Статистические вычисления](https://avytheone.github.io/foldy/ru/docs/statistical-computations/) · [Модели](https://avytheone.github.io/foldy/ru/docs/statistical-models/) · [Примеры](https://avytheone.github.io/foldy/ru/docs/examples/?pkg=stats&format=repo) · [API](https://avytheone.github.io/foldy/ru/docs/reference/#stats) · [npm](https://www.npmjs.com/package/@foldy/stats) · [English](README.md)

**Экспериментальная публичная версия. До 1.0 возможны несовместимые изменения.** [Что в выпуске](https://github.com/avytheone/foldy/blob/v0.1.0/releases/0.1.0.ru.md)

## Установка

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0 @foldy/stats@0.1.0
```

Версии пакетов Foldy в одном проекте должны совпадать.

Сохраните программу ниже как `main.ts` в проекте с ESM и запустите её командой `node main.ts` на Node.js 24 или `bun main.ts`.

## Стоит ли убирать полку?

На месте полки, которая приносит две продажи за смену, хотят поставить кабину прослушивания. На время опыта полку оставляют, а переносную кабину ставят в свободном углу. Каждую неделю из двух сопоставимых смен случайно выбирают одну для кабины.

![Точка — разность в одной паре смен. Среднее равно 2. Доверительный интервал 95 % от 0,59 до 3,41 пересекает порог в две продажи.](docs/example.svg)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const shifts = Frame.fromRows([
  { booth: 2, plain: 3 }, { booth: 10, plain: 7 }, { booth: 9, plain: 5 },
  { booth: 9, plain: 9 }, { booth: 6, plain: 4 }, { booth: 13, plain: 8 },
  { booth: 8, plain: 7 }, { booth: 7, plain: 6 }, { booth: 13, plain: 9 },
  { booth: 7, plain: 4 }, { booth: 8, plain: 10 }, { booth: 9, plain: 5 },
  { booth: 4, plain: null },
])

const test = shifts.pipe(
  Stats.pairedTTest({ x: $ => $.booth, y: $ => $.plain, maxRows: 13 }),
  Effect.provide(Frame.local),
)
const { n, dropped, estimate, confidenceInterval } = await Effect.runPromise(test)
const { lower, upper } = confidenceInterval
const bounds = [lower, upper].map(x => x === null ? null : Number(x.toFixed(2)))
console.log(JSON.stringify({ n, dropped, estimate, bounds }))
```

```json
{"n":12,"dropped":1,"estimate":2,"bounds":[0.59,3.41]}
```

[`Stats.pairedTTest`](https://avytheone.github.io/foldy/ru/docs/reference/stats/Stats.pairedTTest/) считает разности **с кабиной минус без кабины** и исключает смену без пары. Ограничение `maxRows` срабатывает раньше, поэтому указываем все 13 строк.

По 12 парам средний прирост равен двум продажам. Приближённый 95%-й доверительный интервал для среднего прироста не включает ноль, но включает порог в две продажи. Пока рано убирать полку. [Изменить порог](https://avytheone.github.io/foldy/ru/docs/mean-tests/).

## Выберите следующий вопрос

| Вопрос | С чего начать |
| --- | --- |
| Что выпало из выборки? | [Описать столбец и посчитать пропуски](https://avytheone.github.io/foldy/ru/docs/describe-sample/) |
| Как часто спрос превысит запас? | [Вычислить вероятность в хвосте распределения](https://avytheone.github.io/foldy/ru/docs/examples/stats/stock-risk/) |
| Что делать, если дни одной недели связаны? | [Перевыбирать целые недели](https://avytheone.github.io/foldy/ru/docs/examples/stats/weekly-interval/) |
| Как встроить прогноз в приложение? | [Обучить и восстановить модель](https://avytheone.github.io/foldy/ru/docs/fit-and-save/) · [Подключить Effect Atom](https://avytheone.github.io/foldy/ru/docs/reactivity/) |

Для разовой оценки линейной регрессии вызовите [`Stats.ols`](https://avytheone.github.io/foldy/ru/docs/reference/stats/Stats.ols/). С помощью [`Stats.Ols`](https://avytheone.github.io/foldy/ru/docs/reference/stats/Stats.Ols-model/) можно объявить класс модели и указать столбцы, нужные только для обучения. При обучении выборка хранится в памяти. Заранее отфильтруйте строки и задайте `maxRows`.

## Запуск из исходников

[Клонируйте репозиторий](https://avytheone.github.io/foldy/ru/docs/start/) и выполните в его корне `bun install --frozen-lockfile`.

Первая программа ниже сравнит прирост с нулём и с двумя продажами. Вторая сохранит и восстановит модель.

```sh
bun packages/stats/examples/paired-sales.ts
bun packages/stats/examples/sales.ts
```

[Foldy](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
