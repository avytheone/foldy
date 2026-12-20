# sum

`@foldy/stats/adapter` · function

Суммирует слагаемые с индексами от 0 до `n - 1` с компенсацией Ноймайера. Пустая сумма равна нулю. Задайте неотрицательное целое число слагаемых и конечные значения, заранее приведённые к нужному масштабу. Компенсация уменьшает потерю точности, но не предотвращает переполнение.

```ts
import { sum } from "@foldy/stats/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { sum } from "@foldy/stats/adapter"

const values = [1e16, 1, -1e16]
const total = sum(values.length, i => values[i]!)
console.log(JSON.stringify(total))
```

Результат

```json
1
```

## TypeScript

```ts
(n: number, at: (i: number) => number): number
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`binaryUnit`](/foldy/ru/docs/reference/stats/adapter/binaryUnit.md) · [`result`](/foldy/ru/docs/reference/stats/adapter/result.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/numbers.ts#L5)
