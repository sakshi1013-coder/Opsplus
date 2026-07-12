# OpsPulse — Manufacturing Exception Center

OpsPulse is an enterprise-grade manufacturing dashboard that monitors plan-vs-actual production discrepancies, surfaces plan deficits as actionable exceptions, and provides operations managers with a timeline-based inbox to acknowledge or resolve production disruptions.

---

## System Overview

The system consists of a data ingestion ETL pipeline, a SQLite database storing raw and cleaned production data, a FastAPI REST service, and a responsive React frontend. 

1. **Ingestion & ETL**: Cleans, standardizes, deduplicates, and imputes plan-vs-actual production records from CSVs.
2. **Materialized Exceptions**: Computes deficit exceptions (production actuals falling below 90% of plan) and stores them in the database with severity ratings.
3. **Operations Inbox**: Organizes exceptions by date inside a modern timeline view. Users can filter by status, product, or severity, and resolve/acknowledge alerts in real-time.

---

## Architecture Diagram

```
┌─────────────────────────┐
│       CSV Data Files    │
│  actual_production.csv  │
│  production_plan.csv    │
└─────────────────────────┘
             │
             ▼ (Ingest / Clean)
┌─────────────────────────┐
│     SQLite Database     │
│   ┌─────────────────┐   │
│   │   Raw Tables    │   │
│   ├─────────────────┤   │
│   │  Clean Tables   │   │
│   ├─────────────────┤   │
│   │   Exceptions    │   │
│   └─────────────────┘   │
└─────────────────────────┘
             │
             ▼ (FastAPI Query)
┌─────────────────────────┐
│       REST API          │
│   GET /exceptions       │
│   PATCH /exceptions/{id}│
└─────────────────────────┘
             │
             ▼ (React Query / Recharts)
┌─────────────────────────┐
│     Vite Frontend       │
│   (OpsPulse Inbox)      │
└─────────────────────────┘
```

---

## Tech Stack

| Layer | Technology | Reason |
|---|---|---|
| **Database** | SQLite + SQLAlchemy | Lightweight, zero-configuration local database, ideal for single-node installations. |
| **Backend** | FastAPI + Uvicorn | Python-based, fast execution, built-in validation via Pydantic, and automatic Swagger docs. |
| **Frontend** | React + Vite + TS | High performance, fast hot module replacement, and modern type-safe developer experience. |
| **Styling & Charts** | Tailwind CSS + Recharts | Utility-first responsive styles and responsive interactive chart lines. |
| **Animations** | Framer Motion | Smooth, spring-physics side drawer slides and collapsible timeline headers. |
| **DevOps** | Docker + Docker Compose | One-command reproducibility with hot-reload volume mounts for live development. |

---

## Database Schema

```
raw_actual_production          raw_production_plan
        │                              │
        ▼                              ▼
actual_production  ◀────────▶  production_plan
        │                              │
        └──────────────┬───────────────┘
                       ▼
                  exceptions
 (id, product_code, plant_id, planned_units,
  actual_units, deficit_percentage, severity, status)
```

### Table Details:
* **`raw_production_plan` / `raw_actual_production`**: Keep an exact, untouched copy of raw CSV inputs for data auditing.
* **`production_plan` / `actual_production`**: Store cleaned, typed, and normalized data. Mismatched column names are aligned, dates standardized, and plan anomalies (negative/null quantities) corrected.
* **`exceptions`**: Materializes deficit records. Materialization prevents recalculating production gaps during API calls.

---

## API Endpoints

The FastAPI backend exposes the following RESTful endpoints:

| Method | Endpoint | Description | Response Type |
|---|---|---|---|
| **GET** | `/exceptions` | Query deficit exceptions. Filter by `product_code`, `severity`, or `status`. Sorted by date desc, then deficit desc. | `List[ExceptionResponse]` |
| **GET** | `/exceptions/{id}` | Retrieve details of a single exception, including a computed 7-day trend of planned vs actual units leading to the exception. | `ExceptionDetailResponse` |
| **PATCH** | `/exceptions/{id}` | Update status of an exception (`acknowledged` or `resolved`). Persists to SQLite. | `ExceptionResponse` |

### Sample Response (`GET /exceptions/{id}`):
```json
{
  "id": 1,
  "exception_date": "2017-01-22",
  "plant_id": "PLANT-1",
  "product_code": "FG-001",
  "planned_units": 100,
  "actual_units": 65,
  "deficit_percentage": 0.35,
  "severity": "high",
  "status": "open",
  "trend": [
    { "date": "2017-01-16", "planned_units": 100, "actual_units": 98 },
    ...
    { "date": "2017-01-22", "planned_units": 100, "actual_units": 65 }
  ]
}
```

---

## Project Structure

```
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── database.py      # SQLAlchemy engine, session, & DB session dependencies
│   │   ├── main.py          # FastAPI application & REST endpoint routes
│   │   └── models.py        # SQLAlchemy table schemas for raw, clean & exception data
│   ├── scripts/
│   │   └── ingest.py        # ETL script (cleans CSVs, resolves duplicates, inserts exceptions)
│   ├── Dockerfile           # Python backend container configuration
│   └── requirements.txt     # Python libraries (FastAPI, SQLAlchemy, Pandas)
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── exceptions.ts # Axios/Fetch helper hooks and React Query mutations
│   │   ├── components/
│   │   │   ├── DetailDrawer.tsx   # Slider panel showing trend chart & metadata
│   │   │   ├── ExceptionCard.tsx  # Production metric overview tile
│   │   │   ├── Filters.tsx        # Product/status/severity selects
│   │   │   ├── SeverityBadge.tsx  # Badge tags for severity/status
│   │   │   └── Timeline.tsx       # Collapsible groupings by date
│   │   ├── App.tsx          # Main layout, metric cards, and root view
│   │   └── index.css        # Enterprise design tokens and global styles
│   ├── index.html           # Page structure, page title, and web fonts
│   ├── vite.config.ts       # Vite config (bindings for docker port-forwarding)
│   └── Dockerfile           # Node frontend container configuration
├── data/                    # Folder containing actual_production & production_plan CSVs
├── docs/
│   └── index.html           # Interactive project presentation showcase
├── docker-compose.yml       # Application composition (backend + frontend services)
├── OpsPulse_Showcase.html   # Standalone interactive project presentation showcase (root copy)
└── README.md                # System documentation & setup guide
```

---

## Key Decisions

1. **Materialized Exceptions**: We compute and save exceptions directly in the database during ingestion rather than computing them on the fly. This guarantees fast pagination and filtering on the `GET /exceptions` endpoint.
2. **Median Imputation**: Null entries in the plan data (e.g. missing product targets) are filled using the median plan units for that specific product code, preventing data loss or incorrect zero-deficit calculations.
3. **Duplicate Collision Handling**: When duplicate keys are present in plan targets (e.g. conflicting planned values), the ETL engine keeps the entry with positive planned units, discarding physical anomalies like negative targets.
4. **Volume Mounts in Docker**: Dev containers mount the source code (`backend/app`, `frontend/src`) dynamically. Editing code on your host machine updates the containerized dev-servers and triggers instant hot-reloading.

---

## Running the Project

### Choice 1: Docker (Recommended)

Docker Compose is the recommended way to run the application because it starts all required services with one command.

1. **Build and start services**:
   ```bash
   docker compose up --build
   ```
2. **Access Points**:
   * **Interactive Presentation Showcase**: Open `docs/index.html` or `OpsPulse_Showcase.html` in your browser.
   * **Dashboard Frontend**: [http://localhost:5173](http://localhost:5173)
   * **Interactive API Documentation (Swagger)**: [http://localhost:8000/docs](http://localhost:8000/docs)
   * **Backend Exceptions JSON**: [http://localhost:8000/exceptions](http://localhost:8000/exceptions)
3. **Stopping Containers**:
   ```bash
   docker compose down
   ```

### Choice 2: Local Development (Manual Setup)

Developers can also run the project locally without Docker:

#### 1. Backend Setup:
```bash
# Navigate to backend directory
cd backend

# Create and activate python virtual environment
python3 -m venv venv
source venv/bin/activate

# Install python dependencies
pip install -r requirements.txt

# Run the Ingestion/ETL pipeline to seed the SQLite database
python scripts/ingest.py

# Launch the FastAPI Uvicorn server
uvicorn app.main:app --reload
```
*Backend starts on [http://localhost:8000](http://localhost:8000). Interactive Swagger docs are at [http://localhost:8000/docs](http://localhost:8000/docs).*

#### 2. Frontend Setup:
```bash
# Navigate to frontend directory
cd frontend

# Install packages
npm install

# Run the Vite development server
npm run dev
```
*Frontend starts on [http://localhost:5173](http://localhost:5173).*

---

## Future Scope

1. **Real-time Event Streaming**: Integrate Apache Kafka or RabbitMQ feeds so that production lines stream yield counts in real-time, instantly refreshing the planner's exception dashboard.
2. **Operator Collaboration**: Add a notes and timeline thread to exception items so planners can converse and document resolution steps natively within the drawer.
3. **Capacity Allocation Forecast**: Utilize simple regression or ARIMA models in the Python backend to forecast yield shortfalls for upcoming plans based on historical plant downtime logs.

