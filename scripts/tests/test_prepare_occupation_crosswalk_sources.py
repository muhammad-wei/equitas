import importlib.util
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "prepare-occupation-crosswalk-sources.py"
SPEC = importlib.util.spec_from_file_location("prepare_crosswalk_sources", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class OccupationCrosswalkSourcePreparationTests(unittest.TestCase):
    def test_soc10_codes_are_padded_and_formatted(self):
        self.assertEqual(MODULE.normalize_soc10(111011), "11-1011")
        self.assertEqual(MODULE.normalize_soc10("15-1252"), "15-1252")
        with self.assertRaises(ValueError):
            MODULE.normalize_soc10("12345")

    def test_isco_codes_preserve_leading_zeroes(self):
        self.assertEqual(MODULE.normalize_isco08(110), "0110")
        self.assertEqual(MODULE.normalize_isco08("2512"), "2512")
        with self.assertRaises(ValueError):
            MODULE.normalize_isco08("12345")

    def test_ibs_pairs_are_preserved_and_unknown_partial_is_blank(self):
        rows = MODULE.normalize_ibs_rows([
            {"soc10": 111011, "isco08": 110},
            {"soc10": 111011, "isco08": 2512},
        ])
        self.assertEqual(len(rows), 2)
        self.assertEqual(rows[0]["soc_2010_code"], "11-1011")
        self.assertEqual(rows[0]["isco08_code"], "0110")
        self.assertEqual(rows[0]["partial"], "")
        self.assertEqual(rows[0]["relation"], "source_defined")
        self.assertIn("Hardy", rows[0]["source_reference"])

    def test_ibs_duplicate_pairs_are_rejected(self):
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            MODULE.normalize_ibs_rows([
                {"soc10": 111011, "isco08": 110},
                {"soc10": 111011, "isco08": 110},
            ])

    def test_write_csv_keeps_headers_and_all_rows(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "mapping.csv"
            rows = MODULE.normalize_ibs_rows([
                {"soc10": 111011, "isco08": 110},
                {"soc10": 111011, "isco08": 2512},
            ])
            MODULE.write_csv(path, list(rows[0]), rows)
            content = path.read_text(encoding="utf-8")
            self.assertIn("soc_2010_code,soc_2010_title", content)
            self.assertEqual(content.count("\n"), 3)


if __name__ == "__main__":
    unittest.main()
