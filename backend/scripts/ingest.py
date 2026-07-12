import os
import re
import sys
import pandas as pd
import numpy as np
from sqlalchemy import inspect

# Adjust path to import backend app modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import Base, engine, SessionLocal
from app.models import (
    RawProductionPlan,
    RawActualProduction,
    ProductionPlan,
    ActualProduction,
    ExceptionRecord
)

# Define CSV file paths — supports DATA_DIR env var override for Docker
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROJECT_DIR = os.path.dirname(BASE_DIR)
_data_dir = os.environ.get("DATA_DIR", os.path.join(PROJECT_DIR, "data"))
ACTUAL_CSV_PATH = os.path.join(_data_dir, "actual_production.csv")
PLAN_CSV_PATH = os.path.join(_data_dir, "production_plan.csv")

def parse_date_flexible(val):
    if pd.isna(val) or not isinstance(val, str):
        val = str(val)
    val = val.strip().replace('/', '-').replace('_', '-')
    
    # Match YYYY-MM-DD
    if re.match(r'^\d{4}-\d{2}-\d{2}$', val):
        return pd.to_datetime(val, format='%Y-%m-%d').date()
    # Match DD-MM-YYYY
    elif re.match(r'^\d{2}-\d{2}-\d{4}$', val):
        return pd.to_datetime(val, format='%d-%m-%Y').date()
    
    try:
        return pd.to_datetime(val).date()
    except Exception:
        return None

def run_etl():
    print("Starting ETL pipeline execution...")
    
    # 1. Recreate tables to guarantee a clean slate
    print("Recreating database tables...")
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # Load raw data from CSVs
        if not os.path.exists(ACTUAL_CSV_PATH):
            raise FileNotFoundError(f"Actual production CSV not found at: {ACTUAL_CSV_PATH}")
        if not os.path.exists(PLAN_CSV_PATH):
            raise FileNotFoundError(f"Production plan CSV not found at: {PLAN_CSV_PATH}")
            
        print("Reading CSV files...")
        df_actual_raw = pd.read_csv(ACTUAL_CSV_PATH)
        df_plan_raw = pd.read_csv(PLAN_CSV_PATH)
        
        # 2. Ingest RAW data to database
        print(f"Ingesting raw actual production records ({len(df_actual_raw)} rows)...")
        df_actual_raw.to_sql(name="raw_actual_production", con=engine, if_exists="append", index=False)
        
        print(f"Ingesting raw production plan records ({len(df_plan_raw)} rows)...")
        df_plan_raw.to_sql(name="raw_production_plan", con=engine, if_exists="append", index=False)
        
        # 3. Clean and Transform Actual Production
        print("Cleaning actual production data...")
        df_actual_clean = df_actual_raw.copy()
        
        # Parse dates
        df_actual_clean['date_parsed'] = df_actual_clean['date'].apply(parse_date_flexible)
        # Clean text columns
        df_actual_clean['plant_clean'] = df_actual_clean['plant_id'].astype(str).str.strip().str.upper()
        df_actual_clean['sku_clean'] = df_actual_clean['product_code'].astype(str).str.strip().str.upper()
        df_actual_clean['units_clean'] = pd.to_numeric(df_actual_clean['units_produced'], errors='coerce').fillna(0).astype(int)
        
        # Drop raw helper columns and duplicates
        df_actual_clean = df_actual_clean.drop_duplicates(subset=['date_parsed', 'plant_clean', 'sku_clean'])
        print(f"Clean actual production count: {len(df_actual_clean)} rows.")
        
        # Load to clean_actual_production
        actuals_to_insert = [
            ActualProduction(
                date=row['date_parsed'],
                plant_id=row['plant_clean'],
                product_code=row['sku_clean'],
                units_produced=row['units_clean']
            )
            for _, row in df_actual_clean.iterrows()
        ]
        db.bulk_save_objects(actuals_to_insert)
        db.commit()
        print("Successfully loaded clean_actual_production table.")

        # 4. Clean and Transform Production Plan
        print("Cleaning production plan data...")
        df_plan_clean = df_plan_raw.copy()
        
        # Map columns & transform
        df_plan_clean['date_parsed'] = df_plan_clean['plan_date'].apply(parse_date_flexible)
        df_plan_clean['plant_clean'] = df_plan_clean['plant'].astype(str).str.strip().str.upper()
        df_plan_clean['sku_clean'] = df_plan_clean['sku'].astype(str).str.strip().str.upper()
        df_plan_clean['planned_units_clean'] = pd.to_numeric(df_plan_clean['planned_units'], errors='coerce')
        
        # Determine Data Quality Flags
        df_plan_clean['data_quality_flag'] = "CLEAN"
        df_plan_clean.loc[df_plan_clean['planned_units_clean'].isnull(), 'data_quality_flag'] = "IMPUTED_NULL"
        df_plan_clean.loc[df_plan_clean['planned_units_clean'] < 0, 'data_quality_flag'] = "IMPUTED_NEGATIVE"
        
        # Deduplicate exact duplicate records (casing/whitespace cleaned)
        df_plan_clean = df_plan_clean.drop_duplicates(subset=['date_parsed', 'plant_clean', 'sku_clean', 'planned_units_clean'])
        
        # Resolve non-exact duplicate keys (choose positive/larger planned units)
        df_plan_clean = df_plan_clean.sort_values(
            by=['date_parsed', 'plant_clean', 'sku_clean', 'planned_units_clean'],
            ascending=[True, True, True, False]
        )
        df_plan_clean = df_plan_clean.drop_duplicates(subset=['date_parsed', 'plant_clean', 'sku_clean'], keep='first')
        
        # Impute missing and negative values using the median per product code
        # Calculate medians of valid plans (>= 0 and non-null) per product
        valid_plans = df_plan_clean[
            (df_plan_clean['planned_units_clean'] >= 0) & (~df_plan_clean['planned_units_clean'].isnull())
        ]
        medians = valid_plans.groupby('sku_clean')['planned_units_clean'].median()
        
        # Apply imputation
        def impute_units(row):
            val = row['planned_units_clean']
            sku = row['sku_clean']
            if pd.isna(val) or val < 0:
                return int(round(medians.get(sku, 0)))
            return int(round(val))
            
        df_plan_clean['planned_units_clean'] = df_plan_clean.apply(impute_units, axis=1)
        
        print(f"Clean production plan count: {len(df_plan_clean)} rows.")
        
        # Load to production_plan
        plans_to_insert = [
            ProductionPlan(
                date=row['date_parsed'],
                plant_id=row['plant_clean'],
                product_code=row['sku_clean'],
                planned_units=row['planned_units_clean'],
                data_quality_flag=row['data_quality_flag']
            )
            for _, row in df_plan_clean.iterrows()
        ]
        db.bulk_save_objects(plans_to_insert)
        db.commit()
        print("Successfully loaded clean production_plan table.")

        # 5. Detect and Materialize Deficit Exceptions
        print("Detecting exceptions...")
        # Join clean actuals and plans on key fields
        merged = pd.merge(
            df_actual_clean,
            df_plan_clean,
            left_on=['date_parsed', 'plant_clean', 'sku_clean'],
            right_on=['date_parsed', 'plant_clean', 'sku_clean'],
            how='inner'
        )
        
        # Rule: actual < planned * 0.9
        merged['is_exception'] = merged['units_clean'] < (merged['planned_units_clean'] * 0.9)
        
        # Filter exceptions
        df_exceptions = merged[merged['is_exception']].copy()
        
        # Determine Severity: high if actual < planned * 0.7, else medium
        df_exceptions['severity'] = np.where(
            df_exceptions['units_clean'] < (df_exceptions['planned_units_clean'] * 0.7),
            'high',
            'medium'
        )
        
        # Deficit percentage calculation: (planned - actual) / planned
        df_exceptions['deficit_pct'] = (df_exceptions['planned_units_clean'] - df_exceptions['units_clean']) / df_exceptions['planned_units_clean']
        
        exceptions_to_insert = [
            ExceptionRecord(
                exception_date=row['date_parsed'],
                plant_id=row['plant_clean'],
                product_code=row['sku_clean'],
                planned_units=row['planned_units_clean'],
                actual_units=row['units_clean'],
                deficit_percentage=row['deficit_pct'],
                severity=row['severity'],
                status="open"
            )
            for _, row in df_exceptions.iterrows()
        ]
        db.bulk_save_objects(exceptions_to_insert)
        db.commit()
        
        print(f"Detected and loaded {len(exceptions_to_insert)} exception records.")
        print(f"  - High severity: {len(df_exceptions[df_exceptions['severity'] == 'high'])}")
        print(f"  - Medium severity: {len(df_exceptions[df_exceptions['severity'] == 'medium'])}")
        print("Successfully populated exceptions table.")
        
    except Exception as e:
        db.rollback()
        print(f"Error executing ETL pipeline: {e}", file=sys.stderr)
        sys.exit(1)
    finally:
        db.close()
        
    print("ETL pipeline run finished successfully!")

if __name__ == "__main__":
    run_etl()
