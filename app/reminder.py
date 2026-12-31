import os
import logging

from google import genai
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)


def generate_reminder(invoice: dict) -> str:

    api_key = os.getenv("GEMINI_API_KEY")
    model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

    if not api_key:
        logger.warning("Gemini API key missing. Using template.")
        return create_template(invoice)

    try:
        client = genai.Client(api_key=api_key)

        prompt = f"""
        Write a professional and polite payment reminder email.

        Invoice details:
        Customer: {invoice['customer_name']}
        Invoice ID: {invoice['invoice_id']}
        Amount: {invoice['currency']} {invoice['outstanding_amount']}
        Due date: {invoice['due_date']}

        Requirements:
        - Use a professional and respectful tone.
        - Mention the invoice number and outstanding amount.
        - Politely request payment.
        - Do not invent payment links or bank details.
        - Do not claim payment has been received.
        - Return only the email body.
        """

        response = client.models.generate_content(
            model=model,
            contents=prompt
        )

        if response.text:
            return response.text.strip()

        logger.warning("Gemini returned an empty response.")

    except Exception:
        logger.exception("Gemini generation failed. Using template.")

    return create_template(invoice)


def create_template(invoice: dict) -> str:

    return f"""
Dear {invoice['customer_name']},

This is a polite reminder that invoice
{invoice['invoice_id']} for
{invoice['currency']} {invoice['outstanding_amount']}
was due on {invoice['due_date']}.

We kindly request you to arrange payment
at your earliest convenience.

If you have already made the payment,
please disregard this reminder.

Thank you for your cooperation.

Best regards,
Accounts Receivable Team
""".strip()