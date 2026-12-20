# atLeast

`@foldy/stats/adapter` · function

Проверяет число пригодных наблюдений по включительной нижней границе. При `n < min` выбрасывает `InsufficientData`. До вызова убедитесь в корректности самих счётчиков.

```ts
import { atLeast } from "@foldy/stats/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { calculation, result, atLeast } from "@foldy/stats/adapter"

const values = [5, 6]
const read = calculation(() => {
  atLeast(values.length, 2, "Slope")
  return result(values[1]! - values[0]!, "Slope")
})
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
1
```

## TypeScript

```ts
(n: number, min: number, name: string): void
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`readSample`](/foldy/ru/docs/reference/stats/adapter/readSample.md) · [`calculation`](/foldy/ru/docs/reference/stats/adapter/calculation.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/sample.ts#L62)
