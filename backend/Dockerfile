# Backend Dockerfile
# Uses Python slim base image for a small footprint
FROM python:3.12-slim

# Set working directory inside container
WORKDIR /app

# Install system dependencies needed for pandas/numpy
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Copy and install Python dependencies first (leverages Docker layer caching)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application source code
COPY app/ ./app/
COPY scripts/ ./scripts/

# Create directory for the SQLite database file
RUN mkdir -p /data

# Expose port 8000 for FastAPI
EXPOSE 8000

# Entrypoint: run the ingest script first, then start the API server
CMD ["sh", "-c", "python scripts/ingest.py && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"]
