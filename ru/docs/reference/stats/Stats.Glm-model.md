# Stats.Glm

`@foldy/stats` · function

Объявляет логистическую регрессию (`"binomial"` для логических значений или 0/1) либо пуассоновскую (`"poisson"` для счётчиков). Положительная экспозиция Пуассона входит в `requires`, она нужна и для прогнозирования.

```ts
import { Stats } from "@foldy/stats"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
class Visits extends Stats.Glm("lab/Visits", {
  version: 1, requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
  family: "poisson", predictors: $ => ({ size: $.x }), response: $ => $.y,
  as: "visits",
}) {}

const read = Effect.gen(function* () {
  const model = yield* Visits.fit(data)
  const next = Frame.fromRows([{ x: 2 }, { x: 3 }])
  const rows = yield* Frame.collect(next.pipe(model.predict))
  return rows.map(row => Number(row.visits.toFixed(2)))
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))
```

Результат

```json
[4.17,6.09]
```

## Поведение

Выберите непустой идентификатор и положительное безопасное целое `version`. Ошибка идентичности синхронно выбрасывает `StatsError`. Отделите декодированные поля, необходимые при применении (`requires`), от дополнительных полей обучения (`trainOnly`). Схемы задают типы и совместимость снимков. Проверяйте внешние данные на входе.

Задайте хотя бы один числовой признак. По умолчанию свободный член включён, доверительный уровень равен 0,95, режим пропусков — `"drop"`. Полных строк должно быть больше, чем коэффициентов. Для подбора нужен полный ранг матрицы признаков. Ограничение входа описано в `SampleOptions`.

По умолчанию решатель выполняет до 100 итераций с допуском 1e-10. Условия сходимости и ограничения входа см. в `Stats.glm`.

Вызов `Model.fit(frame)` возвращает Analysis. Каждый запуск читает фрейм через его исполнитель и обучает модель в памяти. Поле `Model.Fitted` — кодек Schema. Обращение к нему синхронно подготавливает формулу и при неверных настройках может выбросить исключение. При обучении ошибки подготовки попадают в Effect.

Вызов `model.predict(data)` у обученной модели даёт ленивый фрейм с новым столбцом. По умолчанию `as` равно `"prediction"`. Вызов `Model.predict(data)` у класса возвращает Effect, который выбирает модель через `Model.Current`. Оба вызова оставляют чтение строк на потом.

Для JSON используйте `Schema.fromJsonString(Model.Fitted)`. Декодирование проверяет снимок и восстанавливает локальные привязки. Обычная сериализация обученного значения теряет формулу. При изменении единиц, смысла или признаков обновите версию. Разным моделям дайте отдельные ключи сервисов.

## TypeScript

```ts
<const I extends string, const V extends number, const C extends ColumnSchemas, const T extends ColumnSchemas, const K extends string, const F extends GlmFamily, const N extends string = "prediction">(id: I, options: Predictors<V, C, T, K, N> & { readonly family: F; readonly maxIterations?: number; readonly tolerance?: number; } & ({ readonly family: "binomial"; readonly response: Column<Row<C> & Row<T>, number | boolean>; readonly exposure?: never; } | { readonly family: "poisson"; readonly response: Column<Row<C> & Row<T>, number>; readonly exposure?: Column<Row<C>, number>; })): GlmModel<I, V, Row<C>, Row<T>, K, N, F>
```

### Типы из сигнатуры

```ts
type Predictors<V extends number, C extends ColumnSchemas, T extends ColumnSchemas, K extends string, N extends string> = Inputs<V, C, T> & WithFields<ModelOptions<Row<C>, K>> & {
    readonly as?: N;
};
```

```ts
type Inputs<V extends number, C extends ColumnSchemas, T extends ColumnSchemas> = {
    readonly version: V;
    readonly requires: C;
    readonly trainOnly: T & {
        readonly [P in keyof C]?: never;
    };
};
```

### Другие пути импорта

- `import type { Glm } from "@foldy/stats/adapter"` · `typeof Glm`

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

- [Пригласить посетителя послушать пластинку](/foldy/ru/docs/examples/stats/invitations.md)
- [Пересмотреть объём заказа](/foldy/ru/docs/examples/stats/count-forecast.md)
- [Сравнить продажи за одно и то же время](/foldy/ru/docs/examples/stats/booth-hours.md)

[`GlmModel`](/foldy/ru/docs/reference/stats/GlmModel.md) · [`NamedGlm`](/foldy/ru/docs/reference/stats/NamedGlm.md) · [`Stats.glm`](/foldy/ru/docs/reference/stats/Stats.glm.md) · [`GlmFamily`](/foldy/ru/docs/reference/stats/GlmFamily.md) · [`Stats.fit`](/foldy/ru/docs/reference/stats/Stats.fit.md) · [`ColumnSchemas`](/foldy/ru/docs/reference/frame/adapter/ColumnSchemas.md) · [`WithFields`](/foldy/ru/docs/reference/stats/WithFields.md) · [`ModelOptions`](/foldy/ru/docs/reference/stats/adapter/ModelOptions.md) · [`RequiredColumns`](/foldy/ru/docs/reference/frame/adapter/RequiredColumns.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L112)
