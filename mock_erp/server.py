import json
import os
from pathlib import Path

from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel

app = FastAPI(
    title="Mock ERP API",
    description="A simulated ERP system for invoice management",
    version="1.0.0"
)

API_KEY = os.getenv("ERP_API_KEY", "demo-secret-key")

DATA_FILE = Path(__file__).parent / "invoices.json"


def verify_api_key(x_api_key: str | None):
    if x_api_key != API_KEY:
        raise HTTPException(
            status_code=401,
            detail="Invalid API key"
        )


def load_invoices():
    with open(DATA_FILE, "r", encoding="utf-8") as file:
        return json.load(file)


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.get("/invoices")
def get_invoices(x_api_key: str | None = Header(default=None)):
    verify_api_key(x_api_key)

    invoices = load_invoices()

    return {
        "total": len(invoices),
        "invoices": invoices
    }