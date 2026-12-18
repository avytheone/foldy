# Выбрать плейлист

Подборка сотрудников добавляет в среднем три минуты. После поправки на оба запланированных сравнения p-значение для неё остаётся ниже 0,05.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/stats/examples/playlists.ts
```

[stats/examples/playlists.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/playlists.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

// Each visitor tried exactly one randomly assigned playlist.
// The two comparisons against the current mix were chosen in advance.
const minutes = {
  current: [4, 6, 5, 9, 6, 3, 5, 6],
  staff: [8, 7, 9, 7, 12, 9, 10, 6],
  guests: [6, 9, 5, 7, 9, 5, 8, 7],
}
export const sessions = Frame.fromRows(Object.entries(minutes).flatMap(([mix, times]) =>
  times.map(minutes => ({ mix, minutes })),
))

export const playlists = Frame.withMaterialized(sessions, data => Effect.gen(function*() {
  const overall = yield* Stats.anova(data, { value: $ => $.minutes, group: $ => $.mix })
  const ranked = yield* Stats.kruskalWallis(data, { value: $ => $.minutes, group: $ => $.mix })
  const comparisons = yield* Effect.forEach(["staff", "guests"], mix => Effect.gen(function*() {
    const pair = data.pipe(Frame.where($ => $.mix.eq(mix).or($.mix.eq("current"))))
    const difference = yield* Stats.independentTTest(pair, { value: $ => $.minutes, group: $ => $.mix.eq(mix) })
    const ranks = yield* Stats.mannWhitney(pair, { value: $ => $.minutes, group: $ => $.mix.eq(mix) })
    return { mix, minutes: difference.estimate, p: difference.pValue, superiority: ranks.superiority }
  }))
  const adjusted = yield* Stats.adjustPValues(comparisons.map(c => c.p), { method: "holm" })
  return {
    means: overall.groups, anovaP: overall.pValue, rankP: ranked.pValue,
    comparisons: comparisons.map((c, i) => ({ ...c, holmP: adjusted[i] })),
  }
}))

if (import.meta.main) console.log(await Effect.runPromise(playlists.pipe(Effect.provide(Frame.local))))
```

При сравнении трёх и более независимых групп дисперсионный анализ (ANOVA) помогает понять, выделяются ли различия средних на фоне разброса внутри групп. Для каждого участника нужны его группа и результат. Если различие есть, победителя ещё предстоит найти.

[Сравнение плейлистов](/foldy/ru/docs/groups-and-ranks.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Stats.anova`](/foldy/ru/docs/reference/stats/Stats.anova.md) · [`Stats.kruskalWallis`](/foldy/ru/docs/reference/stats/Stats.kruskalWallis.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.eq`](/foldy/ru/docs/reference/frame/expr.eq.md) · [`expr.or`](/foldy/ru/docs/reference/frame/expr.or.md) · [`Stats.independentTTest`](/foldy/ru/docs/reference/stats/Stats.independentTTest.md) · [`Stats.mannWhitney`](/foldy/ru/docs/reference/stats/Stats.mannWhitney.md) · [`Stats.adjustPValues`](/foldy/ru/docs/reference/stats/Stats.adjustPValues.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
