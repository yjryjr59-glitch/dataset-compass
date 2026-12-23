import csv
import unittest

from scripts import replay_search as audit


class SearchAuditTests(unittest.TestCase):
    def test_counts_from_archived_comparison(self):
        pairs = audit.load_pairs()
        self.assertEqual(len(pairs), 11)
        self.assertEqual(audit.summarize(pairs, "original"),
                         dict(nonempty=8, with_evidence=6, requests=11))
        self.assertEqual(audit.summarize(pairs, "expanded"),
                         dict(nonempty=10, with_evidence=8, requests=16))

    def test_new_candidates_have_different_evidence(self):
        gained = {q: pair["expanded"]["top5_with_evidence"]
                  for q, pair in audit.load_pairs().items()
                  if not pair["original"]["candidates"] and pair["expanded"]["candidates"]}
        self.assertEqual(gained, {"用户研究": 0, "customer journey": 3})

    def test_bad_inputs_do_not_distort_denominators(self):
        with audit.DATA.open(encoding="utf-8", newline="") as f:
            a, b, *_ = csv.DictReader(f)
        for rows in ([a], [a, b, a], [a, dict(b, overlap=0)],
                     [a, dict(b, top5_with_evidence=6)]):
            with self.subTest(rows=rows), self.assertRaises(ValueError):
                audit.pair_rows(rows)
