
from datetime import datetime, timezone
import logging
import os
from pathlib import Path
import socket

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
import requests

from app.erp_client import ERPClient
from app.overdue import find_overdue_invoices
from app.reminder import generate_reminder
from app.approval import (
    drafts,
    create_draft,
    approve_draft,
    reject_draft,
    DraftStatus
)
from app.email_service import send_reminder
from app.audit import log_action, get_logs, has_recent_reminder
from app.telegram_bot import (
    start_telegram_polling,
    send_approval_request
)


logging.basicConfig(level=logging.INFO)

app = FastAPI(
    title="AI Invoice Follow-up Agent",
    description="AI-powered invoice reminders with Telegram human approval",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

agent_state = {
    "last_run_at": None,
    "last_run_status": "idle",
    "last_run_error": None,
    "last_run_summary": None,
}


@app.on_event("startup")
def startup_event():
    start_telegram_polling()


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.get("/invoices")
def list_invoices():
    try:
        client = ERPClient()
        invoices = client.get_invoices()
        overdue_ids = {inv["invoice_id"] for inv in find_overdue_invoices(invoices)}
        enriched = [
            {**inv, "is_overdue": inv["invoice_id"] in overdue_ids}
            for inv in invoices
        ]
        return {
            "total": len(enriched),
            "overdue_count": len(overdue_ids),
            "invoices": enriched,
        }
    except Exception as error:
        logging.exception("Failed to fetch invoices from ERP")
        raise HTTPException(
            status_code=502,
            detail=f"Failed to fetch invoices from ERP: {error}"
        ) from error


def _check_tcp(host: str, port: int, timeout: float = 1.5) -> bool:
    try:
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except OSError:
        return False


@app.get("/system/status")
def system_status():
    erp_url = os.getenv("ERP_API_URL", "http://localhost:8001")
    erp_connected = False
    try:
        resp = requests.get(f"{erp_url}/health", timeout=1.5)
        erp_connected = resp.status_code == 200
    except Exception:
        erp_connected = False

    smtp_host = os.getenv("SMTP_HOST", "localhost")
    smtp_port = int(os.getenv("SMTP_PORT", "1025"))
    mailpit_connected = _check_tcp(smtp_host, smtp_port)

    gemini_key = bool(os.getenv("GEMINI_API_KEY"))
    gemini_model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

    telegram_token = bool(os.getenv("TELEGRAM_BOT_TOKEN"))
    telegram_user = bool(os.getenv("TELEGRAM_AUTHORIZED_USER_ID"))

    return {
        "version": app.version,
        "backend": {"status": "healthy", "port": 8000},
        "erp": {"connected": erp_connected, "url": erp_url},
        "mailpit": {
            "connected": mailpit_connected,
            "smtp_host": smtp_host,
            "smtp_port": smtp_port,
            "web_url": "http://localhost:8025",
        },
        "gemini": {
            "configured": gemini_key,
            "model": gemini_model,
        },
        "telegram": {
            "configured": telegram_token and telegram_user,
        },
        "database": {
            "path": os.getenv("DATABASE_PATH", "data/invoice_agent.db"),
        },
        "agent": agent_state,
    }


@app.post("/run")
def run_agent():

    try:
        client = ERPClient()
        invoices = client.get_invoices()

        overdue = find_overdue_invoices(invoices)

        results = []
        skipped_count = 0

        for invoice in overdue:

            invoice_id = invoice["invoice_id"]

            # Prevent duplicate pending drafts
            existing_draft = drafts.get(invoice_id)

            if existing_draft and existing_draft["status"] == DraftStatus.PENDING:
                skipped_count += 1

                results.append({
                    "invoice_id": invoice_id,
                    "status": "SKIPPED",
                    "reason": "A pending reminder draft already exists"
                })
                continue

            # Check persistent audit history
            if has_recent_reminder(invoice_id, cooldown_days=7):
                skipped_count += 1

                log_action(
                    invoice_id,
                    "DUPLICATE_SKIPPED",
                    "Reminder already generated within the 7-day cooldown period"
                )

                results.append({
                    "invoice_id": invoice_id,
                    "status": "SKIPPED",
                    "reason": "Reminder generated within the last 7 days"
                })
                continue

            # Generate a new reminder
            reminder = generate_reminder(invoice)

            draft = create_draft(invoice, reminder)

            if draft["status"] == DraftStatus.PENDING:

                log_action(invoice_id, "DRAFT_GENERATED")

                # Send draft to authorized Telegram user
                try:
                    telegram_sent = send_approval_request(draft)

                    if telegram_sent:
                        log_action(
                            invoice_id,
                            "TELEGRAM_NOTIFICATION_SENT",
                            "Approval request sent to authorized Telegram user"
                        )
                    else:
                        log_action(
                            invoice_id,
                            "TELEGRAM_NOTIFICATION_FAILED",
                            "Telegram credentials are missing"
                        )

                except Exception:
                    logging.exception(
                        "Telegram notification failed for %s",
                        invoice_id
                    )

                    log_action(
                        invoice_id,
                        "TELEGRAM_NOTIFICATION_FAILED",
                        "Could not send Telegram approval request"
                    )

            results.append(draft)

        generated_count = sum(
            1 for item in results if item.get("status") != "SKIPPED"
        )
        summary = {
            "message": "Invoice processing completed",
            "total_invoices": len(invoices),
            "overdue_count": len(overdue),
            "generated_count": generated_count,
            "skipped_count": skipped_count,
            "drafts": results
        }
        agent_state["last_run_at"] = datetime.now(timezone.utc).isoformat()
        agent_state["last_run_status"] = "completed"
        agent_state["last_run_error"] = None
        agent_state["last_run_summary"] = summary

        return summary

    except Exception as error:
        logging.exception("Agent execution failed")
        agent_state["last_run_at"] = datetime.now(timezone.utc).isoformat()
        agent_state["last_run_status"] = "failed"
        agent_state["last_run_error"] = str(error)
        raise HTTPException(
            status_code=500,
            detail=f"Agent execution failed: {error}"
        ) from error


@app.get("/drafts")
def list_drafts():
    return list(drafts.values())


@app.post("/drafts/{draft_id}/approve")
def approve(draft_id: str):

    try:
        draft = approve_draft(draft_id)

        log_action(draft_id, "APPROVED")

        result = send_reminder(
            draft["recipient"],
            draft["subject"],
            draft["body"]
        )

        if not result["success"]:
            draft["status"] = DraftStatus.FAILED
            log_action(draft_id, "SEND_FAILED")
            raise HTTPException(
                status_code=502,
                detail="Reminder sending failed"
            )

        draft["status"] = DraftStatus.SENT

        log_action(
            draft_id,
            "SENT",
            "Email successfully delivered to Mailpit"
        )

        return {
            "message": "Reminder approved and delivered to Mailpit",
            "draft": draft,
            "sending": result
        }

    except ValueError as error:
        raise HTTPException(status_code=409, detail=str(error))


@app.post("/drafts/{draft_id}/reject")
def reject(draft_id: str):

    try:
        draft = reject_draft(draft_id)

        log_action(draft_id, "REJECTED")

        return {
            "message": "Reminder rejected. Nothing was sent.",
            "draft": draft
        }

    except ValueError as error:
        raise HTTPException(status_code=409, detail=str(error))


@app.get("/audit")
def audit():
    return get_logs()


FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"

if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        candidate = FRONTEND_DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(FRONTEND_DIST / "index.html")
