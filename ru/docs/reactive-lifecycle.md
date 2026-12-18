# Когда обновляется отчёт?

Табло показывает задержку в три минуты. Диспетчер меняет её на восемь. Откуда табло узнает, что пора перечитать данные? Фрейм описывает чтение. Приложение определяет, какие события вызовут новое чтение и сколько проживёт подписка.

## Изменение данных и уведомление читателей

```ts
import { Effect, Queue, Ref } from "effect"
import { Reactivity } from "effect/reactivity"
import { Frame } from "@foldy/frame"

const app = Effect.gen(function* () {
  const delay = yield* Ref.make(3)
  let reads = 0
  const source = Frame.fromEffect(Ref.get(delay).pipe(
    Effect.map(minutes => [{ minutes, read: ++reads }]),
  ))
  const updates = yield* Reactivity.query(Frame.collect(source), ["arrivals"])
  const first = yield* Queue.take(updates)
  yield* Ref.set(delay, 8)
  const afterEdit = reads
  yield* Reactivity.invalidate(["arrivals"])
  const next = yield* Queue.take(updates)
  return { first, afterEdit, next }
})
const program = app.pipe(
  Effect.scoped,
  Effect.provide(Reactivity.layer),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(program)))
```

```json
{"first":[{"minutes":3,"read":1}],"afterEdit":1,"next":[{"minutes":8,"read":2}]}
```

Сразу после записи счётчик чтений по-прежнему равен единице. Значение `Ref` изменилось, но запрос не подписан на эту переменную. Когда мы помечаем данные по ключу как устаревшие, начинается второе чтение. Подписка и уведомление используют один экземпляр `Reactivity`. При закрытии области видимости подписка завершается.

Ключ обозначает зависимость, которую вы выбрали. Отчёт по расписанию и текущим задержкам нужно обновлять при изменении любого из двух источников. Разные ключи позволяют избежать лишних запросов. При записи из приложения `Reactivity.mutation` отправит уведомление после успеха. Для внешней ленты дождитесь, пока читателю станет доступна новая версия.

## Три срока жизни

| Значение | Как долго нужно | Когда заменить |
| --- | --- | --- |
| План запроса | Пока сохраняются параметры | При смене маршрута или фильтра строим новый план |
| Результат чтения | До следующего обновления | При изменении параметра или уведомлении от источника |
| Модель, предоставленная через `Current` | Пока работает сервис с этой моделью | При развёртывании приложения или явной смене версии |

Для интерактивного порога прочитайте значение из атома через [`get(below)`](/foldy/ru/docs/reactivity/#сделайте-параметр-зависимостью). Смена параметра может прервать предыдущий запрос. Во время ожидания интерфейс может показывать старый результат. Подпишите, к каким параметрам он относится.

## Согласованность внутри обновления

Считайте детали и итоги по [одному снимку](/foldy/ru/docs/streams-and-snapshots.md) в пределах обновления. Если оставить снимок до следующего раза, на табло останутся старые данные. Снимок одного источника также не гарантирует транзакцию между независимыми сервисами. При необходимости передавайте номер версии или открывайте транзакцию на стороне приложения.

В руководстве [по реактивному отчёту](/foldy/ru/docs/reactivity.md) можно поменять параметр, записать новые данные и получить другой прогноз без повторного обучения [модели](/foldy/ru/docs/statistical-models.md).

## API в коде

[`Frame.fromEffect`](/foldy/ru/docs/reference/frame/Frame.fromEffect.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
