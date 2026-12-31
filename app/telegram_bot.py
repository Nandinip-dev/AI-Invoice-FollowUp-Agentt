
import logging
import os
import threading
import time

import requests

from app.approval import approve_draft, reject_draft, DraftStatus
from app.email_service import send_reminder
from app.audit import log_action


logger = logging.getLogger(__name__)

TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
TELEGRAM_AUTHORIZED_USER_ID = os.getenv("TELEGRAM_AUTHORIZED_USER_ID")

TELEGRAM_API = (
    f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}"
    if TELEGRAM_BOT_TOKEN else None
)

polling_thread = None


def telegram_request(method, payload):
    if not TELEGRAM_API:
        raise RuntimeError("Telegram bot token is not configured")

    response = requests.post(
        f"{TELEGRAM_API}/{method}",
        json=payload,
        timeout=35
    )
    response.raise_for_status()

    result = response.json()

    if not result.get("ok"):
        raise RuntimeError("Telegram API request failed")

    return result["result"]


def send_approval_request(draft):
    """Send a reminder draft with Approve and Reject buttons."""

    if not TELEGRAM_BOT_TOKEN or not TELEGRAM_AUTHORIZED_USER_ID:
        logger.warning("Telegram credentials are not configured")
        return False

    message = (
        "INVOICE REMINDER APPROVAL\n\n"
        f"Invoice: {draft['invoice_id']}\n"
        f"Customer: {draft['customer_name']}\n"
        f"Recipient: {draft['recipient']}\n"
        f"Subject: {draft['subject']}\n\n"
        f"Reminder draft:\n{draft['body']}\n\n"
        "Please review and select an action."
    )

    keyboard = {
        "inline_keyboard": [[
            {
                "text": "Approve",
                "callback_data": f"approve:{draft['invoice_id']}"
            },
            {
                "text": "Reject",
                "callback_data": f"reject:{draft['invoice_id']}"
            }
        ]]
    }

    telegram_request("sendMessage", {
        "chat_id": TELEGRAM_AUTHORIZED_USER_ID,
        "text": message,
        "reply_markup": keyboard
    })

    return True


def answer_callback(callback_id, message):
    try:
        telegram_request("answerCallbackQuery", {
            "callback_query_id": callback_id,
            "text": message
        })
    except Exception:
        logger.exception("Could not answer Telegram callback")


def update_telegram_message(callback, message):
    try:
        telegram_request("editMessageText", {
            "chat_id": callback["message"]["chat"]["id"],
            "message_id": callback["message"]["message_id"],
            "text": message
        })
    except Exception:
        logger.exception("Could not update Telegram approval message")


def handle_callback(callback):
    callback_id = callback["id"]
    user_id = str(callback["from"]["id"])

    # Only the configured Telegram user can approve or reject.
    if (
        not TELEGRAM_AUTHORIZED_USER_ID
        or user_id != TELEGRAM_AUTHORIZED_USER_ID
    ):
        answer_callback(callback_id, "You are not authorized.")
        return

    data = callback.get("data", "")

    try:
        action, invoice_id = data.split(":", 1)

        if action == "approve":
            draft = approve_draft(invoice_id)
            log_action(invoice_id, "APPROVED")

            result = send_reminder(
                draft["recipient"],
                draft["subject"],
                draft["body"]
            )

            if not result["success"]:
                draft["status"] = DraftStatus.FAILED
                log_action(invoice_id, "SEND_FAILED")
                answer_callback(callback_id, "Sending failed.")
                update_telegram_message(
                    callback,
                    f"Sending failed for invoice {invoice_id}."
                )
                return

            draft["status"] = DraftStatus.SENT

            log_action(
                invoice_id,
                "SENT",
                "Simulated email sending successful"
            )

            answer_callback(callback_id, "Reminder approved.")
            update_telegram_message(
                callback,
                f"APPROVED\n\nInvoice {invoice_id}\n"
                "Simulated email sending successful."
            )

        elif action == "reject":
            reject_draft(invoice_id)
            log_action(invoice_id, "REJECTED")

            answer_callback(callback_id, "Reminder rejected.")
            update_telegram_message(
                callback,
                f"REJECTED\n\nInvoice {invoice_id}\n"
                "No reminder was sent."
            )

        else:
            answer_callback(callback_id, "Invalid action.")

    except ValueError:
        answer_callback(
            callback_id,
            "This draft may already have been processed."
        )
    except Exception:
        logger.exception("Telegram approval processing failed")
        answer_callback(callback_id, "Could not process this action.")


def poll_telegram_updates():
    """Listen for Telegram button clicks."""

    offset = None

    while True:
        try:
            payload = {
                "timeout": 25,
                "allowed_updates": ["callback_query"]
            }

            if offset is not None:
                payload["offset"] = offset

            updates = telegram_request("getUpdates", payload)

            for update in updates:
                offset = update["update_id"] + 1

                callback = update.get("callback_query")
                if callback:
                    handle_callback(callback)

        except Exception:
            logger.exception("Telegram polling error")
            time.sleep(5)


def start_telegram_polling():
    """Start the listener once."""

    global polling_thread

    if not TELEGRAM_BOT_TOKEN or not TELEGRAM_AUTHORIZED_USER_ID:
        logger.warning("Telegram integration is not configured")
        return

    if polling_thread and polling_thread.is_alive():
        return

    polling_thread = threading.Thread(
        target=poll_telegram_updates,
        daemon=True
    )
    polling_thread.start()

    logger.info("Telegram approval listener started")
