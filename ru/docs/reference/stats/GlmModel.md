# GlmModel

`@foldy/stats` · type

Статическая сторона класса GLM. Семейство `F` определяет допустимый отклик. Для обучения нужен `X & T`, для применения — `X` и свободное выходное имя `N`.

```ts
import type { GlmModel } from "@foldy/stats"
```

## TypeScript

```ts
interface GlmModel<I extends string, V extends number, X extends object, T extends object, K extends string, N extends string, F extends GlmFamily> extends Regression<I, V, X, T, NamedGlm<I, V, X, K, N, F>, N, GlmSnapshot<I, V, F>> {
}
```

```ts
id: I
version: V
Current: Context.Service<Current<NamedGlm<I, V, X, K, N, F>>, NamedGlm<I, V, X, K, N, F>>
Fitted: Schema.Codec<NamedGlm<I, V, X, K, N, F>, {
    readonly family: F;
    readonly report: {
        readonly iterations: number;
        readonly logLikelihood: number;
        readonly deviance: number;
        readonly nullDeviance: number;
        readonly pearsonChiSquare: number;
        readonly n: number;
        readonly dropped: number;
    };
    readonly parameters: {
        readonly features: readonly {
            readonly name: string;
            readonly unit: number;
            readonly origin: number;
            readonly offset: number;
            readonly scale: number;
        }[];
        readonly beta: readonly number[];
        readonly covariance: readonly (readonly number[])[];
    };
    readonly id: I;
    readonly version: V;
    readonly bindings: string;
    readonly intercept: boolean;
    readonly confidence: number;
    readonly format: "foldy/glm/1";
}, never, never>
fit: <E, R>(frame: Frame<X & T, E, R>) => Analysis<NamedGlm<I, V, X, K, N, F>, E, R>
predict: ApplyCurrent<NamedGlm<I, V, X, K, N, F>, X, N>
```

- [`GlmModel.id`](/foldy/ru/docs/reference/stats/GlmModel/#member-id) — Непустой идентификатор модели. Входит в ключ сервиса и сохраняется вместе с параметрами.
- [`GlmModel.version`](/foldy/ru/docs/reference/stats/GlmModel/#member-version) — Положительное целое в безопасном диапазоне. Смените версию при изменении формулы или единиц, если предыдущая модель больше не подходит.
- [`GlmModel.fit`](/foldy/ru/docs/reference/stats/GlmModel/#member-fit) — Каждый запуск читает обучающий фрейм и возвращает отдельную обученную модель. Нужны сервисы источника и `Frame.Executor`. При обучении возможна ошибка `StatsError`. Выбор модели для `Current` остаётся за приложением.
- [`GlmModel.Fitted`](/foldy/ru/docs/reference/stats/GlmModel/#member-Fitted) — Кодек Schema для сохранения и восстановления модели. Первое обращение синхронно подготавливает формулу, при неверных настройках возможно исключение. Для загрузки нужно то же объявление модели.
- [`GlmModel.Current`](/foldy/ru/docs/reference/stats/GlmModel/#member-Current) — Предоставьте модель через `Effect.provideService` или слой. Ключ зависит только от вида модели, `id` и `version`. При смене формулы или единиц задайте другой идентификатор или версию. Совпадение ключей может незаметно подставить чужую модель.
- [`GlmModel.predict`](/foldy/ru/docs/reference/stats/GlmModel/#member-predict) — Получает модель из `Current` и возвращает в Effect ленивый фрейм с прогнозом. Достаточно полей из `requires`. Для расчёта нового столбца вызовите `Frame.collect`.

### Типы из сигнатуры

```ts
type Regression<I extends string, V extends number, X extends object, T extends object, M, N extends string, S> = ModelDefinition<I, V, X & T, M, S> & {
    readonly predict: ApplyCurrent<M, X, N>;
};
```

```ts
type ApplyCurrent<M, X extends object, N extends string> = <B extends X, E, R>(frame: Input<B, E, R, N>) => Effect.Effect<Output<B, E, R, N>, never, Current<M>>;
```

```ts
type Input<B extends object, E, R, N extends string> = Frame<B, E, R> & Fresh<B, N>;
```

```ts
type Output<B extends object, E, R, N extends string> = Frame<Scored<B, N>, E, R>;
```

```ts
type GlmSnapshot<I extends string, V extends number, F extends GlmFamily> = {
    readonly family: F;
    readonly report: {
        readonly iterations: number;
        readonly logLikelihood: number;
        readonly deviance: number;
        readonly nullDeviance: number;
        readonly pearsonChiSquare: number;
        readonly n: number;
        readonly dropped: number;
    };
    readonly parameters: {
        readonly features: readonly {
            readonly name: string;
            readonly unit: number;
            readonly origin: number;
            readonly offset: number;
            readonly scale: number;
        }[];
        readonly beta: readonly number[];
        readonly covariance: readonly (readonly number[])[];
    };
    readonly id: I;
    readonly version: V;
    readonly bindings: string;
    readonly intercept: boolean;
    readonly confidence: number;
    readonly format: "foldy/glm/1";
}
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import type { GlmModel, NamedGlm } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type X = { readonly x: number }
type Y = { readonly y: number }
const visits: GlmModel<"lab/Visits", 1, X, Y, "size", "n", "poisson"> =
  Stats.Glm("lab/Visits", {
    version: 1, family: "poisson", as: "n",
    requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
    predictors: $ => ({ size: $.x }), response: $ => $.y,
  })
const read = visits.fit(data).pipe(Effect.provide(Frame.local))
const model: NamedGlm<"lab/Visits", 1, X, "size", "n", "poisson"> =
  await Effect.runPromise(read)
const next = Frame.fromRows([{ x: 2 }])
const explicit = model.predict(next)
const current = await Effect.runPromise(visits.predict(next).pipe(
  Effect.provideService(visits.Current, model),
))
const score = Frame.collect(explicit).pipe(Effect.provide(Frame.local))
const other = Frame.collect(current).pipe(Effect.provide(Frame.local))
const [a, b] = await Effect.runPromise(Effect.all([score, other]))
console.log(JSON.stringify([model.family, model.n, a[0]!.n === b[0]!.n]))
```

Результат

```json
["poisson",4,true]
```

## Поведение

Вызов `Model.fit(frame)` возвращает Analysis. Каждый запуск читает фрейм через его исполнитель и обучает модель в памяти. Поле `Model.Fitted` — кодек Schema. Обращение к нему синхронно подготавливает формулу и при неверных настройках может выбросить исключение. При обучении ошибки подготовки попадают в Effect.

Вызов `model.predict(data)` у обученной модели даёт ленивый фрейм с новым столбцом. По умолчанию `as` равно `"prediction"`. Вызов `Model.predict(data)` у класса возвращает Effect, который выбирает модель через `Model.Current`. Оба вызова оставляют чтение строк на потом.

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

[`Stats.Glm`](/foldy/ru/docs/reference/stats/Stats.Glm-model.md) · [`NamedGlm`](/foldy/ru/docs/reference/stats/NamedGlm.md) · [`ModelDefinition`](/foldy/ru/docs/reference/stats/ModelDefinition.md) · [`GlmFamily`](/foldy/ru/docs/reference/stats/GlmFamily.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Fresh`](/foldy/ru/docs/reference/stats/adapter/Fresh.md) · [`Scored`](/foldy/ru/docs/reference/stats/Scored.md) · [`Current`](/foldy/ru/docs/reference/stats/Current.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L108)
