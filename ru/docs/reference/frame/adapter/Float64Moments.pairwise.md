# Float64Moments.pairwise

`@foldy/frame/adapter` · function

Накапливает общие суммы и треугольную матрицу попарных произведений для `width` числовых столбцов на одних и тех же полных строках.

```ts
import { Float64Moments } from "@foldy/frame/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Float64Moments } from "@foldy/frame/adapter"

const state = Float64Moments.pairwise(2)
state.addBatch([[1, 2, 3], [3, 2, 1]], 0, 3)
console.log(JSON.stringify(state.pair(0, 1).correlation()))
```

Результат

```json
-1
```

## Поведение

Передайте в `addBatch(columns, start, end)` полуоткрытый диапазон по согласованным массивам конечных чисел. Вызов `pair(i, j)` вернёт отдельный накопитель для двух индексов столбцов с нуля. Проверьте индексы и отфильтруйте неполные строки заранее. Расход памяти растёт квадратично с числом столбцов.

## TypeScript

```ts
(width: number): { addBatch(columns: readonly (readonly number[])[], start: number, end: number): void; pair(i: number, j: number): Float64Moments; }
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`Float64Moments`](/foldy/ru/docs/reference/frame/adapter/Float64Moments.md) · [`Stats.covarianceMatrix`](/foldy/ru/docs/reference/stats/Stats.covarianceMatrix.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/moments.ts#L27)
