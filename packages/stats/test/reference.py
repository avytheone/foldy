"""Refresh independent numbers with Python 3.14, scipy 1.18.1 and statsmodels 0.15.0.
The test suite reads the checked-in JSON. No Python installation is needed to run it.
"""
import json
from pathlib import Path

import numpy as np
from scipy import optimize, stats
import statsmodels.api as sm
from statsmodels.stats.multitest import multipletests

laws = [
    ("normal", dict(mean=12, stdDev=3), stats.norm(12, 3), 9),
    ("logNormal", dict(meanLog=1, stdDevLog=0.4), stats.lognorm(0.4, scale=np.exp(1)), 4),
    ("uniform", dict(min=-1, max=3), stats.uniform(-1, 4), 2),
    ("exponential", dict(rate=1.5), stats.expon(scale=1 / 1.5), 2),
    ("weibull", dict(shape=1.7, scale=3), stats.weibull_min(1.7, scale=3), 1.5),
    ("gamma", dict(shape=2.3, rate=1.2), stats.gamma(2.3, scale=1 / 1.2), 3),
    ("beta", dict(alpha=1.8, beta=4.2), stats.beta(1.8, 4.2), 0.3),
    ("studentT", dict(df=7.5), stats.t(7.5), -1.7),
    ("chiSquare", dict(df=8), stats.chi2(8), 13),
    ("f", dict(df1=3, df2=19), stats.f(3, 19), 2),
    ("bernoulli", dict(probability=0.35), stats.bernoulli(0.35), 0),
    ("binomial", dict(trials=17, probability=0.4), stats.binom(17, 0.4), 8),
    ("poisson", dict(rate=2.7), stats.poisson(2.7), 3),
    ("geometric", dict(probability=0.4), stats.geom(0.4), 3),
    ("negativeBinomial", dict(successes=4, probability=0.35), stats.nbinom(4, 0.35), 6),
]

def distribution(name, options, law, x):
    density = law.pdf(x) if hasattr(law, "pdf") else law.pmf(x)
    return dict(name=name, options=options, x=x, density=density, cdf=law.cdf(x), sf=law.sf(x),
                mean=law.mean(), variance=law.var(), q=law.ppf(0.83), isf=law.isf(0.025))

reference = {"distributions": [distribution(*law) for law in laws]}

# Ties in each variable and unbalanced independent groups.
x = np.array([4, 6, 8, 8, 9, 10, 12, 12, 13, 15, 17, 18], dtype=float)
y = np.array([5, 4, 6, 7, 7, 8, 6, 10, 13, 11, 12, 14], dtype=float)
group = np.array([True, False, False, True, True, False, False, True, False, True, True, True])
a, b = x[group], x[~group]
reference["sample"] = dict(x=x.tolist(), y=y.tolist(), group=group.tolist())
reference["shape"] = dict(skewness=stats.skew(x, bias=False), excessKurtosis=stats.kurtosis(x, bias=False),
                          mad=stats.median_abs_deviation(x), variance=np.var(x, ddof=1))
reference["association"] = {}
reference["means"] = {}
for side in ("two-sided", "less", "greater"):
    def pair(obj):
        return [obj.statistic, obj.pvalue]

    def t(obj):
        ci = obj.confidence_interval()
        return [obj.statistic, obj.pvalue, obj.df, *[v if np.isfinite(v) else None for v in ci]]

    pearson = stats.pearsonr(x, y, alternative=side)
    reference["association"][side] = dict(
        pearson=pair(pearson), spearman=pair(stats.spearmanr(x, y, alternative=side)),
        kendall=pair(stats.kendalltau(x, y, method="asymptotic", alternative=side)),
        interval=list(pearson.confidence_interval()))
    reference["means"][side] = dict(
        single=t(stats.ttest_1samp(x, 11, alternative=side)),
        paired=t(stats.ttest_rel(x, y, alternative=side)),
        welch=t(stats.ttest_ind(a, b, equal_var=False, alternative=side)),
        pooled=t(stats.ttest_ind(a, b, equal_var=True, alternative=side)))

mu, sd = stats.norm.fit(x)
shape, _, scale = stats.lognorm.fit(x, floc=0)
_, wait = stats.expon.fit(x, floc=0)
gamma, _, gamma_scale = stats.gamma.fit(x, floc=0)
alpha, beta, _, _ = stats.beta.fit(x / 20, floc=0, fscale=1)
# Refine the generic optimizer's solution using the unscaled likelihood
# equations directly. On this small input the powers are safe to evaluate.
w, _, w_scale = stats.weibull_min.fit(x, floc=0)
def likelihood_gradient(p):
    k, scale = p
    ratio = x / scale
    return [1 / k + ((1 - ratio**k) * np.log(ratio)).mean(), (ratio**k).mean() - 1]

w, w_scale = optimize.fsolve(likelihood_gradient, [w, w_scale], xtol=1e-12)
assert np.linalg.norm(likelihood_gradient([w, w_scale])) < 1e-12
reference["fits"] = dict(
    normal=[mu, sd, stats.norm.logpdf(x, mu, sd).sum()],
    logNormal=[np.log(scale), shape, stats.lognorm.logpdf(x, shape, scale=scale).sum()],
    exponential=[1 / wait, stats.expon.logpdf(x, scale=wait).sum()],
    gamma=[gamma, 1 / gamma_scale, stats.gamma.logpdf(x, gamma, scale=gamma_scale).sum()],
    beta=[alpha, beta, stats.beta.logpdf(x / 20, alpha, beta).sum()],
    weibull=[w, w_scale, stats.weibull_min.logpdf(x, w, scale=w_scale).sum()],
    poisson=[x.mean(), stats.poisson.logpmf(x, x.mean()).sum()],
    bernoulli=[group.mean(), stats.bernoulli.logpmf(group, group.mean()).sum()])

reference["ranks"] = {}
reference["counts"] = {}
for side in ("two-sided", "less", "greater"):
    reference["ranks"][side] = dict(
        mannWhitney=pair(stats.mannwhitneyu(a, b, alternative=side, method="asymptotic")),
        wilcoxon=pair(stats.wilcoxon(x, y, alternative=side, method="asymptotic")),
    )
    bi = stats.binomtest(7, 12, 0.35, alternative=side)
    reference["counts"][side] = dict(
        binomial=[bi.pvalue, *bi.proportion_ci()],
        fisher=pair(stats.fisher_exact([[6, 2], [1, 4]], alternative=side)))
samples = [x[0:4], x[4:8], x[8:]]
counts = np.array([[6, 2], [1, 4]])
reference["groups"] = dict(kruskal=pair(stats.kruskal(*samples)), anova=pair(stats.f_oneway(*samples)),
                           jarqueBera=pair(stats.jarque_bera(x)),
                           chiSquare=pair(stats.chi2_contingency(counts, correction=False)),
                           yates=pair(stats.chi2_contingency(counts, correction=True)))
p_values = [0.08, 0.01, 0.04, 0.01, 0.74, 0.001]
reference["adjust"] = dict(raw=p_values)
for method, code in (("bonferroni", "bonferroni"), ("holm", "holm"),
                     ("benjamini-hochberg", "fdr_bh"), ("benjamini-yekutieli", "fdr_by")):
    reference["adjust"][method] = multipletests(p_values, method=code)[1].tolist()

queue = np.array([0, 2, 0, 1, 1, 3, 2, 0, 4, 3, 2, 1], dtype=float)
design = np.column_stack([np.ones(len(x)), x, queue])
reference["queue"] = queue.tolist()
reference["regression"] = {}
hours = np.array([3, 1, 2, 1, 1.5, 2, 0.5, 1, 2, 1.5, 3, 2.5])
reference["hours"] = hours.tolist()
for name in ("ols", "HC3", "noConstant", "binomial", "poisson", "rates"):
    no_constant = name == "noConstant"
    matrix = design[:, 1:] if no_constant else design
    future = [13, 2] if no_constant else [1, 13, 2]
    contrast = [1, -2] if no_constant else [0, 1, -2]
    if name in ("binomial", "poisson", "rates"):
        model = sm.GLM(group.astype(float) if name == "binomial" else y, matrix,
                       exposure=hours if name == "rates" else None,
                       family=sm.families.Binomial() if name == "binomial" else sm.families.Poisson())
        fit = model.fit(tol=1e-14)
        metrics = [fit.deviance, fit.null_deviance, fit.pearson_chi2]
        bic = fit.bic_llf
    else:
        fit = sm.OLS(y, matrix).fit(cov_type="HC3" if name == "HC3" else "nonrobust", use_t=True)
        metrics = [fit.rsquared, fit.rsquared_adj, fit.ssr, np.sqrt(fit.scale)]
        if name != "HC3":
            metrics += [fit.fvalue, fit.f_pvalue]
        bic = fit.bic
    test = fit.t_test(contrast)
    restrictions = np.eye(matrix.shape[1])[-2:]
    joint = fit.wald_test((restrictions, np.array([0.25, -0.5])), scalar=True)
    if name == "ols":
        influence = fit.get_influence()
        reference["influence"] = dict(leverage=influence.hat_matrix_diag.tolist(),
                                      studentized=influence.resid_studentized_internal.tolist(),
                                      press=influence.resid_press.tolist(),
                                      cooks=influence.cooks_distance[0].tolist())
    pred = fit.get_prediction(future, exposure=[3]) if name == "rates" else fit.get_prediction(future)
    reference["regression"][name] = dict(
        coefficients=np.column_stack([fit.params, fit.bse, fit.tvalues, fit.pvalues, fit.conf_int()]).tolist(),
        contrast=[test.effect.item(), test.sd.item(), test.tvalue.item(), test.pvalue.item()],
        joint=[joint.statistic, joint.pvalue],
        metrics=metrics, likelihood=[fit.llf, fit.aic, bic],
        estimate=[pred.predicted.item(), *pred.conf_int()[0]],
        prediction=list(pred.conf_int(obs=True)[0]) if name in ("ols", "noConstant") else [],
        fitted=fit.fittedvalues.tolist())

acf = sm.tsa.stattools.acf(x, nlags=4, fft=False, adjusted=False)[1:]
pacf = sm.tsa.stattools.pacf(x, nlags=4, method="ywm")[1:]
lb = sm.stats.acorr_ljungbox(x, lags=4, model_df=1)
ks = stats.ks_1samp(x, stats.norm(loc=10, scale=3).cdf, method="asymp")
reference["diagnostics"] = dict(acf=acf.tolist(), pacf=pacf.tolist(), q=lb.lb_stat.tolist(),
                                p=[None, *lb.lb_pvalue.tolist()[1:]], ks=[*pair(ks), ks.statistic_location, ks.statistic_sign])

Path(__file__).with_suffix(".json").write_text(json.dumps(reference, indent=2, allow_nan=False, default=float) + "\n")
