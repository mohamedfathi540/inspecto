import os
import tempfile
from fastapi.testclient import TestClient


def test_full_qc_workflow():
    with tempfile.TemporaryDirectory() as tmpdir:
        os.environ["DB_PATH"] = os.path.join(tmpdir, "test_inspecto.db")
        from app.database import init_db
        from app.main import app

        init_db()
        client = TestClient(app)

        # 1. Health & 56 seeded models
        r = client.get("/api/health")
        assert r.status_code == 200
        assert r.json()["modelsCount"] == 56

        # 2. Generate 2 First Grade & 1 Scrap barcodes for HT101L
        g1 = client.post("/api/pieces/generate", json={
            "modelCode": "HT101L",
            "prodDate": "2026-12-22",
            "grade": "G1",
            "quantity": 2,
            "inspector": "Inspector A",
        })
        assert g1.status_code == 201
        barcodes = [p["barcode"] for p in g1.json()]
        assert barcodes == ["HT101L-261222-G1-0001", "HT101L-261222-G1-0002"]

        sc = client.post("/api/pieces/generate", json={
            "modelCode": "HT101L",
            "prodDate": "2026-12-22",
            "grade": "SC",
            "quantity": 1,
            "defectReason": "Air Bubbles / Void",
            "inspector": "Inspector A",
        })
        assert sc.status_code == 201
        assert sc.json()[0]["barcode"] == "HT101L-261222-SC-0003"

        # 3. Scan first piece -> recorded; re-scan -> duplicate blocked
        s1 = client.post("/api/pieces/scan", json={"barcode": barcodes[0], "inspector": "Inspector A"})
        assert s1.status_code == 200
        assert s1.json()["outcome"] == "recorded"
        assert s1.json()["piece"]["qcDate"] is not None

        dup = client.post("/api/pieces/scan", json={"barcode": barcodes[0], "inspector": "Inspector A"})
        assert dup.status_code == 200
        assert dup.json()["outcome"] == "duplicate"

        # 4. Scan scrap piece & lookup traceability
        client.post("/api/pieces/scan", json={"barcode": "HT101L-261222-SC-0003"})
        lk = client.get("/api/pieces/lookup/HT101L-261222-SC-0003")
        assert lk.status_code == 200
        assert lk.json()["prodDate"] == "2026-12-22"
        assert lk.json()["grade"] == "SC"

        # 5. Daily report & native .xlsx export
        rep = client.get("/api/reports/daily?date=ALL")
        assert rep.status_code == 200
        data = rep.json()
        assert data["totalScanned"] == 2
        assert data["totalG1"] == 1
        assert data["totalSC"] == 1

        xlsx = client.get("/api/reports/export.xlsx?date=ALL")
        assert xlsx.status_code == 200
        assert xlsx.content[:2] == b"PK"
