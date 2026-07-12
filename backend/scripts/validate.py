import os
import sys
from sqlalchemy import create_engine, text

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import DATABASE_URL

def validate_db():
    print("Starting database validation checks...")
    engine = create_engine(DATABASE_URL)
    
    with engine.connect() as conn:
        # 1. Row counts validation
        tables = [
            ("raw_actual_production", 1080),
            ("raw_production_plan", 1085),
            ("actual_production", 1080),
            ("production_plan", 1070),
            ("exceptions", 387)
        ]
        
        failed = False
        for table, expected in tables:
            try:
                res = conn.execute(text(f"SELECT COUNT(*) FROM {table}")).scalar()
                if res == expected:
                    print(f"  [PASS] {table}: {res} rows (expected {expected})")
                else:
                    print(f"  [FAIL] {table}: {res} rows (expected {expected})")
                    failed = True
            except Exception as e:
                print(f"  [FAIL] Could not query {table}: {e}")
                failed = True
                
        # 2. Schema check on exceptions
        try:
            sample = conn.execute(text("SELECT * FROM exceptions LIMIT 1")).fetchone()
            if sample:
                print(f"  [PASS] exceptions table is readable. Sample status: {sample.status}, severity: {sample.severity}")
            else:
                print("  [FAIL] exceptions table is empty!")
                failed = True
        except Exception as e:
            print(f"  [FAIL] Error reading exceptions table: {e}")
            failed = True
            
        # 3. Check for specific cleaned records that had negative values
        try:
            # FG-011 on 2017-01-22 had raw plan -9.0. Let's see what it is cleaned to.
            # Median plan for FG-011 should be positive. Let's inspect it.
            res = conn.execute(text(
                "SELECT planned_units, data_quality_flag FROM production_plan "
                "WHERE date = '2017-01-22' AND product_code = 'FG-011'"
            )).fetchone()
            if res:
                units, flag = res
                if units > 0 and flag == 'IMPUTED_NEGATIVE':
                    print(f"  [PASS] FG-011 negative plan imputed successfully to {units} (flag: {flag})")
                else:
                    print(f"  [FAIL] FG-011 negative plan is {units} (flag: {flag})")
                    failed = True
            else:
                print("  [FAIL] Could not find FG-011 on 2017-01-22 in clean plan!")
                failed = True
        except Exception as e:
            print(f"  [FAIL] Error querying cleaned plans: {e}")
            failed = True
            
        # 4. Check for duplicates in clean tables
        try:
            res = conn.execute(text(
                "SELECT date, plant_id, product_code, COUNT(*) FROM production_plan "
                "GROUP BY date, plant_id, product_code HAVING COUNT(*) > 1"
            )).fetchall()
            if len(res) == 0:
                print("  [PASS] No duplicate keys found in clean production_plan.")
            else:
                print(f"  [FAIL] Found duplicate keys in production_plan: {res}")
                failed = True
        except Exception as e:
            print(f"  [FAIL] Error checking duplicates in production_plan: {e}")
            failed = True

    if failed:
        print("Database validation FAILED.")
        sys.exit(1)
    else:
        print("All database validation checks PASSED successfully!")
        sys.exit(0)

if __name__ == "__main__":
    validate_db()
