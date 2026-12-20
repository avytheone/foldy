# leastSquares

`@foldy/stats/adapter` · function

Решает задачу наименьших квадратов полного ранга через QR-разложение Хаусхолдера с выбором ведущего столбца. Передайте массив на каждый столбец, при необходимости добавив единицы для свободного члена. Длина отклика и всех столбцов должна совпадать. Веса примените заранее.

```ts
import { leastSquares } from "@foldy/stats/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { leastSquares } from "@foldy/stats/adapter"

const design = [[1, 1, 1], [1, 2, 3]]
const { beta } = leastSquares(design, [4, 6, 8])
console.log(JSON.stringify(beta.map(x => Number(x.toFixed(2)))))
```

Результат

```json
[2,2]
```

## Поведение

Синхронная функция для проверенных числовых массивов. Копирует входы и возвращает `beta` и обратную информационную матрицу `bread` в исходном порядке. Недостаток ранга даёт `SingularDesign`. Для подготовки выборки и статистического вывода используйте `Stats.ols`.

## TypeScript

```ts
(design: Columns, response: readonly number[]): LeastSquares
```

### Типы из сигнатуры

```ts
type Columns = readonly (readonly number[])[];
```

```ts
interface LeastSquares {
    readonly beta: number[];
    readonly bread: number[][];
}
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`Stats.ols`](/foldy/ru/docs/reference/stats/Stats.ols.md) · [`calculation`](/foldy/ru/docs/reference/stats/adapter/calculation.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/qr.ts#L14)
