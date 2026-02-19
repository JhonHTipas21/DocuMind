# 🧠 DocuMind — Intelligent Document Management System

<p align="center">
  <strong>AI-powered document analysis, entity extraction, and semantic search</strong>
</p>

---

## ✨ Features

| Feature | Description |
|---|---|
| **📄 PDF Upload & OCR** | Upload PDF documents for automatic text extraction via PyMuPDF |
| **🤖 AI Entity Extraction** | LangChain + GPT-4o extracts: Empresa, Fecha, Monto, Tipo, Moneda |
| **🔍 Semantic Search** | Natural language queries powered by FAISS + Sentence Transformers |
| **💬 Chat with Documents** | RAG-powered Q&A grounded in your document content |
| **✏️ Human-in-the-Loop** | Manually correct AI extractions through an intuitive edit panel |
| **🔐 JWT Authentication** | Secure login with role-based access control |
| **📊 Dashboard** | Real-time document status tracking with stats overview |
| **🐳 Dockerized** | One-command deployment with Docker Compose |

---

## 🏗️ Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Angular    │────▶│   Django    │────▶│ PostgreSQL  │
│  Frontend    │     │  REST API   │     │  Database   │
│ (Nginx :80)  │     │  (:8000)    │     │  (:5432)    │
└─────────────┘     └──────┬──────┘     └─────────────┘
                           │
                    ┌──────▼──────┐     ┌─────────────┐
                    │   Celery    │────▶│    Redis     │
                    │   Worker    │     │   (:6379)    │
                    └──────┬──────┘     └─────────────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
        ┌──────────┐ ┌──────────┐ ┌──────────┐
        │ PyMuPDF  │ │LangChain │ │  FAISS   │
        │  (Text)  │ │  (NER)   │ │(Vectors) │
        └──────────┘ └──────────┘ └──────────┘
```

---

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- OpenAI API Key (or HuggingFace token)

### 1. Clone & Configure

```bash
git clone https://github.com/JhonHTipas21/DocuMind.git
cd DocuMind
cp .env.example .env
```

Edit `.env` and set your API keys:
```env
OPENAI_API_KEY=sk-your-key-here
DJANGO_SECRET_KEY=your-production-secret-key
```

### 2. Launch

```bash
docker-compose up --build
```

### 3. Create Admin User

```bash
docker exec -it documind-backend python manage.py createsuperuser
```

### 4. Access

| Service | URL |
|---|---|
| **Frontend** | [http://localhost](http://localhost) |
| **Backend API** | [http://localhost:8000/api/](http://localhost:8000/api/) |
| **Django Admin** | [http://localhost:8000/admin/](http://localhost:8000/admin/) |

---

## 🔑 Environment Variables

| Variable | Description | Default |
|---|---|---|
| `DJANGO_SECRET_KEY` | Django secret key | `dev-insecure-key...` |
| `DEBUG` | Debug mode | `True` |
| `DB_NAME` | PostgreSQL database name | `documind` |
| `DB_USER` | PostgreSQL username | `documind_user` |
| `DB_PASSWORD` | PostgreSQL password | `documind_pass` |
| `REDIS_URL` | Redis connection URL | `redis://redis:6379/0` |
| `AI_PROVIDER` | AI provider (`openai` or `huggingface`) | `openai` |
| `OPENAI_API_KEY` | OpenAI API key | — |
| `HUGGINGFACE_API_TOKEN` | HuggingFace API token | — |
| `EMBEDDING_MODEL` | Sentence transformer model | `all-MiniLM-L6-v2` |

---

## 📁 Project Structure

```
DocuMind/
├── backend/                    # Django + DRF
│   ├── documind/               # Project settings & Celery
│   │   ├── settings.py
│   │   ├── celery.py
│   │   └── urls.py
│   └── documents/              # Core app
│       ├── models.py           # Document model
│       ├── views.py            # API views
│       ├── serializers.py      # DRF serializers
│       ├── tasks.py            # Celery pipeline
│       └── services/
│           ├── pdf_extractor.py
│           ├── entity_extractor.py
│           └── vector_store.py
├── frontend/                   # Angular 17+
│   └── src/app/
│       ├── core/               # Auth, interceptors, guards
│       ├── store/              # NgRx state management
│       ├── features/           # Dashboard, Viewer, Search
│       └── shared/             # Services, components
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## 🧪 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/token/` | Obtain JWT tokens |
| `POST` | `/api/auth/token/refresh/` | Refresh access token |
| `POST` | `/api/auth/register/` | User registration |
| `GET` | `/api/documents/` | List documents |
| `POST` | `/api/documents/` | Upload PDF (triggers AI pipeline) |
| `GET` | `/api/documents/{id}/` | Document detail |
| `PATCH` | `/api/documents/{id}/update-ai-result/` | Correct AI extraction |
| `POST` | `/api/documents/{id}/reprocess/` | Re-trigger AI pipeline |
| `POST` | `/api/search/` | Semantic search |
| `POST` | `/api/chat/` | Chat with documents (RAG) |

---

## 🛠️ Tech Stack

**Backend:** Python 3.12 · Django 5.1 · DRF · Celery · PostgreSQL · Redis

**AI/NLP:** LangChain · GPT-4o · Sentence Transformers · FAISS · Pydantic

**Frontend:** Angular 17 · TypeScript · Tailwind CSS · NgRx

**DevOps:** Docker · Docker Compose · Nginx · Gunicorn

---

## 📄 License

This project is licensed under the MIT License.
