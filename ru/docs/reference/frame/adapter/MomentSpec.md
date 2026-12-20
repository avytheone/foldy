# MomentSpec

`@foldy/frame/adapter` · type

Входы и параметры дисперсии, стандартного отклонения, ковариации или корреляции. Для парных операций есть `other`. У корреляции нет `ddof`.

```ts
import type { MomentSpec } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type MomentSpec = {
    readonly operator: "variance" | "stdDev";
    readonly value: ScalarNode;
    readonly ddof: number;
} | {
    readonly operator: "covariance";
    readonly value: ScalarNode;
    readonly other: ScalarNode;
    readonly ddof: number;
} | {
    readonly operator: "correlation";
    readonly value: ScalarNode;
    readonly other: ScalarNode;
};
```

- [`MomentSpec.operator`](/foldy/ru/docs/reference/frame/adapter/MomentSpec/#member-operator) — Выбирает способ свёртки. Корреляции и ковариации нужно второе выражение. У корреляции нет `ddof`.
- [`MomentSpec.value`](/foldy/ru/docs/reference/frame/adapter/MomentSpec/#member-value) — Выражение для x. Вычисляйте его для каждой учитываемой строки до обновления накопителя.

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

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`validateMoment`](/foldy/ru/docs/reference/frame/adapter/validateMoment.md) · [`Float64Moments`](/foldy/ru/docs/reference/frame/adapter/Float64Moments.md) · [`ScalarNode`](/foldy/ru/docs/reference/frame/adapter/ScalarNode.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/expression.ts#L31)
