# validateMoment

`@foldy/frame/adapter` · function

Требует неотрицательный безопасный целый `ddof` для дисперсии, стандартного отклонения и ковариации. У корреляции такого параметра нет.

```ts
import { validateMoment } from "@foldy/frame/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { validateMoment, type MomentSpec } from "@foldy/frame/adapter"

const spec: MomentSpec = {
  operator: "variance", ddof: 1,
  value: { _tag: "Literal", value: 3 },
}
validateMoment(spec)
console.log(JSON.stringify(spec.ddof))
```

Результат

```json
1
```

## Поведение

Синхронная проверка. Неверные параметры вызывают исключение `Frame.InvalidPlan` даже без строк. Исполнитель должен перенести его в канал ошибок Effect. Данные здесь не проверяются.

## TypeScript

```ts
(spec: MomentSpec): void
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`MomentSpec`](/foldy/ru/docs/reference/frame/adapter/MomentSpec.md) · [`Float64Moments`](/foldy/ru/docs/reference/frame/adapter/Float64Moments.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/moments.ts#L8)
