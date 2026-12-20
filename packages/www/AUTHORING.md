# Writing and testing Foldy documentation

[Website overview](README.md) · [На русском](AUTHORING.ru.md)

Astro builds the guides, examples, diagrams and search index as static files. All fonts, code and illustration data are served from the same site.

## Preview a change

Use Node.js 24 and Bun from the repository root.

```sh
bun install --frozen-lockfile
bun run docs:dev
```

Open [the English site](http://localhost:4321/foldy/) or [the Russian site](http://localhost:4321/foldy/ru/). The server prints the port if 4321 is taken.

## Writing for a reader

Start with the question the page must answer. [The section and topic](src/docs/routes.ts) set the local navigation and the next page. Use Get started for the shortest reproducible run, Concepts for the behavior a reader can reason from, Guides for a complete task, and Learn for the five parts of the Side B course. A task should give inputs, imports, steps, a verifiable result and the constraint most likely to change the decision. Technical pages stand on their own outside the shop.

Edit parallel files under each library’s `docs/` and `docs/ru/`. Match heading structure, code and demo order. Use workspace-relative links between Markdown and TypeScript sources. [The HTML plugin](src/docs/remark-workspace-links.ts) and [the Markdown renderer](src/docs/markdown.ts) translate the links. The first paragraph supplies the page description. Add a short [directory entry](src/docs/overview.ts) and any [search terms](src/docs/discovery.ts) people actually use.

Write a full program in a `ts` fence. A following `json` fence is an executable expectation. Print it with `console.log(JSON.stringify(result))`. The checker compares parsed values. Use `text` for non-executable notation. Each page can link to [repository examples](src/docs/examples.ts) with their own run commands.

[Side B](../frame/docs/side-b.md) has one course map, independently runnable lessons and [five decisions](src/docs/course.ts). A `<!-- idea:name -->` line separated by blank lines adds a short experiment with another dataset where it helps the reader. The name gives a stable `#idea-name` link. Keep it across languages. Use `<!-- interactive -->` for a larger illustration. Test numbers at the extremes of every control as well as the initial view.

## Reference and search

[The compiler pass](src/docs/reference/extract.ts) walks the library manifests, runtime namespaces, selected public receiver methods, static service methods and type re-exports. When adding a namespace or receiver family, extend its inventory and add a consumer test. [The catalog](src/docs/reference/catalog.ts) pairs each identity with a bilingual explanation and a runnable program. Use a short description for a type. For an operation, give both supported call forms, inferred results, defaults and boundaries that affect behavior. Include the service, failure and executor constraints that apply. Add a [module group](src/docs/reference/groups.ts) when a new task needs one.

Use [options.ts](src/docs/reference/options.ts) for settings. Only a fixed default belongs in `defaultValue`. Explain defaults that depend on the trained model or input in the text. Register help for every public field in [properties.ts](src/docs/reference/properties.ts) or a file it imports. Use [receiver-fields.ts](src/docs/reference/receiver-fields.ts) when a method already has a page. Describe units, sign, denominator and the meaning of `null` wherever the reader could misinterpret a result. Put a counterexample in [interpretation.test.ts](test/interpretation.test.ts) if the obvious reading is wrong.

[Call forms](src/docs/reference/call-forms.ts) derive the second variant of selected examples from the TypeScript syntax tree. Check argument order and put the primary operation first in the program’s list of names. Both programs must compile, run independently and give the same JSON. For older examples intended for human readers, [transcript checks](../../scripts/example-results.ts) match the claimed facts in normalized terminal output. Check these keys after moving a TypeScript fence. New single-file programs should print JSON.

[usage.ts](src/docs/usage.ts) connects each code block to the symbols it uses through the TypeScript checker. It also checks the [inference experiment](src/demos/inference.ts) without the intentional error suppression so the page can show a real diagnostic. The site uses the compiler API from `packages/www`. The root `tsc` command checks programs against the compiler used by the workspace. [The example check](../../scripts/check-examples.ts) also compiles every named import, including aliases, and compares runtime exports with what Bun actually loads. A function exposed through `export type *` can be referenced via `typeof` but cannot be called from that module.

The existing [Frame](../frame/docs/api.md), [Stats](../stats/docs/stats-api.md) and [Forecast](../forecast/docs/forecast-api.md) tables are compact comparisons. Keep a single identifier in backticks in their first cells so old anchors work. The result ranked first for an exact name should open the full contract. Prefer qualified names such as `Frame.sum` in prose. An unqualified `sum` may refer to a helper in a different package. Check the target after linking. The first cells of the [troubleshooting tables](../frame/docs/troubleshooting.md) supply searchable tags, rules and reasons.

[llms.txt](src/pages/llms.txt.ts) is the text entry point. Every HTML page except the error page links to a Markdown equivalent. [The API index](src/pages/api/index.json.ts) supplies exact paths. [The signatures file](src/pages/api/signatures.json.ts) includes aliases, fields, overloads and one copy of each executable program with its expected result. The public paths distinguish `Stats.Ols` from `Stats.ols` even on a case-insensitive file system.

## Illustrations and content sources

- **Homepage.** [Home.astro](src/components/Home.astro) connects the [gallery](src/components/home/Showcase.astro), [sources](src/components/home/Sources.astro), [price list](src/components/Principles.astro), [statistical questions](src/components/home/Decisions.astro), live shift model and [packages](src/components/home/Packages.astro). To change a plot, start with [its computation](src/demos/home/). [gallery.ts](src/demos/home/gallery.ts) adds the final call to each copyable program. [readings.ts](src/demos/home/readings.ts) runs the queries during the build. Keep the labels, sources and [Markdown edition](src/docs/markdown.ts) in sync. After visual changes check [the previews](../../scripts/render-home-preview.mjs).
- **Parquet.** The [query declaration](../io/docs/parquet.md) and [driver-free example](../io/examples/parquet.ts) live in IO. [Execution and native writes](../polars/docs/README.md) belong to Polars. Check the links for `Parquet.scan`, `Parquet.target` and `Polars.layer` in the reference and `llms.txt`.
- **Models and reactivity.** [Model declarations](../stats/docs/models.md) and [Effect Atom](../frame/docs/reactivity.md) share the [Sales class](../stats/examples/sales.ts). [Scenario.astro](src/demos/Scenario.astro) renders the initial prediction at build time. Near the viewport it loads [the client](src/demos/scenario-client.ts), which fits the model once and subscribes to the forecast. [reactivity.test.ts](test/reactivity.test.ts) checks training, updates and invalidation.
- **Installation and versions.** [The six libraries](../../CONTRIBUTING.md#package-versions) use one version. The site stays private. [routes.ts](src/docs/routes.ts) reads the Frame version and defines the public preview notice. [home.ts](src/docs/home.ts) supplies the npm commands in HTML and Markdown. For each release, update the [setup guide](../frame/docs/start.md), [llms.txt](src/pages/llms.txt.ts), [root README](../../README.md), library READMEs and package guides in both languages. Test the npm instructions in a clean ESM project. Keep commands that depend on repository files separate.
- **Examples.** Put the runnable program in the library’s `examples/` folder. Add a question and expected result in both languages in [examples.ts](src/docs/examples.ts). Astro includes the actual TypeScript file.
- **Examples outside the shop.** Write two or three alternatives for one situation in [rows.ts](src/docs/rows.ts), [statistics.ts](src/docs/statistics.ts) or [forecasting.ts](src/docs/forecasting.ts). In [lessons.ts](src/docs/lessons.ts) a program can select another concept from its guide. [Concept.astro](src/demos/Concept.astro) works without JavaScript. For four plots, [concept-data.ts](src/demos/concept-data.ts) computes the numbers at build time and [the tests](test/concepts.test.ts) check them.
- **Illustrations.** Place `<!-- interactive -->` between Markdown paragraphs in both languages. Register the component in [Illustration.astro](src/demos/Illustration.astro). Add a name for another demo on the same page, as in `<!-- interactive:live-stock -->`. [LiveStock.astro](src/demos/LiveStock.astro) runs a real write and invalidates a query. For the frame diagrams, [data.ts](src/demos/data.ts) computes the steps at build time. Test the answers in [demo.test.ts](test/demo.test.ts).
- **Field optics.** [Optics.astro](src/demos/Optics.astro) compares `Frame.select` and `Frame.update` from [optics.ts](../frame/examples/optics.ts) for 24 pairs of price and stock thresholds. In the [guide](../frame/docs/optics.md), raise the minimum stock to 2, then the price to 23. The selection goes from two rows to one to zero. The update keeps all four rows and the missing price.
- **Statistics.** [stats-data.ts](src/demos/stats-data.ts) computes the plots from the same shift records as the command-line examples. Keep the plot, caption and numbers tied to the same observation. [Scrubber.astro](src/demos/Scrubber.astro) supplies a range input and step buttons. [stats-demo.test.ts](test/stats-demo.test.ts) checks the results at every step.
- **Time series.** [forecast-data.ts](src/demos/forecast-data.ts) runs the [Relay examples](../forecast/examples/) at build time. [ForecastLab.astro](src/demos/ForecastLab.astro) uses [forecast-chart.ts](src/demos/forecast-chart.ts) for both its initial HTML and subsequent updates. [ForecastLevel.astro](src/demos/ForecastLevel.astro) shows the closing level at 21 smoothing weights. [ForecastParts.astro](src/demos/ForecastParts.astro), [ForecastErrors.astro](src/demos/ForecastErrors.astro), [ForecastScores.astro](src/demos/ForecastScores.astro) and [ForecastCoverage.astro](src/demos/ForecastCoverage.astro) share the same history. Check all methods and forecast weeks in [forecast-demo.test.ts](test/forecast-demo.test.ts).

## Check the build

```sh
bun run typecheck
bun run --cwd packages/www test
bun run check:examples
bun run docs:check
bun run docs:verify
bun run docs:coverage
bun run docs:preview
```

`docs:verify` builds the site, checks links and anchors, compares the representations of the reference and tests search results. `docs:coverage` writes the local map of explicit uses to `.dream/docs/api-coverage.md` and `.json`. An inferred type can have zero mentions even if a test runs the corresponding operation.

When changing routes or heading IDs, set `FOLDY_PREVIOUS_DIST` to an existing build of an earlier revision outside the current output folder. Run `bun run docs:verify`. It also checks the earlier HTML paths and fragment IDs. The site builds into `packages/www/dist`. Keep a static preview open and run the [optional browser checks](../../scripts/check-docs-browser.mjs) in another terminal with Node.js, Playwright and Chromium available.

```sh
bun run docs:browser
bun run docs:browser --home
FOLDY_WIDTH=320 bun run docs:browser --sweep
FOLDY_WIDTH=1366 bun run docs:browser --sweep
```

By default the script loads `playwright` and its Chromium installation and visits `http://127.0.0.1:4321/foldy/`. To use an existing installation set `PLAYWRIGHT_MODULE` to its absolute module path, `CHROMIUM_PATH` to the browser executable or `FOLDY_PREVIEW` to a different local preview URL ending in a slash. No browser dependency is needed for the build. The first command walks through tasks in both languages, including keyboard navigation, copying code, language switching, deep links, interactive examples and a pass without JavaScript. Use `--home` to run only the homepage scenarios. They cover every gallery slider position and check plot labels in light and dark forced-color modes. A sweep opens every path from the sitemap at the requested width, expands reference details and checks that every choice in the small experiments reveals the corresponding answer. Test a new visualization manually as well.

The six library READMEs each use a small `docs/example.svg` that also ships in local tarballs. Update the example and its expected JSON in both languages first. Then run [the diagram generator](../../scripts/readme-art.ts) with `bun scripts/readme-art.ts` and check the labels and alternative text against the inputs. `docs:verify` detects stale SVGs.

With that same preview open, run `bun run docs:artwork` when the hero drawings change. The script renders `public/foldy-gallery.png` and `public/foldy-compact.png` for wide and narrow README layouts and `public/foldy.png` for link previews from the SVGs on the English homepage. Inspect all three at the intended size, then rebuild to include the new images.

Search for “bootstrap”, open the explanation and switch from the original observations to all draws. The range should be 45 to 140 ms. Switch language and make sure the link keeps the same concept. With JavaScript disabled, use the arrow keys to change the moving average window. Windows of one, three and seven readings should give 103, 61 and 49 ms.

On both homepages select hour 8. The sum over seven days should be 845. Save the program as `traffic.ts` in the repository root and check it with `bun traffic.ts`. Under Statistics, the probability at 200 ms should be 50%. Under Models, expect 162 ms at 360 kB. The forecast for day seven is 109 orders. In the shift demo, changing visitors to 35 and price to 22 should move expected sales from 6.04 to 6.79. With JavaScript disabled, the example, source and quote selectors should still work and the initial results and code should remain visible.

Test navigation on a small screen, use Ctrl/⌘ K to find `Frame.withMaterialized` and switch languages from a section link. Use the keyboard to try the [first query](https://avytheone.github.io/foldy/docs/start/), [missing price](https://avytheone.github.io/foldy/docs/combine/), [late error](https://avytheone.github.io/foldy/docs/results/), [shared snapshot](https://avytheone.github.io/foldy/docs/execution/) and [disconnected till](https://avytheone.github.io/foldy/docs/layers/).

Follow the [booth trial](https://avytheone.github.io/foldy/docs/stats/) to the last week with the arrow keys. Change the [stock level](https://avytheone.github.io/foldy/docs/distributions/) and the [break-even target](https://avytheone.github.io/foldy/docs/mean-tests/), include the [launch shift](https://avytheone.github.io/foldy/docs/correlation/) and compare both [forecast intervals](https://avytheone.github.io/foldy/docs/regression/). Check that the labels still fit at a width of 320 pixels.

Compare [hosted and self-service hours](https://avytheone.github.io/foldy/docs/generalized-models/) over the same time. On a narrow screen, check that all three comparison tables stack inputs and results without horizontal scrolling. Tab to a method and press Enter. Its name should appear in the URL. Disable JavaScript and reload a guide. Its heading should remain visible below the header, and the Contents link should jump to the chapters after the article.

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
