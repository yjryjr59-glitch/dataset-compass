# One character changed the denominator

A chart showed **34.08 product pages per session** for returning visitors who bought something. The calculation included every returning visit. With the purchase filter applied, the recorded mean was **55.91**.

## What the earlier prototype returned

I compared follow-ups to the same question, “帮我看看浏览页数怎么分布” (“Show the distribution of page counts”). Each run started fresh with all 12,330 sessions in [UCI 468](https://archive.ics.uci.edu/dataset/468/online+shoppers+purchasing+intention+dataset). The initial mean was 31.73 pages. Each row represents one visit. A returning visitor can leave without buying.

| Follow-up | Requested sessions | Applied filters | Sessions | Mean pages |
| --- | --- | --- | ---: | ---: |
| 只看回访者呢？ | Returning | Returning | 10,551 | 34.08 |
| 只看**有**成交的回访者呢？ | Returning with a purchase | Returning | 10,551 | 34.08 |
| 只看**已**成交的回访者呢？ | Returning with a completed purchase | Returning and purchased | 1,470 | 55.91 |

The last two requests express the same condition. The second row included 9,081 extra sessions by subtraction. The mean counts product pages (`ProductRelated`) per visit. It cannot tell us which items sold.

The [review data](../data/filter_review.json) summarize four separate runs on 13 December 2026 using the same CSV revision. The middle question produced the same failure twice. The prototype reported model selection for those runs and a rule fallback for the last question. These routes differed, so the observations alone cannot isolate a model effect.

## What the offline replay checks

Run from the project root with Python 3.9 or later.

```sh
python3 scripts/replay_filters.py
```

The [script](../scripts/replay_filters.py) isolates the earlier prototype’s visitor and purchase rules. The visitor rule recognized 回访 in both questions. The purchase rule matched 已成交 and 只看成交 but missed 有成交. The script compares those decisions with the saved filters and separately checks a proposed alternative against the intended filters. Counts and means come from the review. The replay makes no model calls and reads no raw shopper records.

## A decision before drawing the chart

Display the visitor type, purchase status and session count above the result. If a phrase could change the population and the system cannot interpret it, ask for clarification before calculating.

The proposal accepts a small set of complete Chinese phrases. It handles both purchase variants and explicit negation. It pauses on unsupported time windows, unresolved earlier filters and even reasonable paraphrases outside its grammar. This trades convenience for an explicit decision. [Regression tests](../tests/test_filters.py) exercise those boundaries. A live analysis tool would still need independent row counts and end-to-end checks on new prompts.
