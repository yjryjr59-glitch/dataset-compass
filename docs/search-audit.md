# Does broader search help someone choose a table?

I expected a few extra terms to rescue searches that returned nothing. I also
wanted to know whether the new results contained evidence for the task.

## The same 11 queries, two settings

On 13 December 2026, the same build of the earlier V2 prototype ran a fixed
set of English and Chinese queries twice. Both settings searched a local
catalogue and requested Hugging Face listings, up to 12 results per term.
The local catalogue included a snapshot of 690 UCI titles plus curated notes.
Original mode used the supplied words. Expanded mode also used local hints
and could translate a query or send a second search term.

| Historical measure | Original | Expanded |
| --- | ---: | ---: |
| Queries returning at least one candidate | 8/11 | 10/11 |
| Queries with record evidence in the first five results | 6/11 | 8/11 |
| External list requests | 11 | 16 |

Record evidence means a separate review found records or preview fields
relevant to the query in at least one result. A title or description alone
did not qualify. Each query counts once per measure. This covers the first
batch of results only. The request count excludes follow-up source checks.

## Two extra hits with different implications

* **customer journey** gained four local candidates at no extra network cost.
  Three had shopping events or clicks. The fourth tracked news categories.
  Even a shopping click sequence needs purchase evidence to support a funnel.
* **用户研究** (user research) gained a single listing from a second request.
  It lacked a description and visible columns. Recommending it as survey
  data would have been a guess.

The two additional queries with **record evidence** were `customer journey`
and `user journey`. The latter already had results in original mode.
For 心智 (mindset), both searches returned nothing.

**Product decision**

Keep an option to search with the original words. Show what one row represents before
offering analysis. Ask for a narrower question when the intended meaning
is unclear.

## Replay the arithmetic

Run `python3 scripts/replay_search.py` from the repository root. The
[paired counts](../data/search_audit.csv) have one row per query and mode.
For each row, `candidates = local + online - overlap`. Overlap counts
matching source identifiers. Copies under different identifiers can remain.
`top5_with_evidence` counts qualifying positions among the first five.

This offline replay checks and aggregates saved counts. It makes no fresh
searches and cannot reconstruct rankings or independently verify the review
labels. The queries were handpicked, online listings can change, and no
participant study measured whether people chose better tables. These numbers
provide no estimate of accuracy.
