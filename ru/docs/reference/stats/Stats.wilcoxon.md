# Stats.wilcoxon

`@foldy/stats` · function

Проверяет знаковые ранги парных разностей `x - y`. Ранжирует модули ненулевых разностей и сравнивает суммы рангов по знаку.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.wilcoxon(data, options)
data.pipe(Stats.wilcoxon(options))
```

Результат `Analysis<WilcoxonResult, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type WilcoxonResult } from "@foldy/stats"

const data = Frame.fromRows([{ x: 4, y: 1 }, { x: 5, y: 4 }, { x: 2, y: 2 }])
const read = data.pipe(
  Stats.wilcoxon({ x: $ => $.x, y: $ => $.y }),
  Effect.provide(Frame.local),
)
const result: WilcoxonResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.zeros, result.statistic]))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type WilcoxonResult } from "@foldy/stats"

const data = Frame.fromRows([{ x: 4, y: 1 }, { x: 5, y: 4 }, { x: 2, y: 2 }])
const read = Stats.wilcoxon(data, { x: $ => $.x, y: $ => $.y }).pipe(
  Effect.provide(Frame.local),
)
const result: WilcoxonResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.zeros, result.statistic]))
```

### Результат обоих вариантов

```json
["exact",1,0]
```

## Поведение

Пары с одинаковыми значениями входят в `n` и `zeros`, но не участвуют в ранжировании. Нужна хотя бы одна ненулевая разность. Интерпретация как сдвига предполагает симметрию разностей.

Режим `"auto"` выбирает точный перебор до 40 полных строк для Манна — Уитни и до 50 ненулевых разностей для Уилкоксона включительно. Дальше применяется нормальное приближение с поправкой на совпадения. Принудительный `"exact"` сверх лимита даёт `InvalidArgument`.

Параметр `continuity` влияет только на нормальное приближение. По умолчанию он включён для Манна — Уитни и выключен для Уилкоксона. При точной двусторонней проверке меньший хвост с включённой границей удваивают и ограничивают результат единицей.

При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: "drop"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `"fail"`. Подробности в `SampleOptions` и `Analysis`.

## TypeScript

Перегрузка 1

```ts
<A extends object>(options: Options<A, { readonly x: "number"; readonly y: "number"; }, RankTestOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<WilcoxonResult, E, R>
```

Перегрузка 2

```ts
<const F extends FieldRoles<{ readonly x: "number"; readonly y: "number"; }>>(options: FieldOptions<{ readonly x: "number"; readonly y: "number"; }, RankTestOptions, F>): <E, R>(input: Frame<FieldRow<F["x" | "y"]>, E, R>) => Analysis<WilcoxonResult, E, R>
```

Перегрузка 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly x: "number"; readonly y: "number"; }, RankTestOptions>): Analysis<WilcoxonResult, E, R>
```

У общего типа есть неприменимая форма `field: never`. Передавайте настройки.

### Типы из сигнатуры

```ts
type Options<A extends object, S extends Kinds, O> = Selectors<A, S> & SampleOptions & O;
```

```ts
type Kinds = Readonly<Record<string, keyof Values>>;
```

```ts
interface Values {
    number: number;
    boolean: boolean;
    category: Category;
    binary: number | boolean;
    count: number;
    positive: number;
    nonnegative: number;
    fraction: number;
}
```

```ts
type Selectors<A extends object, S extends Kinds> = {
    readonly [K in keyof S]: Column<A, Values[S[K]]>;
};
```

```ts
type FieldRoles<S extends Kinds> = {
    readonly [K in keyof S]: Focus<Values[S[K]] | null>;
};
```

```ts
type FieldOptions<S, O, F> = F & SampleOptions & O & Record<Exclude<keyof F, keyof S | keyof SampleOptions | keyof O>, never>;
```

## См. также

- [Сравнение плейлистов](/foldy/ru/docs/groups-and-ranks.md)

- [Окупается ли кабина?](/foldy/ru/docs/examples/stats/paired-sales.md)

[`RankTestOptions`](/foldy/ru/docs/reference/stats/RankTestOptions.md) · [`WilcoxonResult`](/foldy/ru/docs/reference/stats/WilcoxonResult.md) · [`Stats.pairedTTest`](/foldy/ru/docs/reference/stats/Stats.pairedTTest.md) · [`Stats.mannWhitney`](/foldy/ru/docs/reference/stats/Stats.mannWhitney.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/ranks.ts#L96)
