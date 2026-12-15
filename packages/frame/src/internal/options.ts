export type NonEmpty<A> = readonly [A, ...ReadonlyArray<A>]
type Simplify<A> = { [K in keyof A]: A[K] }
export type Merge<A, B> = Simplify<Omit<A, keyof B> & B>

// Capture field lists now. Invalid shapes from JavaScript fail with InvalidPlan during validation.
export const snapshotNames = (names: ReadonlyArray<string>): ReadonlyArray<string> => Array.isArray(names) ? names.slice() : names
