# Side B, from stock counts to forecasts

Imagine you’re the only developer at a small record shop. On Friday the owner asks which albums are running low. A month later she wants to know whether the listening booth paid off. Today you need to decide how many copies to order for next week.

[Start with the first order](order.md) · [Set up the workspace](start.md)

**Side B** is fictional. Relay, Orbit, Mono and Dunes are albums. The numbers are made up for the lessons. You will return to the same shop throughout the course. At first a stock list is enough to place an order. Later, sales history lets you check if that order would have lasted all week. You can start without a background in statistics.

## Course map

Five parts, each with a decision to make. At the end of each part, write down what you would tell the owner, then compare your reasoning with the discussion. You can start at any lesson. Its data are in the text or a linked program.

<!-- course -->

## What are you trying to do?

Start anywhere. To relate the shop to your own work, think of a receipt as a server request, a shift as a test run and daily sales as the number of jobs completed in a day. The queue length at midnight is like a stock count.

- **Find what needs attention.** Start with a list of albums and stock counts. Keep only the albums with fewer than three copies. [Set up Foldy and run your first query](start.md).
- **Explain a mismatch.** [Reconcile inventory from both sides](outer-reconciliation.md) or [look up the last price in effect](../../quality/docs/prices-at-sale.md) without seeing a later change.
- **Check a supplier’s catalog.** [Normalize product codes and compare quality](../../quality/docs/catalog-quality.md) before loading a batch. Which rows now have the same key?
- **Find out where time goes.** An average hides occasional late deliveries. A [histogram](../../stats/docs/resampling.md) counts deliveries in each time range. A [quantile](aggregation.md#estimate-a-delivery-date) gives a deadline that a chosen fraction met.
- **Check whether a change worked.** Some shifts had a listening booth and some didn’t. [Compare the shifts](../../stats/docs/README.md), then ask [whether the gain is large enough](../../stats/docs/mean-tests.md). If you care about the fraction of visitors who bought a record, [keep the visitor counts](../../stats/docs/proportions.md).
- **Decide how much to trust an estimate.** Does one unusual week swing the average? A [bootstrap](../../stats/docs/resampling.md#keep-related-days-together) shows how the average varies when you draw weeks from the history again.
- **Estimate an outcome from known conditions.** You expect 30 visitors tomorrow. [Regression](../../stats/docs/regression.md) learns from similar shifts and gives a prediction with a range of plausible values.
- **Forecast from a single history.** All you have is daily sales of Relay. For isolated spikes, try [averaging recent days](../../forecast/docs/README.md#start-with-a-benchmark). If weekends differ from weekdays, try [repeating last week](../../forecast/docs/README.md). Try [smoothing](../../forecast/docs/smoothing.md) for a trend or a regular cycle. If a high value often follows another high value, explore [autoregression](../../forecast/docs/arima.md). Compare your options on [past orders](../../forecast/docs/backtesting.md).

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

For a first visit, [check the shelf](start.md), then [put together an order](order.md). Try changing the inputs. Guess what will change before checking the answer. The guides link to runnable programs. For instance, you can run the [shelf query](../examples/shelf.ts) on its own.

If you’re comfortable with the code, pick a question above. Each lesson starts with an explanation in a different setting before returning to Side B. The lesson or its linked example has the data you need.
