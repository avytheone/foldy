# API reference

Look up an operation, type or error by name. Compare related methods and check the requirements of each executor.

## @foldy/frame

### Sources and query shape

[`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.fromEffect`](/foldy/docs/reference/frame/Frame.fromEffect.md) · [`Frame.fromStream`](/foldy/docs/reference/frame/Frame.fromStream.md) · [`Frame.fromValues`](/foldy/docs/reference/frame/Frame.fromValues.md) · [`Frame.vary`](/foldy/docs/reference/frame/Frame.vary.md) · [`Frame.Filter`](/foldy/docs/reference/frame/Frame.Filter.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`Frame.update`](/foldy/docs/reference/frame/Frame.update.md) · [`Frame.requireValues`](/foldy/docs/reference/frame/Frame.requireValues.md)

### Order and select rows

[`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`Frame.limit`](/foldy/docs/reference/frame/Frame.limit.md) · [`Frame.slice`](/foldy/docs/reference/frame/Frame.slice.md) · [`Frame.takeAt`](/foldy/docs/reference/frame/Frame.takeAt.md) · [`Frame.indexBy`](/foldy/docs/reference/frame/Frame.indexBy.md) · [`Frame.distinct`](/foldy/docs/reference/frame/Frame.distinct.md) · [`Frame.dropDuplicates`](/foldy/docs/reference/frame/Frame.dropDuplicates.md) · [`Frame.window`](/foldy/docs/reference/frame/Frame.window.md)

### Combine and reshape

[`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.concat`](/foldy/docs/reference/frame/Frame.concat.md) · [`Frame.diff`](/foldy/docs/reference/frame/Frame.diff.md) · [`Frame.pivot`](/foldy/docs/reference/frame/Frame.pivot.md) · [`Frame.unpivot`](/foldy/docs/reference/frame/Frame.unpivot.md)

### Expressions

[`Frame.literal`](/foldy/docs/reference/frame/Frame.literal.md) · [`Frame.ifElse`](/foldy/docs/reference/frame/Frame.ifElse.md) · [`Frame.ratio`](/foldy/docs/reference/frame/Frame.ratio.md) · [`Frame.withArithmetic`](/foldy/docs/reference/frame/Frame.withArithmetic.md) · [`expr.eq`](/foldy/docs/reference/frame/expr.eq.md) · [`expr.isIn`](/foldy/docs/reference/frame/expr.isIn.md) · [`expr.fillNull`](/foldy/docs/reference/frame/expr.fillNull.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`expr.gte`](/foldy/docs/reference/frame/expr.gte.md) · [`expr.lt`](/foldy/docs/reference/frame/expr.lt.md) · [`expr.lte`](/foldy/docs/reference/frame/expr.lte.md) · [`expr.and`](/foldy/docs/reference/frame/expr.and.md) · [`expr.or`](/foldy/docs/reference/frame/expr.or.md) · [`expr.isNull`](/foldy/docs/reference/frame/expr.isNull.md) · [`expr.isNotNull`](/foldy/docs/reference/frame/expr.isNotNull.md) · [`expr.add`](/foldy/docs/reference/frame/expr.add.md) · [`expr.sub`](/foldy/docs/reference/frame/expr.sub.md) · [`expr.mul`](/foldy/docs/reference/frame/expr.mul.md) · [`expr.div`](/foldy/docs/reference/frame/expr.div.md) · [`expr.toFloat64`](/foldy/docs/reference/frame/expr.toFloat64.md) · [`expr.exp`](/foldy/docs/reference/frame/expr.exp.md) · [`expr.log`](/foldy/docs/reference/frame/expr.log.md) · [`expr.sqrt`](/foldy/docs/reference/frame/expr.sqrt.md) · [`expr.asString`](/foldy/docs/reference/frame/expr.asString.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`expr.desc`](/foldy/docs/reference/frame/expr.desc.md)

### Text, magnitude and dates

[`Text`](/foldy/docs/reference/frame/Text.md) · [`Text.trim`](/foldy/docs/reference/frame/Text.trim.md) · [`Text.upper`](/foldy/docs/reference/frame/Text.upper.md) · [`Text.lower`](/foldy/docs/reference/frame/Text.lower.md) · [`Num`](/foldy/docs/reference/frame/Num.md) · [`Num.abs`](/foldy/docs/reference/frame/Num.abs.md) · [`Time`](/foldy/docs/reference/frame/Time.md) · [`Time.parseDate`](/foldy/docs/reference/frame/Time.parseDate.md) · [`Time.parseInstant`](/foldy/docs/reference/frame/Time.parseInstant.md) · [`Time.localDate`](/foldy/docs/reference/frame/Time.localDate.md) · [`Time.CalendarDate`](/foldy/docs/reference/frame/Time.CalendarDate.md) · [`Time.Instant`](/foldy/docs/reference/frame/Time.Instant.md) · [`Time.ParseOptions`](/foldy/docs/reference/frame/Time.ParseOptions.md) · [`Time.LocalDateOptions`](/foldy/docs/reference/frame/Time.LocalDateOptions.md)

### Groups and series

[`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/docs/reference/frame/Frame.count.md) · [`Frame.countWhere`](/foldy/docs/reference/frame/Frame.countWhere.md) · [`Frame.nUnique`](/foldy/docs/reference/frame/Frame.nUnique.md) · [`Frame.share`](/foldy/docs/reference/frame/Frame.share.md) · [`Frame.sum`](/foldy/docs/reference/frame/Frame.sum.md) · [`Frame.mean`](/foldy/docs/reference/frame/Frame.mean.md) · [`Frame.variance`](/foldy/docs/reference/frame/Frame.variance.md) · [`Frame.stdDev`](/foldy/docs/reference/frame/Frame.stdDev.md) · [`Frame.covariance`](/foldy/docs/reference/frame/Frame.covariance.md) · [`Frame.correlation`](/foldy/docs/reference/frame/Frame.correlation.md) · [`Frame.min`](/foldy/docs/reference/frame/Frame.min.md) · [`Frame.max`](/foldy/docs/reference/frame/Frame.max.md) · [`Frame.weightedMean`](/foldy/docs/reference/frame/Frame.weightedMean.md) · [`Frame.series`](/foldy/docs/reference/frame/Frame.series.md) · [`Frame.quantile`](/foldy/docs/reference/frame/Frame.quantile.md)

### Field optics

[`Frame.field`](/foldy/docs/reference/frame/Frame.field.md) · [`field.name`](/foldy/docs/reference/frame/field.name.md) · [`field.lens`](/foldy/docs/reference/frame/field.lens.md) · [`field.read`](/foldy/docs/reference/frame/field.read.md) · [`field.over`](/foldy/docs/reference/frame/field.over.md) · [`field.when`](/foldy/docs/reference/frame/field.when.md) · [`selection.over`](/foldy/docs/reference/frame/selection.over.md)

### Execution and snapshots

[`Frame.explain`](/foldy/docs/reference/frame/Frame.explain.md) · [`Frame.check`](/foldy/docs/reference/frame/Frame.check.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.preview`](/foldy/docs/reference/frame/Frame.preview.md) · [`Frame.stream`](/foldy/docs/reference/frame/Frame.stream.md) · [`Frame.run`](/foldy/docs/reference/frame/Frame.run.md) · [`Frame.write`](/foldy/docs/reference/frame/Frame.write.md) · [`Frame.fileTarget`](/foldy/docs/reference/frame/Frame.fileTarget.md) · [`Frame.materialize`](/foldy/docs/reference/frame/Frame.materialize.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md) · [`Frame.Executor.make`](/foldy/docs/reference/frame/Frame.Executor.make.md) · [`Frame.Executor.of`](/foldy/docs/reference/frame/Frame.Executor.of.md)

### Errors

[`Frame.DataViolation`](/foldy/docs/reference/frame/Frame.DataViolation.md) · [`Frame.ExecutionFailed`](/foldy/docs/reference/frame/Frame.ExecutionFailed.md) · [`Frame.ExpiredMaterialization`](/foldy/docs/reference/frame/Frame.ExpiredMaterialization.md) · [`Frame.ExportDenied`](/foldy/docs/reference/frame/Frame.ExportDenied.md) · [`Frame.InvalidPlan`](/foldy/docs/reference/frame/Frame.InvalidPlan.md) · [`Frame.OutputLimitExceeded`](/foldy/docs/reference/frame/Frame.OutputLimitExceeded.md) · [`Frame.TargetExists`](/foldy/docs/reference/frame/Frame.TargetExists.md) · [`Frame.UnsupportedOperation`](/foldy/docs/reference/frame/Frame.UnsupportedOperation.md)

### Types

[`Frame.CollectOptions`](/foldy/docs/reference/frame/Frame.CollectOptions.md) · [`Frame.DiffRow`](/foldy/docs/reference/frame/Frame.DiffRow.md) · [`Frame.Error`](/foldy/docs/reference/frame/Frame.Error.md) · [`Frame.ExecutorService`](/foldy/docs/reference/frame/Frame.ExecutorService.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Failure`](/foldy/docs/reference/frame/Frame.Failure.md) · [`Frame.Field`](/foldy/docs/reference/frame/Frame.Field-type.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Frame.FieldSelection`](/foldy/docs/reference/frame/Frame.FieldSelection.md) · [`Frame.FieldUpdate`](/foldy/docs/reference/frame/Frame.FieldUpdate.md) · [`Frame.Grouped`](/foldy/docs/reference/frame/Frame.Grouped.md) · [`Frame.JoinCardinality`](/foldy/docs/reference/frame/Frame.JoinCardinality.md) · [`Frame.Materialized`](/foldy/docs/reference/frame/Frame.Materialized.md) · [`Frame.PlanNodeView`](/foldy/docs/reference/frame/Frame.PlanNodeView.md) · [`Frame.PlanView`](/foldy/docs/reference/frame/Frame.PlanView.md) · [`Frame.PreviewOptions`](/foldy/docs/reference/frame/Frame.PreviewOptions.md) · [`Frame.QuantileOptions`](/foldy/docs/reference/frame/Frame.QuantileOptions.md) · [`Frame.Row`](/foldy/docs/reference/frame/Frame.Row.md) · [`Frame.Series`](/foldy/docs/reference/frame/Frame.Series-type.md) · [`Frame.Services`](/foldy/docs/reference/frame/Frame.Services.md) · [`Frame.SortKey`](/foldy/docs/reference/frame/Frame.SortKey.md) · [`Frame.Target`](/foldy/docs/reference/frame/Frame.Target.md) · [`Frame.Transform`](/foldy/docs/reference/frame/Frame.Transform.md) · [`Frame.VarianceOptions`](/foldy/docs/reference/frame/Frame.VarianceOptions.md)

## @foldy/frame/selection

### Operations

[`condition.select`](/foldy/docs/reference/frame/selection/condition.select.md) · [`Selection`](/foldy/docs/reference/frame/selection/Selection.md) · [`Selection.slice`](/foldy/docs/reference/frame/selection/Selection.slice.md) · [`Selection.takeAt`](/foldy/docs/reference/frame/selection/Selection.takeAt.md) · [`Selection.where`](/foldy/docs/reference/frame/selection/Selection.where.md) · [`Selection.withOptics`](/foldy/docs/reference/frame/selection/Selection.withOptics.md)

### Types

[`Condition`](/foldy/docs/reference/frame/selection/Condition.md) · [`Matching`](/foldy/docs/reference/frame/selection/Matching.md) · [`PositionSelection`](/foldy/docs/reference/frame/selection/PositionSelection.md) · [`SelectFields`](/foldy/docs/reference/frame/selection/SelectFields.md) · [`WithOptics`](/foldy/docs/reference/frame/selection/WithOptics.md)

### Re-exports · Types

[`Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Field`](/foldy/docs/reference/frame/Frame.Field-type.md) · [`Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`FieldSelection`](/foldy/docs/reference/frame/Frame.FieldSelection.md) · [`FieldUpdate`](/foldy/docs/reference/frame/Frame.FieldUpdate.md)

## @foldy/io

### Read

[`Source`](/foldy/docs/reference/io/Source.md) · [`Source.csv`](/foldy/docs/reference/io/Source.csv.md) · [`Source.jsonl`](/foldy/docs/reference/io/Source.jsonl.md) · [`isLocalFilePath`](/foldy/docs/reference/io/isLocalFilePath.md)

### Write

[`Destination`](/foldy/docs/reference/io/Destination.md) · [`Destination.jsonl`](/foldy/docs/reference/io/Destination.jsonl.md) · [`Destination.csv`](/foldy/docs/reference/io/Destination.csv.md) · [`FileWriter`](/foldy/docs/reference/io/FileWriter.md) · [`FileWriter.layer`](/foldy/docs/reference/io/FileWriter.layer.md) · [`FileWriter.sink`](/foldy/docs/reference/io/FileWriter.sink.md) · [`FileWriter.make`](/foldy/docs/reference/io/FileWriter.make.md) · [`FileWriter.of`](/foldy/docs/reference/io/FileWriter.of.md)

### Parquet

[`Parquet`](/foldy/docs/reference/io/Parquet.md) · [`Parquet.scan`](/foldy/docs/reference/io/Parquet.scan.md) · [`Parquet.target`](/foldy/docs/reference/io/Parquet.target.md)

### Errors

[`RecordError`](/foldy/docs/reference/io/RecordError.md) · [`SourceError`](/foldy/docs/reference/io/SourceError.md) · [`WriteError`](/foldy/docs/reference/io/WriteError.md)

### Types

[`ByteDestination`](/foldy/docs/reference/io/ByteDestination.md) · [`ByteSource`](/foldy/docs/reference/io/ByteSource.md) · [`CsvDestinationOptions`](/foldy/docs/reference/io/CsvDestinationOptions.md) · [`CsvOptions`](/foldy/docs/reference/io/CsvOptions.md) · [`FileError`](/foldy/docs/reference/io/FileError.md) · [`FileTarget`](/foldy/docs/reference/io/FileTarget.md) · [`FileWriterService`](/foldy/docs/reference/io/FileWriterService.md) · [`JsonlDestinationOptions`](/foldy/docs/reference/io/JsonlDestinationOptions.md) · [`JsonlOptions`](/foldy/docs/reference/io/JsonlOptions.md) · [`RecordAddress`](/foldy/docs/reference/io/RecordAddress.md) · [`StagedFile`](/foldy/docs/reference/io/StagedFile.md)

## @foldy/io/files

### Operations

[`parquetKind`](/foldy/docs/reference/io/files/parquetKind.md)

### Re-exports · Values

[`FileWriter`](/foldy/docs/reference/io/FileWriter.md) · [`isLocalFilePath`](/foldy/docs/reference/io/isLocalFilePath.md) · [`Parquet`](/foldy/docs/reference/io/Parquet.md)

### Re-exports · Types

[`FileError`](/foldy/docs/reference/io/FileError.md) · [`FileTarget`](/foldy/docs/reference/io/FileTarget.md) · [`FileWriterService`](/foldy/docs/reference/io/FileWriterService.md) · [`StagedFile`](/foldy/docs/reference/io/StagedFile.md)

## @foldy/io/node

### Operations

[`NodeFiles`](/foldy/docs/reference/io/node/NodeFiles.md) · [`NodeFiles.layer`](/foldy/docs/reference/io/node/NodeFiles.layer.md) · [`NodeFiles.layerFileSystem`](/foldy/docs/reference/io/node/NodeFiles.layerFileSystem.md) · [`NodeFiles.layerWriter`](/foldy/docs/reference/io/node/NodeFiles.layerWriter.md)

## @foldy/polars

### Operations

[`Polars`](/foldy/docs/reference/polars/Polars.md) · [`Polars.layer`](/foldy/docs/reference/polars/Polars.layer.md) · [`Polars.layerReadOnly`](/foldy/docs/reference/polars/Polars.layerReadOnly.md) · [`Polars.layerWithoutDependencies`](/foldy/docs/reference/polars/Polars.layerWithoutDependencies.md)

## @foldy/quality

### Data quality

[`Quality`](/foldy/docs/reference/quality/Quality.md) · [`Quality.profile`](/foldy/docs/reference/quality/Quality.profile.md) · [`Quality.assess`](/foldy/docs/reference/quality/Quality.assess.md) · [`Quality.diff`](/foldy/docs/reference/quality/Quality.diff.md) · [`Quality.enforce`](/foldy/docs/reference/quality/Quality.enforce.md)

### Errors

[`QualityRejected`](/foldy/docs/reference/quality/QualityRejected.md)

### Types

[`Quality.Check`](/foldy/docs/reference/quality/Quality.Check.md) · [`Quality.ColumnProfile`](/foldy/docs/reference/quality/Quality.ColumnProfile.md) · [`Quality.ColumnRules`](/foldy/docs/reference/quality/Quality.ColumnRules.md) · [`Quality.Difference`](/foldy/docs/reference/quality/Quality.Difference.md) · [`Quality.IncompatibleProfiles`](/foldy/docs/reference/quality/Quality.IncompatibleProfiles.md) · [`Quality.Profile`](/foldy/docs/reference/quality/Quality.Profile-type.md) · [`Quality.Report`](/foldy/docs/reference/quality/Quality.Report.md) · [`Quality.Rules`](/foldy/docs/reference/quality/Quality.Rules.md)

## @foldy/stats

### Samples and estimates

[`Stats`](/foldy/docs/reference/stats/Stats.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Stats.empirical`](/foldy/docs/reference/stats/Stats.empirical.md) · [`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`Stats.histogram`](/foldy/docs/reference/stats/Stats.histogram.md) · [`Stats.bootstrapMean`](/foldy/docs/reference/stats/Stats.bootstrapMean.md) · [`Stats.correlation`](/foldy/docs/reference/stats/Stats.correlation.md) · [`Stats.correlationMatrix`](/foldy/docs/reference/stats/Stats.correlationMatrix.md) · [`Stats.covarianceMatrix`](/foldy/docs/reference/stats/Stats.covarianceMatrix.md) · [`Stats.autocorrelation`](/foldy/docs/reference/stats/Stats.autocorrelation.md)

### Hypothesis tests

[`Stats.tTest`](/foldy/docs/reference/stats/Stats.tTest.md) · [`Stats.pairedTTest`](/foldy/docs/reference/stats/Stats.pairedTTest.md) · [`Stats.independentTTest`](/foldy/docs/reference/stats/Stats.independentTTest.md) · [`Stats.binomialTest`](/foldy/docs/reference/stats/Stats.binomialTest.md) · [`Stats.chiSquareTest`](/foldy/docs/reference/stats/Stats.chiSquareTest.md) · [`Stats.fisherExact`](/foldy/docs/reference/stats/Stats.fisherExact.md) · [`Stats.mannWhitney`](/foldy/docs/reference/stats/Stats.mannWhitney.md) · [`Stats.wilcoxon`](/foldy/docs/reference/stats/Stats.wilcoxon.md) · [`Stats.anova`](/foldy/docs/reference/stats/Stats.anova.md) · [`Stats.kruskalWallis`](/foldy/docs/reference/stats/Stats.kruskalWallis.md) · [`Stats.jarqueBera`](/foldy/docs/reference/stats/Stats.jarqueBera.md) · [`Stats.kolmogorovSmirnov`](/foldy/docs/reference/stats/Stats.kolmogorovSmirnov.md) · [`Stats.adjustPValues`](/foldy/docs/reference/stats/Stats.adjustPValues.md)

### Models and diagnostics

[`Stats.Ols`](/foldy/docs/reference/stats/Stats.Ols-model.md) · [`Stats.Glm`](/foldy/docs/reference/stats/Stats.Glm-model.md) · [`Stats.Pca`](/foldy/docs/reference/stats/Stats.Pca-model.md) · [`Stats.fit`](/foldy/docs/reference/stats/Stats.fit.md) · [`Stats.ols`](/foldy/docs/reference/stats/Stats.ols.md) · [`Stats.glm`](/foldy/docs/reference/stats/Stats.glm.md) · [`Stats.olsInfluence`](/foldy/docs/reference/stats/Stats.olsInfluence.md) · [`Stats.contrast`](/foldy/docs/reference/stats/Stats.contrast.md) · [`Stats.wald`](/foldy/docs/reference/stats/Stats.wald.md) · [`Stats.estimate`](/foldy/docs/reference/stats/Stats.estimate.md) · [`Stats.predict`](/foldy/docs/reference/stats/Stats.predict.md) · [`Stats.pca`](/foldy/docs/reference/stats/Stats.pca.md) · [`Stats.project`](/foldy/docs/reference/stats/Stats.project.md)

### Probability distributions

[`Distribution`](/foldy/docs/reference/stats/Distribution.md) · [`Distribution.normal`](/foldy/docs/reference/stats/Distribution.normal.md) · [`Distribution.logNormal`](/foldy/docs/reference/stats/Distribution.logNormal.md) · [`Distribution.uniform`](/foldy/docs/reference/stats/Distribution.uniform.md) · [`Distribution.exponential`](/foldy/docs/reference/stats/Distribution.exponential.md) · [`Distribution.gamma`](/foldy/docs/reference/stats/Distribution.gamma.md) · [`Distribution.beta`](/foldy/docs/reference/stats/Distribution.beta.md) · [`Distribution.weibull`](/foldy/docs/reference/stats/Distribution.weibull.md) · [`Distribution.studentT`](/foldy/docs/reference/stats/Distribution.studentT.md) · [`Distribution.chiSquare`](/foldy/docs/reference/stats/Distribution.chiSquare.md) · [`Distribution.f`](/foldy/docs/reference/stats/Distribution.f.md) · [`Distribution.bernoulli`](/foldy/docs/reference/stats/Distribution.bernoulli.md) · [`Distribution.binomial`](/foldy/docs/reference/stats/Distribution.binomial.md) · [`Distribution.poisson`](/foldy/docs/reference/stats/Distribution.poisson.md) · [`Distribution.geometric`](/foldy/docs/reference/stats/Distribution.geometric.md) · [`Distribution.negativeBinomial`](/foldy/docs/reference/stats/Distribution.negativeBinomial.md) · [`law.cdf`](/foldy/docs/reference/stats/law.cdf.md) · [`law.survival`](/foldy/docs/reference/stats/law.survival.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`law.inverseSurvival`](/foldy/docs/reference/stats/law.inverseSurvival.md) · [`law.draw`](/foldy/docs/reference/stats/law.draw.md) · [`law.sample`](/foldy/docs/reference/stats/law.sample.md) · [`law.pdf`](/foldy/docs/reference/stats/law.pdf.md) · [`law.logPdf`](/foldy/docs/reference/stats/law.logPdf.md) · [`law.pmf`](/foldy/docs/reference/stats/law.pmf.md) · [`law.logPmf`](/foldy/docs/reference/stats/law.logPmf.md)

### Errors

[`StatsError`](/foldy/docs/reference/stats/StatsError.md)

### Types

[`AdjustmentOptions`](/foldy/docs/reference/stats/AdjustmentOptions.md) · [`Alternative`](/foldy/docs/reference/stats/Alternative.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`AnovaResult`](/foldy/docs/reference/stats/AnovaResult.md) · [`Autocorrelation`](/foldy/docs/reference/stats/Autocorrelation.md) · [`AutocorrelationOptions`](/foldy/docs/reference/stats/AutocorrelationOptions.md) · [`BinomialTestOptions`](/foldy/docs/reference/stats/BinomialTestOptions.md) · [`BinomialTestResult`](/foldy/docs/reference/stats/BinomialTestResult.md) · [`BootstrapMeanOptions`](/foldy/docs/reference/stats/BootstrapMeanOptions.md) · [`BootstrapMeanResult`](/foldy/docs/reference/stats/BootstrapMeanResult.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`ChiSquareOptions`](/foldy/docs/reference/stats/ChiSquareOptions.md) · [`ChiSquareResult`](/foldy/docs/reference/stats/ChiSquareResult.md) · [`Coefficient`](/foldy/docs/reference/stats/Coefficient.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`Columns`](/foldy/docs/reference/stats/Columns.md) · [`ConfidenceInterval`](/foldy/docs/reference/stats/ConfidenceInterval.md) · [`ConfidenceOptions`](/foldy/docs/reference/stats/ConfidenceOptions.md) · [`Constraint`](/foldy/docs/reference/stats/Constraint.md) · [`ContinuousDistribution`](/foldy/docs/reference/stats/ContinuousDistribution.md) · [`ContrastOptions`](/foldy/docs/reference/stats/ContrastOptions.md) · [`Correlation`](/foldy/docs/reference/stats/Correlation.md) · [`CorrelationMatrixOptions`](/foldy/docs/reference/stats/CorrelationMatrixOptions.md) · [`CorrelationMethod`](/foldy/docs/reference/stats/CorrelationMethod.md) · [`CorrelationOptions`](/foldy/docs/reference/stats/CorrelationOptions.md) · [`CovarianceMatrixOptions`](/foldy/docs/reference/stats/CovarianceMatrixOptions.md) · [`Current`](/foldy/docs/reference/stats/Current.md) · [`DescribeOptions`](/foldy/docs/reference/stats/DescribeOptions.md) · [`Description`](/foldy/docs/reference/stats/Description.md) · [`DiscreteDistribution`](/foldy/docs/reference/stats/DiscreteDistribution.md) · [`DistributionFit`](/foldy/docs/reference/stats/DistributionFit.md) · [`EmpiricalDistribution`](/foldy/docs/reference/stats/EmpiricalDistribution.md) · [`Estimate`](/foldy/docs/reference/stats/Estimate.md) · [`EstimateOptions`](/foldy/docs/reference/stats/EstimateOptions.md) · [`FisherExactResult`](/foldy/docs/reference/stats/FisherExactResult.md) · [`FitDistributionOptions`](/foldy/docs/reference/stats/FitDistributionOptions.md) · [`FitFamily`](/foldy/docs/reference/stats/FitFamily.md) · [`FrameBootstrapMeanOptions`](/foldy/docs/reference/stats/FrameBootstrapMeanOptions.md) · [`FrameBootstrapMeanResult`](/foldy/docs/reference/stats/FrameBootstrapMeanResult.md) · [`GlmFamily`](/foldy/docs/reference/stats/GlmFamily.md) · [`GlmFit`](/foldy/docs/reference/stats/GlmFit.md) · [`GlmModel`](/foldy/docs/reference/stats/GlmModel.md) · [`GlmOptions`](/foldy/docs/reference/stats/GlmOptions.md) · [`HistogramOptions`](/foldy/docs/reference/stats/HistogramOptions.md) · [`IndependentTTestOptions`](/foldy/docs/reference/stats/IndependentTTestOptions.md) · [`IndependentTTestResult`](/foldy/docs/reference/stats/IndependentTTestResult.md) · [`Influence`](/foldy/docs/reference/stats/Influence.md) · [`InfluenceOptions`](/foldy/docs/reference/stats/InfluenceOptions.md) · [`JarqueBeraResult`](/foldy/docs/reference/stats/JarqueBeraResult.md) · [`KolmogorovSmirnovOptions`](/foldy/docs/reference/stats/KolmogorovSmirnovOptions.md) · [`KolmogorovSmirnovResult`](/foldy/docs/reference/stats/KolmogorovSmirnovResult.md) · [`KruskalWallisResult`](/foldy/docs/reference/stats/KruskalWallisResult.md) · [`LagDiagnostic`](/foldy/docs/reference/stats/LagDiagnostic.md) · [`MannWhitneyResult`](/foldy/docs/reference/stats/MannWhitneyResult.md) · [`Matrix`](/foldy/docs/reference/stats/Matrix.md) · [`MatrixOptions`](/foldy/docs/reference/stats/MatrixOptions.md) · [`ModelDefinition`](/foldy/docs/reference/stats/ModelDefinition.md) · [`NamedGlm`](/foldy/docs/reference/stats/NamedGlm.md) · [`NamedOls`](/foldy/docs/reference/stats/NamedOls.md) · [`NamedPca`](/foldy/docs/reference/stats/NamedPca.md) · [`NumericColumns`](/foldy/docs/reference/stats/NumericColumns.md) · [`OlsFit`](/foldy/docs/reference/stats/OlsFit.md) · [`OlsInfluence`](/foldy/docs/reference/stats/OlsInfluence.md) · [`OlsModel`](/foldy/docs/reference/stats/OlsModel.md) · [`OlsOptions`](/foldy/docs/reference/stats/OlsOptions.md) · [`PcaAxis`](/foldy/docs/reference/stats/PcaAxis.md) · [`PcaFit`](/foldy/docs/reference/stats/PcaFit.md) · [`PcaModel`](/foldy/docs/reference/stats/PcaModel.md) · [`PcaOptions`](/foldy/docs/reference/stats/PcaOptions.md) · [`ProbabilityDistribution`](/foldy/docs/reference/stats/ProbabilityDistribution.md) · [`RankMethod`](/foldy/docs/reference/stats/RankMethod.md) · [`RankTestOptions`](/foldy/docs/reference/stats/RankTestOptions.md) · [`RegressionFit`](/foldy/docs/reference/stats/RegressionFit.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`SampleSize`](/foldy/docs/reference/stats/SampleSize.md) · [`Scored`](/foldy/docs/reference/stats/Scored.md) · [`Selector`](/foldy/docs/reference/stats/Selector.md) · [`Statistic`](/foldy/docs/reference/stats/Statistic.md) · [`Stats.Engine`](/foldy/docs/reference/stats/Stats.Engine.md) · [`StatsErrorReason`](/foldy/docs/reference/stats/StatsErrorReason.md) · [`TestOptions`](/foldy/docs/reference/stats/TestOptions.md) · [`TestResult`](/foldy/docs/reference/stats/TestResult.md) · [`TTestOptions`](/foldy/docs/reference/stats/TTestOptions.md) · [`TTestResult`](/foldy/docs/reference/stats/TTestResult.md) · [`WaldResult`](/foldy/docs/reference/stats/WaldResult.md) · [`WilcoxonResult`](/foldy/docs/reference/stats/WilcoxonResult.md) · [`WithFields`](/foldy/docs/reference/stats/WithFields.md)

## @foldy/forecast

### Time series

[`Forecast`](/foldy/docs/reference/forecast/Forecast.md) · [`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md) · [`Forecast.Mean`](/foldy/docs/reference/forecast/Forecast.Mean.md) · [`Forecast.Naive`](/foldy/docs/reference/forecast/Forecast.Naive.md) · [`Forecast.Drift`](/foldy/docs/reference/forecast/Forecast.Drift.md) · [`Forecast.MovingAverage`](/foldy/docs/reference/forecast/Forecast.MovingAverage.md) · [`Forecast.SeasonalNaive`](/foldy/docs/reference/forecast/Forecast.SeasonalNaive.md) · [`Forecast.Ses`](/foldy/docs/reference/forecast/Forecast.Ses.md) · [`Forecast.Holt`](/foldy/docs/reference/forecast/Forecast.Holt.md) · [`Forecast.HoltWinters`](/foldy/docs/reference/forecast/Forecast.HoltWinters.md) · [`Forecast.Arima`](/foldy/docs/reference/forecast/Forecast.Arima.md) · [`Forecast.fit`](/foldy/docs/reference/forecast/Forecast.fit.md) · [`Forecast.backtest`](/foldy/docs/reference/forecast/Forecast.backtest.md)

### Types

[`Accuracy`](/foldy/docs/reference/forecast/Accuracy.md) · [`ArimaOptions`](/foldy/docs/reference/forecast/ArimaOptions.md) · [`Backtest`](/foldy/docs/reference/forecast/Backtest.md) · [`BacktestMethod`](/foldy/docs/reference/forecast/BacktestMethod.md) · [`BacktestOptions`](/foldy/docs/reference/forecast/BacktestOptions.md) · [`CheckedPrediction`](/foldy/docs/reference/forecast/CheckedPrediction.md) · [`CheckedTotal`](/foldy/docs/reference/forecast/CheckedTotal.md) · [`ErrorMetrics`](/foldy/docs/reference/forecast/ErrorMetrics.md) · [`FitMethod`](/foldy/docs/reference/forecast/FitMethod.md) · [`FittedForecast`](/foldy/docs/reference/forecast/FittedForecast.md) · [`ForecastConstructor`](/foldy/docs/reference/forecast/ForecastConstructor.md) · [`ForecastModel`](/foldy/docs/reference/forecast/ForecastModel.md) · [`ForecastSnapshot`](/foldy/docs/reference/forecast/ForecastSnapshot.md) · [`ForecastTotal`](/foldy/docs/reference/forecast/ForecastTotal.md) · [`HoltOptions`](/foldy/docs/reference/forecast/HoltOptions.md) · [`HoltWintersOptions`](/foldy/docs/reference/forecast/HoltWintersOptions.md) · [`Method`](/foldy/docs/reference/forecast/Method.md) · [`Parameters`](/foldy/docs/reference/forecast/Parameters.md) · [`Prediction`](/foldy/docs/reference/forecast/Prediction.md) · [`PredictOptions`](/foldy/docs/reference/forecast/PredictOptions.md) · [`SeasonalOptions`](/foldy/docs/reference/forecast/SeasonalOptions.md) · [`SeriesBuilder`](/foldy/docs/reference/forecast/SeriesBuilder.md) · [`SeriesInput`](/foldy/docs/reference/forecast/SeriesInput.md) · [`SeriesOptions`](/foldy/docs/reference/forecast/SeriesOptions.md) · [`SesOptions`](/foldy/docs/reference/forecast/SesOptions.md)

## @foldy/frame/adapter

### Operations

[`decodedStream`](/foldy/docs/reference/frame/adapter/decodedStream.md) · [`expressionNode`](/foldy/docs/reference/frame/adapter/expressionNode.md) · [`extendFloat64`](/foldy/docs/reference/frame/adapter/extendFloat64.md) · [`external`](/foldy/docs/reference/frame/adapter/external.md) · [`Float64Moments.pairwise`](/foldy/docs/reference/frame/adapter/Float64Moments.pairwise.md) · [`floatUnits`](/foldy/docs/reference/frame/adapter/floatUnits.md) · [`fromUnits`](/foldy/docs/reference/frame/adapter/fromUnits.md) · [`interpolateFinite`](/foldy/docs/reference/frame/adapter/interpolateFinite.md) · [`nearestRankIndex`](/foldy/docs/reference/frame/adapter/nearestRankIndex.md) · [`rowExpressionScope`](/foldy/docs/reference/frame/adapter/rowExpressionScope.md) · [`selectFloat64`](/foldy/docs/reference/frame/adapter/selectFloat64.md) · [`validateAddress`](/foldy/docs/reference/frame/adapter/validateAddress.md) · [`validateDropDuplicates`](/foldy/docs/reference/frame/adapter/validateDropDuplicates.md) · [`validateJoin`](/foldy/docs/reference/frame/adapter/validateJoin.md) · [`validateMembership`](/foldy/docs/reference/frame/adapter/validateMembership.md) · [`validateMoment`](/foldy/docs/reference/frame/adapter/validateMoment.md) · [`validateTime`](/foldy/docs/reference/frame/adapter/validateTime.md) · [`validateWindowNode`](/foldy/docs/reference/frame/adapter/validateWindowNode.md)

### Classes

[`Float64Moments`](/foldy/docs/reference/frame/adapter/Float64Moments.md)

### Types

[`Address`](/foldy/docs/reference/frame/adapter/Address.md) · [`ColumnSchemas`](/foldy/docs/reference/frame/adapter/ColumnSchemas.md) · [`ExprValue`](/foldy/docs/reference/frame/adapter/ExprValue.md) · [`ExternalSource`](/foldy/docs/reference/frame/adapter/ExternalSource.md) · [`IndexAtom`](/foldy/docs/reference/frame/adapter/IndexAtom.md) · [`LagWindow`](/foldy/docs/reference/frame/adapter/LagWindow.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md) · [`MaterializedPlan`](/foldy/docs/reference/frame/adapter/MaterializedPlan.md) · [`MomentSpec`](/foldy/docs/reference/frame/adapter/MomentSpec.md) · [`NamedFilter`](/foldy/docs/reference/frame/adapter/NamedFilter.md) · [`Operation`](/foldy/docs/reference/frame/adapter/Operation.md) · [`Output`](/foldy/docs/reference/frame/adapter/Output.md) · [`Plan`](/foldy/docs/reference/frame/adapter/Plan.md) · [`QuantileSpec`](/foldy/docs/reference/frame/adapter/QuantileSpec.md) · [`Query`](/foldy/docs/reference/frame/adapter/Query.md) · [`RequiredColumns`](/foldy/docs/reference/frame/adapter/RequiredColumns.md) · [`RowExpressionScope`](/foldy/docs/reference/frame/adapter/RowExpressionScope-type.md) · [`ScalarNode`](/foldy/docs/reference/frame/adapter/ScalarNode.md) · [`ScopedColumns`](/foldy/docs/reference/frame/adapter/ScopedColumns.md) · [`SeriesPlan`](/foldy/docs/reference/frame/adapter/SeriesPlan.md) · [`StoredTable`](/foldy/docs/reference/frame/adapter/StoredTable.md) · [`WholePartitionWindow`](/foldy/docs/reference/frame/adapter/WholePartitionWindow.md)

### Re-exports · Values

[`histogram`](/foldy/docs/reference/stats/Stats.histogram.md)

### Re-exports · Types

[`CollectOptions`](/foldy/docs/reference/frame/Frame.CollectOptions.md) · [`DataViolation`](/foldy/docs/reference/frame/Frame.DataViolation.md) · [`DiffRow`](/foldy/docs/reference/frame/Frame.DiffRow.md) · [`Error`](/foldy/docs/reference/frame/Frame.Error.md) · [`ExecutionFailed`](/foldy/docs/reference/frame/Frame.ExecutionFailed.md) · [`Executor`](/foldy/docs/reference/frame/Frame.Executor.md) · [`ExecutorService`](/foldy/docs/reference/frame/Frame.ExecutorService.md) · [`ExpiredMaterialization`](/foldy/docs/reference/frame/Frame.ExpiredMaterialization.md) · [`ExportDenied`](/foldy/docs/reference/frame/Frame.ExportDenied.md) · [`Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Failure`](/foldy/docs/reference/frame/Frame.Failure.md) · [`Field`](/foldy/docs/reference/frame/Frame.Field-type.md) · [`Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`FieldSelection`](/foldy/docs/reference/frame/Frame.FieldSelection.md) · [`FieldUpdate`](/foldy/docs/reference/frame/Frame.FieldUpdate.md) · [`Grouped`](/foldy/docs/reference/frame/Frame.Grouped.md) · [`HistogramOptions`](/foldy/docs/reference/stats/HistogramOptions.md) · [`InvalidPlan`](/foldy/docs/reference/frame/Frame.InvalidPlan.md) · [`JoinCardinality`](/foldy/docs/reference/frame/Frame.JoinCardinality.md) · [`Materialized`](/foldy/docs/reference/frame/Frame.Materialized.md) · [`OutputLimitExceeded`](/foldy/docs/reference/frame/Frame.OutputLimitExceeded.md) · [`PlanNodeView`](/foldy/docs/reference/frame/Frame.PlanNodeView.md) · [`PlanView`](/foldy/docs/reference/frame/Frame.PlanView.md) · [`PreviewOptions`](/foldy/docs/reference/frame/Frame.PreviewOptions.md) · [`QuantileOptions`](/foldy/docs/reference/frame/Frame.QuantileOptions.md) · [`Row`](/foldy/docs/reference/frame/Frame.Row.md) · [`Series`](/foldy/docs/reference/frame/Frame.Series-type.md) · [`Services`](/foldy/docs/reference/frame/Frame.Services.md) · [`SortKey`](/foldy/docs/reference/frame/Frame.SortKey.md) · [`Target`](/foldy/docs/reference/frame/Frame.Target.md) · [`TargetExists`](/foldy/docs/reference/frame/Frame.TargetExists.md) · [`Transform`](/foldy/docs/reference/frame/Frame.Transform.md) · [`UnsupportedOperation`](/foldy/docs/reference/frame/Frame.UnsupportedOperation.md) · [`VarianceOptions`](/foldy/docs/reference/frame/Frame.VarianceOptions.md)

### Re-exports · Type queries only (typeof)

[`check`](/foldy/docs/reference/frame/Frame.check.md) · [`collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`concat`](/foldy/docs/reference/frame/Frame.concat.md) · [`correlation`](/foldy/docs/reference/frame/Frame.correlation.md) · [`count`](/foldy/docs/reference/frame/Frame.count.md) · [`countWhere`](/foldy/docs/reference/frame/Frame.countWhere.md) · [`covariance`](/foldy/docs/reference/frame/Frame.covariance.md) · [`derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`diff`](/foldy/docs/reference/frame/Frame.diff.md) · [`distinct`](/foldy/docs/reference/frame/Frame.distinct.md) · [`dropDuplicates`](/foldy/docs/reference/frame/Frame.dropDuplicates.md) · [`explain`](/foldy/docs/reference/frame/Frame.explain.md) · [`field`](/foldy/docs/reference/frame/Frame.field.md) · [`fileTarget`](/foldy/docs/reference/frame/Frame.fileTarget.md) · [`Filter`](/foldy/docs/reference/frame/Frame.Filter.md) · [`fromEffect`](/foldy/docs/reference/frame/Frame.fromEffect.md) · [`fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`fromStream`](/foldy/docs/reference/frame/Frame.fromStream.md) · [`fromValues`](/foldy/docs/reference/frame/Frame.fromValues.md) · [`groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`ifElse`](/foldy/docs/reference/frame/Frame.ifElse.md) · [`indexBy`](/foldy/docs/reference/frame/Frame.indexBy.md) · [`join`](/foldy/docs/reference/frame/Frame.join.md) · [`limit`](/foldy/docs/reference/frame/Frame.limit.md) · [`literal`](/foldy/docs/reference/frame/Frame.literal.md) · [`local`](/foldy/docs/reference/frame/Frame.local.md) · [`materialize`](/foldy/docs/reference/frame/Frame.materialize.md) · [`max`](/foldy/docs/reference/frame/Frame.max.md) · [`mean`](/foldy/docs/reference/frame/Frame.mean.md) · [`min`](/foldy/docs/reference/frame/Frame.min.md) · [`nUnique`](/foldy/docs/reference/frame/Frame.nUnique.md) · [`orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`pivot`](/foldy/docs/reference/frame/Frame.pivot.md) · [`preview`](/foldy/docs/reference/frame/Frame.preview.md) · [`quantile`](/foldy/docs/reference/frame/Frame.quantile.md) · [`ratio`](/foldy/docs/reference/frame/Frame.ratio.md) · [`requireValues`](/foldy/docs/reference/frame/Frame.requireValues.md) · [`run`](/foldy/docs/reference/frame/Frame.run.md) · [`select`](/foldy/docs/reference/frame/Frame.select.md) · [`series`](/foldy/docs/reference/frame/Frame.series.md) · [`share`](/foldy/docs/reference/frame/Frame.share.md) · [`slice`](/foldy/docs/reference/frame/Frame.slice.md) · [`stdDev`](/foldy/docs/reference/frame/Frame.stdDev.md) · [`stream`](/foldy/docs/reference/frame/Frame.stream.md) · [`sum`](/foldy/docs/reference/frame/Frame.sum.md) · [`summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`takeAt`](/foldy/docs/reference/frame/Frame.takeAt.md) · [`unpivot`](/foldy/docs/reference/frame/Frame.unpivot.md) · [`update`](/foldy/docs/reference/frame/Frame.update.md) · [`variance`](/foldy/docs/reference/frame/Frame.variance.md) · [`vary`](/foldy/docs/reference/frame/Frame.vary.md) · [`weightedMean`](/foldy/docs/reference/frame/Frame.weightedMean.md) · [`where`](/foldy/docs/reference/frame/Frame.where.md) · [`window`](/foldy/docs/reference/frame/Frame.window.md) · [`withArithmetic`](/foldy/docs/reference/frame/Frame.withArithmetic.md) · [`withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`write`](/foldy/docs/reference/frame/Frame.write.md)

## @foldy/stats/adapter

### Operations

[`atLeast`](/foldy/docs/reference/stats/adapter/atLeast.md) · [`binaryUnit`](/foldy/docs/reference/stats/adapter/binaryUnit.md) · [`calculation`](/foldy/docs/reference/stats/adapter/calculation.md) · [`codec`](/foldy/docs/reference/stats/adapter/codec.md) · [`column`](/foldy/docs/reference/stats/adapter/column.md) · [`declaration`](/foldy/docs/reference/stats/adapter/declaration.md) · [`fail`](/foldy/docs/reference/stats/adapter/fail.md) · [`fingerprint`](/foldy/docs/reference/stats/adapter/fingerprint.md) · [`leastSquares`](/foldy/docs/reference/stats/adapter/leastSquares.md) · [`orderedSeries`](/foldy/docs/reference/stats/adapter/orderedSeries.md) · [`owner`](/foldy/docs/reference/stats/adapter/owner.md) · [`readSample`](/foldy/docs/reference/stats/adapter/readSample.md) · [`result`](/foldy/docs/reference/stats/adapter/result.md) · [`selecting`](/foldy/docs/reference/stats/adapter/selecting.md) · [`spaced`](/foldy/docs/reference/stats/adapter/spaced.md) · [`sum`](/foldy/docs/reference/stats/adapter/sum.md)

### Types

[`Definition`](/foldy/docs/reference/stats/adapter/Definition.md) · [`FieldReader`](/foldy/docs/reference/stats/adapter/FieldReader.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`Fresh`](/foldy/docs/reference/stats/adapter/Fresh.md) · [`Identity`](/foldy/docs/reference/stats/adapter/Identity.md) · [`ModelOptions`](/foldy/docs/reference/stats/adapter/ModelOptions.md) · [`OlsFields`](/foldy/docs/reference/stats/adapter/OlsFields.md) · [`PcaInput`](/foldy/docs/reference/stats/adapter/PcaInput.md)

### Re-exports · Types

[`Column`](/foldy/docs/reference/stats/Column.md) · [`Columns`](/foldy/docs/reference/stats/Columns.md) · [`NumericColumns`](/foldy/docs/reference/stats/NumericColumns.md) · [`Selector`](/foldy/docs/reference/stats/Selector.md) · [`WithFields`](/foldy/docs/reference/stats/WithFields.md)

### Re-exports · Type queries only (typeof)

[`contrast`](/foldy/docs/reference/stats/Stats.contrast.md) · [`estimate`](/foldy/docs/reference/stats/Stats.estimate.md) · [`Glm`](/foldy/docs/reference/stats/Stats.Glm-model.md) · [`Ols`](/foldy/docs/reference/stats/Stats.Ols-model.md) · [`Pca`](/foldy/docs/reference/stats/Stats.Pca-model.md) · [`predict`](/foldy/docs/reference/stats/Stats.predict.md) · [`project`](/foldy/docs/reference/stats/Stats.project.md) · [`wald`](/foldy/docs/reference/stats/Stats.wald.md)

## Comparison tables

- [API reference](/foldy/docs/api.md) — Compare inputs and results for queries, file operations and executors.
- [Statistics API](/foldy/docs/stats-api.md) — Select a test, model or diagnostic by the question it answers.
- [Forecast API](/foldy/docs/forecast-api.md) — Compare model families, fit options and accuracy measures.
