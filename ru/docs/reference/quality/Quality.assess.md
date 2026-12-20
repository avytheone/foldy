# Quality.assess

`@foldy/quality` · function

Проверяет правила по готовому профилю. Возвращает все нарушения без повторного выполнения запроса.

```ts
import { Quality } from "@foldy/quality"
```

```text
Quality.assess(profile, { minRows: 1, columns: { sku: { unique: true } } })
```

Результат `Quality.Report`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Quality } from "@foldy/quality"

const rows = Frame.fromRows<{ code: string }>([])
const profile = await Effect.runPromise(rows.pipe(Quality.profile("code"), Effect.provide(Frame.local)))
const code: Quality.ColumnRules = { maxMissingRate: 0.1 }
const rules: Quality.Rules<"code"> = { minRows: 1, columns: { code } }
const report: Quality.Report<"code"> = Quality.assess(profile, rules)
const checks: readonly Quality.Check<"code">[] = report.checks
console.log(JSON.stringify({ passed: report.passed, checks }))
```

Результат

```json
{"passed":false,"checks":[{"rule":"minRows","status":"fail","actual":0,"expected":1},{"rule":"maxMissingRate","column":"code","status":"no-data","actual":null,"expected":0.1}]}
```

## Поведение

Сначала проверяется `minRows`, затем столбцы по возрастанию имён. Для каждого столбца включённые проверки идут в порядке `required`, `unique`, `maxMissingRate`. Все границы включительны.

Неизвестные правила и неизмеренные столбцы синхронно вызывают `TypeError`. Недопустимые границы вызывают `RangeError`. Нарушение корректного правила попадает в отчёт.

## TypeScript

```ts
<K extends string, const C extends string = never>(profile: Profile<K>, rules: Rules<NoInfer<K>> & Rules<C> & ([C] extends [NoInfer<K>] ? unknown : never)): Report<K>
```

## См. также

- [Качество данных перед загрузкой](/foldy/ru/docs/quality.md)

- [Каждый артикул указывает на одну строку?](/foldy/ru/docs/examples/quality/profile.md)
- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Какая цена действовала на кассе?](/foldy/ru/docs/examples/quality/prices-at-sale.md)

[`Quality.Rules`](/foldy/ru/docs/reference/quality/Quality.Rules.md) · [`Quality.Report`](/foldy/ru/docs/reference/quality/Quality.Report.md) · [`Quality.Check`](/foldy/ru/docs/reference/quality/Quality.Check.md) · [`Quality.enforce`](/foldy/ru/docs/reference/quality/Quality.enforce.md) · [`Quality.Profile`](/foldy/ru/docs/reference/quality/Quality.Profile-type.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/quality/src/assess.ts#L65)
