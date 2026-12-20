# PcaModel

`@foldy/stats` · type

Статическая сторона класса PCA. Параметр `P` задаёт имена признаков, `K` — осей. Метод `project` получает модель через Effect и оставляет выполнение фрейма на потом.

```ts
import type { PcaModel } from "@foldy/stats"
```

## TypeScript

```ts
interface PcaModel<I extends string, V extends number, X extends object, T extends object, P extends string, K extends string> extends ModelDefinition<I, V, X & T, NamedPca<I, V, X, P, K>, PcaSnapshot<I, V>> {
    readonly project: ApplyCurrent<NamedPca<I, V, X, P, K>, X, K>;
}
```

```ts
id: I
version: V
Current: Context.Service<Current<NamedPca<I, V, X, P, K>>, NamedPca<I, V, X, P, K>>
Fitted: Schema.Codec<NamedPca<I, V, X, P, K>, {
    readonly format: "foldy/pca/1";
    readonly id: I;
    readonly version: V;
    readonly bindings: string;
    readonly ddof: number;
    readonly tolerance: number;
    readonly features: readonly {
        readonly name: string;
        readonly unit: number;
        readonly origin: number;
        readonly offset: number;
        readonly deviation: number;
    }[];
    readonly spectrum: readonly number[];
    readonly axes: readonly {
        readonly name: string;
        readonly loadings: readonly number[];
    }[];
}, never, never>
fit: <E, R>(frame: Frame<X & T, E, R>) => Analysis<NamedPca<I, V, X, P, K>, E, R>
```

- [`PcaModel.id`](/foldy/ru/docs/reference/stats/PcaModel/#member-id) — Непустой идентификатор модели. Входит в ключ сервиса и сохраняется вместе с параметрами.
- [`PcaModel.version`](/foldy/ru/docs/reference/stats/PcaModel/#member-version) — Положительное целое в безопасном диапазоне. Смените версию при изменении формулы или единиц, если предыдущая модель больше не подходит.
- [`PcaModel.fit`](/foldy/ru/docs/reference/stats/PcaModel/#member-fit) — Каждый запуск читает обучающий фрейм и возвращает отдельную обученную модель. Нужны сервисы источника и `Frame.Executor`. При обучении возможна ошибка `StatsError`. Выбор модели для `Current` остаётся за приложением.
- [`PcaModel.Fitted`](/foldy/ru/docs/reference/stats/PcaModel/#member-Fitted) — Кодек Schema для сохранения и восстановления модели. Первое обращение синхронно подготавливает формулу, при неверных настройках возможно исключение. Для загрузки нужно то же объявление модели.
- [`PcaModel.Current`](/foldy/ru/docs/reference/stats/PcaModel/#member-Current) — Предоставьте модель через `Effect.provideService` или слой. Ключ зависит только от вида модели, `id` и `version`. При смене формулы или единиц задайте другой идентификатор или версию. Совпадение ключей может незаметно подставить чужую модель.
- [`PcaModel.project`](/foldy/ru/docs/reference/stats/PcaModel/#member-project) — Берёт модель из `Current` и добавляет в ленивый фрейм столбцы с координатами компонент. Ключи порядка, нужные только для обучения, можно опустить.

### Типы из сигнатуры

```ts
type PcaSnapshot<I extends string, V extends number> = {
    readonly format: "foldy/pca/1";
    readonly id: I;
    readonly version: V;
    readonly bindings: string;
    readonly ddof: number;
    readonly tolerance: number;
    readonly features: readonly {
        readonly name: string;
        readonly unit: number;
        readonly origin: number;
        readonly offset: number;
        readonly deviation: number;
    }[];
    readonly spectrum: readonly number[];
    readonly axes: readonly {
        readonly name: string;
        readonly loadings: readonly number[];
    }[];
}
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

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type PcaModel, type NamedPca } from "@foldy/stats"

type X = { readonly x: number, readonly y: number }
type Order = { readonly id: number }
const size: PcaModel<"lab/Size", 1, X, Order, "x" | "y", "pc1"> =
  Stats.Pca("lab/Size", {
    version: 1, requires: { x: Schema.Number, y: Schema.Number },
    trainOnly: { id: Schema.Number }, rowOrder: ["id"], axes: ["pc1"],
    columns: $ => ({ x: $.x, y: $.y }),
  })
const rows = Frame.fromRows([
  { id: 1, x: 1, y: 3 }, { id: 2, x: 2, y: 5 }, { id: 3, x: 3, y: 7 },
])
const read = size.fit(rows).pipe(Effect.provide(Frame.local))
const model: NamedPca<"lab/Size", 1, X, "x" | "y", "pc1"> =
  await Effect.runPromise(read)
const next = Frame.fromRows([{ x: 2, y: 5 }])
const current = await Effect.runPromise(size.project(next).pipe(
  Effect.provideService(size.Current, model),
))
const [a, b] = await Effect.runPromise(Effect.all([
  Frame.collect(model.project(next)), Frame.collect(current),
]).pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify([model.axes.pc1.eigenvalue.toFixed(2), a[0]!.pc1, b[0]!.pc1]))
```

Результат

```json
["2.00",0,0]
```

## Поведение

Вызов `Model.fit(frame)` возвращает Analysis. Каждый запуск читает фрейм через его исполнитель и обучает модель в памяти. Поле `Model.Fitted` — кодек Schema. Обращение к нему синхронно подготавливает формулу и при неверных настройках может выбросить исключение. При обучении ошибки подготовки попадают в Effect.

Вызовите `model.project(data)` у готовой модели для ленивого фрейма со всеми объявленными осями или предоставьте `Model.Current` и выполните `yield* Model.project(data)` у класса. Новым строкам нужны только признаки. Для подмножества осей или новой привязки признаков используйте `Stats.project`.

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

[`Stats.Pca`](/foldy/ru/docs/reference/stats/Stats.Pca-model.md) · [`NamedPca`](/foldy/ru/docs/reference/stats/NamedPca.md) · [`ModelDefinition`](/foldy/ru/docs/reference/stats/ModelDefinition.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Fresh`](/foldy/ru/docs/reference/stats/adapter/Fresh.md) · [`Scored`](/foldy/ru/docs/reference/stats/Scored.md) · [`Current`](/foldy/ru/docs/reference/stats/Current.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L151)
