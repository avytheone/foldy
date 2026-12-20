# isLocalFilePath

`@foldy/io` · function

Test path syntax synchronously. A valid path is a nonempty well-formed string without NUL or a leading URI scheme followed by `://`.

```ts
import { isLocalFilePath } from "@foldy/io"
```

```text
isLocalFilePath("orders.csv")
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { isLocalFilePath } from "@foldy/io"

const paths = ["rows.csv", "https://example.org/rows.csv", ""]
console.log(JSON.stringify(paths.map(isLocalFilePath)))
```

Expected output

```json
[true,false,false]
```

## Behavior

This boolean says nothing about existence, access, normalization or whether the path stays under a particular directory. The operation reads no files.

## TypeScript

```ts
(file: unknown): boolean
```

### Other import paths

- `import { isLocalFilePath } from "@foldy/io/files"` · `isLocalFilePath`

## See also

- [Read JSON Lines](/foldy/docs/io.md)

[`Source.csv`](/foldy/docs/reference/io/Source.csv.md) · [`FileTarget`](/foldy/docs/reference/io/FileTarget.md) · [`Parquet.scan`](/foldy/docs/reference/io/Parquet.scan.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/options.ts#L2)
