import unittest
from datetime import date

from savings import money, streak


class SavingsTest(unittest.TestCase):
    def test_open_period(self):
        days = ["2026-11-27", "2026-11-28", "2026-11-28"]
        self.assertEqual(streak(days, "daily", date(2026, 11, 29))["count"], 2)
        self.assertEqual(streak(days, "daily", date(2026, 11, 30))["count"], 0)

    def test_rhythm_changes(self):
        days = ["2025-12-28", "2025-12-29", "2026-01-01"]
        today = date(2026, 1, 1)
        for rhythm, expected in [("daily", 1), ("weekly", 2), ("monthly", 2)]:
            self.assertEqual(streak(days, rhythm, today), {"count": expected, "saved": True, "rhythm": rhythm})

    def test_cents(self):
        self.assertEqual(str(money("25.75") + money(100)), "125.75")
        for invalid in ["0", "-1", "0.001", "NaN", "Infinity"]:
            with self.assertRaises(ValueError):
                money(invalid)
