import os
import sys
from fastapi.testclient import TestClient

# Adjust path to import backend app modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.main import app

def run_api_tests():
    print("Starting FastAPI REST API automated checks...")
    client = TestClient(app)
    
    # 1. Test GET /exceptions list
    print("Testing GET /exceptions...")
    res = client.get("/exceptions")
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    data = res.json()
    assert isinstance(data, list), "Expected list of exceptions"
    print(f"  [PASS] Successfully retrieved {len(data)} exceptions")
    
    # 2. Test sorting: newest date first, worst deficit percentage first within date
    print("Testing GET /exceptions sorting logic...")
    for i in range(len(data) - 1):
        curr = data[i]
        nxt = data[i + 1]
        
        # Check date sorting (curr.date >= nxt.date)
        assert curr["exception_date"] >= nxt["exception_date"], f"Date sorting failed at index {i}: {curr['exception_date']} < {nxt['exception_date']}"
        
        # If dates are equal, check deficit_percentage sorting (curr.deficit >= nxt.deficit)
        if curr["exception_date"] == nxt["exception_date"]:
            assert curr["deficit_percentage"] >= nxt["deficit_percentage"], \
                f"Deficit sorting failed at date {curr['exception_date']}: {curr['deficit_percentage']} < {nxt['deficit_percentage']}"
                
    print("  [PASS] Sorting validated: chronological (newest first) & worst deficit descending")

    # 3. Test filtering
    # A. Product filter
    print("Testing product filter...")
    prod = data[0]["product_code"]
    res_prod = client.get(f"/exceptions?product_code={prod}")
    assert res_prod.status_code == 200
    prod_data = res_prod.json()
    for row in prod_data:
        assert row["product_code"] == prod, f"Expected product {prod}, got {row['product_code']}"
    print(f"  [PASS] Product filter for {prod} worked (returned {len(prod_data)} items)")

    # B. Severity filter
    print("Testing severity filter...")
    res_sev = client.get("/exceptions?severity=high")
    assert res_sev.status_code == 200
    sev_data = res_sev.json()
    for row in sev_data:
        assert row["severity"] == "high", f"Expected severity high, got {row['severity']}"
    print(f"  [PASS] Severity filter for 'high' worked (returned {len(sev_data)} items)")

    # C. Status filter
    print("Testing status filter...")
    res_stat = client.get("/exceptions?status=open")
    assert res_stat.status_code == 200
    stat_data = res_stat.json()
    for row in stat_data:
        assert row["status"] == "open", f"Expected status open, got {row['status']}"
    print(f"  [PASS] Status filter for 'open' worked (returned {len(stat_data)} items)")

    # 4. Test GET /exceptions/{id} and trend calculation
    print("Testing GET /exceptions/{id} detail with 7-day trend...")
    exc_id = data[0]["id"]
    exc_date = data[0]["exception_date"]
    
    res_detail = client.get(f"/exceptions/{exc_id}")
    assert res_detail.status_code == 200
    detail = res_detail.json()
    assert "trend" in detail, "Expected trend field in detail view"
    trend = detail["trend"]
    assert len(trend) == 7, f"Expected exactly 7 trend points, got {len(trend)}"
    
    # Assert trend points are chronological and end on exception_date
    assert trend[-1]["date"] == exc_date, f"Trend end date {trend[-1]['date']} does not match exception date {exc_date}"
    for i in range(len(trend) - 1):
        # Dates should be consecutive days
        from datetime import datetime, timedelta
        d1 = datetime.strptime(trend[i]["date"], "%Y-%m-%d")
        d2 = datetime.strptime(trend[i + 1]["date"], "%Y-%m-%d")
        assert d2 - d1 == timedelta(days=1), f"Non-consecutive days in trend: {trend[i]['date']} and {trend[i+1]['date']}"
        
    print(f"  [PASS] Exception detail and 7-day trend validated successfully")

    # Test invalid detail ID
    res_invalid_id = client.get("/exceptions/99999")
    assert res_invalid_id.status_code == 404, f"Expected 404, got {res_invalid_id.status_code}"
    print("  [PASS] GET for non-existent exception ID returned 404 as expected")

    # 5. Test PATCH /exceptions/{id} status update
    print("Testing PATCH /exceptions/{id} status update...")
    test_id = data[0]["id"]
    
    # A. Update status to acknowledged
    patch_res = client.patch(f"/exceptions/{test_id}", json={"status": "acknowledged"})
    assert patch_res.status_code == 200, f"Expected 200, got {patch_res.status_code}"
    updated_data = patch_res.json()
    assert updated_data["status"] == "acknowledged", f"Expected acknowledged, got {updated_data['status']}"
    
    # Re-fetch and check persistence
    get_res = client.get(f"/exceptions/{test_id}")
    assert get_res.json()["status"] == "acknowledged"
    print("  [PASS] PATCH status to 'acknowledged' persisted successfully")

    # B. Update status to resolved
    patch_res2 = client.patch(f"/exceptions/{test_id}", json={"status": "resolved"})
    assert patch_res2.status_code == 200
    assert patch_res2.json()["status"] == "resolved"
    print("  [PASS] PATCH status to 'resolved' persisted successfully")

    # C. Test validation of invalid status choice
    patch_res_invalid = client.patch(f"/exceptions/{test_id}", json={"status": "invalid_status"})
    assert patch_res_invalid.status_code == 422, f"Expected 422 for validation error, got {patch_res_invalid.status_code}"
    print("  [PASS] PATCH validation rejected invalid status values successfully")

    print("All API automated tests PASSED successfully!")

if __name__ == "__main__":
    run_api_tests()
