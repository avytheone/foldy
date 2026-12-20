# Stats.Pca

`@foldy/stats` · function

Объявляет повторно используемую модель главных компонент. Поместите идентификаторы для порядка обучения в `trainOnly`, а числовые измерения в `requires`.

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
class Size extends Stats.Pca("lab/Size", {
  version: 1, requires: { x: Schema.Number, y: Schema.Number },
  trainOnly: { id: Schema.Number }, columns: $ => ({ x: $.x, y: $.y }),
  rowOrder: ["id"], axes: ["size"],
}) {}

const read = Effect.gen(function* () {
  const ordered = Frame.fromRows([
    { id: 1, x: 1, y: 3 }, { id: 2, x: 2, y: 4 },
    { id: 3, x: 3, y: 6 }, { id: 4, x: 4, y: 9 },
  ])
  const model = yield* Size.fit(ordered)
  const rows = yield* Frame.collect(model.project(data))
  return rows.map(row => Number(row.size.toFixed(2)))
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))
```

Результат

```json
[-1.49,-0.67,0.41,1.76]
```

## Поведение

Выберите непустой идентификатор и положительное безопасное целое `version`. Ошибка идентичности синхронно выбрасывает `StatsError`. Отделите декодированные поля, необходимые при применении (`requires`), от дополнительных полей обучения (`trainOnly`). Схемы задают типы и совместимость снимков. Проверяйте внешние данные на входе.

Непустой кортеж ключей `rowOrder` должен однозначно задавать каждую строку обучения. Повторы, пропуски ключей, неконечные или пропущенные признаки дают `InvalidObservation`. Автоматического исключения строк нет. Нужно хотя бы две строки и больше, чем `scale.ddof`. Постоянный признак даёт `ConstantSample`.

Укажите разные непустые имена `axes` в порядке убывания собственного значения. Осей должно быть не больше, чем признаков. Стандартизация по умолчанию использует `ddof: 1`. Знак оси выбирается так, чтобы первая нагрузка с модулем выше допуска была положительной. Допуск лежит в [0, 1), по умолчанию 1e-8.

Вызов `Model.fit(frame)` возвращает Analysis. Каждый запуск читает фрейм через его исполнитель и обучает модель в памяти. Поле `Model.Fitted` — кодек Schema. Обращение к нему синхронно подготавливает формулу и при неверных настройках может выбросить исключение. При обучении ошибки подготовки попадают в Effect.

Вызовите `model.project(data)` у готовой модели для ленивого фрейма со всеми объявленными осями или предоставьте `Model.Current` и выполните `yield* Model.project(data)` у класса. Новым строкам нужны только признаки. Для подмножества осей или новой привязки признаков используйте `Stats.project`.

Для JSON используйте `Schema.fromJsonString(Model.Fitted)`. Декодирование проверяет снимок и восстанавливает локальные привязки. Обычная сериализация обученного значения теряет формулу. При изменении единиц, смысла или признаков обновите версию. Разным моделям дайте отдельные ключи сервисов.

## TypeScript

```ts
<const I extends string, const V extends number, const C extends ColumnSchemas, const T extends ColumnSchemas, const P extends string, const K extends string>(id: I, options: Inputs<V, C, T> & Omit<PcaInput<Row<C> & Row<T>, P, K>, "columns"> & { readonly columns: PcaInput<Row<C>, P, K>["columns"]; }): PcaModel<I, V, Row<C>, Row<T>, P, K>
```

### Типы из сигнатуры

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

- `import type { Pca } from "@foldy/stats/adapter"` · `typeof Pca`

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

- [Сопоставить прослушивания и покупки](/foldy/ru/docs/examples/stats/release-profile.md)

[`PcaModel`](/foldy/ru/docs/reference/stats/PcaModel.md) · [`NamedPca`](/foldy/ru/docs/reference/stats/NamedPca.md) · [`Stats.pca`](/foldy/ru/docs/reference/stats/Stats.pca.md) · [`Stats.project`](/foldy/ru/docs/reference/stats/Stats.project.md) · [`ColumnSchemas`](/foldy/ru/docs/reference/frame/adapter/ColumnSchemas.md) · [`PcaInput`](/foldy/ru/docs/reference/stats/adapter/PcaInput.md) · [`RequiredColumns`](/foldy/ru/docs/reference/frame/adapter/RequiredColumns.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L158)
