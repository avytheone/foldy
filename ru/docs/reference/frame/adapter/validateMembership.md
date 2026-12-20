# validateMembership

`@foldy/frame/adapter` · function

Проверяет массив скалярных кандидатов без пропусков. Числа должны быть конечными. Пустой массив допустим. Отсутствующий элемент разреженного массива вызывает ошибку.

```ts
import { validateMembership } from "@foldy/frame/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Frame } from "@foldy/frame"
import { validateMembership } from "@foldy/frame/adapter"

try {
  validateMembership([NaN])
} catch (error) {
  if (!(error instanceof Frame.InvalidPlan)) throw error
  console.log(JSON.stringify(error._tag))
}
```

Результат

```json
"InvalidPlan"
```

## Поведение

Синхронная проверка. Неверные параметры вызывают исключение `Frame.InvalidPlan` даже без строк. Исполнитель должен перенести его в канал ошибок Effect. Данные здесь не проверяются.

## TypeScript

```ts
(values: ReadonlyArray<Exclude<Literal, null>>): void
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`expr.isIn`](/foldy/ru/docs/reference/frame/expr.isIn.md) · [`Literal`](/foldy/ru/docs/reference/frame/adapter/Literal.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/membership.ts#L4)
