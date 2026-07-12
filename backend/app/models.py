from sqlalchemy import Column, Integer, String, Date, Float, DateTime, UniqueConstraint, func
from .database import Base

class RawProductionPlan(Base):
    __tablename__ = "raw_production_plan"

    id = Column(Integer, primary_key=True, index=True)
    plan_date = Column(String, nullable=True)
    plant = Column(String, nullable=True)
    sku = Column(String, nullable=True)
    planned_units = Column(String, nullable=True)


class RawActualProduction(Base):
    __tablename__ = "raw_actual_production"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(String, nullable=True)
    plant_id = Column(String, nullable=True)
    product_code = Column(String, nullable=True)
    units_produced = Column(String, nullable=True)


class ProductionPlan(Base):
    __tablename__ = "production_plan"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date, nullable=False)
    plant_id = Column(String(50), nullable=False)
    product_code = Column(String(50), nullable=False)
    planned_units = Column(Integer, nullable=False)
    data_quality_flag = Column(String(50), nullable=True, default="CLEAN")

    __table_args__ = (
        UniqueConstraint("date", "plant_id", "product_code", name="uq_clean_plan_record"),
    )


class ActualProduction(Base):
    __tablename__ = "actual_production"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date, nullable=False)
    plant_id = Column(String(50), nullable=False)
    product_code = Column(String(50), nullable=False)
    units_produced = Column(Integer, nullable=False)

    __table_args__ = (
        UniqueConstraint("date", "plant_id", "product_code", name="uq_clean_actual_record"),
    )


class ExceptionRecord(Base):
    __tablename__ = "exceptions"

    id = Column(Integer, primary_key=True, index=True)
    exception_date = Column(Date, nullable=False, index=True)
    plant_id = Column(String(50), nullable=False)
    product_code = Column(String(50), nullable=False, index=True)
    planned_units = Column(Integer, nullable=False)
    actual_units = Column(Integer, nullable=False)
    deficit_percentage = Column(Float, nullable=False)
    severity = Column(String(10), nullable=False, index=True)  # 'medium' or 'high'
    status = Column(String(15), nullable=False, default="open", index=True)  # 'open', 'acknowledged', 'resolved'
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    __table_args__ = (
        UniqueConstraint("exception_date", "plant_id", "product_code", name="uq_exception_record"),
    )
