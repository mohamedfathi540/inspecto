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

        # 2. Generate 2 First Grade & 1 Scrap barcodes for HT101L (MMYYDD date order: 2026-12-22 -> 122622)
        g1 = client.post("/api/pieces/generate", json={
            "modelCode": "HT101L",
            "prodDate": "2026-12-22",
            "grade": "G1",
            "quantity": 2,
            "inspector": "Inspector A",
        })
        assert g1.status_code == 201
        barcodes = [p["barcode"] for p in g1.json()]
        assert barcodes == ["HT101L-122622-G1-0001", "HT101L-122622-G1-0002"]

        sc = client.post("/api/pieces/generate", json={
            "modelCode": "HT101L",
            "prodDate": "2026-12-22",
            "grade": "SC",
            "quantity": 1,
            "defectReason": "Air Bubbles / Void",
            "inspector": "Inspector A",
        })
        assert sc.status_code == 201
        assert sc.json()[0]["barcode"] == "HT101L-122622-SC-0003"

        # 3. Scan first piece -> recorded; re-scan -> duplicate blocked
        s1 = client.post("/api/pieces/scan", json={"barcode": barcodes[0], "inspector": "Inspector A"})
        assert s1.status_code == 200
        assert s1.json()["outcome"] == "recorded"
        assert s1.json()["piece"]["qcDate"] is not None

        dup = client.post("/api/pieces/scan", json={"barcode": barcodes[0], "inspector": "Inspector A"})
        assert dup.status_code == 200
        assert dup.json()["outcome"] == "duplicate"

        # 4. Scan scrap piece & update defect reason after scanning
        client.post("/api/pieces/scan", json={"barcode": "HT101L-122622-SC-0003"})
        upd = client.put("/api/pieces/HT101L-122622-SC-0003/defect", json={
            "defectReason": "Torn corner on demold",
            "notes": "Mold #3",
        })
        assert upd.status_code == 200
        assert upd.json()["defectReason"] == "Torn corner on demold"
        assert upd.json()["notes"] == "Mold #3"

        lk = client.get("/api/pieces/lookup/HT101L-122622-SC-0003")
        assert lk.status_code == 200
        assert lk.json()["prodDate"] == "2026-12-22"
        assert lk.json()["grade"] == "SC"
        assert lk.json()["defectReason"] == "Torn corner on demold"

        # 5. Direct scan of unseen MMYYDD barcode auto-registers with decoded prodDate
        auto = client.post("/api/pieces/scan", json={"barcode": "HT207-032615-G2-0009"})
        assert auto.status_code == 200
        assert auto.json()["outcome"] == "auto_registered"
        assert auto.json()["piece"]["prodDate"] == "2026-03-15"
        assert auto.json()["piece"]["grade"] == "G2"

        # 6. Daily report & native .xlsx export
        rep = client.get("/api/reports/daily?date=ALL")
        assert rep.status_code == 200
        data = rep.json()
        assert data["totalScanned"] == 3
        assert data["totalG1"] == 1
        assert data["totalG2"] == 1
        assert data["totalSC"] == 1

        xlsx = client.get("/api/reports/export.xlsx?date=ALL")
        assert xlsx.status_code == 200
        assert xlsx.content[:2] == b"PK"

        # 7. Daily archive groups by completed day with per-model counts & G2/SC defect reasons
        arch = client.get("/api/reports/daily-archive")
        assert arch.status_code == 200
        days = arch.json()
        assert len(days) >= 1
        today_entry = days[0]
        assert today_entry["totalScanned"] == 3
        assert today_entry["totalSC"] == 1
        ht_row = next(m for m in today_entry["models"] if m["code"] == "HT101L")
        assert ht_row["SC"] == 1
        assert ht_row["scReasons"][0]["reason"] == "Torn corner on demold"
        assert ht_row["scReasons"][0]["count"] == 1


def test_command_scan_and_undo():
    with tempfile.TemporaryDirectory() as tmpdir:
        os.environ["DB_PATH"] = os.path.join(tmpdir, "test_inspecto_cmd.db")
        from app.database import init_db
        from app.main import app

        init_db()
        client = TestClient(app)

        # 1. 1-Scan command records immediately with status=SCANNED and MMYYDD date (2026-12-23 -> 122623)
        r1 = client.post("/api/pieces/command-scan", json={
            "command": "  cmd-ht101l-g1  ",
            "prodDate": "2026-12-23",
            "inspector": "Line Inspector 1",
        })
        assert r1.status_code == 200
        d1 = r1.json()
        assert d1["action"] == "recorded_and_print"
        assert d1["piece"]["barcode"] == "HT101L-122623-G1-0001"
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
        assert d2["piece"]["barcode"] == "HT101L-122623-G2-0002"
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
        assert u2.json()["piece"]["barcode"] == "HT101L-122623-G2-0002"

        u3 = client.post("/api/pieces/command-scan", json={"command": "CMD-UNDO"})
        assert u3.status_code == 200
        assert u3.json()["piece"]["barcode"] == "HT101L-122623-G1-0001"

        u4 = client.post("/api/pieces/command-scan", json={"command": "CMD-UNDO"})
        assert u4.status_code == 404
        assert u4.json()["detail"] == "No scanned piece to undo"

        # 6. Unknown command -> 400; Unknown model -> 404
        bad_cmd = client.post("/api/pieces/command-scan", json={"command": "CMD-INVALID"})
        assert bad_cmd.status_code == 400
        assert bad_cmd.json()["detail"] == "Unknown command barcode"

        bad_model = client.post("/api/pieces/command-scan", json={"command": "CMD-NOPE999-G1"})
        assert bad_model.status_code == 404


def test_raw_materials_and_production_batches():
    with tempfile.TemporaryDirectory() as tmpdir:
        os.environ["DB_PATH"] = os.path.join(tmpdir, "test_inspecto_mats.db")
        from app.database import init_db
        from app.main import app

        init_db()
        client = TestClient(app)

        # 1. Seeded raw materials exist
        mats_res = client.get("/api/materials")
        assert mats_res.status_code == 200
        mats = mats_res.json()
        assert len(mats) >= 6

        # 2. Create, update, and delete a custom raw material
        created = client.post("/api/materials", json={
            "code": "GEL-INFUSE",
            "name": "Cooling Gel Additive",
            "category": "Memory Foam",
            "supplier": "ChemCorp",
            "unit": "kg",
            "notes": "2% cooling gel mix",
        })
        assert created.status_code == 201
        mat_id = created.json()["id"]
        assert created.json()["code"] == "GEL-INFUSE"

        updated = client.put(f"/api/materials/{mat_id}", json={
            "code": "GEL-INFUSE",
            "name": "Cooling Gel Additive v2",
            "category": "Memory Foam",
            "supplier": "ChemCorp EU",
            "unit": "kg",
            "notes": "Updated spec",
        })
        assert updated.status_code == 200
        assert updated.json()["name"] == "Cooling Gel Additive v2"

        # 3. Create two production batches with configured materials & switch active batch
        polyol_id = mats[0]["id"]
        b1 = client.post("/api/batches", json={
            "productionNumber": "PN-2026-001",
            "materialCategory": "Memory Foam",
            "notes": "Morning shift memory foam",
            "isActive": True,
            "materials": [
                {"materialId": polyol_id, "lotNumber": "LOT-A1", "ratio": "70%"},
                {"materialId": mat_id, "lotNumber": "LOT-G9", "ratio": "2%"},
            ],
        })
        assert b1.status_code == 201
        assert b1.json()["isActive"] is True
        assert len(b1.json()["materials"]) == 2

        b2 = client.post("/api/batches", json={
            "productionNumber": "PN-2026-002",
            "materialCategory": "Foam",
            "notes": "Afternoon standard foam",
            "isActive": False,
            "materials": [
                {"materialId": polyol_id, "lotNumber": "LOT-B2", "ratio": "100 phr"},
            ],
        })
        assert b2.status_code == 201
        assert b2.json()["isActive"] is False

        # 4. Command-scan uses active batch PN-2026-001 and snapshots its 2 materials
        s1 = client.post("/api/pieces/command-scan", json={
            "command": "CMD-HT101L-G1",
            "prodDate": "2026-12-23",
        })
        assert s1.status_code == 200
        p1 = s1.json()["piece"]
        assert p1["productionNumber"] == "PN-2026-001"
        assert len(p1["rawMaterials"]) == 2
        assert {m["code"] for m in p1["rawMaterials"]} == {mats[0]["code"], "GEL-INFUSE"}

        # 5. Switch active batch to PN-2026-002; new piece gets PN-2026-002 while p1 keeps its snapshot
        act = client.post("/api/batches/PN-2026-002/activate")
        assert act.status_code == 200
        assert act.json()["isActive"] is True

        s2 = client.post("/api/pieces/generate", json={
            "modelCode": "HT207",
            "prodDate": "2026-12-23",
            "grade": "G1",
            "quantity": 1,
        })
        assert s2.status_code == 201
        p2 = s2.json()[0]
        assert p2["productionNumber"] == "PN-2026-002"
        assert len(p2["rawMaterials"]) == 1
        assert p2["rawMaterials"][0]["lotNumber"] == "LOT-B2"

        # 6. Deleting material from library does not erase historical piece snapshot
        del_m = client.delete(f"/api/materials/{mat_id}")
        assert del_m.status_code == 200
        lk1 = client.get(f"/api/pieces/lookup/{p1['barcode']}")
        assert lk1.status_code == 200
        assert len(lk1.json()["rawMaterials"]) == 2

        # 7. Archive PN-2026-001 -> preserved with all notes, materials, and pieces in details endpoint
        arch = client.post("/api/batches/PN-2026-001/archive")
        assert arch.status_code == 200
        assert arch.json()["isArchived"] is True
        assert arch.json()["isActive"] is False
        assert arch.json()["archivedAt"] is not None

        det = client.get("/api/batches/PN-2026-001/details")
        assert det.status_code == 200
        det_data = det.json()
        assert det_data["batch"]["isArchived"] is True
        assert det_data["batch"]["notes"] == "Morning shift memory foam"
        assert det_data["summary"]["total"] == 1
        assert det_data["summary"]["g1"] == 1
        assert det_data["pieces"][0]["barcode"] == p1["barcode"]

        # Unarchive restores it
        unarch = client.post("/api/batches/PN-2026-001/unarchive")
        assert unarch.status_code == 200
        assert unarch.json()["isArchived"] is False

        # 8. Delete batch
        del_b = client.delete("/api/batches/PN-2026-002")
        assert del_b.status_code == 200


def test_warehouse_box_packing_and_std_box_qty():
    with tempfile.TemporaryDirectory() as tmpdir:
        os.environ["DB_PATH"] = os.path.join(tmpdir, "test_inspecto_boxes.db")
        from app.database import init_db
        from app.main import app

        init_db()
        client = TestClient(app)

        # 1. Seeded models start with stdBoxQty = None (empty until configured)
        models = client.get("/api/models").json()
        ht101l = next(m for m in models if m["code"] == "HT101L")
        assert ht101l["stdBoxQty"] is None

        # 2. Standard box qty is editable per model
        upd = client.put("/api/models/HT101L", json={
            "material": ht101l["material"],
            "nameEn": ht101l["nameEn"],
            "nameAr": ht101l["nameAr"],
            "stdBoxQty": 20,
        })
        assert upd.status_code == 200
        assert upd.json()["stdBoxQty"] == 20

        # 3. Generate 2 warehouse box labels with date, grade, model, production number, qty, and notes
        gen = client.post("/api/boxes/generate", json={
            "modelCode": "HT101L",
            "packDate": "2026-12-23",
            "grade": "G1",
            "piecesQty": 20,
            "boxCount": 2,
            "productionNumber": "PN-2026-010",
            "notes": "Export pallet A",
            "packer": "Warehouse Team 1",
        })
        assert gen.status_code == 201
        boxes = gen.json()
        assert len(boxes) == 2
        assert boxes[0]["boxBarcode"] == "BOX-HT101L-122623-G1-0001"
        assert boxes[1]["boxBarcode"] == "BOX-HT101L-122623-G1-0002"
        assert boxes[0]["piecesQty"] == 20
        assert boxes[0]["productionNumber"] == "PN-2026-010"
        assert boxes[0]["notes"] == "Export pallet A"

        # 4. List & delete box label
        listed = client.get("/api/boxes")
        assert listed.status_code == 200
        assert len(listed.json()) == 2

        d = client.delete(f"/api/boxes/{boxes[0]['boxBarcode']}")
        assert d.status_code == 200
        assert len(client.get("/api/boxes").json()) == 1
