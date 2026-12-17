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

- **Главная страница.** [Home.astro](src/components/Home.astro) знакомит с экосистемой, показывает четыре коротких примера, разделяет доступные пакеты и планы и заканчивается практикумом Side B. [Principles.astro](src/components/Principles.astro) берёт код из [проверяемых запросов](src/demos/home-examples.ts) и [реактивного примера](../stats/examples/what-if.ts). График времени ответа использует [функцию выживания](src/demos/latency.ts). Числа проверяются в [home.test.ts](test/home.test.ts). При изменении первого экрана обновите превью для соцсетей `public/foldy.png` размером 1200 × 630.
- **Parquet.** [Описание запроса](../io/docs/ru/parquet.md) и [пример без драйвера](../io/examples/parquet.ts) находятся в IO. [Запуск и нативная запись](../polars/docs/ru/README.md) относятся к Polars. Сверяйте ссылки на `Parquet.scan`, `Parquet.target` и `Polars.layer` в справочнике и `llms.txt`.
- **Модели и реактивность.** Главы про [объявление моделей](../stats/docs/ru/models.md) и [Effect Atom](../frame/docs/ru/reactivity.md) используют один [класс Sales](../stats/examples/sales.ts). [Scenario.astro](src/demos/Scenario.astro) рассчитывает начальный прогноз при сборке. Когда график приближается к видимой части страницы, [клиент](src/demos/scenario-client.ts) загружается, один раз обучает модель и подписывается на прогноз. Обучение, обновления и инвалидацию проверяет [reactivity.test.ts](test/reactivity.test.ts).
- **Индекс для агентов.** [llms.txt.ts](src/pages/llms.txt.ts) собирает `/foldy/llms.txt` из каталогов руководств и примеров. После переименования файлов или основной ветки проверьте ссылки на страницы и исходники.
- **Руководства** лежат в `docs/` каждой библиотеки. Переводы находятся в `docs/ru/`. Сохраняйте порядок заголовков и одинаковые блоки кода. Относительные ссылки между файлами работают на GitHub. При сборке [плагин Markdown](src/docs/remark-workspace-links.ts) переводит их в адреса сайта.
- **Установка и версии.** У сайта своя версия. Для библиотек действует [общая нумерация](../../CONTRIBUTING.ru.md#версии-пакетов). Локальные сборки относятся к серии `0.0.*`, в npm первой выйдет версия `0.1.0`. На главную и в `llms.txt` текст попадает из полей `project.release` и `project.stability` в [routes.ts](src/docs/routes.ts). Когда пакеты [`@foldy` появятся в npm](https://www.npmjs.com/org/foldy), обновите инструкции в [первом уроке](../frame/docs/ru/start.md), [корневом README](../../README.ru.md) и README всех библиотек на обоих языках.
- **Новые страницы** добавляйте в [routes.ts](src/docs/routes.ts). Первый абзац задаёт описание. Заголовки нужны для навигации, смены языка и поиска. Английская версия открывается по адресу `/foldy/`, русская — `/foldy/ru/`.
- **Примеры** пишите в каталоге `examples/` библиотеки. В [examples.ts](src/docs/examples.ts) добавьте вопрос и ожидаемый результат на обоих языках. Astro покажет исходный файл TypeScript.
- **Практикум Side B.** В [первой главе](../frame/docs/ru/side-b.md) читатель выбирает задачу и узнаёт, что означает одна строка в каждой истории. [Макет документации](src/layouts/Docs.astro) добавляет ссылку на введение вверху, в исходном Markdown оставляйте ссылку в конце. Обновляйте обе версии практикума при добавлении новых задач.
- **Объяснения.** Начните главу с задачи, необходимых данных и смысла результата. После этого абзаца на отдельной строке поставьте `<!-- idea:имя -->` с одинаковым идентификатором из латинских букв и дефисов в обоих языках. Отделяйте маркер пустыми строками. Повторите это рядом с другими новыми понятиями. Абзац попадёт в [поиск](src/docs/content.ts), на страницу программы и в ссылку `#idea-имя`.
- **Примеры вне магазина.** Опишите два или три варианта одной ситуации в [rows.ts](src/docs/rows.ts), [statistics.ts](src/docs/statistics.ts) или [forecasting.ts](src/docs/forecasting.ts). В [lessons.ts](src/docs/lessons.ts) можно выбрать для программы другой разбор из той же главы. [Concept.astro](src/demos/Concept.astro) работает без JavaScript. Для четырёх графиков [concept-data.ts](src/demos/concept-data.ts) готовит числа при сборке, а [тесты](test/concepts.test.ts) проверяют их.
- **Иллюстрации** вставляйте между абзацами маркером `<!-- interactive -->` в обеих версиях. Укажите компонент в [Illustration.astro](src/demos/Illustration.astro). Для второго примера на странице добавьте имя, как в `<!-- interactive:live-stock -->`. В [LiveStock.astro](src/demos/LiveStock.astro) запись в память запускает пересчёт запроса. Для схем запросов Frame модуль [data.ts](src/demos/data.ts) рассчитывает шаги при сборке. Проверьте ответы в [demo.test.ts](test/demo.test.ts).
- **Оптики полей.** [Optics.astro](src/demos/Optics.astro) сравнивает `Frame.select` и `Frame.update` из [optics.ts](../frame/examples/optics.ts) для 24 сочетаний цены и остатка. В [руководстве](../frame/docs/ru/optics.md) увеличьте минимальный остаток до 2, затем цену до 23. Размер выборки уменьшится с двух строк до одной, затем до нуля. При обновлении сохраняются все четыре строки и пропуск в цене.
- **Статистика.** [stats-data.ts](src/demos/stats-data.ts) рассчитывает графики по тем же сменам, что и консольные примеры. Следите, чтобы график, подпись и числа относились к одному наблюдению. В [Scrubber.astro](src/demos/Scrubber.astro) лежат ползунок и кнопки переключения, а [stats-demo.test.ts](test/stats-demo.test.ts) проверяет результаты на каждом шаге.
- **Временные ряды.** [forecast-data.ts](src/demos/forecast-data.ts) запускает [примеры с Relay](../forecast/examples/) при сборке. [ForecastLab.astro](src/demos/ForecastLab.astro) использует [forecast-chart.ts](src/demos/forecast-chart.ts) и для исходной страницы, и для обновлений в браузере. [ForecastLevel.astro](src/demos/ForecastLevel.astro) показывает уровень на каждый вечер при 21 значении веса. [ForecastParts.astro](src/demos/ForecastParts.astro), [ForecastErrors.astro](src/demos/ForecastErrors.astro), [ForecastScores.astro](src/demos/ForecastScores.astro) и [ForecastCoverage.astro](src/demos/ForecastCoverage.astro) используют ту же историю. Все методы и недели проверяются в [forecast-demo.test.ts](test/forecast-demo.test.ts).
- **Поиск по API.** В [общем справочнике](../frame/docs/ru/api.md), [справочнике по статистике](../stats/docs/ru/stats-api.md) и [справочнике по прогнозированию](../forecast/docs/ru/forecast-api.md) отведите каждому имени отдельную строку. В первом столбце пишите полное имя в обратных кавычках, например `Frame.derive`, `Stats.Ols` или `Distribution.normal`. Обе формы `Frame.quantile` опишите в одной строке, чтобы поиск вёл к одному результату. [api-symbols.ts](src/docs/api-symbols.ts) формирует поисковую запись с тем же идентификатором в обоих языках. [Тесты](test/routes.test.ts) проверяют соответствие экспортам и ссылки из README. Проверьте поиск по API и смену языка с сохранением выделенной строки.

## Проверка сборки

```sh
bun run --cwd packages/www test
bun run check:examples
bun run docs:check
bun run docs:build
bun run docs:preview
```

Найдите «бутстреп», откройте разбор и переключитесь с замеров на все повторы. Интервал должен быть от 45 до 140 мс. Смените язык и проверьте, что ссылка ведёт к тому же объяснению. С отключённым JavaScript перемещайтесь стрелками между размерами окна скользящего среднего. Для одного, трёх и семи замеров прогноз составит 103, 61 и 49 мс.

На обеих версиях главной страницы установите порог 200 мс и проверьте, что вероятность равна 50 %. При 35 посетителях и цене 22 прогноз продаж должен измениться с 6,04 до 6,79. Отключите JavaScript и убедитесь, что после перезагрузки видны исходные значения.

Проверьте навигацию на узком экране, найдите `Frame.withMaterialized` через Ctrl/⌘ K и смените язык по ссылке на конкретный раздел. Проверьте с клавиатуры [первый запрос](https://avytheone.github.io/foldy/ru/docs/start/), [пропущенную цену](https://avytheone.github.io/foldy/ru/docs/combine/), [ошибку в потоке](https://avytheone.github.io/foldy/ru/docs/results/), [общий снимок](https://avytheone.github.io/foldy/ru/docs/execution/) и [отключённую кассу](https://avytheone.github.io/foldy/ru/docs/layers/).

В [эксперименте с кабинкой](https://avytheone.github.io/foldy/ru/docs/stats/) дойдите стрелками до последней недели. Измените [запас пластинок](https://avytheone.github.io/foldy/ru/docs/distributions/) и [порог окупаемости](https://avytheone.github.io/foldy/ru/docs/mean-tests/), добавьте [смену в день релиза](https://avytheone.github.io/foldy/ru/docs/correlation/) и сравните оба [интервала прогноза](https://avytheone.github.io/foldy/ru/docs/regression/). Проверьте, помещаются ли подписи на экране шириной 320 пикселей.

Сравните [смены с консультантом и без](https://avytheone.github.io/foldy/ru/docs/generalized-models/) за одно и то же время. На узком экране проверьте, что во всех трёх справочниках результат виден под параметрами без горизонтальной прокрутки. Перейдите клавишей Tab к имени метода и нажмите Enter. В адресе страницы должно появиться имя метода. Отключите JavaScript и перезагрузите руководство. Заголовок должен остаться видимым под шапкой сайта, а ссылка «Содержание» — вести к списку глав после статьи.

В [магазине пластинок](../forecast/docs/ru/README.md) повторите продажи 10-й недели. Прогноз на 11-ю неделю равен 33 копиям. Откройте продажи и проверьте итог в 35 копий и дневную MAE 0,86. Скройте продажи и убедитесь, что в таблице скрылись и ошибки. На 13-й неделе факта ещё нет. В следующих главах проверьте прогноз на субботу 9,55 и переход от 5,8125 к 5 при изменении веса с 0,5 до 1, переключите корреляцию на лаге семь с 0,59 на −0,24 и сравните места моделей по недельной и дневной ошибке. Выберите субботу в календаре интервалов и переключите модель. Выбранный день должен сохраниться. У ARIMA 40 попаданий из 49 и ни одного по субботам.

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
