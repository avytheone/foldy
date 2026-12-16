"""Generate reference.json with Python 3.13, NumPy 2.5.5, SciPy 1.18.1,
pandas 3.1.2 and statsmodels 0.15.0. No Python dependencies at test time.
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import linalg, optimize, signal, stats
from statsmodels.tsa.arima_process import arma_impulse_response
from statsmodels.tsa.exponential_smoothing.ets import ETSModel

h = 10
y = np.array([11, 14, 16, 12, 10, 14, 17, 13, 12, 15, 19, 15, 13, 15, 21, 15, 13, 17, 22, 17, 14, 18, 22, 16, 18], dtype=float)
reference = dict(y=y.tolist(), horizon=h, models={})


def report(prediction, covariance):
    total = sum(prediction)
    se = np.sqrt(covariance.sum())
    lower, upper = stats.norm.interval(0.95, loc=total, scale=se)
    return dict(prediction=prediction.tolist(), se=np.sqrt(covariance.diagonal()).tolist(),
                total=[total, se, lower, upper])


def ets(trend=False, season=False, damped=False, estimate=False):
    # Hold the initial states fixed across filtering and estimation tests.
    args = dict(error="add", initialization_method="known", initial_level=y[0])
    params = [0.3]
    start = 1
    if trend:
        args.update(trend="add", initial_level=y[1], initial_trend=y[1]-y[0])
        params.append(0.3 * 0.2)  # ETS beta = alpha * Holt beta*
        start = 2
    if season:
        m = 4
        start = 2*m
        slope = (y[m:start] - y[:m]).mean() / m
        detrended = y[:start] - slope * np.arange(start)
        effects = detrended.reshape(2, m).mean(axis=0) - detrended.mean()
        args.update(seasonal="add", seasonal_periods=m, initial_seasonal=effects,
                    initial_level=detrended.mean() + slope*(start-1), initial_trend=slope)
        params.append(0.2)
    if damped:
        args.update(damped_trend=True)
        params.append(0.9)
    model = ETSModel(pd.Series(y[start:]), **args)
    if estimate:
        # Fit the innovations returned by statsmodels using a bounded
        # trust-region method, independently of Foldy's simplex search.
        def coefficients(x):
            alpha = x[0]
            weights = [alpha]
            if trend:
                weights.append(alpha * x[1])
            if season:
                weights.append(x[2] * (1 - alpha))
            if damped:
                weights.append(0.9)
            return weights

        def residuals(x):
            return model.smooth(coefficients(x)).resid

        result = optimize.least_squares(residuals, np.full(1 + trend + season, 0.25),
                                        bounds=(1e-8, 1), ftol=1e-14, xtol=1e-14)
        assert result.success
        params = coefficients(result.x)
        fit = model.smooth(params)
        weights = list(result.x)
        if season:
            weights[2] = params[2]
        return dict(weights=weights, scale=np.sqrt(fit.scale), total=fit.forecast(h).sum())
    fit = model.smooth(params)
    pred = np.asarray(fit.forecast(h))
    # Propagate one independent unit shock at each lead using statsmodels.
    paths = fit.simulate(h, anchor="end", repetitions=h, random_errors=np.eye(h))
    shocks = np.asarray(paths) - pred[:, None]
    covariance = fit.scale * shocks @ shocks.T
    return report(pred, covariance)


reference["models"].update(ses=ets(), holt=ets(True), damped=ets(True, False, True),
                           winters=ets(True, True), dampedWinters=ets(True, True, True))
reference["estimated"] = dict(ses=ets(estimate=True), holt=ets(True, damped=True, estimate=True),
                              winters=ets(True, True, estimate=True))

# Deterministic innovations ensure the chosen CSS optima are in the stable region.
noise = np.random.default_rng(42).standard_normal(140)
series = signal.lfilter([1, 0.55], [1, -0.48], noise) + 10
reference["series"] = series.tolist()


def arima(p, d, q, constant):
    values = np.diff(series, n=d)

    def errors(x):
        intercept = x[-1] if constant else 0
        # Apply the AR polynomial, then invert the MA filter, conditioning
        # on the initial p observations and zero pre-sample innovations.
        residual = signal.lfilter(np.r_[1, -x[:p]], [1], values)[p:] - intercept
        return signal.lfilter([1], np.r_[1, x[p:p+q]], residual)

    x0 = np.zeros(p + q + int(constant))
    if q:
        x = optimize.least_squares(errors, x0, gtol=1e-13, xtol=1e-14, ftol=1e-14).x
    elif len(x0):
        columns = [values[p-j-1:len(values)-j-1] for j in range(p)]
        if constant:
            columns.append(np.ones(len(values)-p))
        x = linalg.lstsq(np.column_stack(columns), values[p:])[0]
    else:
        x = x0
    ar, ma = np.r_[1, -x[:p]], np.r_[1, x[p:p+q]]
    assert all(abs(r) < 1 for r in np.r_[np.roots(ar), np.roots(ma)])
    innovations = errors(x)
    variance = innovations @ innovations / (len(innovations) - len(x))
    # Filter the complete innovations with zeros appended, restoring the
    # first p observed values as initial conditions for the AR polynomial.
    forcing = signal.lfilter(ma, [1], np.r_[innovations, np.zeros(h)]) + (x[-1] if constant else 0)
    initial = signal.lfilter(ar, [1], values)[:p]
    prediction = signal.lfilter([1], ar, np.r_[initial, forcing])[-h:]
    for i in reversed(range(d)):
        prediction = prediction.cumsum() + np.diff(series, n=i)[-1]
        ar = np.convolve(ar, [1, -1])
    responses = arma_impulse_response(ar, ma, leads=h)
    shocks = linalg.toeplitz(responses, np.eye(h)[0])
    return dict(**report(prediction, variance * shocks @ shocks.T), coef=x.tolist())


reference["models"].update(ar=arima(2, 0, 0, True), ma=arima(0, 0, 1, True), arma=arima(1, 0, 1, True),
                           integrated=arima(1, 1, 0, False), twice=arima(0, 2, 0, False))
Path(__file__).with_name("reference.json").write_text(json.dumps(reference, indent=2, allow_nan=False) + "\n")
