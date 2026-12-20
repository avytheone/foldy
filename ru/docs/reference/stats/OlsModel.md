# OlsModel

`@foldy/stats` · type

Статическая сторона класса МНК. Тип `X` содержит поля применения, `T` — дополнительные поля обучения. Параметр `K` задаёт имена признаков, `N` — выходной столбец.

```ts
import type { OlsModel } from "@foldy/stats"
```

## TypeScript

```ts
interface OlsModel<I extends string, V extends number, X extends object, T extends object, K extends string, N extends string> extends Regression<I, V, X, T, NamedOls<I, V, X, K, N>, N, OlsSnapshot<I, V>> {
}
```

```ts
id: I
version: V
Current: Context.Service<Current<NamedOls<I, V, X, K, N>>, NamedOls<I, V, X, K, N>>
Fitted: Schema.Codec<NamedOls<I, V, X, K, N>, {
    readonly covariance: "classical" | "HC3";
    readonly report: {
        readonly n: number;
        readonly dropped: number;
    };
    readonly parameters: {
        readonly unit: number;
        readonly residual: number;
        readonly total: number;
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
    readonly format: "foldy/ols/1";
}, never, never>
fit: <E, R>(frame: Frame<X & T, E, R>) => Analysis<NamedOls<I, V, X, K, N>, E, R>
predict: ApplyCurrent<NamedOls<I, V, X, K, N>, X, N>
```

- [`OlsModel.id`](/foldy/ru/docs/reference/stats/OlsModel/#member-id) — Непустой идентификатор модели. Входит в ключ сервиса и сохраняется вместе с параметрами.
- [`OlsModel.version`](/foldy/ru/docs/reference/stats/OlsModel/#member-version) — Положительное целое в безопасном диапазоне. Смените версию при изменении формулы или единиц, если предыдущая модель больше не подходит.
- [`OlsModel.fit`](/foldy/ru/docs/reference/stats/OlsModel/#member-fit) — Каждый запуск читает обучающий фрейм и возвращает отдельную обученную модель. Нужны сервисы источника и `Frame.Executor`. При обучении возможна ошибка `StatsError`. Выбор модели для `Current` остаётся за приложением.
- [`OlsModel.Fitted`](/foldy/ru/docs/reference/stats/OlsModel/#member-Fitted) — Кодек Schema для сохранения и восстановления модели. Первое обращение синхронно подготавливает формулу, при неверных настройках возможно исключение. Для загрузки нужно то же объявление модели.
- [`OlsModel.Current`](/foldy/ru/docs/reference/stats/OlsModel/#member-Current) — Предоставьте модель через `Effect.provideService` или слой. Ключ зависит только от вида модели, `id` и `version`. При смене формулы или единиц задайте другой идентификатор или версию. Совпадение ключей может незаметно подставить чужую модель.
- [`OlsModel.predict`](/foldy/ru/docs/reference/stats/OlsModel/#member-predict) — Получает модель из `Current` и возвращает в Effect ленивый фрейм с прогнозом. Достаточно полей из `requires`. Для расчёта нового столбца вызовите `Frame.collect`. [Пример](/foldy/ru/docs/reference/stats/Stats.fit.md)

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
type OlsSnapshot<I extends string, V extends number> = {
    readonly covariance: "classical" | "HC3";
    readonly report: {
        readonly n: number;
        readonly dropped: number;
    };
    readonly parameters: {
        readonly unit: number;
        readonly residual: number;
        readonly total: number;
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
    readonly format: "foldy/ols/1";
}
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import type { OlsModel, NamedOls } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
class Cost extends Stats.Ols("lab/Cost", {
  version: 1, requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
  predictors: $ => ({ size: $.x }), response: $ => $.y,
}) {}

type X = { readonly x: number }
type Y = { readonly y: number }
const spec: OlsModel<"lab/Cost", 1, X, Y, "size", "prediction"> = Cost
const read = spec.fit(data).pipe(Effect.provide(Frame.local))
const model: NamedOls<"lab/Cost", 1, X, "size", "prediction"> =
  await Effect.runPromise(read)
console.log(JSON.stringify(model.coefficients.size.estimate.toFixed(2)))
```

Результат

```json
"2.00"
```

## Поведение

Вызов `Model.fit(frame)` возвращает Analysis. Каждый запуск читает фрейм через его исполнитель и обучает модель в памяти. Поле `Model.Fitted` — кодек Schema. Обращение к нему синхронно подготавливает формулу и при неверных настройках может выбросить исключение. При обучении ошибки подготовки попадают в Effect.

Вызов `model.predict(data)` у обученной модели даёт ленивый фрейм с новым столбцом. По умолчанию `as` равно `"prediction"`. Вызов `Model.predict(data)` у класса возвращает Effect, который выбирает модель через `Model.Current`. Оба вызова оставляют чтение строк на потом.

## См. также

- [Обучить, сохранить и загрузить модель](/foldy/ru/docs/fit-and-save.md)

[`Stats.Ols`](/foldy/ru/docs/reference/stats/Stats.Ols-model.md) · [`NamedOls`](/foldy/ru/docs/reference/stats/NamedOls.md) · [`ModelDefinition`](/foldy/ru/docs/reference/stats/ModelDefinition.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Fresh`](/foldy/ru/docs/reference/stats/adapter/Fresh.md) · [`Scored`](/foldy/ru/docs/reference/stats/Scored.md) · [`Current`](/foldy/ru/docs/reference/stats/Current.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L71)
