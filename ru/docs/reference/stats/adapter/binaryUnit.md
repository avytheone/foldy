# binaryUnit

`@foldy/stats/adapter` · function

Для наибольшего модуля входа округляет двоичный логарифм вниз и ограничивает показатель сверху числом 1023. Возвращает соответствующую степень двойки для масштабирования. Пустой и нулевой массивы дают 1. Заранее проверьте конечность значений.

```ts
import { binaryUnit } from "@foldy/stats/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { binaryUnit } from "@foldy/stats/adapter"

const unit = binaryUnit([-9, 3])
console.log(JSON.stringify(unit))
```

Результат

```json
8
```

## TypeScript

```ts
(values: readonly number[]): number
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`sum`](/foldy/ru/docs/reference/stats/adapter/sum.md) · [`result`](/foldy/ru/docs/reference/stats/adapter/result.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/numbers.ts#L35)
