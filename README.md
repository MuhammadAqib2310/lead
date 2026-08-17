# 🚀 LeadGen SaaS — AI-Powered Lead Generation Platform

A full-stack, production-ready B2B lead generation SaaS built with **FastAPI + Next.js 15**.

---

## 🧰 Tech Stack

| Layer       | Technology                        |
|-------------|-----------------------------------|
| Backend     | Python 3.12, FastAPI              |
| Database    | PostgreSQL 16 + SQLAlchemy ORM    |
| Auth        | JWT (access + refresh tokens)     |
| Passwords   | bcrypt                            |
| Cache/Queue | Redis + Celery                    |
| AI          | OpenAI GPT-4o-mini                |
| Payments    | Stripe                            |
| Frontend    | Next.js 15, React, Tailwind CSS   |
| Charts      | Recharts                          |
| Deployment  | Docker + Docker Compose + Nginx   |

---

## 📁 Project Structure

```
lead-gen-saas/
├── backend/
│   ├── app/
│   │   ├── api/v1/endpoints/   # All route handlers
│   │   ├── core/               # Config, DB, Security, Deps
│   │   ├── models/             # SQLAlchemy models
│   │   ├── schemas/            # Pydantic schemas
│   │   └── services/           # AI, Email, Export, Stripe
│   ├── Dockerfile
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── app/                # Next.js App Router pages
│   │   ├── components/         # Reusable UI components
│   │   └── lib/                # API client, Zustand store, utils
│   ├── Dockerfile
│   └── package.json
├── database/
│   └── seed.py                 # Database seeder
├── docker/
│   └── nginx/nginx.conf
├── tests/
│   ├── test_auth.py
│   └── test_leads.py
├── docker-compose.yml
└── README.md
```

---

## ⚡ Quick Start (Docker)

### 1. Clone & Configure

```bash
git clone <repo-url>
cd lead-gen-saas
cp backend/.env.example backend/.env
# Edit backend/.env with your credentials
```

### 2. Start All Services

```bash
docker-compose up --build -d
```

### 3. Seed Database

```bash
docker-compose exec backend python database/seed.py
```

### 4. Access the App

| Service        | URL                              |
|----------------|----------------------------------|
| Frontend       | http://localhost:3000            |
| API Docs       | http://localhost:8000/api/v1/docs|
| Admin Login    | admin@leadgen.com / Admin@123456 |

---

## 🔧 Local Development (No Docker)

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
pip install -r requirements.txt
cp .env.example .env           # Configure DB, Redis, etc.
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
# Create .env.local:
# NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
npm run dev
```

---

## 🌟 Features

### Authentication
- Register / Login / Logout
- JWT Access + Refresh Tokens
- Email Verification
- Forgot Password / Reset Password
- Change Password
- User Profile

### Dashboard
- Live stats: total leads, today's searches, saved leads, exports
- Charts: monthly activity, industry breakdown, country distribution
- Recent searches, top keywords

### Lead Search
- Filter by: keyword, industry, country, state, city, ZIP, company size, revenue, employees
- Pagination + sorting
- Save to lists, favorite, export inline

### Company Details
- Full company profile: website, email, phone, social links
- Address & location info
- Decision makers (CEO, CTO, CMO, etc.)
- AI tools panel (cold email, score, summary)

### AI Features (OpenAI)
- Cold Email Generator (subject + body + personalized first line)
- Follow-Up Email Generator
- Company Summary & Key Insights
- AI Lead Score (0-100)
- Buying Intent Score (0-100)

### Export
- CSV, Excel (.xlsx), JSON, PDF
- Filter before export
- Export history log

### Saved Lists
- Create / rename / delete lists
- Add & remove leads
- Import from CSV
- Export list

### Billing (Stripe)
- Plans: Free / Starter ($49) / Pro ($149) / Enterprise ($499)
- Stripe Checkout integration
- Webhook handler (invoice.paid, subscription.deleted)
- Usage meters (searches, exports, AI credits)
- Payment history

### Admin Panel
- User management (activate/deactivate)
- Revenue & payment stats
- API usage analytics
- System logs

---

## 🔐 Environment Variables

See `backend/.env.example` for all variables. Key ones:

```env
SECRET_KEY=your-secret-key
DATABASE_URL=postgresql://postgres:password@db:5432/leadgen
OPENAI_API_KEY=sk-...
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

---

## 🧪 Running Tests

```bash
cd backend
pip install pytest httpx
pytest ../tests/ -v
```

---

## 🚢 Production Deployment

### 1. Set secure values in `.env`
- Change `SECRET_KEY` to a 64-char random string
- Set real Stripe keys
- Set real SMTP credentials
- Set `FRONTEND_URL` to your domain

### 2. Enable SSL in Nginx
Add SSL certificate paths to `docker/nginx/nginx.conf`

### 3. Deploy
```bash
docker-compose -f docker-compose.yml up -d --build
docker-compose exec backend python database/seed.py
```

### 4. Set up Stripe Webhook
Point `https://yourdomain.com/api/v1/webhooks/stripe` in Stripe dashboard.

---

## 📡 API Reference

Full interactive docs at: `http://localhost:8000/api/v1/docs`

Key endpoints:

| Method | Endpoint                          | Description           |
|--------|-----------------------------------|-----------------------|
| POST   | /auth/register                    | Create account        |
| POST   | /auth/login                       | Login                 |
| GET    | /leads/search                     | Search leads          |
| GET    | /companies/{id}                   | Company details       |
| POST   | /ai/cold-email                    | Generate cold email   |
| POST   | /ai/score                         | AI lead scoring       |
| GET    | /export?format=csv                | Export leads          |
| GET    | /dashboard                        | Dashboard stats       |
| GET    | /billing/plans                    | Subscription plans    |
| POST   | /billing/checkout                 | Create Stripe session |

---

## 📜 License

MIT License — free to use and modify.
