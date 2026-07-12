import os
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker, declarative_base

# Define database URL — supports DATABASE_URL env var override for Docker
# Locally defaults to backend/data.db; in Docker points to /data/data.db volume mount
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_default_db_path = os.path.join(BASE_DIR, 'data.db')
DATABASE_URL = os.environ.get("DATABASE_URL", f"sqlite:///{_default_db_path}")

# Create Engine
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}  # Needed for SQLite in multi-threaded contexts like FastAPI
)

# Enforce foreign key constraints in SQLite
@event.listens_for(engine, "connect")
def set_sqlite_pragma(dbapi_connection, connection_record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()

# Create SessionLocal class for database transactions
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Declarative base class for models
Base = declarative_base()

# Dependency to get db session (for FastAPI endpoints later)
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
