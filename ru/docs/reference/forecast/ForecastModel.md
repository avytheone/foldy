# ForecastModel

`@foldy/forecast` · type

Статическая сторона класса прогноза. Обучающему фрейму соответствуют `fit` и `backtest`, сохранению — `Fitted`, передаче модели приложению — `Current`.

```ts
import type { ForecastModel } from "@foldy/forecast"
```

## TypeScript

```ts
interface ForecastModel<I extends string, V extends number, A extends object, K extends Method> extends ModelDefinition<I, V, A, FittedForecast<I, V, K>, ForecastSnapshot<I, V>>, Testable<A> {
    readonly predict: (options: PredictOptions) => Effect.Effect<Frame<Prediction>, StatsError, Current<FittedForecast<I, V, K>>>;
    readonly total: (options: PredictOptions) => Effect.Effect<ForecastTotal, StatsError, Current<FittedForecast<I, V, K>>>;
}
```

```ts
id: I
version: V
Current: Context.Service<Current<FittedForecast<I, V, K>>, FittedForecast<I, V, K>>
Fitted: Schema.Codec<FittedForecast<I, V, K>, {
    readonly format: "foldy/forecast/1";
    readonly id: I;
    readonly version: V;
    readonly step: number;
    readonly bindings: string;
    readonly n: number;
    readonly lastTime: number;
    readonly parameters: Parameters;
    readonly residualStdError: number | null;
}, never, never>
fit: <E, R>(frame: Frame<A, E, R>) => Analysis<FittedForecast<I, V, K>, E, R>
backtest: <E, R>(frame: Frame<A, E, R>, options: BacktestOptions) => Analysis<Backtest, E, R>
```

- [`ForecastModel.id`](/foldy/ru/docs/reference/forecast/ForecastModel/#member-id) — Непустой идентификатор модели. Входит в ключ сервиса и сохраняется вместе с параметрами.
- [`ForecastModel.version`](/foldy/ru/docs/reference/forecast/ForecastModel/#member-version) — Положительное целое в безопасном диапазоне. Смените версию при изменении формулы или единиц, если предыдущая модель больше не подходит.
- [`ForecastModel.fit`](/foldy/ru/docs/reference/forecast/ForecastModel/#member-fit) — Каждый запуск читает обучающий фрейм и возвращает отдельную обученную модель. Нужны сервисы источника и `Frame.Executor`. При обучении возможна ошибка `StatsError`. Выбор модели для `Current` остаётся за приложением.
- [`ForecastModel.Current`](/foldy/ru/docs/reference/forecast/ForecastModel/#member-Current) — Предоставьте модель через `Effect.provideService` или слой. Ключ зависит только от вида модели, `id` и `version`. При смене формулы или единиц задайте другой идентификатор или версию. Совпадение ключей может незаметно подставить чужую модель.
- [`ForecastModel.Fitted`](/foldy/ru/docs/reference/forecast/ForecastModel/#member-Fitted) — Кодек Schema для сохранения и восстановления модели. Первое обращение синхронно подготавливает формулу, при неверных настройках возможно исключение. Для загрузки нужно то же объявление модели. [Пример](/foldy/ru/docs/reference/forecast/Forecast.fit.md)
- [`ForecastModel.predict`](/foldy/ru/docs/reference/forecast/ForecastModel/#member-predict) — Получает модель из `Current`. Effect возвращает локальный фрейм с одной строкой на шаг прогноза. Прочитайте его через `Frame.collect` с `Frame.local`.
- [`ForecastModel.total`](/foldy/ru/docs/reference/forecast/ForecastModel/#member-total) — Получает модель из `Current` и оценивает сумму за заданный горизонт. Effect возвращает `ForecastTotal` сразу, без сбора строк.
- [`ForecastModel.backtest`](/foldy/ru/docs/reference/forecast/ForecastModel/#member-backtest) — На каждой границе заново обучает модель по истории до строки с ключом `origin` включительно. Параметры `initial`, `horizon` и `stride` измеряются в наблюдениях. Если решение зависит от суммы, проверьте `Backtest.totalMetrics`. [Пример](/foldy/ru/docs/reference/forecast/CheckedPrediction.md)

### Типы из сигнатуры

```ts
interface Testable<A extends object> {
    readonly backtest: <E, R>(frame: Frame<A, E, R>, options: BacktestOptions) => Analysis<Backtest, E, R>;
}
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type ForecastConstructor, type ForecastModel } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)

const build: ForecastConstructor<"mean"> = Forecast.Mean
type Row = Frame.Row<typeof data>
const demand: ForecastModel<"lab/Level", 1, Row, "mean"> =
  build("lab/Level", { ...daily, version: 1 })

const read = demand.fit(data).pipe(Effect.provide(Frame.local))
const model = await Effect.runPromise(read)
const forecast = Effect.gen(function* () {
  const next = yield* demand.predict({ horizon: 2 })
  const total = yield* demand.total({ horizon: 2 })
  const rows = yield* Frame.collect(next)
  return [model.parameters.level, rows.map(row => row.prediction), total.prediction]
}).pipe(Effect.provideService(demand.Current, model), Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(forecast)))
```

Результат

```json
[4,[4,4],8]
```

## Поведение

Задайте непустой идентификатор и положительное безопасное целое `version`. При неверной идентичности `StatsError` выбрасывается при объявлении. Ошибка настроек может проявиться как исключение при первом чтении `Fitted` или как ошибка Effect при `fit` и `backtest`.

При обучении исполнитель фрейма читает проекцию, выбранная история хранится в памяти. Без `maxRows` верхней границы нет, превышение лимита даёт `Frame.OutputLimitExceeded`. Пустая или короткая история даёт `InsufficientData`. Ошибки и требования источника сохраняются.

Выполните `yield* model.predict({ horizon })` для локального фрейма, затем прочитайте его через `Frame.collect` и `Frame.local`. Вызов `yield* model.total({ horizon })` даёт сумму с собственным интервалом. Статическим методам класса также нужен сервис `Current` этого класса.

## См. также

- [Справочник Forecast](/foldy/ru/docs/forecast-api.md)

[`ModelDefinition`](/foldy/ru/docs/reference/stats/ModelDefinition.md) · [`FittedForecast`](/foldy/ru/docs/reference/forecast/FittedForecast.md) · [`ForecastSnapshot`](/foldy/ru/docs/reference/forecast/ForecastSnapshot.md) · [`Forecast.backtest`](/foldy/ru/docs/reference/forecast/Forecast.backtest.md) · [`Parameters`](/foldy/ru/docs/reference/forecast/Parameters.md) · [`Method`](/foldy/ru/docs/reference/forecast/Method.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`BacktestOptions`](/foldy/ru/docs/reference/forecast/BacktestOptions.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`Backtest`](/foldy/ru/docs/reference/forecast/Backtest.md) · [`PredictOptions`](/foldy/ru/docs/reference/forecast/PredictOptions.md) · [`Prediction`](/foldy/ru/docs/reference/forecast/Prediction.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Current`](/foldy/ru/docs/reference/stats/Current.md) · [`ForecastTotal`](/foldy/ru/docs/reference/forecast/ForecastTotal.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/models.ts#L23)
