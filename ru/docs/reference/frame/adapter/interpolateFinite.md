# interpolateFinite

`@foldy/frame/adapter` · function

Интерполирует между конечными границами с долей binary64 из [0, 1]. Целые промежуточные значения позволяют избежать переполнения разности границ.

```ts
import { interpolateFinite } from "@foldy/frame/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { interpolateFinite } from "@foldy/frame/adapter"

const midpoint = interpolateFinite(-1e308, 1e308, 0.5)
console.log(JSON.stringify(midpoint))
```

Результат

```json
0
```

## Поведение

Это синхронные числовые операции для адаптеров. Проверьте конечность чисел binary64 самостоятельно. Одна единица равна `Number.MIN_VALUE`, то есть 2⁻¹⁰⁷⁴. Промежуточный `bigint` позволяет сохранить вклад малых чисел.

## TypeScript

```ts
(lower: number, upper: number, fraction: number): number
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`floatUnits`](/foldy/ru/docs/reference/frame/adapter/floatUnits.md) · [`fromUnits`](/foldy/ru/docs/reference/frame/adapter/fromUnits.md) · [`Frame.quantile`](/foldy/ru/docs/reference/frame/Frame.quantile.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/numeric.ts#L52)
