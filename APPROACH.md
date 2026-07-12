# Approach

## Problem Breakdown

The task of building the **Mini Exception Inbox** was decomposed into five sequential phases to ensure stability, clarity, and visual excellence at each layer:

1. **Detailed Data Inspection & Schema Mapping (Phase 1):** Analyzed the schemas of both CSVs (`actual_production.csv` and `production_plan.csv`) using a Python script. Identified mismatched headers, dirty data (negative values, null plan entries, string case discrepancies, leading/trailing whitespace), duplicate keys, and mismatched dates.
2. **Ingestion & ETL Pipeline (Phase 2):** Created SQLite database tables separating raw and clean data schemas using SQLAlchemy. Implemented `backend/scripts/ingest.py` to parse, clean, handle anomalies (e.g., duplicate rows and negative/null plan units), and calculate/materialize plan deficit exceptions.
3. **REST API Construction (Phase 3):** Developed the FastAPI endpoints (`GET /exceptions`, `GET /exceptions/{id}`, `PATCH /exceptions/{id}`) with proper Pydantic schemas, sorting logic (newest date first, then worst deficit percentage first), trend calculation, and status persistence.
4. **Interactive Dashboard UI (Phase 4):** Created the React-Vite-TS frontend. Built a timeline view grouped by date, custom status/severity indicators, responsive filters, a details drawer, and a Recharts trend line chart showing the 7-day plan-vs-actual comparison.
5. **Dark Industrial Re-theming & Features (Phase 5):** Redesigned the entire platform (OpsPulse) to follow a premium dark industrial aesthetic (#0F172A slate colors) matching Microsoft Fabric, Linear, and SAP Fiori. Added instant global timeline filtering via a header search bar and an active operations notification alerts center.

---

## Process Flow Diagram

```mermaid
graph TD
    %% Source files
    A[actual_production.csv] -->|Raw Copy| B[(raw_actual_production)]
    C[production_plan.csv] -->|Raw Copy| D[(raw_production_plan)]
    
    %% Ingestion / Cleaning
    B -->|Ingest / Clean / Map| E[(actual_production)]
    D -->|Ingest / Clean / Deduplicate / Impute| F[(production_plan)]
    
    %% Exception Calculation & Materialization
    E & F -->|ETL Engine: actual < 0.9 * plan| G[(exceptions)]
    
    %% Serving & API
    G -->|FastAPI Endpoints| H[REST API: GET /exceptions, PATCH /exceptions/{id}]
    
    %% Rendering
    H -->|React Query & Recharts| I[OpsPulse Enterprise Dashboard]
```

---

## Data Decisions

During data inspection, several key quirks were identified and resolved:
* **Dirty Dates:** Plan date inputs had non-standard formatting (e.g., `2017/01/01` or `2017_01_01`). A regex-based standardizer converted all delimiters to `-` and validated standard `YYYY-MM-DD` ISO formats.
* **Whitespace & Case Discrepancies:** SKUs (like `" fg-009"` or `"FG-001 "`) and plants contained leading/trailing spaces and varying casings. The ETL pipeline converted all SKUs/plants to uppercase and stripped all surrounding whitespace.
* **Duplicate Plan Keys:** The `production_plan.csv` contained duplicate primary keys (`date`, `plant`, `sku`). For example, on `2017-02-05`, `PLANT-1` for `FG-004` had two conflicting planned unit values (`21.0` vs `-16.0`). The script deduplicated these by prioritizing the positive unit entry (value `21.0`).
* **Null & Negative Planned Units:** Plan values contained nulls (e.g., indices 202 and 699) and negative values (e.g., `-9.0` plan units). These were cleaned by taking absolute values for negative entries and using median-imputation for null/missing values, grouped by SKU.
* **Unmatched Actuals:** There were 10 production entries in `actuals` with no corresponding plan in `plan`. To allow reporting on actual output, these were loaded into the database, but since they have no plan targets, they are excluded from triggering plan-deficit exceptions.

---

## Schema & Why

Five SQLite tables were built using SQLAlchemy declarative schemas:
1. `raw_production_plan`: Stores exact replica rows of incoming planned production for auditing.
2. `raw_actual_production`: Stores exact replica rows of incoming actual production for auditing.
3. `production_plan`: Holds cleaned, deduplicated, and imputed planning targets (Primary Key: `(plan_date, plant_id, product_code)`).
4. `actual_production`: Holds cleaned actual production quantities (Primary Key: `(production_date, plant_id, product_code)`).
5. `exceptions`: Materializes calculated deficit exceptions containing planned units, actual units, computed deficit percentage, status (`open`, `acknowledged`, `resolved`), and severity (`high` if actual is <70% of plan, `medium` otherwise). Keeping this table materialized avoids expensive on-the-fly recalculations on the endpoint.

---

## API Design Notes

* **Sorting Strategy:** List endpoint (`GET /exceptions`) sorts by date descending. Inside the same day, exceptions are sorted by worst deficit percentage descending (`deficit_percentage DESC`) so critical gaps bubble to the top of each timeline group.
* **Details Trend Endpoint:** `GET /exceptions/{id}` retrieves a detailed view of the target exception alongside a 7-day trend array. The trend is computed by querying the 7 days leading up to the exception date for the target SKU and plant, allowing the chart to render historic plan-vs-actual data contextually.

---

## Tradeoffs & Shortcuts

* **Database Engine:** Chose SQLite as the database engine instead of PostgreSQL. Given the local test environment, SQLite requires zero setup/credentials, lives in a single file, and easily handles the ~1,000 dataset rows with excellent performance.
* **No Authentication:** Omitted a user authentication layer. Users can directly view, filter, acknowledge, and resolve alerts. This was the correct call to keep the application lightweight and simple to review.

---

## Next Steps

If given more time, the system would benefit from:
1. **Dynamic ETL Triggering:** Adding a file-watch listener or a `POST /upload` endpoint so uploading a new plan or actual production CSV automatically triggers the ingestion and recalculates the exceptions table.
2. **Audit Logging:** Creating a history or audit log table that tracks which operator changed an exception status, at what time, and any accompanying resolution notes.
3. **Advanced Trend Forecasting:** Integrating simple moving averages or exponential smoothing on the trend charts to visually forecast expected deficits.
