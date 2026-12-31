from app.reminder import generate_reminder


def test_reminder_generation():

    invoice = {
        "invoice_id": "INV-001",
        "customer_name": "ABC Technologies",
        "customer_email": "accounts@abc.com",
        "amount": 25000,
        "currency": "INR",
        "due_date": "2026-12-10",
        "status": "unpaid",
        "outstanding_amount": 25000
    }

    reminder = generate_reminder(invoice)

    print("\nGenerated reminder:\n")
    print(reminder)

    assert isinstance(reminder, str)
    assert len(reminder) > 0