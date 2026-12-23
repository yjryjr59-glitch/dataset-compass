import json
from pathlib import Path
import unittest
from urllib.parse import urlsplit

from scripts.build import build

ROOT = Path(__file__).resolve().parents[1]
CATALOG = json.loads((ROOT / "data/catalog.json").read_text(encoding="utf-8"))


class CatalogTests(unittest.TestCase):
    def test_browser_copy_is_current(self):
        self.assertEqual((ROOT / "web/evidence.js").read_bytes(), build())

    def test_all_questions_have_distinct_reviewed_requirements(self):
        signals = set(CATALOG["signals"])
        self.assertEqual(len({q["id"] for q in CATALOG["questions"]}), 7)
        for question in CATALOG["questions"]:
            self.assertTrue(set(question["needs"]) <= signals)
            self.assertGreaterEqual(len(set(question["needs"])), 2)
            self.assertEqual(len(set(question["needs"])), len(question["needs"]))
        for table in CATALOG["tables"]:
            self.assertTrue(set(table["fields"]) <= signals)
            self.assertTrue(all(table["fields"].values()))

    def test_table_scope_and_provenance(self):
        rows = {468: 12330, 553: 165474, 352: 541909, 275: 17379, 222: 45211, 332: 39644}
        self.assertEqual(len(CATALOG["tables"]), len(rows))
        self.assertEqual({d["id"]: d["count"] for d in CATALOG["tables"]}, rows)
        for table in CATALOG["tables"]:
            url = urlsplit(table["link"])
            self.assertEqual((url.scheme, url.netloc), ("https", "archive.ics.uci.edu"))
            self.assertEqual(url.path.split("/")[:3], ["", "dataset", str(table["id"])])

    def test_no_shortcut_from_clicks_to_conversion(self):
        tables = {d["id"]: d["fields"] for d in CATALOG["tables"]}
        self.assertEqual(tables[553]["order"], "order")
        self.assertNotIn("outcome", tables[553])
        self.assertEqual(tables[468]["outcome"], "Revenue")
        self.assertNotIn("order", tables[468])
        self.assertFalse(any({"session", "order", "outcome"} <= set(t) for t in tables.values()))

    def test_catalog_copy_is_bilingual(self):
        translations = list(CATALOG["signals"].values())
        for q in CATALOG["questions"]:
            translations.extend([q["name"], q["method"]])
        for table in CATALOG["tables"]:
            translations.extend([table["grain"], table["note"], table["label"]])
        for pair in translations:
            self.assertEqual(len(pair), 2)
            self.assertRegex(pair[0], "[A-Za-z]")
            self.assertRegex(pair[1], "[一-鿿]")


if __name__ == "__main__":
    unittest.main()
