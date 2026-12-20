# nearestRankIndex

`@foldy/frame/adapter` · function

Находит индекс с нуля для первой ступени эмпирической функции распределения не ниже `p`. Нужны положительный размер выборки `n` и вероятность из [0, 1].

```ts
import { nearestRankIndex } from "@foldy/frame/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { nearestRankIndex } from "@foldy/frame/adapter"

console.log(JSON.stringify(nearestRankIndex(25, 7 / 25)))
```

Результат

```json
6
```

## Поведение

Заранее проверьте вход. Сравнение идёт на шкале вероятности, поэтому `7 / 25` выбирает индекс 6, хотя обратное умножение на 25 даёт число чуть больше семи.

## TypeScript

```ts
(n: number, p: number): number
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`Frame.quantile`](/foldy/ru/docs/reference/frame/Frame.quantile.md) · [`QuantileSpec`](/foldy/ru/docs/reference/frame/adapter/QuantileSpec.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/numeric.ts#L47)
