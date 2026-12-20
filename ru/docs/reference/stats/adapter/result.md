# result

`@foldy/stats/adapter` · function

Возвращает конечное число без изменений. Для NaN и бесконечности выбрасывает `NumericRange` с именем промежуточного результата. Применяйте после численного расчёта.

```ts
import { result } from "@foldy/stats/adapter"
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
(value: number, name: string): number
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`calculation`](/foldy/ru/docs/reference/stats/adapter/calculation.md) · [`fail`](/foldy/ru/docs/reference/stats/adapter/fail.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/error.ts#L44)
