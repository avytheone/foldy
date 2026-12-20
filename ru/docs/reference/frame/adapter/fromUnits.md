# fromUnits

`@foldy/frame/adapter` · function

Преобразует дробное количество двоичных единиц в Float64 с округлением к ближайшему и к чётному при равенстве. Знаменатель должен быть положительным.

```ts
import { fromUnits } from "@foldy/frame/adapter"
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
(numerator: bigint, denominator: bigint): number
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`floatUnits`](/foldy/ru/docs/reference/frame/adapter/floatUnits.md) · [`interpolateFinite`](/foldy/ru/docs/reference/frame/adapter/interpolateFinite.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/numeric.ts#L26)
