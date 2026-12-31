# AI Invoice Follow-up Agent

An AI-powered invoice follow-up agent built with Python and FastAPI. It retrieves invoices from an ERP API, identifies overdue payments, generates personalized payment reminder drafts using Google Gemini, and requires human approval before sending reminders.

## Features

- **ERP Integration:** Retrieves invoice data through a REST API.
- **Overdue Detection:** Identifies unpaid invoices past their due date.
- **AI Reminder Generation:** Uses Google Gemini to generate professional payment reminder drafts, with a fallback template.
- **Human-in-the-Loop Approval:** Requires approval before a reminder is sent.
- **Email Simulation:** Simulates sending approved reminders without contacting real customers.
- **Audit Logging:** Records draft generation, approval, rejection, and sending events using SQLite.
- **REST API:** Exposes endpoints through FastAPI and Swagger UI.
- **Docker Support:** Runs the agent and Mock ERP as separate containers.

## Technology Stack

| Component | Technology |
|---|---|
| Language | Python 3.12 |
| Backend | FastAPI |
| API Server | Uvicorn |
| ERP | Mock ERP REST API |
| AI Model | Google Gemini |
| HTTP Client | Requests |
| Database | SQLite |
| Testing | Pytest |
| Containerization | Docker and Docker Compose |

## Architecture

```text
                 ┌─────────────────┐
                 │     Mock ERP    │
                 │   REST API      │
                 └────────┬────────┘
                          │
                          ▼
                 ┌─────────────────┐
                 │  ERP API Client │
                 └────────┬────────┘
                          │
                          ▼
                 ┌─────────────────┐
                 │ Overdue Invoice │
                 │    Detection    │
                 └────────┬────────┘
                          │
                          ▼
                 ┌─────────────────┐
                 │  Gemini AI /    │
                 │ Fallback Draft  │
                 └────────┬────────┘
                          │
                          ▼
                 ┌─────────────────┐
                 │ Human Approval  │
                 └────────┬────────┘
                          │
                          ▼
                 ┌─────────────────┐
                 │ Email Simulation│
                 └────────┬────────┘
                          │
                          ▼
                 ┌─────────────────┐
                 │  SQLite Audit   │
                 │      Log        │
                 └─────────────────┘
```

## Project Structure

```text
AI-Invoice-FollowUp-Agent/
│
├── app/
│   ├── main.py
│   ├── erp_client.py
│   ├── overdue.py
│   ├── reminder.py
│   ├── approval.py
│   ├── email_service.py
│   └── audit.py
│
├── mock_erp/
│   ├── server.py
│   └── invoices.json
│
├── tests/
│   ├── test_overdue.py
│   ├── test_reminder.py
│   └── test_approval.py
│
├── data/
├── .env
├── .gitignore
├── .dockerignore
├── Dockerfile
├── docker-compose.yml
├── requirements.txt
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.12+
- Docker Desktop (for containerized execution)
- Google Gemini API key (optional; fallback reminder generation is available)

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd AI-Invoice-FollowUp-Agent
```

### 2. Create a virtual environment

```bash
python -m venv venv
```

Activate on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file in the project root:

```env
ERP_API_URL=http://localhost:8001
ERP_API_KEY=demo-secret-key

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash

DATABASE_PATH=data/invoice_agent.db
```

Never commit API keys or other secrets to GitHub.

### 5. Run Mock ERP

Open the first terminal:

```bash
uvicorn mock_erp.server:app --reload --port 8001
```

### 6. Run the AI Agent

Open a second terminal:

```bash
uvicorn app.main:app --reload --port 8000
```

### 7. Open Swagger UI

Agent API:

http://localhost:8000/docs

Mock ERP API:

http://localhost:8001/docs

## Docker Deployment

Make sure Docker Desktop is running.

Build and start both services:

```bash
docker compose up --build
```

Check container status:

```bash
docker compose ps
```

Stop containers:

```bash
docker compose down
```

The Docker Compose configuration runs the Mock ERP and AI Agent separately. SQLite audit data is stored in a persistent Docker volume.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Check application health |
| POST | `/run` | Retrieve invoices and generate reminder drafts |
| GET | `/drafts` | List generated reminder drafts |
| POST | `/drafts/{draft_id}/approve` | Approve and simulate sending a reminder |
| POST | `/drafts/{draft_id}/reject` | Reject a pending reminder |
| GET | `/audit` | Retrieve audit log entries |

## Example Workflow

1. The agent retrieves invoices from Mock ERP.
2. It checks payment status, outstanding balance, and due date.
3. It identifies overdue invoices.
4. Gemini generates a professional reminder draft, or a fallback template is used.
5. The draft is stored with a pending approval status.
6. A human approves or rejects the reminder.
7. On approval, the email service simulates sending.
8. The agent records the relevant actions in the SQLite audit log.

### Sample Invoice

| Field | Value |
|---|---|
| Invoice ID | INV-001 |
| Customer | ABC Technologies |
| Outstanding Amount | INR 25,000 |
| Due Date | December 10, 2026 |
| Payment Status | Unpaid |

## Running Tests

Run the test suite:

```bash
pytest -v
```

## Current Limitations

- The current ERP implementation uses a Mock ERP REST API; a live Odoo integration has not yet been verified.
- Email delivery is simulated. No real customer emails are sent.
- Reminder drafts are held in memory and are cleared when the agent restarts.
- Audit records are persisted using SQLite.
- The application is a prototype and requires further production hardening.

## Future Improvements

- Integrate with a live Odoo ERP instance.
- Implement real email delivery with SMTP or an email provider.
- Persist approval drafts in a database.
- Add reminder cooldowns and idempotency to prevent duplicate reminders.
- Add authentication and role-based access control.
- Improve monitoring, retries, and structured error handling.

## Author

Developed as an AI Agent engineering project to demonstrate REST API integration, LLM-powered automation, human approval workflows, audit logging, and Docker deployment.
