import os
import requests


class ERPClient:

    def __init__(self):
        self.base_url = os.getenv(
            "ERP_API_URL",
            "http://localhost:8001"
        )

        self.api_key = os.getenv(
            "ERP_API_KEY",
            "demo-secret-key"
        )

    def get_invoices(self):

        response = requests.get(
            f"{self.base_url}/invoices",
            headers={"X-API-Key": self.api_key},
            timeout=10
        )

        response.raise_for_status()

        return response.json()["invoices"]