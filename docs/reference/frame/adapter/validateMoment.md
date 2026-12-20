# validateMoment

`@foldy/frame/adapter` · function

Require a nonnegative safe integer `ddof` for variance, standard deviation and covariance. Correlation has no such parameter.

```ts
import { validateMoment } from "@foldy/frame/adapter"
```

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

## Behavior

Synchronous validation. Invalid options throw `Frame.InvalidPlan` even without rows. An executor must translate this exception into its Effect error channel. The check cannot examine the data.

## TypeScript

```ts
(spec: MomentSpec): void
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`MomentSpec`](/foldy/docs/reference/frame/adapter/MomentSpec.md) · [`Float64Moments`](/foldy/docs/reference/frame/adapter/Float64Moments.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/moments.ts#L8)
