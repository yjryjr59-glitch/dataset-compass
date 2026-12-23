# Choosing a table before choosing a method

## The design choice

A student searching for “shopping behavior” can find clicks, visits and invoice lines. All three sound promising. A count of rows will mean something different in each table. The first screen therefore puts the unit of observation beside each result. Selecting a question changes which evidence is required.

The public demo has three views with different types of evidence.

| View | What happens on this device | Origin |
| --- | --- | --- |
| Select a table | Ranks six descriptions for seven fixed questions | A small reconstruction of the selection task from the earlier project |
| Search experiment | Aggregates two settings for eleven queries | [Saved search counts](../data/search_audit.csv) from the broader prototype |
| Filter failure | Switches between recorded follow-ups and compares the applied and requested populations | [Saved session summaries](../data/filter_review.json) from four historical runs |

The last two views use observations from 13 December 2026. The offline selector cannot repeat a live catalogue search. No visitor identifiers, shopping records, raw search responses or model weights are bundled.

## Selection logic

1. Filter the six entries by keywords, field names, topic or source ID. Exact reviewed field names and dataset numbers take priority over substring matching. The search text stays in the browser. Changing the research question clears the filter so a candidate hidden by a previous search can reappear.
2. Count the required concepts supported by each table. Every mapping is explicit in [the catalogue](../data/catalog.json). For example, `order` maps to position in a click sequence. Its spelling alone does not imply a purchase.
3. [Rank](../web/selection.js) by the count of matching concepts, then prefer the topic of the question on ties. Remaining ties keep catalogue order. A complete match requires all concepts in one table. Searching never adds evidence to a table.
4. If the reviewed fields cannot establish a requirement, mark it as unresolved. A different table can be suggested if it covers the question. If none qualifies, explain what data would be needed.

A match is a starting point. The analyst still needs to inspect missingness, sampling and units in the actual file. This approach can miss evidence outside the curated mapping. It cannot parse arbitrary questions or validate a proposed join.

## Source register

These are original study notes about selected fields, prepared from the project's December 2026 source checks. Counts refer to the reviewed file versions before the example filters. Follow the UCI Machine Learning Repository links for the underlying studies, their authors, current versions and terms.

| UCI study | Rows in the source version | Interpretation |
| --- | ---: | --- |
| [Online Shoppers Purchasing Intention](https://archive.ics.uci.edu/dataset/468/online+shoppers+purchasing+intention+dataset) | 12,330 visits | `Revenue` indicates whether a purchase occurred. Returning visitor status gives no purchase history. |
| [Clickstream Data for Online Shopping](https://archive.ics.uci.edu/dataset/553/clickstream+data+for+online+shopping) | 165,474 clicks | The session and order fields support a sequence. Dates do not resolve the delay between clicks. |
| [Online Retail](https://archive.ics.uci.edu/dataset/352/online+retail) | 541,909 lines | Restrict to identified customers, positive price and quantity, and non-cancellation invoices. Count distinct invoice numbers. |
| [Bike Sharing](https://archive.ics.uci.edu/dataset/275/bike+sharing+dataset) | 17,379 hours | Use the hourly file. Repeated rentals by one person cannot be linked. |
| [Bank Marketing](https://archive.ics.uci.edu/dataset/222/bank+marketing) | 45,211 client records | Use the original full file. Clients who never sign up may be contacted more often. |
| [Online News Popularity](https://archive.ics.uci.edu/dataset/332/online+news+popularity) | 39,644 articles | This is the CSV count seen in the project. The listing at the time showed 39,797. Exposure time and topic can confound a comparison. |

## Verification and maintenance

Open the unzipped [index.html](../index.html) directly. No build is necessary. After editing the three source files under `data/`, run `python3 scripts/build.py` and commit the refreshed browser copy. The copy lets the site open from disk without a local server. Run `python3 scripts/build.py --check` to check for drift.

The standard library tests cover the case counts, source identifiers, saved evidence and regression cases. An optional [browser test](../tests/browser.cjs) requires Node, Playwright and a local Chromium installation. Run `node tests/browser.cjs` with those tools available. Set `CHROMIUM_PATH` to select an existing executable. The test opens the unpacked files offline, checks both languages at four widths, and flags requests outside the local files.

## A next test

Give students two questions in counterbalanced order. Ask them to choose a table or explain why none qualifies. Compare a list of titles with the same list showing row units and field gaps. Record unsupported selections, correct refusals and time to a defensible choice. Report each separately. This study has not been run.
