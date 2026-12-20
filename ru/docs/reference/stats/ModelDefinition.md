# ModelDefinition

`@foldy/stats` · type

Статический контракт версионируемой модели. Параметры `I` и `V` задают идентичность, `A` — обучающие строки, `M` — готовую модель, `S` — закодированный снимок. Наследуйте полученный класс и используйте его статические члены.

```ts
import type { ModelDefinition } from "@foldy/stats"
```

## TypeScript

```ts
interface ModelDefinition<I extends string, V extends number, A extends object, M, S> extends Prepared<A, M, S> {
    new (): object;
    readonly id: I;
    readonly version: V;
    readonly Current: Context.Service<Current<M>, M>;
}
```

```ts
Fitted: Schema.Codec<M, S, never, never>
fit: <E, R>(frame: Frame<A, E, R>) => Analysis<M, E, R>
```

- [`ModelDefinition.id`](/foldy/ru/docs/reference/stats/ModelDefinition/#member-id) — Непустой идентификатор модели. Входит в ключ сервиса и сохраняется вместе с параметрами.
- [`ModelDefinition.version`](/foldy/ru/docs/reference/stats/ModelDefinition/#member-version) — Положительное целое в безопасном диапазоне. Смените версию при изменении формулы или единиц, если предыдущая модель больше не подходит.
- [`ModelDefinition.fit`](/foldy/ru/docs/reference/stats/ModelDefinition/#member-fit) — Каждый запуск читает обучающий фрейм и возвращает отдельную обученную модель. Нужны сервисы источника и `Frame.Executor`. При обучении возможна ошибка `StatsError`. Выбор модели для `Current` остаётся за приложением.
- [`ModelDefinition.Fitted`](/foldy/ru/docs/reference/stats/ModelDefinition/#member-Fitted) — Кодек Schema для сохранения и восстановления модели. Первое обращение синхронно подготавливает формулу, при неверных настройках возможно исключение. Для загрузки нужно то же объявление модели.
- [`ModelDefinition.Current`](/foldy/ru/docs/reference/stats/ModelDefinition/#member-Current) — Предоставьте модель через `Effect.provideService` или слой. Ключ зависит только от вида модели, `id` и `version`. При смене формулы или единиц задайте другой идентификатор или версию. Совпадение ключей может незаметно подставить чужую модель. [Пример](/foldy/ru/docs/reference/stats/Current.md)

### Типы из сигнатуры

```ts
interface Prepared<A extends object, M, S> extends Definition<A, M> {
    readonly Fitted: Schema.Codec<M, S>;
}
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import type { ModelDefinition } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
class Cost extends Stats.Ols("lab/Cost", {
  version: 1, requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
  predictors: $ => ({ size: $.x }), response: $ => $.y,
}) {}

function save<I extends string, V extends number, A extends object, M, S>(
  declaration: ModelDefinition<I, V, A, M, S>, model: M,
) {
  return Schema.encodeEffect(declaration.Fitted)(model)
}

const read = Effect.gen(function* () {
  const model = yield* Cost.fit(data)
  const saved = yield* save(Cost, model)
  return [saved.id, saved.version]
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))
```

Результат

```json
["lab/Cost",1]
```

## Поведение

Вызов `Model.fit(frame)` возвращает Analysis. Каждый запуск читает фрейм через его исполнитель и обучает модель в памяти. Поле `Model.Fitted` — кодек Schema. Обращение к нему синхронно подготавливает формулу и при неверных настройках может выбросить исключение. При обучении ошибки подготовки попадают в Effect.

Для JSON используйте `Schema.fromJsonString(Model.Fitted)`. Декодирование проверяет снимок и восстанавливает локальные привязки. Обычная сериализация обученного значения теряет формулу. При изменении единиц, смысла или признаков обновите версию. Разным моделям дайте отдельные ключи сервисов.

## См. также

- [Обучить, сохранить и загрузить модель](/foldy/ru/docs/fit-and-save.md)

[`Stats.fit`](/foldy/ru/docs/reference/stats/Stats.fit.md) · [`Current`](/foldy/ru/docs/reference/stats/Current.md) · [`Definition`](/foldy/ru/docs/reference/stats/adapter/Definition.md) · [`Stats.Ols`](/foldy/ru/docs/reference/stats/Stats.Ols-model.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/declaration.ts#L23)
