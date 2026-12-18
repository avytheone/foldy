# Обучить, сохранить и загрузить модель

Один раз обучим модель времени печати. Для нового задания понадобятся только файл и объявление модели. После [настройки](/foldy/ru/docs/start.md) сохраните файл `minutes.ts` и выполните `bun minutes.ts`. В примере временный каталог удаляется при выходе.

## Разделите обучение и расчёт прогнозов файлом

```ts
import { join } from "node:path"
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { NodeFiles } from "@foldy/io/node"
import { Stats } from "@foldy/stats"

class Minutes extends Stats.Ols("printing/Minutes", {
  version: 1,
  requires: { pages: Schema.Number },
  trainOnly: { minutes: Schema.Number },
  response: $ => $.minutes,
  predictors: $ => ({ pages: $.pages }),
  as: "expected",
}) {}

const Json = Schema.fromJsonString(Minutes.Fitted)

const save = (path: string) => Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const history = Frame.fromRows([
    { pages: 10, minutes: 4 }, { pages: 20, minutes: 5 },
    { pages: 30, minutes: 9 }, { pages: 40, minutes: 10 },
  ])
  const model = yield* Minutes.fit(history)
  const text = yield* Schema.encodeEffect(Json)(model)
  yield* fs.writeFileString(path, text)
})

const score = (path: string) => Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const text = yield* fs.readFileString(path)
  const model = yield* Schema.decodeUnknownEffect(Json)(text)
  const queue = Frame.fromRows([{ job: "A", pages: 25 }])
  return yield* Frame.collect(model.predict(queue))
})

const run = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = join(yield* fs.makeTempDirectoryScoped(), "minutes.json")
  yield* save(path)
  return yield* score(path)
})
const services = Layer.merge(NodeFiles.layerFileSystem, Frame.local)
const rows = await Effect.runPromise(run.pipe(Effect.scoped, Effect.provide(services)))
console.log(JSON.stringify(rows))
```

```json
[{"job":"A","pages":25,"expected":7}]
```

Функция `score` не видит четырёх обучающих строк. Восстановленная прямая даёт [те же семь минут](/foldy/ru/docs/statistical-models.md), что и исходная модель. `model.predict` строит запрос, `Frame.collect` читает предсказание.

Чтобы файл сохранился после запуска, замените временный путь новым именем с номером версии в своём каталоге. Вызовите `save` один раз. В обслуживающем процессе оставьте то же объявление и кодек, вызывайте только `score`. Если модель нужна многим запросам, загрузите её один раз через [слой для Current](/foldy/ru/docs/models.md).

## Проверьте несовместимую версию

После записи файла измените версию на `version: 2` **только в программе чтения**. При декодировании прежней модели ожидается `SchemaError`. Если запустить обе части с версией 2, получится новый файл.

- Используйте схему `Minutes.Fitted`. Обычная сериализация объекта в JSON теряет сведения, необходимые для предсказания.
- Дайте модели уникальный идентификатор. При смене единиц или смысла признаков измените версию. Совместимость файла не доказывает, что в поле по-прежнему считают страницы, а не листы.
- Сохраните рядом с файлом версию данных, период обучения и оценку качества. До переключения проверьте новую версию на отложенных заданиях. Оставьте предыдущий файл для отката.

Некорректное объявление может вызвать исключение при создании класса или кодека. Нехватка пригодных наблюдений при обучении даёт `StatsError`. При загрузке возможна ошибка файловой системы или декодирования. Разделите эти случаи, чтобы выбор неподходящего файла не запускал обучение без ведома оператора.

## API в коде

[`Stats.Ols`](/foldy/ru/docs/reference/stats/Stats.Ols-model.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`NodeFiles.layerFileSystem`](/foldy/ru/docs/reference/io/node/NodeFiles.layerFileSystem.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
