from datetime import date
from typing import Any


def find_overdue_invoices(
    invoices: list[dict[str, Any]],
    today: date | None = None
) -> list[dict[str, Any]]:

    if today is None:
        today = date.today()

    overdue_invoices = []

    for invoice in invoices:

        status = invoice["status"].lower()
        outstanding = float(invoice["outstanding_amount"])
        due_date = date.fromisoformat(invoice["due_date"])

        if (
            status != "paid"
            and outstanding > 0
            and due_date < today
        ):
            overdue_invoices.append(invoice)

    return overdue_invoices