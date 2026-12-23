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


def test_command_scan_and_undo():
    with tempfile.TemporaryDirectory() as tmpdir:
        os.environ["DB_PATH"] = os.path.join(tmpdir, "test_inspecto_cmd.db")
        from app.database import init_db
        from app.main import app

        init_db()
        client = TestClient(app)

        # 1. 1-Scan command records immediately with status=SCANNED
        r1 = client.post("/api/pieces/command-scan", json={
            "command": "  cmd-ht101l-g1  ",
            "prodDate": "2026-12-23",
            "inspector": "Line Inspector 1",
        })
        assert r1.status_code == 200
        d1 = r1.json()
        assert d1["action"] == "recorded_and_print"
        assert d1["piece"]["barcode"] == "HT101L-261223-G1-0001"
        assert d1["piece"]["status"] == "SCANNED"
        assert d1["piece"]["qcDate"] is not None
        assert d1["piece"]["qcTime"] is not None
        assert d1["piece"]["inspector"] == "Line Inspector 1"

        # 2. Second scan for same model/date increments sequence atomically
        r2 = client.post("/api/pieces/command-scan", json={
            "command": "CMD-HT101L-G2",
            "prodDate": "2026-12-23",
            "inspector": "Line Inspector 1",
        })
        assert r2.status_code == 200
        d2 = r2.json()
        assert d2["piece"]["barcode"] == "HT101L-261223-G2-0002"
        assert d2["piece"]["grade"] == "G2"

        # 3. Omitting prodDate defaults to today's local date
        r3 = client.post("/api/pieces/command-scan", json={
            "command": "CMD-RC901-SC",
        })
        assert r3.status_code == 200
        d3 = r3.json()
        assert d3["action"] == "recorded_and_print"
        assert d3["piece"]["modelCode"] == "RC901"
        assert d3["piece"]["grade"] == "SC"
        assert d3["piece"]["status"] == "SCANNED"
        rc_barcode = d3["piece"]["barcode"]

        # 4. CMD-UNDO removes the most recently scanned piece
        u1 = client.post("/api/pieces/command-scan", json={"command": "CMD-UNDO"})
        assert u1.status_code == 200
        ud1 = u1.json()
        assert ud1["action"] == "undone"
        assert ud1["piece"]["barcode"] == rc_barcode
        assert client.get(f"/api/pieces/lookup/{rc_barcode}").status_code == 404

        # 5. Undo remaining two pieces, then verify 404 when none left
        u2 = client.post("/api/pieces/command-scan", json={"command": "CMD-UNDO"})
        assert u2.status_code == 200
        assert u2.json()["piece"]["barcode"] == "HT101L-261223-G2-0002"

        u3 = client.post("/api/pieces/command-scan", json={"command": "CMD-UNDO"})
        assert u3.status_code == 200
        assert u3.json()["piece"]["barcode"] == "HT101L-261223-G1-0001"

        u4 = client.post("/api/pieces/command-scan", json={"command": "CMD-UNDO"})
        assert u4.status_code == 404
        assert u4.json()["detail"] == "No scanned piece to undo"

        # 6. Unknown command -> 400; Unknown model -> 404
        bad_cmd = client.post("/api/pieces/command-scan", json={"command": "CMD-INVALID"})
        assert bad_cmd.status_code == 400
        assert bad_cmd.json()["detail"] == "Unknown command barcode"

        bad_model = client.post("/api/pieces/command-scan", json={"command": "CMD-NOPE999-G1"})
        assert bad_model.status_code == 404
