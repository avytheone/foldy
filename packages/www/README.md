# Foldy website · `@foldy/www`

Astro builds the bilingual [homepage](https://avytheone.github.io/foldy/), [documentation](https://avytheone.github.io/foldy/docs/), [Side B course](https://avytheone.github.io/foldy/docs/side-b/) and [API reference](https://avytheone.github.io/foldy/docs/reference/). The output is a static site. Search, fonts, plots and examples work without a separate backend.

[Authoring guide](AUTHORING.md) · [На русском](README.ru.md)

The site package stays private. The [six npm libraries](../../README.md#choose-a-package) share a version. The [setup guide](../frame/docs/start.md) covers npm and running the tagged repository examples.

## Preview a change

Use Node.js 24 and Bun from the repository root.

```sh
bun install --frozen-lockfile
bun run docs:dev
```

Open [English](http://localhost:4321/foldy/) or [Russian](http://localhost:4321/foldy/ru/). Use the port printed by Astro if 4321 is taken. In the first example, move the slider to hour 8. Check for 845 visits, then follow the code link and look for `const hour = 8`.

## Where to edit

| Change | Source |
| --- | --- |
| Homepage or package list | [Home.astro](src/components/Home.astro) and [home.ts](src/docs/home.ts) |
| Plot, input range or answer | [Gallery](src/demos/home/gallery.ts), [computed values](src/demos/home/readings.ts) and [tests](test/home.test.ts) |
| Guide or course chapter | The library’s `docs/` and `docs/ru/`, [routes](src/docs/routes.ts) and [course map](src/docs/course.ts) |
| Runnable program | The library’s `examples/` and [example index](src/docs/examples.ts) |
| Translations and diagrams | [Writing and testing documentation](AUTHORING.md) |

## Reference and search

[TypeScript extraction](src/docs/reference/extract.ts) supplies public names and signatures. [The catalog](src/docs/reference/catalog.ts) pairs them with explanations and runnable programs. [Search terms](src/docs/discovery.ts) and [Markdown](src/docs/markdown.ts) lead to the same contracts. See [how to add a symbol](AUTHORING.md#reference-and-search).

## Check the build

```sh
bun run typecheck
bun run --cwd packages/www test
bun run check:examples
bun run docs:check
bun run docs:verify
bun run docs:preview
```

The build writes `packages/www/dist`. Check the [browser scenarios](AUTHORING.md#check-the-build) against that preview. The [publication procedure](AUTHORING.md#publish-a-reviewed-build-to-github-pages) is a separate step.
