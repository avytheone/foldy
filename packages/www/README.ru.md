# Сайт Foldy · `@foldy/www`

Astro собирает [главную](https://avytheone.github.io/foldy/ru/), [документацию](https://avytheone.github.io/foldy/ru/docs/), [курс Side B](https://avytheone.github.io/foldy/ru/docs/side-b/) и [справочник API](https://avytheone.github.io/foldy/ru/docs/reference/) на русском и английском языках. Результат сборки — статический сайт. Поиск, шрифты, графики и примеры работают без отдельного сервера приложений.

[Руководство для авторов](AUTHORING.ru.md) · [English](README.md)

Пакет сайта остаётся приватным. У [шести библиотек в npm](../../README.ru.md#выберите-пакет) общая версия. В [первых шагах](../frame/docs/ru/start.md) разобраны установка из npm и запуск примеров из репозитория по тегу.

## Локальный просмотр

Понадобятся Node.js 24 и Bun. Выполните в корне репозитория две команды.

```sh
bun install --frozen-lockfile
bun run docs:dev
```

Откройте [русскую](http://localhost:4321/foldy/ru/) или [английскую](http://localhost:4321/foldy/) версию. Если порт 4321 занят, Astro напечатает другой. На первом графике выберите 8 часов. Должно получиться 845 визитов. Перейдите к коду и найдите строку `const hour = 8`.

## Где вносить изменения

| Задача | Исходники |
| --- | --- |
| Изменить главную или список пакетов | [Home.astro](src/components/Home.astro) и [home.ts](src/docs/home.ts) |
| Настроить график, диапазон или ответ | [Галерея](src/demos/home/gallery.ts), [вычисления](src/demos/home/readings.ts) и [тесты](test/home.test.ts) |
| Добавить статью или главу курса | Каталоги `docs/` и `docs/ru/` библиотеки, [маршруты](src/docs/routes.ts) и [программа курса](src/docs/course.ts) |
| Добавить пример | Каталог `examples/` библиотеки и [указатель примеров](src/docs/examples.ts) |
| Изменить перевод или иллюстрацию | [Руководство для авторов](AUTHORING.ru.md) |

## Справочник и поиск

[Компилятор TypeScript](src/docs/reference/extract.ts) извлекает публичные имена и сигнатуры. [Каталог](src/docs/reference/catalog.ts) связывает их с объяснениями и программами. [Поиск](src/docs/discovery.ts) и [Markdown](src/docs/markdown.ts) ведут к тем же контрактам. [Как добавить символ](AUTHORING.ru.md#справочник-и-поиск).

## Проверка сборки

```sh
bun run typecheck
bun run --cwd packages/www test
bun run check:examples
bun run docs:check
bun run docs:verify
bun run docs:preview
```

Сайт собирается в `packages/www/dist`. На этой сборке проверьте [сценарии в браузере](AUTHORING.ru.md#проверка-сборки). [Публикация](AUTHORING.ru.md#публикация-проверенной-сборки-на-github-pages) выполняется отдельно.
