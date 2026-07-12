from datetime import date, datetime
from enum import Enum
from typing import List, Optional
from pydantic import BaseModel, Field

class ExceptionStatus(str, Enum):
    OPEN = "open"
    ACKNOWLEDGED = "acknowledged"
    RESOLVED = "resolved"

class ExceptionSeverity(str, Enum):
    MEDIUM = "medium"
    HIGH = "high"

class ExceptionBase(BaseModel):
    exception_date: date
    plant_id: str
    product_code: str
    planned_units: int
    actual_units: int
    deficit_percentage: float
    severity: ExceptionSeverity
    status: ExceptionStatus

class ExceptionResponse(ExceptionBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class ExceptionUpdate(BaseModel):
    status: ExceptionStatus

class TrendPoint(BaseModel):
    date: date
    planned_units: Optional[int] = Field(None, description="Planned production units, or None if no plan existed")
    actual_units: Optional[int] = Field(None, description="Actual production units, or None if no actuals existed")

class ExceptionDetailResponse(ExceptionResponse):
    trend: List[TrendPoint]
