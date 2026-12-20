# validateAddress

`@foldy/frame/adapter` · function

Проверяет границы и позиции на безопасные целые числа, а метки — на размерность и скалярные типы. Отсутствие позиции или ключа обнаружит чтение.

```ts
import { validateAddress } from "@foldy/frame/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { validateAddress, type Address } from "@foldy/frame/adapter"

const address: Address = { _tag: "TakeAt", positions: [-1, 0] }
validateAddress(address, undefined)
console.log(JSON.stringify(address.positions))
```

Результат

```json
[-1,0]
```

## Поведение

Синхронная проверка. Неверные параметры вызывают исключение `Frame.InvalidPlan` даже без строк. Исполнитель должен перенести его в канал ошибок Effect. Данные здесь не проверяются.

Множество имён означает, что столбцы известны. Для неизвестной схемы передайте `undefined`. Пустое множество и неизвестная схема имеют разный смысл.

## TypeScript

```ts
(address: Address, declared: ColumnNames): void
```

### Типы из сигнатуры

```ts
type ColumnNames = ReadonlySet<string> | undefined;
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`Address`](/foldy/ru/docs/reference/frame/adapter/Address.md) · [`Frame.takeAt`](/foldy/ru/docs/reference/frame/Frame.takeAt.md) · [`Frame.indexBy`](/foldy/ru/docs/reference/frame/Frame.indexBy.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/address.ts#L6)
