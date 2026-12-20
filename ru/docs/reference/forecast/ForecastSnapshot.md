# ForecastSnapshot

`@foldy/forecast` · type

Закодированное состояние `foldy/forecast/1` для конкретных идентификатора и версии. Кодек `Fitted` класса проверяет шаг, привязки, совместимость метода, размерности массивов и числовые ограничения. При неверном формате возможна `SchemaError`.

```ts
import type { ForecastSnapshot } from "@foldy/forecast"
```

## TypeScript

```ts
type ForecastSnapshot<I extends string, V extends number> = {
    readonly format: "foldy/forecast/1";
    readonly id: I;
    readonly version: V;
    readonly step: number;
    readonly bindings: string;
    readonly n: number;
    readonly lastTime: number;
    readonly parameters: Parameters;
    readonly residualStdError: number | null;
}
```

- [`ForecastSnapshot.format`](/foldy/ru/docs/reference/forecast/ForecastSnapshot/#member-format) — Формат хранения `foldy/forecast/1`. У него своя версия, независимая от версии модели.
- [`ForecastSnapshot.id`](/foldy/ru/docs/reference/forecast/ForecastSnapshot/#member-id) — Непустой идентификатор модели. Входит в ключ сервиса и сохраняется вместе с параметрами.
- [`ForecastSnapshot.version`](/foldy/ru/docs/reference/forecast/ForecastSnapshot/#member-version) — Положительное целое в безопасном диапазоне. Смените версию при изменении формулы или единиц, если предыдущая модель больше не подходит.
- [`ForecastSnapshot.bindings`](/foldy/ru/docs/reference/forecast/ForecastSnapshot/#member-bindings) — Отпечаток имён входных полей, выражений времени и значения и настроек метода. При восстановлении кодек проверяет совпадение отпечатка и отдельно сверяет `step`.
- [`ForecastSnapshot.n`](/foldy/ru/docs/reference/forecast/ForecastSnapshot/#member-n) — Длина переданного модели обучающего ряда. Для оценки уровня и разброса `Forecast.MovingAverage` использует только последние `parameters.window` строк.
- [`ForecastSnapshot.lastTime`](/foldy/ru/docs/reference/forecast/ForecastSnapshot/#member-lastTime) — Ключ времени последней обучающей строки. Первый прогноз относится к следующему шагу.
- [`ForecastSnapshot.step`](/foldy/ru/docs/reference/forecast/ForecastSnapshot/#member-step) — Разность соседних ключей времени. Для подписи прогноза используйте те же единицы.
- [`ForecastSnapshot.parameters`](/foldy/ru/docs/reference/forecast/ForecastSnapshot/#member-parameters) — Состояние, необходимое для продолжения ряда. Чтобы прочитать уровень, цикл или историю ARIMA, уточните вариант по `parameters.method`.
- [`ForecastSnapshot.residualStdError`](/foldy/ru/docs/reference/forecast/ForecastSnapshot/#member-residualStdError) — Оценка масштаба ошибок при обучении. Если для оценки не осталось степеней свободы, равна `null`. Точечный прогноз по-прежнему возможен.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type ForecastSnapshot, type Parameters, type Method } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
class Demand extends Forecast.Naive("lab/Demand", {
  ...daily, version: 1,
}) {}

const read = Effect.gen(function* () {
  const model = yield* Demand.fit(data)
  const saved: ForecastSnapshot<"lab/Demand", 1> =
    yield* Schema.encodeEffect(Demand.Fitted)(model)
  const inspect = (params: Parameters) => {
    const method: Method = params.method
    return [method, params.method === "naive" ? params.last : null]
  }
  return [saved.format, saved.version, inspect(saved.parameters)]
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Результат

```json
["foldy/forecast/1",1,["naive",6]]
```

## Поведение

Снимок может содержать недавние наблюдения. Обращайтесь с ним как с данными. Проверка совместимости не подтверждает происхождение снимка. Измените версию при смене единиц или интерпретации.

## См. также

- [Справочник Forecast](/foldy/ru/docs/forecast-api.md)

[`Forecast.fit`](/foldy/ru/docs/reference/forecast/Forecast.fit.md) · [`Parameters`](/foldy/ru/docs/reference/forecast/Parameters.md) · [`FittedForecast`](/foldy/ru/docs/reference/forecast/FittedForecast.md) · [`ForecastModel`](/foldy/ru/docs/reference/forecast/ForecastModel.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/internal/snapshot.ts#L16)
