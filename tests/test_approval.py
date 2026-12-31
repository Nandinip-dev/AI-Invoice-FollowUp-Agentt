import pytest

from app.approval import (
    drafts,
    create_draft,
    approve_draft,
    reject_draft,
    DraftStatus
)


def setup_function():
    drafts.clear()


def test_approve_draft():

    invoice = {
        "invoice_id": "INV-001",
        "customer_name": "ABC Technologies",
        "customer_email": "accounts@abc.com"
    }

    draft = create_draft(invoice, "Please pay your invoice.")

    assert draft["status"] == DraftStatus.PENDING

    result = approve_draft("INV-001")

    assert result["status"] == DraftStatus.APPROVED


def test_reject_draft():

    invoice = {
        "invoice_id": "INV-002",
        "customer_name": "XYZ Solutions",
        "customer_email": "finance@xyz.com"
    }

    create_draft(invoice, "Please pay your invoice.")

    result = reject_draft("INV-002")

    assert result["status"] == DraftStatus.REJECTED


def test_cannot_approve_rejected_draft():

    invoice = {
        "invoice_id": "INV-003",
        "customer_name": "TechNova",
        "customer_email": "billing@technova.com"
    }

    create_draft(invoice, "Please pay your invoice.")

    reject_draft("INV-003")

    with pytest.raises(ValueError):
        approve_draft("INV-003")