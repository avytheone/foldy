import { bootstrapMean } from "./bootstrap.ts"
import { histogram } from "@foldy/frame/adapter"
import { pca, project } from "./pca.ts"

export { StatsError } from "./error.ts"
export type { BootstrapMeanOptions, BootstrapMeanResult } from "./bootstrap.ts"
export type { HistogramOptions } from "@foldy/frame/adapter"
export type { PcaAxis, PcaFit, PcaOptions } from "./pca.ts"

export const Stats = {
  /** Build a group expression for counts in the specified bins. Nulls do not contribute. */
  histogram,
  /** Resample whole clusters with replacement and estimate a percentile interval for the per-row mean. */
  bootstrapMean,
  /** Fit standardized principal components to a materialized frame. Requires a unique row order. */
  pca,
  /** Add scores for selected axes of a fitted model. The output columns must have fresh names. */
  project,
} as const

export declare namespace Stats {
  /** Numerical methods an analysis function can accept. Stats itself implements this interface. */
  type Engine = Pick<typeof Stats, "bootstrapMean" | "pca">
}
