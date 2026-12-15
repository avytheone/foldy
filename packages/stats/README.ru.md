# `@foldy/stats`

[Руководство](https://avytheone.github.io/foldy/ru/docs/stats/) · [Примеры](https://avytheone.github.io/foldy/ru/docs/examples/) · [English](README.md)

Изучите разброс значений, оцените неопределённость кластерным бутстрепом и сравните несколько признаков методом главных компонент.

## Сколько поставок заняли десять дней или больше?

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const deliveries = Frame.fromRows([2, 4, null, 10, 20].map(days => ({ days })))
const counts = deliveries.pipe(
  Frame.summarize($ => ({
    bins: Stats.histogram($.days, { breaks: [10], closed: "left", tails: "keep" }),
  })),
  Frame.collect,
)
console.log(await Effect.runPromise(counts.pipe(Effect.provide(Frame.local))))
```

В каждом интервале по две доставки. Пропущенное значение никуда не попало. Доставка ровно за десять дней входит во второй интервал.

- [Перевыберите недели](https://avytheone.github.io/foldy/ru/docs/examples/stats/weekly-interval/) с помощью `Stats.bootstrapMean` на массиве дневных продаж.
- [Сравните релизы](https://avytheone.github.io/foldy/ru/docs/examples/stats/release-profile/) через `Stats.pca` на снимке и `Stats.project` на совместимой таблице.
- [Сверьте отчёт](https://avytheone.github.io/foldy/ru/docs/source-parity/) на массиве, CSV, JSONL и Parquet.

## Запуск из исходников

До первого релиза в npm [установите зависимости в репозитории](https://avytheone.github.io/foldy/ru/docs/start/) и выполните команду из его корня.

```sh
bun packages/stats/examples/lead-times.ts
```

[Foldy on GitHub](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
