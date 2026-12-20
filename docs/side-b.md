# Side B, from stock counts to forecasts

Imagine you’re the only developer at a small record shop. On Friday the owner asks which albums are running low. A month later she wants to know whether the listening booth paid off. Today you need to decide how many copies to order for next week.

[Start with the first order](/foldy/docs/order.md) · [Set up the workspace](/foldy/docs/start.md)

**Side B** is fictional. Relay, Orbit, Mono and Dunes are albums. The numbers are made up for the lessons. You will return to the same shop throughout the course. At first a stock list is enough to place an order. Later, sales history lets you check if that order would have lasted all week. You can start without a background in statistics.

## Course map

Five parts, each with a decision to make. At the end of each part, write down what you would tell the owner, then compare your reasoning with the discussion. You can start at any lesson. Its data are in the text or a linked program.

### The first order

Prepare a purchase order with a $120 budget. Explain how a missing or duplicated price could change the bill.

- [Price the order](/foldy/docs/order.md)
- [Rows and expressions](/foldy/docs/queries.md)
- [Field optics and selections](/foldy/docs/optics.md)
- [Join, concat and diff](/foldy/docs/combine.md)
- [Can we load the Side B catalog?](/foldy/docs/catalog-quality.md)
- [Reconcile both sides of a stock count](/foldy/docs/outer-reconciliation.md)
- [Which price applied at the sale?](/foldy/docs/prices-at-sale.md)
- [Arithmetic and precision](/foldy/docs/arithmetic.md)

### Closing the till

Investigate a discrepancy at the till. Distinguish a missing reading from a zero and make details and totals agree.

- [Groups and quantiles](/foldy/docs/aggregation.md)
- [Window functions](/foldy/docs/window.md)
- [Pivot and unpivot](/foldy/docs/reshape.md)
- [Results and failures](/foldy/docs/results.md)
- [Plans and snapshots](/foldy/docs/execution.md)

### The listening booth

Analyze a randomized trial. Distinguish evidence of a gain from evidence that the gain covers the cost of the shelf.

- [Statistics at Side B](/foldy/docs/stats.md)
- [Is the gain large enough?](/foldy/docs/mean-tests.md)
- [Demand and distributions](/foldy/docs/distributions.md)
- [Comparing playlists](/foldy/docs/groups-and-ranks.md)
- [Invitations and purchases](/foldy/docs/proportions.md)
- [Plays and sales](/foldy/docs/correlation.md)
- [Histograms, bootstrap and PCA](/foldy/docs/resampling.md)

### Predict a shift

Build a prediction using only information available before opening. Investigate an unusual night.

- [Declare a model once](/foldy/docs/models.md)
- [Forecasting sales](/foldy/docs/regression.md)
- [Counts and probabilities](/foldy/docs/generalized-models.md)
- [Which week moved the line?](/foldy/docs/diagnostics.md)

### Plan the next week

Order a week’s stock and schedule staff for Saturday. Defend two different ways of scoring a forecast.

- [How many copies of Relay?](/foldy/docs/forecast.md)
- [Why Saturday stands out](/foldy/docs/smoothing.md)
- [How autoregression uses the past](/foldy/docs/arima.md)
- [Replay seven Sunday orders](/foldy/docs/backtesting.md)

## What are you trying to do?

Start anywhere. To relate the shop to your own work, think of a receipt as a server request, a shift as a test run and daily sales as the number of jobs completed in a day. The queue length at midnight is like a stock count.

- **Find what needs attention.** Start with a list of albums and stock counts. Keep only the albums with fewer than three copies. [Set up Foldy and run your first query](/foldy/docs/start.md).
- **Explain a mismatch.** [Reconcile inventory from both sides](/foldy/docs/outer-reconciliation.md) or [look up the last price in effect](/foldy/docs/prices-at-sale.md) without seeing a later change.
- **Check a supplier’s catalog.** [Normalize product codes and compare quality](/foldy/docs/catalog-quality.md) before loading a batch. Which rows now have the same key?
- **Find out where time goes.** An average hides occasional late deliveries. A [histogram](/foldy/docs/resampling.md) counts deliveries in each time range. A [quantile](/foldy/docs/aggregation/#estimate-a-delivery-date) gives a deadline that a chosen fraction met.
- **Check whether a change worked.** Some shifts had a listening booth and some didn’t. [Compare the shifts](/foldy/docs/stats.md), then ask [whether the gain is large enough](/foldy/docs/mean-tests.md). If you care about the fraction of visitors who bought a record, [keep the visitor counts](/foldy/docs/proportions.md).
- **Decide how much to trust an estimate.** Does one unusual week swing the average? A [bootstrap](/foldy/docs/resampling/#keep-related-days-together) shows how the average varies when you draw weeks from the history again.
- **Estimate an outcome from known conditions.** You expect 30 visitors tomorrow. [Regression](/foldy/docs/regression.md) learns from similar shifts and gives a prediction with a range of plausible values.
- **Forecast from a single history.** All you have is daily sales of Relay. For isolated spikes, try [averaging recent days](/foldy/docs/forecast/#start-with-a-benchmark). If weekends differ from weekdays, try [repeating last week](/foldy/docs/forecast.md). Try [smoothing](/foldy/docs/smoothing.md) for a trend or a regular cycle. If a high value often follows another high value, explore [autoregression](/foldy/docs/arima.md). Compare your options on [past orders](/foldy/docs/backtesting.md).

## What does one row represent?

The shop uses different tables in different lessons. Even the meaning of `copies` changes. Check **what was counted** before adding numbers.

| Where | One row | What a 4 means |
| --- | --- | --- |
| Shelf | One album at the time of a check | Four copies left |
| Register | One receipt line | Four copies bought |
| Booth experiment | One pair of comparable shifts | Four extra sales if the number is a difference |
| Relay forecast | One calendar day | Four copies of Relay bought that day |

Two evening stock counts of four give you two observations of the same shelf. Four sales on each of two days add up to eight copies sold. And if the register never sent Tuesday’s file, filling in a zero is risky. The shop might have sold out.

## How to use the course

For a first visit, [check the shelf](/foldy/docs/start.md), then [put together an order](/foldy/docs/order.md). Try changing the inputs. Guess what will change before checking the answer. The guides link to runnable programs. For instance, you can run the [shelf query](/foldy/docs/examples/frame/shelf.md) on its own.

If you’re comfortable with the code, pick a question above. Each lesson starts with an explanation in a different setting before returning to Side B. The lesson or its linked example has the data you need.
