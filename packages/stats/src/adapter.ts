// Building blocks for Foldy packages that declare their own statistical models.
export { calculation, fail, result } from "./error.ts"
export { codec, declaration, fingerprint, type Identity, owner } from "./internal/declaration.ts"
export { binaryUnit, sum } from "./internal/numbers.ts"
export { atLeast, readSample, selecting } from "./internal/sample.ts"
export { orderedSeries, spaced } from "./internal/time.ts"
export { leastSquares } from "./internal/qr.ts"
