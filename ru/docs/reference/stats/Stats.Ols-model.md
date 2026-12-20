# Stats.Ols

`@foldy/stats` · function

Объявляет версионируемый класс линейной регрессии. Поместите числовой отклик в `trainOnly`, чтобы исключить его из будущих строк. Признакам доступны только поля `requires`. По умолчанию ковариация классическая, доступен вариант HC3.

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
class Cost extends Stats.Ols("lab/Cost", {
  version: 1, requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
  predictors: $ => ({ size: $.x }), response: $ => $.y,
}) {}

const read = Effect.gen(function* () {
  const model = yield* Cost.fit(data)
  const Json = Schema.fromJsonString(Cost.Fitted)
  const saved = yield* Schema.encodeEffect(Json)(model)
  const restored = yield* Schema.decodeUnknownEffect(Json)(saved)
  const next = Frame.fromRows([{ x: 5 }])
  const rows = yield* Frame.collect(restored.predict(next))
  return rows.map(row => Number(row.prediction.toFixed(2)))
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))
```

Результат

```json
[10.5]
```

## Поведение

Выберите непустой идентификатор и положительное безопасное целое `version`. Ошибка идентичности синхронно выбрасывает `StatsError`. Отделите декодированные поля, необходимые при применении (`requires`), от дополнительных полей обучения (`trainOnly`). Схемы задают типы и совместимость снимков. Проверяйте внешние данные на входе.

Задайте хотя бы один числовой признак. По умолчанию свободный член включён, доверительный уровень равен 0,95, режим пропусков — `"drop"`. Полных строк должно быть больше, чем коэффициентов. Для подбора нужен полный ранг матрицы признаков. Ограничение входа описано в `SampleOptions`.

Вызов `Model.fit(frame)` возвращает Analysis. Каждый запуск читает фрейм через его исполнитель и обучает модель в памяти. Поле `Model.Fitted` — кодек Schema. Обращение к нему синхронно подготавливает формулу и при неверных настройках может выбросить исключение. При обучении ошибки подготовки попадают в Effect.

Вызов `model.predict(data)` у обученной модели даёт ленивый фрейм с новым столбцом. По умолчанию `as` равно `"prediction"`. Вызов `Model.predict(data)` у класса возвращает Effect, который выбирает модель через `Model.Current`. Оба вызова оставляют чтение строк на потом.

Для JSON используйте `Schema.fromJsonString(Model.Fitted)`. Декодирование проверяет снимок и восстанавливает локальные привязки. Обычная сериализация обученного значения теряет формулу. При изменении единиц, смысла или признаков обновите версию. Разным моделям дайте отдельные ключи сервисов.

## TypeScript

```ts
<const I extends string, const V extends number, const C extends ColumnSchemas, const T extends ColumnSchemas, const K extends string, const N extends string = "prediction">(id: I, options: Predictors<V, C, T, K, N> & { readonly response: Column<Row<C> & Row<T>, number>; readonly covariance?: "classical" | "HC3"; }): OlsModel<I, V, Row<C>, Row<T>, K, N>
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

- `import type { Ols } from "@foldy/stats/adapter"` · `typeof Ols`

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

- [Обучить, сохранить и подключить модель](/foldy/ru/docs/examples/stats/sales.md)
- [Подготовиться к 30 посетителям](/foldy/ru/docs/examples/stats/forecast.md)
- [Проверить два коэффициента вместе](/foldy/ru/docs/examples/stats/traffic.md)

[`OlsModel`](/foldy/ru/docs/reference/stats/OlsModel.md) · [`NamedOls`](/foldy/ru/docs/reference/stats/NamedOls.md) · [`Stats.ols`](/foldy/ru/docs/reference/stats/Stats.ols.md) · [`Stats.fit`](/foldy/ru/docs/reference/stats/Stats.fit.md) · [`ModelDefinition`](/foldy/ru/docs/reference/stats/ModelDefinition.md) · [`ColumnSchemas`](/foldy/ru/docs/reference/frame/adapter/ColumnSchemas.md) · [`WithFields`](/foldy/ru/docs/reference/stats/WithFields.md) · [`ModelOptions`](/foldy/ru/docs/reference/stats/adapter/ModelOptions.md) · [`RequiredColumns`](/foldy/ru/docs/reference/frame/adapter/RequiredColumns.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L75)
