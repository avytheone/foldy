import type { Query } from "./adapter.ts"

/** A lazy query. A is the result row, E the source errors and R the required source services. */
export type Frame<A extends object, E = never, R = never> = Query<A, null, E, R>

/** Build a lazy plan, then pass an execution layer to the Effect or Stream that reads it. */
export * as Frame from "./api.ts"
export * as Text from "./text.ts"
export * as Num from "./num.ts"
export * as Time from "./time.ts"
