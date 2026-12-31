from datetime import datetime, timezone
from enum import Enum


class DraftStatus(str, Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    SENT = "SENT"
    FAILED = "FAILED"


drafts = {}


def create_draft(invoice, reminder):

    draft_id = invoice["invoice_id"]

    if draft_id in drafts:
        return drafts[draft_id]

    draft = {
        "draft_id": draft_id,
        "invoice_id": invoice["invoice_id"],
        "customer_name": invoice["customer_name"],
        "recipient": invoice["customer_email"],
        "amount": invoice.get("outstanding_amount", invoice.get("amount")),
        "currency": invoice.get("currency", "INR"),
        "due_date": invoice.get("due_date"),
        "subject": f"Payment Reminder - {invoice['invoice_id']}",
        "body": reminder,
        "status": DraftStatus.PENDING,
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    drafts[draft_id] = draft

    return draft


def approve_draft(draft_id):

    draft = drafts.get(draft_id)

    if not draft:
        raise ValueError("Draft not found")

    if draft["status"] != DraftStatus.PENDING:
        raise ValueError("Only pending drafts can be approved")

    draft["status"] = DraftStatus.APPROVED

    return draft


def reject_draft(draft_id):

    draft = drafts.get(draft_id)

    if not draft:
        raise ValueError("Draft not found")

    if draft["status"] != DraftStatus.PENDING:
        raise ValueError("Only pending drafts can be rejected")

    draft["status"] = DraftStatus.REJECTED

    return draft