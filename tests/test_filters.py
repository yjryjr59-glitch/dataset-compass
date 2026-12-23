import json
import unittest

from scripts.replay_filters import Clarify, REVIEW, legacy_filters, proposed_filters


class FilterReview(unittest.TestCase):
    def test_original_and_proposed_decisions(self):
        review = json.loads(REVIEW.read_text(encoding="utf-8"))
        cases = review["follow_ups"]
        self.assertEqual(len(cases), 3)
        self.assertEqual(sum(case["runs"] for case in cases), 4)
        for case in cases:
            with self.subTest(question=case["zh"]):
                self.assertEqual(legacy_filters(case["zh"]), case["observed"])
                self.assertEqual(proposed_filters(case["zh"]), case["intended"])

    def test_one_character_changes_the_legacy_result(self):
        with_purchase = "只看有成交的回访者呢？"
        completed_purchase = with_purchase.replace("有", "已")
        expected = {"VisitorType": "Returning_Visitor", "Revenue": "TRUE"}
        self.assertNotIn("Revenue", legacy_filters(with_purchase))
        self.assertEqual(legacy_filters(completed_purchase), expected)
        self.assertEqual(proposed_filters(with_purchase), expected)
        self.assertEqual(proposed_filters(completed_purchase), expected)

    def test_negation_replaces_purchase_and_reset_clears_both(self):
        bought = proposed_filters("只看已成交的回访者")
        no_sale = proposed_filters("只看没有成交的回访者", bought)
        self.assertEqual(no_sale, {"VisitorType": "Returning_Visitor", "Revenue": "FALSE"})
        self.assertEqual(bought["Revenue"], "TRUE")
        self.assertEqual(proposed_filters("清空筛选", no_sale), {})

    def test_unrecognized_conditions_require_clarification(self):
        for text in ("只看上周有成交的回访者", "回访者里下单的那部分",
                     "只看未成交和已成交的回访者", "清空筛选但只保留周末"):
            with self.subTest(question=text), self.assertRaises(Clarify):
                proposed_filters(text)

    def test_unspoken_prior_filters_require_clarification(self):
        for previous in ({"Revenue": "TRUE"}, {"Revenue": "FALSE"}, {"Month": "May"}):
            with self.subTest(previous=previous), self.assertRaises(Clarify):
                proposed_filters("只看回访者呢？", previous)

    def test_recorded_aggregates_are_consistent(self):
        review = json.loads(REVIEW.read_text(encoding="utf-8"))
        baseline, missed, purchased = review["follow_ups"]
        self.assertEqual(review["first_turn"]["sessions"], 12330)
        self.assertEqual(missed["intended"], purchased["intended"])
        self.assertEqual(missed["observed"], baseline["observed"])
        self.assertEqual(missed["sessions"], baseline["sessions"])
        self.assertEqual(missed["mean_pages"], baseline["mean_pages"])
        self.assertEqual(missed["sessions"] - purchased["sessions"], 9081)


if __name__ == "__main__":
    unittest.main()
