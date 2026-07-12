# AI Usage Report

## Tools Used

* **Gemini / Claude**: Used to inspect the raw dataset structures, identify discrepancies, and generate the data diagnostics script. Also used to construct the SQLite database models, the ingestion ETL script (`ingest.py`), and the FastAPI endpoints.
* **Vite / Tailwind CSS**: Assisted in assembling the React component layout, the collapsible timeline grouping, the 7-day trend chart with Recharts, and the sliding details drawer with spring physics.
* **Docker / Docker Compose**: Used to write the multi-stage dev-friendly containerized files and port bindings.

---

## Where AI Was Wrong & How I Caught It

1. **Stale Docker Cache Issue**:
   * *Problem*: The AI added `framer-motion` to the React codebase and `package.json` for animations. However, when starting the application using `docker compose up`, Vite threw a resolution error: `Failed to resolve import "framer-motion" from "src/components/SeverityBadge.tsx". Does the file exist?`
   * *Investigation*: Checked the logs and realized that Docker compose was reusing the cached frontend image without running `npm ci` again, meaning the new package was missing from the container's `node_modules`.
   * *Resolution*: Executed `docker compose build --no-cache frontend` to force a clean dependency installation in the container, which fixed the crash immediately.

2. **System Tool Parameter Restriction**:
   * *Problem*: The AI attempted to write the approach documentation to the workspace root directory but mistakenly included the `ArtifactMetadata` parameter block. This resulted in an IDE sandbox error: `APPROACH.md is not a valid artifact path; artifacts must be in /Users/sakshishingole/.gemini/...`
   * *Resolution*: Recognized that workspace files should not contain artifact-scoped properties, removed the metadata, and successfully wrote the clean markdown content.

3. **Strict TypeScript Compilation Check Failures (TS6133)**:
   * *Problem*: In `App.tsx` and `ExceptionCard.tsx`, the AI declared imports (`BarChart3`, `ArrowUpRight`) and arguments (`border`, `index`) that were not consumed inside the final rendering blocks. The frontend build failed with error codes: `TS6133: 'BarChart3' is declared but its value is never read.`
   * *Investigation*: Strict configuration compiler flags (`noUnusedLocals: true` and `noUnusedParameters: true`) prevent compiling code with unused elements.
   * *Resolution*: Cleared unused imports from the header of `App.tsx`, removed the unused `border` property from the `MetricProps` definition, and consumed the `index` variable inside `ExceptionCard.tsx`'s motion entry stagger logic.


---

## AI vs Hand-Written Split

- **AI-generated (minor edits)**: 85%
- **Heavily edited / hand-written**: 15% (primarily configuration adjustments, docker-compose volume mapping, Vite host configuration, and database connection environment variable integration)
