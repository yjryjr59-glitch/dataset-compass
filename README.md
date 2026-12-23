# Dataset Compass

**Can this table answer my question?** A bilingual, offline prototype for choosing a dataset before starting an analysis. [中文说明](README.zh-CN.md)

Two shopping datasets tell different stories. One records the order of clicks but leaves out purchases. The other records purchases but loses the click sequence. Neither tells us which paths ended in a sale.

**Try it** · Download and unzip the repository, then open [index.html](index.html) in a browser. No server, packages, account or model needed. Choose a question at the top, then compare the fields in each table. The search box filters the six examples by topic, field or UCI number.

![Dataset Compass checks visitor type and purchase outcome against one row per visit in UCI 468.](docs/selection.png)

## Three decisions to try

| Question | What I would use | Why |
| --- | --- | --- |
| Do new and returning visits convert at different rates? | [Shopping visits, UCI 468](https://archive.ics.uci.edu/dataset/468/online+shoppers+purchasing+intention+dataset) | Each visit has a visitor type and a yes/no purchase outcome. |
| Which product did someone click next? | [Product clicks, UCI 553](https://archive.ics.uci.edu/dataset/553/clickstream+data+for+online+shopping) | Within a session, `order` records click position. |
| Which click paths ended in a purchase? | Look for another source | These studies have no shared identifier. Joining them would invent a relationship. |

The selector compares seven preset questions with [reviewed metadata](data/catalog.json). A score of 2/3 means two of three requirements have support. It says nothing about prediction quality or the reliability of a causal claim. [How the checks work](docs/design.md)

## Two observations that changed the design

**More search results can still leave the analyst stuck.** In an earlier prototype, expanding the same 11 queries raised the number with candidates from 8 to 10. External list requests went from 11 to 16. One newly surfaced result was just a title. I would show the record type and field evidence before offering analysis. [Paired search experiment](docs/search-audit.md)

**A plausible chart used the wrong visits.** Two ways of asking for returning visitors who bought something selected 10,551 and 1,470 visits. One dropped the purchase condition. I would show the applied filters and sample size before plotting, and ask when a condition is unresolved. [Failure analysis](docs/filter-review.md) · [See the comparison](docs/filter.png)

## Reproduce the checks

The Python scripts use the standard library on Python 3.9 or later. Run them in the repository root.

```sh
python3 scripts/replay_search.py
python3 scripts/replay_filters.py
python3 -m unittest discover -s tests
```

The search replay sums recorded counts. The filter replay runs the extracted rules and a small proposed alternative. Session counts and page averages are saved observations. Neither script queries a provider, runs a model or reconstructs the raw tables.

## My role and limits

I framed the product around a student's choice of data, compared the search options and reviewed cases where the output could mislead an analyst. AI assistants helped implement the prototype, run checks and prepare this smaller public edition. It retains the question, field checks and failure cases from a broader local project. Live search and automatic chart generation are outside this edition.

The next test is whether someone can reject an unsuitable table without a hint. The recorded searches and software tests cannot establish that outcome.
