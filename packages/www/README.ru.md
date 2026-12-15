# Документация Foldy

[Сайт](https://avytheone.github.io/foldy/ru/) · [Руководство](https://avytheone.github.io/foldy/ru/docs/) · [English](README.md)

Astro собирает руководства, примеры, схемы и поисковый индекс в статические файлы. Шрифты, скрипты и данные для иллюстраций загружаются с самого сайта.

## Локальный просмотр

Используйте Node.js 24 и Bun. Команды запускаются из корня репозитория.

```sh
bun install --frozen-lockfile
bun run docs:dev
```

Откройте [английскую](http://localhost:4321/foldy/) или [русскую](http://localhost:4321/foldy/ru/) версию. Если порт 4321 занят, сервер напечатает другой адрес.

## Что редактировать

- **Руководства** лежат в `docs/` каждой библиотеки. Переводы находятся в `docs/ru/`. Сохраняйте порядок заголовков и одинаковые блоки кода. Относительные ссылки между файлами работают на GitHub. При сборке [плагин Markdown](src/docs/remark-workspace-links.ts) переводит их в адреса сайта.
- **Установка.** В [первом уроке](../frame/docs/ru/start.md) и [корневом README](../../README.ru.md) описан локальный запуск примеров. Когда выйдет первый релиз [`@foldy` в npm](https://www.npmjs.com/org/foldy), обновите обе инструкции на двух языках.
- **Новые страницы** добавляйте в [routes.ts](src/docs/routes.ts). Первый абзац задаёт описание. Заголовки нужны для навигации, смены языка и поиска. Английская версия открывается по адресу `/foldy/`, русская — `/foldy/ru/`.
- **Примеры** пишите в каталоге `examples/` библиотеки. В [examples.ts](src/docs/examples.ts) добавьте вопрос и ожидаемый результат на обоих языках. Astro покажет исходный файл TypeScript.
- **Иллюстрации** вставляйте между абзацами маркером `<!-- interactive -->` в обеих версиях. Укажите компонент в [Illustration.astro](src/demos/Illustration.astro). Модуль [data.ts](src/demos/data.ts) выполняет примеры при сборке, браузер переключает готовые результаты. Проверьте ответы в [demo.test.ts](test/demo.test.ts).

## Проверка сборки

```sh
bun run --cwd packages/www test
bun run check:examples
bun run docs:check
bun run docs:build
bun run docs:preview
```

Проверьте навигацию на узком экране, найдите `Frame.withMaterialized` через Ctrl/⌘ K и смените язык по ссылке на конкретный раздел. Проверьте с клавиатуры [первый запрос](https://avytheone.github.io/foldy/ru/docs/start/), [пропущенную цену](https://avytheone.github.io/foldy/ru/docs/combine/), [ошибку в потоке](https://avytheone.github.io/foldy/ru/docs/results/), [общий снимок](https://avytheone.github.io/foldy/ru/docs/execution/) и [отключённую кассу](https://avytheone.github.io/foldy/ru/docs/layers/).

На узком экране перейдите клавишей Tab к широкой таблице в справочнике API и прокрутите её стрелками. Отключите JavaScript и перезагрузите руководство. Заголовок должен остаться видимым под шапкой сайта, а ссылка «Содержание» — вести к списку глав после статьи.

## Публикация проверенной сборки на GitHub Pages

Сайт публикуется из корня ветки `gh-pages`. Соберите нужную версию и проверьте её локально. Для обновления опубликованного сайта используйте временный каталог Git. Ветка с исходниками останется отдельно.

```sh
site=$(mktemp -d)
git clone --branch gh-pages --single-branch --depth 1 https://github.com/avytheone/foldy.git "$site"
output="$PWD/packages/www/dist"
test -f "$output/index.html" && test -f "$output/.nojekyll" && git -C "$site" --work-tree="$output" add -f -A
git -C "$site" diff --cached --stat
```

Проверьте список. В нём должны быть только статические файлы сайта. После проверки создайте коммит и отправьте эту ветку.

```sh
git -C "$site" commit -m "Publish documentation for $(git rev-parse --short HEAD)"
git -C "$site" push origin gh-pages
```

Сохраняйте `.nojekyll`, чтобы Pages отдавал файлы из `_astro/`. При смене владельца или названия репозитория обновите `project` в [routes.ts](src/docs/routes.ts) и проверьте `base`, канонические адреса и ссылки на репозиторий. [Публикация Astro](https://docs.astro.build/en/guides/deploy/github/).
