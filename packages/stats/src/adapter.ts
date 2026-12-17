// Building blocks for Foldy packages that declare their own statistical models.
export { calculation, fail, result } from "./error.ts"
export { codec, declaration, fingerprint, type Identity, owner } from "./internal/declaration.ts"
export { binaryUnit, sum } from "./internal/numbers.ts"
export { column, selecting } from "./internal/columns.ts"
export { atLeast, readSample } from "./internal/sample.ts"
export { orderedSeries, spaced } from "./internal/time.ts"
export { leastSquares } from "./internal/qr.ts"

// Portable declaration names for consumers exporting references to Stats methods.
export type { Column, Columns, FieldReader, FieldRow, Focus, NumericColumns, Selector, WithFields } from "./internal/columns.ts"
export type { Definition } from "./internal/declaration.ts"
export type { Fresh } from "./internal/sample.ts"
export type { ModelOptions } from "./internal/design.ts"
export type { Glm, Ols, Pca } from "./models.ts"
export type { OlsFields, contrast } from "./regression.ts"
export type { PcaInput, project } from "./pca.ts"
export type { estimate, predict } from "./prediction.ts"
export type { wald } from "./wald.ts"
