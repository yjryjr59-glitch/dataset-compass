"""Recount a paired historical search audit, without querying any providers."""

import csv
from pathlib import Path


DATA = Path(__file__).resolve().parents[1] / "data" / "search_audit.csv"
MODES = ("original", "expanded")


def pair_rows(rows):
    """Reject inconsistent counts or missing comparisons before aggregating."""
    pairs = {}
    for row in rows:
        query, mode = row["query"], row["mode"]
        pair = pairs.setdefault(query, {})
        if not query.strip() or mode not in MODES or mode in pair:
            raise ValueError(f"Unexpected or duplicate row: {query} / {mode}")
        counts = {k: int(v) for k, v in row.items() if k not in ("query", "mode")}
        local, online, overlap = (counts[k] for k in ("local", "online", "overlap"))
        total = counts["candidates"]
        if (min(counts.values()) < 0 or overlap > min(local, online)
                or total != local + online - overlap
                or counts["top5_with_evidence"] > min(5, total)):
            raise ValueError(f"Inconsistent counts: {query} / {mode}")
        pair[mode] = counts
    if not pairs or any(set(pair) != set(MODES) for pair in pairs.values()):
        raise ValueError("Each query needs both modes")
    return pairs


def load_pairs():
    with DATA.open(encoding="utf-8", newline="") as f:
        return pair_rows(csv.DictReader(f))


def summarize(pairs, mode):
    rows = [pair[mode] for pair in pairs.values()]
    return {
        "nonempty": sum(row["candidates"] > 0 for row in rows),
        "with_evidence": sum(row["top5_with_evidence"] > 0 for row in rows),
        "requests": sum(row["requests"] for row in rows),
    }


def main():
    pairs = load_pairs()
    n = len(pairs)
    print("Historical search audit | offline replay | 2026-12-13")
    for mode in MODES:
        s = summarize(pairs, mode)
        print(f"{mode:8}  {s['nonempty']}/{n} nonempty queries, "
              f"{s['with_evidence']}/{n} with record evidence in the top five, "
              f"{s['requests']} historical list requests")
    print("Previously empty queries that gained results")
    for q, pair in pairs.items():
        expanded = pair["expanded"]
        if not pair["original"]["candidates"] and expanded["candidates"]:
            count = expanded["candidates"]
            print(f"  {q}  {count} candidate{'s' if count != 1 else ''}, "
                  f"{expanded['top5_with_evidence']} with record evidence in the top five")
    print("These counts measure coverage. Relevance and user outcomes remain open.")


if __name__ == "__main__":
    main()
