# floatUnits

`@foldy/frame/adapter` · function

Представляет конечное число Float64 как целое количество наименьших положительных субнормальных чисел с учётом знака. Оба нуля дают `0n`.

```ts
import { floatUnits } from "@foldy/frame/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { floatUnits, fromUnits } from "@foldy/frame/adapter"

const sum = floatUnits(4) + floatUnits(6)
console.log(JSON.stringify(fromUnits(sum, 2n)))
```

Результат

```json
5
```

## Поведение

Это синхронные числовые операции для адаптеров. Проверьте конечность чисел binary64 самостоятельно. Одна единица равна `Number.MIN_VALUE`, то есть 2⁻¹⁰⁷⁴. Промежуточный `bigint` позволяет сохранить вклад малых чисел.

## TypeScript

```ts
(value: number): bigint
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`fromUnits`](/foldy/ru/docs/reference/frame/adapter/fromUnits.md) · [`interpolateFinite`](/foldy/ru/docs/reference/frame/adapter/interpolateFinite.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/numeric.ts#L15)
