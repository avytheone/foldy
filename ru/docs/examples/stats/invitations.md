# Пригласить посетителя послушать пластинку

Купили пластинку шесть из восьми приглашённых и один из пяти остальных. Отношение шансов равно 12. Точный тест Фишера даёт p около 0,103.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/stats/examples/invitations.ts
```

[stats/examples/invitations.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/invitations.ts)

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

// In a separate trial 8 of 13 visitors received a randomly assigned booth invitation.
// Six invited visitors and one of the five others bought a record.
export const invitations = Frame.fromRows(Array.from({ length: 13 }, (_, i) => ({
  invited: i < 8, bought: i < 6 || i === 8,
})))

export class Purchase extends Stats.Glm("side-b/Purchase", {
  version: 1,
  requires: { invited: Schema.Boolean },
  trainOnly: { bought: Schema.Boolean },
  family: "binomial",
  as: "probability",
  response: $ => $.bought,
  predictors: $ => ({ invitation: Frame.ifElse($.invited, 1, 0) }),
}) {}

export const trial = Frame.withMaterialized(invitations, data => Effect.gen(function*() {
  const table = yield* Stats.chiSquareTest(data, { row: $ => $.invited, column: $ => $.bought })
  const exact = yield* Stats.fisherExact(data, { group: $ => $.invited, success: $ => $.bought })
  const fit = yield* Purchase.fit(data)
  const invited = yield* Stats.estimate(fit, { predictors: { invitation: 1 } })
  const others = yield* Stats.estimate(fit, { predictors: { invitation: 0 } })
  return {
    counts: exact.observed, smallestExpected: table.minExpected, exactP: exact.pValue,
    oddsRatio: exact.oddsRatio, fittedOddsRatio: Math.exp(fit.coefficients.invitation.estimate),
    withInvitation: invited.estimate, withoutInvitation: others.estimate,
  }
}))

if (import.meta.main) console.log(await Effect.runPromise(trial.pipe(Effect.provide(Frame.local))))
```

Доля отвечает на вопрос «сколько из скольких?». Для сравнения двух групп сохраните число успехов и неудач в каждой. Побед может быть больше просто потому, что попыток больше. А высокий процент на нескольких попытках легко меняется.

[Приглашения и покупки](/foldy/ru/docs/proportions.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Stats.Glm`](/foldy/ru/docs/reference/stats/Stats.Glm-model.md) · [`Frame.ifElse`](/foldy/ru/docs/reference/frame/Frame.ifElse.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Stats.chiSquareTest`](/foldy/ru/docs/reference/stats/Stats.chiSquareTest.md) · [`Stats.fisherExact`](/foldy/ru/docs/reference/stats/Stats.fisherExact.md) · [`Stats.estimate`](/foldy/ru/docs/reference/stats/Stats.estimate.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
