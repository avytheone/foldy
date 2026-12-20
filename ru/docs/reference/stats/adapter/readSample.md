# readSample

`@foldy/stats/adapter` · function

Собирает проекцию фрейма, проверяет роли из `spec` и раскладывает полные строки по согласованным массивам. Результат содержит `data`, `n` и `dropped`. Выборка может оказаться пустой.

```ts
import { readSample } from "@foldy/stats/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { readSample } from "@foldy/stats/adapter"

const data = Frame.fromRows([{ x: 1 }, { x: null }, { x: 3 }])
const read = readSample(data, { x: "number" }, { maxRows: 3 }).pipe(
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
{"n":2,"dropped":1,"data":{"x":[1,3]}}
```

## Поведение

Сохраняются требования к исполнителю и источнику. Предел `maxRows` действует до исключений. По умолчанию пропуск роли исключает строку до остальных проверок. В режиме `missing: "fail"` пропуск, а также некорректное наблюдение дают `InvalidObservation` с номером строки от единицы и именем роли.

Вид `number` задаёт конечные числа, `positive` и `nonnegative` ограничивают знак, `fraction` задаёт интервал (0, 1), `count` — неотрицательные безопасные целые, `boolean` — флаги, `binary` — флаги или 0/1, `category` — скалярные метки.

## TypeScript

```ts
<E, R, S extends Readonly<Record<string, keyof Values>>>(projected: Frame<Readonly<Record<string, unknown>>, E, R>, spec: S, options: SampleOptions): Effect<Sample<S>, FrameError | StatsError | E, Executor | R>
```

### Типы из сигнатуры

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
type Sample<S extends Kinds> = SampleSize & {
    readonly data: {
        readonly [K in keyof S]: Array<Values[S[K]]>;
    };
};
```

```ts
type Kinds = Readonly<Record<string, keyof Values>>;
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`atLeast`](/foldy/ru/docs/reference/stats/adapter/atLeast.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`SampleSize`](/foldy/ru/docs/reference/stats/SampleSize.md) · [`Frame.Failure`](/foldy/ru/docs/reference/frame/Frame.Failure.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/sample.ts#L80)
