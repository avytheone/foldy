# Foldy documentation

[Website](https://avytheone.github.io/foldy/) · [Guide](https://avytheone.github.io/foldy/docs/) · [На русском](README.ru.md)

Astro builds the guides, examples, diagrams and search index as static files. All fonts, code and illustration data are served from the same site.

## Preview a change

Use Node.js 24 and Bun from the repository root.

```sh
bun install --frozen-lockfile
bun run docs:dev
```

Open [the English site](http://localhost:4321/foldy/) or [the Russian site](http://localhost:4321/foldy/ru/). The server prints the port if 4321 is taken.

## Where to edit

- **Homepage.** [Home.astro](src/components/Home.astro) introduces the ecosystem, shows four short examples, separates available packages from plans and ends with the Side B tutorial. [Principles.astro](src/components/Principles.astro) quotes [the checked queries](src/demos/home-examples.ts) and [the reactive example](../stats/examples/what-if.ts). The response-time plot uses [the survival function](src/demos/latency.ts). Check the numbers with [home.test.ts](test/home.test.ts). Keep the 1200 × 630 social preview in `public/foldy.png` in sync with the first screen.
- **Parquet.** The [query declaration](../io/docs/parquet.md) and [driver-free example](../io/examples/parquet.ts) live in IO. [Execution and native writes](../polars/docs/README.md) belong to Polars. Check the links for `Parquet.scan`, `Parquet.target` and `Polars.layer` in the reference and `llms.txt`.
- **Models and reactivity.** [Model declarations](../stats/docs/models.md) and [Effect Atom](../frame/docs/reactivity.md) share the [Sales class](../stats/examples/sales.ts). [Scenario.astro](src/demos/Scenario.astro) renders the initial prediction at build time. Near the viewport it loads [the client](src/demos/scenario-client.ts), which fits the model once and subscribes to the forecast. [reactivity.test.ts](test/reactivity.test.ts) checks training, updates and invalidation.
- **Agent index.** [llms.txt.ts](src/pages/llms.txt.ts) builds `/foldy/llms.txt` from the guide and example catalogs. Check the documentation and source links when changing a file or the default branch.
- **Guides.** Edit the Markdown files in each library’s `docs/` directory and the translations under `docs/ru/`. Keep the same heading order and code blocks. Use relative links between source files so they work on GitHub. [The Markdown plugin](src/docs/remark-workspace-links.ts) maps them to site routes at build time.
- **Installation and versions.** The website is outside the [shared library version](../../CONTRIBUTING.md#package-versions). Local builds use `0.0.*`. The first npm release will be `0.1.0`. The homepage and `llms.txt` read `project.release` and `project.stability` from [routes.ts](src/docs/routes.ts). When the libraries are available under [`@foldy` on npm](https://www.npmjs.com/org/foldy), update the installation instructions in the [first guide](../frame/docs/start.md), [root README](../../README.md) and all library READMEs in both languages.
- **New pages.** Add a guide in [routes.ts](src/docs/routes.ts). The first paragraph supplies the page description. Section titles feed navigation, language switching and search. English is the default at `/foldy/`. Russian pages start at `/foldy/ru/`.
- **Examples.** Put the runnable program in the library’s `examples/` folder. Add a question and expected result in both languages in [examples.ts](src/docs/examples.ts). Astro includes the actual TypeScript file.
- **Side B course.** [The introduction](../frame/docs/side-b.md) helps readers choose a task and identify what a row means in each story. The [docs layout](src/layouts/Docs.astro) links to the introduction at the top. Keep a link at the end of the Markdown for readers on GitHub. Update both translations as new tasks are added.
- **Concepts.** Open a guide with the problem, the data required and how to interpret the result. Follow that paragraph with a separate `<!-- idea:name -->` line surrounded by blank lines. Use the same lowercase letters and hyphens in both translations. Repeat for other concepts where they first appear. The explanation is reused in [search](src/docs/content.ts), the runnable example and the `#idea-name` link.
- **Examples outside the shop.** Write two or three alternatives for one situation in [rows.ts](src/docs/rows.ts), [statistics.ts](src/docs/statistics.ts) or [forecasting.ts](src/docs/forecasting.ts). In [lessons.ts](src/docs/lessons.ts) a program can select another concept from its guide. [Concept.astro](src/demos/Concept.astro) works without JavaScript. For four plots, [concept-data.ts](src/demos/concept-data.ts) computes the numbers at build time and [the tests](test/concepts.test.ts) check them.
- **Illustrations.** Place `<!-- interactive -->` between Markdown paragraphs in both languages. Register the component in [Illustration.astro](src/demos/Illustration.astro). Add a name for another demo on the same page, as in `<!-- interactive:live-stock -->`. [LiveStock.astro](src/demos/LiveStock.astro) runs a real write and invalidates a query. For the frame diagrams, [data.ts](src/demos/data.ts) computes the steps at build time. Test the answers in [demo.test.ts](test/demo.test.ts).
- **Field optics.** [Optics.astro](src/demos/Optics.astro) compares `Frame.select` and `Frame.update` from [optics.ts](../frame/examples/optics.ts) for 24 pairs of price and stock thresholds. In the [guide](../frame/docs/optics.md), raise the minimum stock to 2, then the price to 23. The selection goes from two rows to one to zero. The update keeps all four rows and the missing price.
- **Statistics.** [stats-data.ts](src/demos/stats-data.ts) computes the plots from the same shift records as the command-line examples. Keep the plot, caption and numbers tied to the same observation. [Scrubber.astro](src/demos/Scrubber.astro) supplies a range input and step buttons. [stats-demo.test.ts](test/stats-demo.test.ts) checks the results at every step.
- **Time series.** [forecast-data.ts](src/demos/forecast-data.ts) runs the [Relay examples](../forecast/examples/) at build time. [ForecastLab.astro](src/demos/ForecastLab.astro) uses [forecast-chart.ts](src/demos/forecast-chart.ts) for both its initial HTML and subsequent updates. [ForecastLevel.astro](src/demos/ForecastLevel.astro) shows the closing level at 21 smoothing weights. [ForecastParts.astro](src/demos/ForecastParts.astro), [ForecastErrors.astro](src/demos/ForecastErrors.astro), [ForecastScores.astro](src/demos/ForecastScores.astro) and [ForecastCoverage.astro](src/demos/ForecastCoverage.astro) share the same history. Check all methods and forecast weeks in [forecast-demo.test.ts](test/forecast-demo.test.ts).
- **API search.** In the [main reference](../frame/docs/api.md), [statistics reference](../stats/docs/stats-api.md) and [forecast reference](../forecast/docs/forecast-api.md), give each symbol its own row. Write the full name in backticks in the first column, such as `Frame.derive`, `Stats.Ols` or `Distribution.normal`. Document all overloads of `Frame.quantile` in the same row so that it has one search result. [api-symbols.ts](src/docs/api-symbols.ts) builds a search entry with the same ID in both languages. [Tests](test/routes.test.ts) check the exported names and README links. Search for a symbol and switch languages. The same row should stay highlighted.

## Check the build

```sh
bun run --cwd packages/www test
bun run check:examples
bun run docs:check
bun run docs:build
bun run docs:preview
```

Search for “bootstrap”, open the explanation and switch from the original observations to all draws. The range should be 45 to 140 ms. Switch language and make sure the link keeps the same concept. With JavaScript disabled, use the arrow keys to change the moving average window. Windows of one, three and seven readings should give 103, 61 and 49 ms.

On both homepages, move the threshold to 200 ms and check for 50%. Set visitors to 35 and price to 22. Expected sales should move from 6.04 to 6.79. Reload without JavaScript and check that the initial values are still visible.

Test navigation on a small screen, use Ctrl/⌘ K to find `Frame.withMaterialized` and switch languages from a section link. Use the keyboard to try the [first query](https://avytheone.github.io/foldy/docs/start/), [missing price](https://avytheone.github.io/foldy/docs/combine/), [late error](https://avytheone.github.io/foldy/docs/results/), [shared snapshot](https://avytheone.github.io/foldy/docs/execution/) and [disconnected till](https://avytheone.github.io/foldy/docs/layers/).

Follow the [booth trial](https://avytheone.github.io/foldy/docs/stats/) to the last week with the arrow keys. Change the [stock level](https://avytheone.github.io/foldy/docs/distributions/) and the [break-even target](https://avytheone.github.io/foldy/docs/mean-tests/), include the [launch shift](https://avytheone.github.io/foldy/docs/correlation/) and compare both [forecast intervals](https://avytheone.github.io/foldy/docs/regression/). Check that the labels still fit at a width of 320 pixels.

Compare [hosted and self-service hours](https://avytheone.github.io/foldy/docs/generalized-models/) over the same time. On a narrow screen, check that all three references stack inputs and results without horizontal scrolling. Tab to a method and press Enter. Its name should appear in the URL. Disable JavaScript and reload a guide. Its heading should remain visible below the header, and the Contents link should jump to the chapters after the article.

In [the record shop](../forecast/docs/README.md), repeat week 10 to predict 33 copies for week 11. Reveal sales and check for 35 copies and a daily MAE of 0.86. Hide sales and check that the table hides the errors too. Week 13 has no actuals. In the next chapters, check the Saturday estimate of 9.55, shift the level from 5.8125 to 5 by changing the weight from 0.5 to 1, switch the lag-seven correlation from 0.59 to −0.24 and compare weekly and daily rankings. Choose a Saturday on the interval calendar and change models. The selected day should stay the same. ARIMA misses all seven Saturdays despite covering 40 out of 49 days.

## Publish a reviewed build to GitHub Pages

The project uses the root of the `gh-pages` branch. Build from the revision you intend to publish and preview it first. To update an existing deployment, use a temporary Git checkout for the generated site. This keeps the source branch separate.

```sh
site=$(mktemp -d)
git clone --branch gh-pages --single-branch --depth 1 https://github.com/avytheone/foldy.git "$site"
output="$PWD/packages/www/dist"
test -f "$output/index.html" && test -f "$output/.nojekyll" && git -C "$site" --work-tree="$output" add -f -A
git -C "$site" diff --cached --stat
```

Review the list. Only static site files should appear. Then commit and push that branch.

```sh
git -C "$site" commit -m "Publish documentation for $(git rev-parse --short HEAD)"
git -C "$site" push origin gh-pages
```

Keep `.nojekyll` so Pages serves `_astro/` assets. If the owner or repository changes, update `project` in [routes.ts](src/docs/routes.ts) and check the new `base`, canonical URLs and repository links. [Astro deployment guide](https://docs.astro.build/en/guides/deploy/github/).
