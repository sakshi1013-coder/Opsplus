from datetime import timedelta
from typing import List, Optional
from fastapi import FastAPI, Depends, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from .database import get_db
from .models import ExceptionRecord, ProductionPlan, ActualProduction
from .schemas import (
    ExceptionResponse,
    ExceptionDetailResponse,
    ExceptionUpdate,
    TrendPoint
)

app = FastAPI(
    title="Mini Exception Inbox API",
    description="Backend API to serve plan-vs-actual deficit exceptions and trends for operational planners.",
    version="1.0.0"
)

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins in development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/exceptions", response_model=List[ExceptionResponse])
def list_exceptions(
    product_code: Optional[str] = Query(None, description="Filter by product code (e.g., FG-001)"),
    severity: Optional[str] = Query(None, description="Filter by severity ('medium' or 'high')"),
    status: Optional[str] = Query(None, description="Filter by status ('open', 'acknowledged', 'resolved')"),
    db: Session = Depends(get_db)
):
    """
    Get all exceptions, filterable by product, severity, and status.
    Ordered by date descending (newest first).
    Within the same day, ordered by worst deficit percentage first.
    """
    query = db.query(ExceptionRecord)

    # Apply filters if provided
    if product_code:
        query = query.filter(ExceptionRecord.product_code == product_code.strip().upper())
    if severity:
        query = query.filter(ExceptionRecord.severity == severity.strip().lower())
    if status:
        query = query.filter(ExceptionRecord.status == status.strip().lower())

    # Sort: newest date first, worst deficit percentage descending first within date
    query = query.order_by(
        ExceptionRecord.exception_date.desc(),
        ExceptionRecord.deficit_percentage.desc()
    )

    return query.all()


@app.get("/exceptions/{id}", response_model=ExceptionDetailResponse)
def get_exception_details(id: int, db: Session = Depends(get_db)):
    """
    Retrieve details of a single exception, including a 7-day trend of planned vs actual units
    ending on the day of the exception.
    """
    # 1. Fetch Exception Record
    exception = db.query(ExceptionRecord).filter(ExceptionRecord.id == id).first()
    if not exception:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Exception with ID {id} not found"
        )

    # 2. Compute date range: [exception_date - 6 days, exception_date]
    end_date = exception.exception_date
    start_date = end_date - timedelta(days=6)

    # 3. Retrieve actual production in the range
    actuals = db.query(ActualProduction).filter(
        ActualProduction.plant_id == exception.plant_id,
        ActualProduction.product_code == exception.product_code,
        ActualProduction.date.between(start_date, end_date)
    ).all()

    # 4. Retrieve production plans in the range
    plans = db.query(ProductionPlan).filter(
        ProductionPlan.plant_id == exception.plant_id,
        ProductionPlan.product_code == exception.product_code,
        ProductionPlan.date.between(start_date, end_date)
    ).all()

    # Index actuals and plans by date for easy lookup in memory
    actuals_by_date = {act.date: act.units_produced for act in actuals}
    plans_by_date = {pln.date: pln.planned_units for pln in plans}

    # 5. Build chronological 7-day trend (oldest date to exception_date)
    trend: List[TrendPoint] = []
    current_date = start_date
    while current_date <= end_date:
        trend.append(
            TrendPoint(
                date=current_date,
                planned_units=plans_by_date.get(current_date),
                actual_units=actuals_by_date.get(current_date)
            )
        )
        current_date += timedelta(days=1)

    # 6. Construct response
    return ExceptionDetailResponse(
        id=exception.id,
        exception_date=exception.exception_date,
        plant_id=exception.plant_id,
        product_code=exception.product_code,
        planned_units=exception.planned_units,
        actual_units=exception.actual_units,
        deficit_percentage=exception.deficit_percentage,
        severity=exception.severity,
        status=exception.status,
        created_at=exception.created_at,
        updated_at=exception.updated_at,
        trend=trend
    )


@app.patch("/exceptions/{id}", response_model=ExceptionResponse)
def update_exception_status(id: int, body: ExceptionUpdate, db: Session = Depends(get_db)):
    """
    Update the status of an exception ('acknowledged' or 'resolved').
    """
    # 1. Fetch Exception Record
    exception = db.query(ExceptionRecord).filter(ExceptionRecord.id == id).first()
    if not exception:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Exception with ID {id} not found"
        )

    # 2. Update status and save
    exception.status = body.status
    db.commit()
    db.refresh(exception)

    return exception
