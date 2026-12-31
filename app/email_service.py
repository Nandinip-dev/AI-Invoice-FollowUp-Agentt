
import logging
import smtplib
import os
from email.message import EmailMessage

logger = logging.getLogger(__name__)

SMTP_HOST = os.getenv("SMTP_HOST", "localhost")
SMTP_PORT = int(os.getenv("SMTP_PORT", "1025"))
EMAIL_FROM = os.getenv("EMAIL_FROM", "invoice-agent@demo.local")


def send_reminder(recipient, subject, body):

    message = EmailMessage()
    message["From"] = EMAIL_FROM
    message["To"] = recipient
    message["Subject"] = subject
    message.set_content(body)

    try:
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=10) as server:
            server.send_message(message)

        logger.info("EMAIL DELIVERED TO MAILPIT: %s", recipient)

        return {
            "success": True,
            "mode": "mailpit",
            "recipient": recipient
        }

    except Exception:
        logger.exception("EMAIL DELIVERY FAILED")

        return {
            "success": False,
            "mode": "mailpit",
            "recipient": recipient
        }
