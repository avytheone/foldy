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

For a bug report, include a small input, the query, expected and actual output, and your runtime and Effect versions. Use synthetic data. Remove file paths, secrets and personal information from errors before posting.

## Choose the right boundary

- `frame` owns query construction, the executor contract and in-memory execution. Building or checking a plan should never open a file or run a source. Preserve the row, error and service types in both direct and piped calls.
- `io` handles encoded records. Keep platform services behind `@foldy/io/node`. Scope file access to a subscription. Test malformed data, early termination and interruption.
- `polars` implements a native executor. Compare supported queries with the local engine and fail explicitly on unsupported operations.
- `stats` owns statistical methods. Include a small calculation a reader can verify by hand.
- `forecast` fits regular time series and evaluates future horizons. Test the order of the time keys and check that future observations cannot change earlier fits.
- For a public API change, update the English and Russian guides, the runnable examples and [the website](packages/www/README.md).

## Check a change

```sh
bun run typecheck
bun run test
bun run check:examples
bun run docs:check
bun run docs:build
```

`check:examples` checks that the TypeScript snippets match across languages, type-checks them, then runs them and every example from the five libraries. The Polars tests and examples require the native binary for your platform.

## Verify a statistical result

The tests compare Foldy with [checked-in reference values](packages/stats/test/reference.json). To add a case, edit [reference.py](packages/stats/test/reference.py), run it with the Python, SciPy and statsmodels versions listed at the top, then review the JSON diff. Include the test's assumptions, such as the order of the groups, the covariance estimator and the choice of tails. Running the Foldy tests only requires the JSON file.

The [forecast generator](packages/forecast/test/reference.py) produces [separate fixtures](packages/forecast/test/reference.json). Document initialization, the estimation window and the variance used for each lead and for the total.

## Try a local package build

`bun run pack:local` uses the npm CLI to create five ESM archives with TypeScript declarations in `dist/npm/`. Before packaging, it checks that applications can export model classes and emit their own declarations against the compiled libraries using Node resolution. The archives keep `private: true` and can be installed from disk. No registry upload is involved.

In a **separate** test project, point `FOLDY` at your checkout. Install only the packages you need, including local dependencies.

```sh
FOLDY=/path/to/foldy
npm install effect@4.2.1 "$FOLDY"/dist/npm/foldy-frame-*.tgz "$FOLDY"/dist/npm/foldy-io-*.tgz
```

When testing Polars, include the `frame`, `io` and `polars` archives in the same install. The `stats` archive needs `frame`. For `forecast`, include both `frame` and `stats`.
