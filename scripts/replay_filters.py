"""Replay the filter decisions behind three UCI 468 follow-ups, offline."""

import json
from pathlib import Path
import re
import unicodedata


REVIEW = Path(__file__).resolve().parents[1] / "data" / "filter_review.json"


def normalize(text):
    return unicodedata.normalize("NFKC", text).casefold().strip()


def legacy_filters(text):
    """V2 _shop filter block, starting from the unfiltered page distribution."""
    q = normalize(text)
    filt = {}
    new = bool(re.search("新访|新客|新用户|首次来|第一次来|初访|new_visitor", q))
    back = bool(re.search("回访|老客|老访|老用户|来过|再次访问|返回访|returning_visitor", q))
    compare = (new and back) or bool(re.search(
        "新老|各类访客|不同访客|访客类型|访客类别|visitortype|哪类访客", q
    ))
    if not compare and (new or back or "其他访客" in q):
        filt["VisitorType"] = "New_Visitor" if new else "Returning_Visitor" if back else "Other"
    if re.search("未成交|没有成交|没买|未购买|未下单|没下单", q):
        filt["Revenue"] = "FALSE"
    elif re.search("只看(?:已)?成交|只看买|只看下单|已成交|已购买", q):
        filt["Revenue"] = "TRUE"
    return filt


class Clarify(ValueError):
    """Do not produce a chart until the requested scope is explicit."""


def proposed_filters(text, previous=None):
    """A deliberately narrow grammar for visitor type and purchase status."""
    q = normalize(text)
    if q in {"清空筛选", "清除筛选", "取消筛选"}:
        return {}

    # Match the whole request so unknown qualifiers cannot disappear.
    match = re.fullmatch(
        r"(?:只看)?(?:(有成交|已成交|没有成交|未成交)的)?(回访者|新访客)呢?\??", q
    )
    if not match:
        raise Clarify("Confirm all filters, including any date or purchase condition.")
    purchase, visitor = match.groups()
    if previous and set(previous) - {"Revenue", "VisitorType"}:
        raise Clarify("Which earlier filters should remain?")
    if previous and "Revenue" in previous and not purchase:
        raise Clarify("Keep the earlier purchase condition or remove it?")

    filters = {"VisitorType": "Returning_Visitor" if visitor == "回访者" else "New_Visitor"}
    if purchase:
        filters["Revenue"] = "FALSE" if purchase in {"没有成交", "未成交"} else "TRUE"
    return filters


def main():
    review = json.loads(REVIEW.read_text(encoding="utf-8"))
    print("Filter replay only. Session counts and means are historical observations.")
    print("Each follow-up starts from:", review["first_turn"]["zh"])
    for case in review["follow_ups"]:
        before = legacy_filters(case["zh"])
        after = proposed_filters(case["zh"])
        if before != case["observed"] or after != case["intended"]:
            raise SystemExit("Unexpected filter decision for " + case["zh"])
        status = "MISSED PURCHASE FILTER" if before != after else "MATCH"
        print(f'\n{case["zh"]}  {case["en"]}')
        print(f'  Recorded: {case["sessions"]:,} sessions, {case["mean_pages"]:.2f} pages on average')
        print(f"  Legacy:   {before}  [{status}]")
        print(f"  Proposal: {after}")


if __name__ == "__main__":
    main()
