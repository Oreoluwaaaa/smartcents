from datetime import date, timedelta
from decimal import Decimal, InvalidOperation

RHYTHMS = ("daily", "weekly", "monthly")


def money(value, *, allow_zero=False):
    try:
        amount = Decimal(str(value))
        if not amount.is_finite() or amount < 0 or amount > 999999999:
            raise ValueError
        if (amount == 0 and not allow_zero) or amount != amount.quantize(Decimal(".01")):
            raise ValueError
        return amount
    except (InvalidOperation, ValueError):
        raise ValueError("Enter a valid dollar amount with up to two decimal places.") from None


def period(day, rhythm):
    if rhythm == "daily":
        return day.toordinal()
    if rhythm == "weekly":
        return (day - timedelta(days=day.weekday())).toordinal() // 7
    return day.year * 12 + day.month


def streak(days, rhythm, today):
    periods = {period(date.fromisoformat(day), rhythm) for day in days}
    current = period(today, rhythm)
    saved = current in periods
    cursor = current if saved else current - 1
    count = 0
    while cursor in periods:
        count += 1
        cursor -= 1
    return {"count": count, "saved": saved, "rhythm": rhythm}
