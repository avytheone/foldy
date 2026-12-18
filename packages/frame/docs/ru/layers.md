# Сервисы и слои

**Сервис** описывает, что нужно программе, например способ читать заявки. **Слой** предоставляет реализацию и может отвечать за время её жизни. При запуске можно подключить реальный клиент или локальную замену для тестов.

<!-- idea:services -->

Касса отключена. Можно ли построить отчёт, проверить план и прогнать его на вчерашних чеках? Да, если программа обращается к кассе только при чтении.

## Опишите нужный сервис

Эта касса возвращает сырые данные. Схема строки превратит строку `"2"` в число. Отчёт работает с уже разобранной записью.

После [подготовки](start.md) сохраните код в корне проекта и выполните `bun till.ts`.

```ts
import { Context, Effect, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"

class Till extends Context.Service<Till, {
  readonly read: Effect.Effect<unknown>
}>()("side-b/Till") {}

const Sale = Schema.Struct({ title: Schema.String, units: Schema.fromJsonString(Schema.Finite) })
const sales = Frame.fromEffect(Till.use(till => till.read), { schema: Sale })

const paid = <E, R>(input: Frame<typeof Sale.Type, E, R>) =>
  input.pipe(Frame.where($ => $.units.gt(0)))

const fixtures = Layer.succeed(Till, {
  read: Effect.succeed([{ title: "Orbit", units: "2" }]),
})

const program = Frame.collect(paid(sales))
const services = Layer.merge(Frame.local, fixtures)
console.log(await Effect.runPromise(program.pipe(Effect.provide(services))))
```

`Till` — это ключ и контракт, `fixtures` — слой с его реализацией. `Frame.local` предоставляет другой сервис, `Frame.Executor`. Обе реализации можно менять независимо от `paid`. [Запустите работающую и отключённую кассы](../../examples/layers.ts), чтобы увидеть обработку типизированной ошибки `TillOffline` через `Effect.catchTag`.

## Отключите кассу

Выберите `check` или `collect` и отключите кассу. Запрос останется прежним. Посмотрите, какие сервисы использует операция и что она возвращает.

<!-- interactive -->

Для проверки достаточно `Frame.local`. Для получения строк нужна ещё и реализация `Till`. В примере оба слоя кассы предоставляют этот сервис. У отключённой кассы чтение завершается ошибкой. Если же совсем убрать слой, TypeScript укажет на недостающую зависимость.

## Прочитайте типы

В `Frame<Row, E, R>` параметр `Row` описывает декодированную запись, `E` — возможные ошибки источника и декодера, `R` — нужные им сервисы. Параметры функции `paid` сохраняют оба канала. Соединение объединяет их с обеих сторон.

Получить эти типы из плана можно через `Frame.Row<typeof sales>`, `Frame.Error<typeof sales>` и `Frame.Services<typeof sales>`. Для переиспользуемого преобразования строки A в строку B есть `Frame.Transform<A, B>`.

| Операция | Что требуется при запуске |
| --- | --- |
| `Frame.explain` | Ничего. Результат — обычное значение. |
| `Frame.check` | Только `Frame.Executor`. |
| `collect`, `preview`, `stream`, `write` | `Frame.Executor` и `R` плана. К ошибкам добавляется `Frame.Failure`. |
| `Frame.run` | Дополнительно сервисы приёмника. Его тип результата и ошибки сохраняются. |
| `Frame.materialize` | Дополнительно `Scope`. `withMaterialized` открывает собственную область. |

## Соберите слои при запуске

- `Layer.succeed` предоставляет готовое значение. `Layer.effect` создаёт его с доступом к зависимостям. Для долгоживущего клиента свяжите получение ресурса с освобождением через `Effect.acquireRelease` внутри слоя.
- `Layer.merge` объединяет независимые сервисы. `Layer.provide` передаёт зависимость слою. `Layer.provideMerge` дополнительно оставляет эту зависимость доступной вызывающей программе.
- У двух исполнителей один ключ сервиса. Для [сравнения](../../examples/executors.ts) подключите `Effect.provide` к каждой ветви отдельно. Вызывайте `Effect.runPromise` на границе приложения.

## Выберите файловый слой

Для локальных запросов объедините `Frame.local` с подходящим слоем из `@foldy/io/node`. Время жизни файлового дескриптора ограничивайте отдельной подпиской.

| Операция | Какой слой добавить |
| --- | --- |
| `Source.csv(path, …)` или `Source.jsonl(path, …)` | `NodeFiles.layerFileSystem` |
| `Destination.csv(path, …)` или `Destination.jsonl(path, …)` | `NodeFiles.layerWriter` |
| Чтение и запись по пути | `NodeFiles.layer` |
| Поток и приёмник байтов приложения | Только зависимости потока, приёмника и схемы |

[Руководство Effect по слоям](https://effect.website/docs/v4/requirements-management/layers) описывает композицию. [Мемоизация слоёв](https://effect.website/docs/v4/requirements-management/layer-memoization) объясняет, почему два потребителя могут использовать один клиент. Для общих данных нужен [снимок](streams-and-snapshots.md).

В [реактивных запросах](reactivity.md) можно переиспользовать слой исполнителя и обученную модель при смене параметров.

[Проследить типы ошибок и сервисов](effect-and-errors.md) · [Собрать реактивный отчёт](reactivity.md)
