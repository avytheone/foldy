import { bootstrapMean } from "./bootstrap.ts"
import { histogram } from "@foldy/frame/adapter"
import { fit, Glm, Ols, Pca } from "./models.ts"
import { pca, project } from "./pca.ts"
import { describe, empirical } from "./descriptive.ts"
import { fitDistribution } from "./fitting.ts"
import { correlation, correlationMatrix, covarianceMatrix } from "./correlation.ts"
import { independentTTest, pairedTTest, tTest } from "./means.ts"
import { binomialTest, chiSquareTest, fisherExact } from "./counts.ts"
import { kruskalWallis, mannWhitney, wilcoxon } from "./ranks.ts"
import { anova, jarqueBera } from "./groups.ts"
import { adjustPValues } from "./adjustment.ts"
import { contrast, glm, ols } from "./regression.ts"
import { estimate, predict } from "./prediction.ts"
import { olsInfluence } from "./influence.ts"
import { wald } from "./wald.ts"
import { autocorrelation, kolmogorovSmirnov } from "./diagnostics.ts"

export { StatsError, type StatsErrorReason } from "./error.ts"
export { Distribution, type ProbabilityDistribution, type ContinuousDistribution, type DiscreteDistribution } from "./distribution.ts"
export type { BootstrapMeanOptions, BootstrapMeanResult, FrameBootstrapMeanOptions, FrameBootstrapMeanResult } from "./bootstrap.ts"
export type { HistogramOptions } from "@foldy/frame/adapter"
export type { GlmModel, NamedGlm, NamedOls, NamedPca, OlsModel, PcaModel } from "./models.ts"
export type { Current, ModelDefinition } from "./internal/declaration.ts"
export type { PcaAxis, PcaFit, PcaOptions } from "./pca.ts"
export type { DescribeOptions, Description, EmpiricalDistribution } from "./descriptive.ts"
export type { DistributionFit, FitDistributionOptions, FitFamily } from "./fitting.ts"
export type { Correlation, CorrelationMethod, CorrelationOptions, CorrelationMatrixOptions, CovarianceMatrixOptions, Matrix, MatrixOptions } from "./correlation.ts"
export type { TTestOptions, TTestResult, IndependentTTestOptions, IndependentTTestResult } from "./means.ts"
export type { BinomialTestOptions, BinomialTestResult, ChiSquareOptions, ChiSquareResult, FisherExactResult } from "./counts.ts"
export type { RankMethod, RankTestOptions, MannWhitneyResult, WilcoxonResult, KruskalWallisResult } from "./ranks.ts"
export type { AnovaResult, JarqueBeraResult } from "./groups.ts"
export type { AdjustmentOptions } from "./adjustment.ts"
export type { Coefficient, Constraint, ContrastOptions, GlmFamily, GlmFit, GlmOptions, OlsFit, OlsOptions, RegressionFit } from "./regression.ts"
export type { Influence, InfluenceOptions, OlsInfluence } from "./influence.ts"
export type { WaldResult } from "./wald.ts"
export type { Estimate, EstimateOptions } from "./prediction.ts"
export type { Autocorrelation, AutocorrelationOptions, LagDiagnostic, KolmogorovSmirnovOptions, KolmogorovSmirnovResult } from "./diagnostics.ts"
export type { Alternative, ConfidenceInterval, ConfidenceOptions, TestOptions, TestResult } from "./internal/inference.ts"
export type { Column, Columns, NumericColumns, Selector, WithFields } from "./adapter.ts"
export type { Analysis, Category, SampleOptions, SampleSize, Scored, Statistic } from "./internal/sample.ts"

export const Stats = {
  /** Summarize a measurement with linear quartiles, dispersion and adjusted shape statistics. */
  describe,
  /** Fit an empirical distribution over the observed values, including ties. */
  empirical,
  /** Estimate a distribution by maximum likelihood and return a reusable law. */
  fitDistribution,
  /** Pearson's r, Spearman's rank correlation or Kendall's tau-b over complete pairs. */
  correlation,
  /** Correlations on a single complete sample. Constant columns produce null cells. */
  correlationMatrix,
  /** Symmetric covariance matrix on a single complete sample. */
  covarianceMatrix,
  /** Test a mean against nullValue (zero by default). */
  tTest,
  /** Test the mean difference x − y within matched rows. */
  pairedTTest,
  /** Compare mean(value | group) − mean(value | !group). Defaults to Welch's unequal-variance test. */
  independentTTest,
  /** Exact test of a success probability, with a Clopper–Pearson interval. */
  binomialTest,
  /** Pearson chi-square test of independence. Reports the expected cell counts. */
  chiSquareTest,
  /** Fisher's conditional exact test on two boolean columns. */
  fisherExact,
  /** Compare independent groups by rank. The true group is the first sample. */
  mannWhitney,
  /** Signed ranks of nonzero matched differences x − y. */
  wilcoxon,
  /** One-way F test for independent groups with equal variances. */
  anova,
  /** Compare rank distributions across independent groups, with tie correction. */
  kruskalWallis,
  /** Large-sample normality test based on skewness and excess kurtosis. */
  jarqueBera,
  /** Compare the empirical CDF to a specified continuous distribution. Two-sided asymptotic inference. */
  kolmogorovSmirnov,
  /** ACF, PACF and Ljung–Box statistics on an evenly spaced series. */
  autocorrelation,
  /** Adjust a family of p-values, preserving its original order. */
  adjustPValues,
  /** Declare a versioned linear model with separate training and prediction inputs. */
  Ols,
  /** Declare a binomial or Poisson model with optional exposure for counts. */
  Glm,
  /** Declare principal components with training-only ordering keys. */
  Pca,
  /** Fit a declaration directly or in a frame pipeline. */
  fit,
  /** Fit ordinary least squares with classical or HC3 standard errors. */
  ols,
  /** Fit least squares once and get a local frame of keyed influence diagnostics. */
  olsInfluence,
  /** Fit a binomial logit or Poisson log-link model by iteratively reweighted least squares. */
  glm,
  /** Test a linear combination of fitted coefficients on the link scale. */
  contrast,
  /** Test linear constraints jointly, using F for OLS and chi-square for GLMs. */
  wald,
  /** Estimate a response and interval for one set of predictor values. */
  estimate,
  /** Add a fitted response to each row of a compatible frame without refitting. */
  predict,
  /** Build a group expression for counts in the specified bins. Nulls do not contribute. */
  histogram,
  /** Resample whole clusters with replacement and estimate a percentile interval for the per-row mean. */
  bootstrapMean,
  /** Fit standardized principal components on the selected columns. Requires a unique row order. */
  pca,
  /** Add scores for selected axes of a fitted model. The output columns must have fresh names. */
  project,
} as const

export declare namespace Stats {
  /** Numerical methods an analysis function can accept. Stats itself implements this interface. */
  type Engine<Methods extends keyof typeof Stats = "bootstrapMean" | "pca"> = Pick<typeof Stats, Methods>
}
