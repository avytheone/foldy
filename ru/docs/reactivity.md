# Реактивные запросы с Effect Atom

**Реактивный запрос** обновляет ответ на экране при изменении входных данных. Атом хранит значение, за которым могут следить другие вычисления. Свяжите фильтр с запросом и предусмотрите обновление после записи данных.

**Реактивный запрос**. На экране счётчик ошибок. Что должно запустить пересчёт?

- Сменился фильтр → Новый параметр. Пользователь выбрал другой сервис. Атом, который читает этот выбор, зависит от него.
- Заявка закрыта → Обновление данных. Фильтр прежний. После успешной записи сообщите об изменении запросам, которые следят за этим ключом.

Смена порога меняет вопрос, а поставка меняет данные. В первом случае пригодится Effect Atom, во втором — ключи Reactivity. Оба механизма доступны через `effect/reactivity` в Effect 4.2.1.

## Меняйте прогноз без переобучения

Измените посещаемость или цену. Модель остаётся прежней, а приложение заново собирает расписание из одной строки. Задайте 35 посетителей и цену 20, затем поднимите цену до 22.

[Открыть интерактивный пример](/foldy/ru/docs/reactivity/#demo-reactivity)

Прогноз меняется с **8,29** до **6,79**. Это связь между величинами в шести вымышленных сменах. По такой модели нельзя установить, как реальные покупатели отреагируют на изменение цены.

В [полном примере](/foldy/ru/docs/examples/stats/what-if.md) слой `Layer.effect` предоставляет [Sales.Current](/foldy/ru/docs/models.md) один раз за время работы представления. Атом читает оба параметра через `get`, вызывает `Sales.predict(next)` и выполняет запрос. Для готовой версии замените обучение слоем, который декодирует `Sales.Fitted`.

## Сделайте параметр зависимостью

Для небольшого примера достаточно фрейма. При открытии списка видны Orbit и Relay. Если снизить порог с трёх до двух, останется только Relay.

После [подготовки](/foldy/ru/docs/start.md) сохраните код в корне проекта и выполните `bun atom.ts`.

```ts
import { Effect } from "effect"
import { Atom, AtomRegistry } from "effect/reactivity"
import { Frame } from "@foldy/frame"

const shelf = Frame.fromRows([{ title: "Orbit", copies: 2 }, { title: "Relay", copies: 1 }])
const below = Atom.make(3)
const app = Atom.runtime(Frame.local)
const low = app.atom(get => {
  const cutoff = get(below)
  return shelf.pipe(Frame.where($ => $.copies.lt(cutoff)), Frame.collect)
})

const demo = Effect.gen(function*() {
  yield* Atom.mount(low)
  const read = Atom.getResult(low, { suspendOnWaiting: true })
  const before = yield* read
  yield* Atom.set(below, 2)
  return { before, after: yield* read }
})
console.log(await Effect.runPromise(demo.pipe(Effect.scoped, Effect.provide(AtomRegistry.layer))))
```

Читайте `get(below)` при построении эффекта, чтобы Atom отследил зависимость. Между отрисовками используйте те же атомы. `Atom.mount` поддерживает запрос активным до закрытия области видимости. `Atom.getResult` сохраняет типизированные ошибки. С параметром `suspendOnWaiting: true` он дожидается нового результата, даже если доступен предыдущий.

В интерфейсе подпишитесь на изменения через реестр. Обработайте начальное состояние, ожидание, ошибку и успех. При изменении параметра Atom прерывает предыдущий эффект, если тот допускает прерывание. Проверяйте флаг ожидания, чтобы не показать данные от прошлого выбора. Когда пользователь закроет представление, отмените подписку. Если сами создали реестр через `AtomRegistry.make()`, освободите и его.

## Обновляйте результат после успешной записи

Для чтения свежих данных при каждом выполнении используйте `Frame.fromEffect`. В [live-stock.ts](/foldy/ru/docs/examples/frame/live-stock.md) вызов `Atom.withReactivity(["shelf"])` связывает запрос с ключом. Запись обёрнута в `Reactivity.mutation(["shelf"])` внутри действия `app.fn`. Успешная запись поставки обновляет список. При ошибке записи пересчёта нет.

Снизьте порог до двух и примите пять экземпляров Relay. Список для заказа опустеет, хотя порог останется прежним. Поднимите порог до семи, и в список снова попадут оба альбома.

[Открыть интерактивный пример](/foldy/ru/docs/reactivity/#demo-live-stock)

Фоновый процесс может читать результаты прямо из очереди. В примере первое чтение вернёт Relay, а после поставки список окажется пустым.

```ts
import { Effect, Queue, Ref } from "effect"
import { Reactivity } from "effect/reactivity"
import { Frame } from "@foldy/frame"

const demo = Effect.gen(function*() {
  const items = yield* Ref.make([{ title: "Relay", copies: 1 }])
  const low = Frame.fromEffect(Ref.get(items)).pipe(
    Frame.where($ => $.copies.lt(3)),
    Frame.collect,
  )
  const updates = yield* Reactivity.query(low, ["shelf"])
  const before = yield* Queue.take(updates)
  yield* Ref.set(items, [{ title: "Relay", copies: 6 }]).pipe(Reactivity.mutation(["shelf"]))
  return { before, after: yield* Queue.take(updates) }
})
console.log(await Effect.runPromise(demo.pipe(
  Effect.scoped, Effect.provide(Reactivity.layer), Effect.provide(Frame.local),
)))
```

Чтению и записи нужен один сервис Reactivity. Если уведомление приходит извне, вызовите `Reactivity.invalidate(["shelf"])`. При каждом обновлении запрос выполняется заново. Сам по себе ключ не следит за файлом или базой данных. Ограничивайте размер больших результатов. Если за одно обновление нужно получить несколько согласованных величин, используйте общий [снимок](/foldy/ru/docs/streams-and-snapshots.md).

[Что обновлять при изменении данных](/foldy/ru/docs/reactive-lifecycle.md) · [Обучить и восстановить модель](/foldy/ru/docs/fit-and-save.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.lt`](/foldy/ru/docs/reference/frame/expr.lt.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.fromEffect`](/foldy/ru/docs/reference/frame/Frame.fromEffect.md)
