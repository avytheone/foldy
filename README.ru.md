# <img src="packages/www/public/mark.svg" width="32" height="32" alt="" /> Foldy

[Документация](https://avytheone.github.io/foldy/ru/docs/) · [Примеры](https://avytheone.github.io/foldy/ru/docs/examples/) · [API](https://avytheone.github.io/foldy/ru/docs/api/) · [llms.txt](https://avytheone.github.io/foldy/llms.txt) · [English](README.md)

**Foldy — effective data science.** Открытая экосистема для инженерии данных, научных вычислений и принятия решений. На базе [Effect](https://effect.website/), для людей и ИИ-агентов.

**Типы. Композиция. Воспроизводимость. Реактивность.**

## Сколько продадим при 30 посетителях?

В истории есть посещаемость и продажи. Для прогноза нужна только посещаемость. TypeScript проверяет, какие поля доступны на каждом этапе, и сохраняет в типе запроса ошибки и зависимости источника.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

class Sales extends Stats.Ols("example/Sales", {
  version: 1, as: "expected",
  requires: { visitors: Schema.Number },
  trainOnly: { sold: Schema.Number },
  predictors: $ => ({ traffic: $.visitors }),
  response: $ => $.sold,
}) {}

const history = Frame.fromRows([
  { visitors: 20, sold: 5 }, { visitors: 30, sold: 9 }, { visitors: 40, sold: 10 },
])
const next = Frame.fromRows([{ visitors: 30 }])

const forecast = Effect.gen(function*() {
  const model = yield* Sales.fit(history)
  return yield* Frame.collect(model.predict(next))
})
console.table(await Effect.runPromise(forecast.pipe(Effect.provide(Frame.local))))
```

Получится одна строка `{ visitors: 30, expected: 8 }`. План остаётся ленивым до вызова `Frame.collect`. Для приложения выберите модель через `Sales.Current` и вызывайте `yield* Sales.predict(next)`. [Сохраните обученную модель](https://avytheone.github.io/foldy/ru/docs/models/) или [меняйте входные данные через Effect Atom](https://avytheone.github.io/foldy/ru/docs/reactivity/).

## Запустите локально

Пакеты Foldy в npm будут выходить с префиксом [`@foldy`](https://www.npmjs.com/org/foldy). Пакет с именем `foldy` принадлежит другому проекту.

До первого релиза запускайте примеры из репозитория. Установите Git и [Bun](https://bun.sh/), затем выполните команды в терминале. Bun подключит `@foldy/frame` и остальные пакеты локально.

```sh
git clone https://github.com/avytheone/foldy.git
cd foldy
bun install --frozen-lockfile
bun packages/stats/examples/sales.ts
bun packages/stats/examples/what-if.ts
```

Сохраните пример выше в файле `forecast.ts` в корне репозитория и запустите командой `bun forecast.ts`.

## Выберите пакет

| Пакет | Задачи | С чего начать |
| --- | --- | --- |
| [`@foldy/frame`](packages/frame/README.ru.md) | Выборка, соединение, агрегация и потоковая обработка. Включает `Frame.local`. | [Первый запрос](https://avytheone.github.io/foldy/ru/docs/start/) |
| [`@foldy/io`](packages/io/README.ru.md) | Чтение и запись CSV и JSON Lines с проверкой через Effect Schema. | [Из байтов в строки](https://avytheone.github.io/foldy/ru/docs/io/) |
| [`@foldy/polars`](packages/polars/README.ru.md) | Запросы к локальным файлам Parquet через Polars. | [Поддерживаемые операции](https://avytheone.github.io/foldy/ru/docs/polars/) |
| [`@foldy/stats`](packages/stats/README.ru.md) | Распределения, тесты, корреляции, регрессия, бутстреп и PCA. | [Обучение модели](https://avytheone.github.io/foldy/ru/docs/models/) |

## Уже работаете с Effect?

- [Соберите слои](https://avytheone.github.io/foldy/ru/docs/layers/). План сохраняет зависимости источника. Для `Frame.check` нужен только исполнитель.
- [Выберите способ получить результат](https://avytheone.github.io/foldy/ru/docs/results/). Посмотрите, что произойдёт при ошибке после двух корректных строк.
- [Используйте общий снимок](https://avytheone.github.io/foldy/ru/docs/execution/), когда список и итог должны совпасть.
- [Напишите адаптер](https://avytheone.github.io/foldy/ru/docs/adapters/) для источника, приёмника или движка выполнения.

## Практикум в магазине пластинок

Вместе с магазином Side B [проверьте остатки](https://avytheone.github.io/foldy/ru/docs/start/), [рассчитайте стоимость заказа](https://avytheone.github.io/foldy/ru/docs/order/) и [оцените результаты эксперимента](https://avytheone.github.io/foldy/ru/docs/stats/).

[Как участвовать в разработке](CONTRIBUTING.ru.md) · [Сборка сайта](packages/www/README.ru.md) · [Лицензия MIT](LICENSE)
