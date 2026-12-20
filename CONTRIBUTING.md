# Contributing to Foldy

[Guide](https://avytheone.github.io/foldy/docs/) · [Open an issue](https://github.com/avytheone/foldy/issues/new/choose) · [На русском](CONTRIBUTING.ru.md)

Please use English for issues, pull requests, code, tests and comments. The guides and package READMEs are in English with Russian translations.

## Start small

Use Bun 1.4.4 and Node.js 24. From the repository root, install the locked dependencies and run the first example.

```sh
bun install --frozen-lockfile
bun packages/frame/examples/shelf.ts
bun run --cwd packages/frame test
```

For a bug report, include a small input, the query, expected and actual output, your Foldy commit (`git rev-parse --short HEAD`), and your runtime and Effect versions. Several local builds may share the same version. Use synthetic data. Remove file paths, secrets and personal information from errors before posting.

## Choose the right boundary

- `frame` owns query construction, the executor contract and in-memory execution. Building or checking a plan should never open a file or run a source. Preserve the row, error and service types in both direct and piped calls.
- `io` handles record codecs, Parquet declarations and file publication. Keep platform services behind `@foldy/io/node`. Scope file access to a subscription. Test malformed data, early termination and interruption.
- `polars` implements a native executor. Compare supported queries with the local engine and fail explicitly on unsupported operations.
- `quality` measures named columns through public Frame aggregates. Keep acceptance rules pure and make rejection explicit. Test the number of source reads.
- `stats` owns statistical methods. Include a small calculation a reader can verify by hand.
- `forecast` fits regular time series and evaluates future horizons. Test the order of the time keys and check that future observations cannot change earlier fits.
- For a public API change, update the English and Russian guides, the runnable examples and [the website](packages/www/README.md).

## Check a change

```sh
bun run typecheck
bun run test
bun run check:examples
bun run docs:check
bun run docs:verify
```

`check:examples` compares the two languages and type-checks the TypeScript snippets. It runs the README and guide snippets, every slider setting on the homepage, the API examples in each supported call form and the programs from all six libraries. Structured results must match the expected JSON. For terminal tables it checks the values discussed in the text. The Polars tests and examples require the native binary for your platform.

`docs:verify` builds the site and checks its HTML, Markdown, links, search results and API contracts. Include the [reference entry and example](packages/www/AUTHORING.md#reference-and-search) with any new symbol. Run `bun run docs:coverage` to see which examples, tests and lessons use it.

If a diagram changes, [refresh the README illustrations](packages/www/AUTHORING.md#check-the-build). Use `bun scripts/readme-art.ts` for package diagrams and `bun run docs:artwork` against a running preview for the homepage plots and social preview.

## Verify a statistical result

The tests compare Foldy with [checked-in reference values](packages/stats/test/reference.json). To add a case, edit [reference.py](packages/stats/test/reference.py), run it with the Python, SciPy and statsmodels versions listed at the top, then review the JSON diff. Include the test's assumptions, such as the order of the groups, the covariance estimator and the choice of tails. Running the Foldy tests only requires the JSON file.

The [forecast generator](packages/forecast/test/reference.py) produces [separate fixtures](packages/forecast/test/reference.json). Document initialization, the estimation window and the variance used for each lead and for the total.

## Package versions

All Foldy libraries share one version. We use `0.0.*` for local builds. The first npm release will be `0.1.0`.

[Changesets](https://changesets.dev/guide/fixed-packages) treats `frame`, `io`, `polars`, `quality`, `stats` and `forecast` as [one fixed group](.changeset/config.json). A change in one library bumps all six together. The workspace root and website keep their own versions. Use `workspace:*` for dependencies between libraries. The local build writes exact versions into the archives.

For regular pull requests, leave the versions alone. Changesets looks for edits to each library’s `src/` and `package.json` when suggesting packages. Documentation changes need no changeset. `bun run test` includes `bun run check:versions`, which tests both version steps in a temporary workspace.

Maintainers can prepare one changeset for the whole build. To advance the local patch version, run these commands from the repository root.

```sh
bun run changeset add --patch @foldy/forecast -m "Update the sales forecast"
bun run changeset status
bun run release:version
```

Choose the library you changed and describe the change in English. Review the plan before running the last command. It consumes the pending changesets, updates all six manifests and refreshes `bun.lock`. It does not generate changelogs, commit, tag or publish.

Reserve `--minor` for the first npm release. From any `0.0.*` build it selects `0.1.0` for the group. The libraries stay private during local development. Publishing requires a separate step using the compiled archives.

## Try a local package build

`bun run pack:local` uses the npm CLI to create six ESM archives with TypeScript declarations in `dist/npm/`. Before packaging, it checks that applications can export model classes and emit their own declarations against the compiled libraries using Node resolution. The archives keep `private: true` and can be installed from disk. No registry upload is involved.

In a **separate** test project, point `FOLDY` at your checkout. Install only the packages you need, including local dependencies.

```sh
FOLDY=/path/to/foldy
VERSION=$(node -p 'require(process.argv[1]).version' "$FOLDY/packages/frame/package.json")
npm install effect@4.2.1 "$FOLDY/dist/npm/foldy-frame-$VERSION.tgz" "$FOLDY/dist/npm/foldy-io-$VERSION.tgz"
```

When testing Polars, include the `frame`, `io` and `polars` archives in the same install. The `quality` and `stats` archives each need `frame`. For `forecast`, include both `frame` and `stats`.
