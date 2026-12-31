import json
from datetime import date
from pathlib import Path

from app.overdue import find_overdue_invoices


def test_overdue_detection():

    data_file = Path("mock_erp/invoices.json")

    with open(data_file, "r", encoding="utf-8") as file:
        invoices = json.load(file)

    result = find_overdue_invoices(
        invoices,
        today=date(2026, 12, 30)
    )

    assert len(result) == 1
    assert result[0]["invoice_id"] == "INV-001"

    print("Overdue invoice detection test passed!")


if __name__ == "__main__":
    test_overdue_detection()