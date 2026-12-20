# MomentSpec

`@foldy/frame/adapter` · type

The inputs and options of a variance, standard deviation, covariance or correlation node. Paired operations include `other`. Correlation has no `ddof`.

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

- [`MomentSpec.operator`](/foldy/docs/reference/frame/adapter/MomentSpec/#member-operator) — Selects a reduction. Correlation and covariance need a second expression. Correlation takes no `ddof`.
- [`MomentSpec.value`](/foldy/docs/reference/frame/adapter/MomentSpec/#member-value) — Expression for x. Evaluate it for each contributing row before updating the accumulator.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { validateMoment, type MomentSpec } from "@foldy/frame/adapter"

const spec: MomentSpec = {
  operator: "variance", ddof: 1,
  value: { _tag: "Literal", value: 3 },
}
validateMoment(spec)
console.log(JSON.stringify(spec.ddof))
```

Expected output

```json
1
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`validateMoment`](/foldy/docs/reference/frame/adapter/validateMoment.md) · [`Float64Moments`](/foldy/docs/reference/frame/adapter/Float64Moments.md) · [`ScalarNode`](/foldy/docs/reference/frame/adapter/ScalarNode.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/expression.ts#L31)
