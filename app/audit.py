
import os
import sqlite3
from datetime import datetime, timezone, timedelta

DB_PATH = os.getenv("DATABASE_PATH", "data/invoice_agent.db")


def create_audit_table(connection):
    connection.execute("""
        CREATE TABLE IF NOT EXISTS audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            invoice_id TEXT NOT NULL,
            action TEXT NOT NULL,
            details TEXT,
            created_at TEXT NOT NULL
        )
    """)


def log_action(invoice_id, action, details=""):
    os.makedirs(os.path.dirname(DB_PATH) or ".", exist_ok=True)

    with sqlite3.connect(DB_PATH) as connection:
        create_audit_table(connection)

        connection.execute("""
            INSERT INTO audit_logs
            (invoice_id, action, details, created_at)
            VALUES (?, ?, ?, ?)
        """, (
            invoice_id,
            action,
            details,
            datetime.now(timezone.utc).isoformat()
        ))


def get_logs():
    os.makedirs(os.path.dirname(DB_PATH) or ".", exist_ok=True)

    with sqlite3.connect(DB_PATH) as connection:
        connection.row_factory = sqlite3.Row
        create_audit_table(connection)

        rows = connection.execute("""
            SELECT * FROM audit_logs ORDER BY id DESC
        """).fetchall()

        return [dict(row) for row in rows]


def has_recent_reminder(invoice_id, cooldown_days=7):
    """
    Check whether a reminder was generated within
    the configured cooldown period.
    """

    cutoff = datetime.now(timezone.utc) - timedelta(days=cooldown_days)

    os.makedirs(os.path.dirname(DB_PATH) or ".", exist_ok=True)

    with sqlite3.connect(DB_PATH) as connection:
        create_audit_table(connection)

        row = connection.execute("""
            SELECT id
            FROM audit_logs
            WHERE invoice_id = ?
              AND action IN ('DRAFT_GENERATED', 'APPROVED', 'SENT')
              AND created_at >= ?
            LIMIT 1
        """, (
            invoice_id,
            cutoff.isoformat()
        )).fetchone()

    return row is not None
