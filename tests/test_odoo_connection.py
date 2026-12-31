import os
import requests
from dotenv import load_dotenv

load_dotenv()

ODOO_URL = os.getenv("ODOO_URL")

print("Testing Odoo database connection...")

try:
    response = requests.get(
        f"{ODOO_URL}/web/login",
        timeout=15
    )

    print("HTTP Status:", response.status_code)

    if response.status_code == 200:
        print("Odoo database is reachable!")

    else:
        print("Check the database URL.")

except requests.RequestException as error:
    print("Connection failed:", error)