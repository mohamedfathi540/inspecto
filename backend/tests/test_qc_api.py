import os
import tempfile
from fastapi.testclient import TestClient


def _make_admin_client(db_path: str):
    os.environ["DB_PATH"] = db_path
    os.environ["APP_ENV"] = "development"
    os.environ["JWT_SECRET"] = "test-secret-key-for-inspecto-rbac-at-least-32-chars"
    os.environ["INITIAL_ADMIN_USERNAME"] = "admin"
    os.environ["INITIAL_ADMIN_PASSWORD"] = "AdminPass123!"

    from app.controllers.auth_controller import AuthController
    from app.database import init_db
    from app.main import app
    from app.routes.auth_router import limiter

    # Reset rate limiter storage between isolated test runs
    limiter._storage.reset()

    init_db()
    AuthController().ensure_initial_admin()
    client = TestClient(app)

    login = client.post("/api/v1/auth/login", json={
        "username": "admin",
        "password": "AdminPass123!",
    })
    assert login.status_code == 200
    token = login.json()["access_token"]
    client.headers.update({"Authorization": f"Bearer {token}"})
    return client, app


def test_full_qc_workflow():
    with tempfile.TemporaryDirectory() as tmpdir:
        client, _ = _make_admin_client(os.path.join(tmpdir, "test_inspecto.db"))

        # 1. Health & 56 seeded models
        r = client.get("/api/health")
        assert r.status_code == 200
        assert r.json()["modelsCount"] == 56
        assert r.json()["authEnabled"] is True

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
        client, _ = _make_admin_client(os.path.join(tmpdir, "test_inspecto_cmd.db"))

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

        # 2. Second scan for same model/date increments sequence atomically
        r2 = client.post("/api/pieces/command-scan", json={
            "command": "CMD-HT101L-G2",
            "prodDate": "2026-12-23",
            "inspector": "Line Inspector 1",
        })
        assert r2.status_code == 200
        assert r2.json()["piece"]["barcode"] == "HT101L-122623-G2-0002"

        # 3. Omitting prodDate defaults to today's local date
        r3 = client.post("/api/pieces/command-scan", json={"command": "CMD-RC901-SC"})
        assert r3.status_code == 200
        rc_barcode = r3.json()["piece"]["barcode"]

        # 4. CMD-UNDO removes the most recently scanned piece
        u1 = client.post("/api/pieces/command-scan", json={"command": "CMD-UNDO"})
        assert u1.status_code == 200
        assert u1.json()["piece"]["barcode"] == rc_barcode
        assert client.get(f"/api/pieces/lookup/{rc_barcode}").status_code == 404

        # 5. Undo remaining two pieces, then verify 404 when none left
        assert client.post("/api/pieces/command-scan", json={"command": "CMD-UNDO"}).status_code == 200
        assert client.post("/api/pieces/command-scan", json={"command": "CMD-UNDO"}).status_code == 200
        assert client.post("/api/pieces/command-scan", json={"command": "CMD-UNDO"}).status_code == 404

        # 6. Unknown command -> 400; Unknown model -> 404
        assert client.post("/api/pieces/command-scan", json={"command": "CMD-INVALID"}).status_code == 400
        assert client.post("/api/pieces/command-scan", json={"command": "CMD-NOPE999-G1"}).status_code == 404


def test_raw_materials_and_production_batches():
    with tempfile.TemporaryDirectory() as tmpdir:
        client, _ = _make_admin_client(os.path.join(tmpdir, "test_inspecto_mats.db"))

        mats = client.get("/api/materials").json()
        assert len(mats) >= 6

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

        s1 = client.post("/api/pieces/command-scan", json={
            "command": "CMD-HT101L-G1",
            "prodDate": "2026-12-23",
        })
        assert s1.status_code == 200
        p1 = s1.json()["piece"]
        assert p1["productionNumber"] == "PN-2026-001"
        assert len(p1["rawMaterials"]) == 2

        # Archive & details
        arch = client.post("/api/batches/PN-2026-001/archive")
        assert arch.status_code == 200
        assert arch.json()["isArchived"] is True

        det = client.get("/api/batches/PN-2026-001/details")
        assert det.status_code == 200
        assert det.json()["batch"]["notes"] == "Morning shift memory foam"
        assert det.json()["summary"]["total"] == 1

        assert client.post("/api/batches/PN-2026-001/unarchive").json()["isArchived"] is False


def test_warehouse_box_packing_and_std_box_qty():
    with tempfile.TemporaryDirectory() as tmpdir:
        client, _ = _make_admin_client(os.path.join(tmpdir, "test_inspecto_boxes.db"))

        models = client.get("/api/models").json()
        ht101l = next(m for m in models if m["code"] == "HT101L")
        assert ht101l["stdBoxQty"] is None

        upd = client.put("/api/models/HT101L", json={
            "material": ht101l["material"],
            "nameEn": ht101l["nameEn"],
            "nameAr": ht101l["nameAr"],
            "stdBoxQty": 20,
        })
        assert upd.status_code == 200
        assert upd.json()["stdBoxQty"] == 20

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

        assert client.delete(f"/api/boxes/{boxes[0]['boxBarcode']}").status_code == 200
        assert len(client.get("/api/boxes").json()) == 1


def test_internal_auth_and_rbac_lifecycle():
    with tempfile.TemporaryDirectory() as tmpdir:
        admin_client, app = _make_admin_client(os.path.join(tmpdir, "test_inspecto_rbac.db"))

        # 1. Unauthenticated requests to protected endpoints return 401
        anon = TestClient(app)
        assert anon.get("/api/health").status_code == 200
        assert anon.get("/api/models").status_code == 401
        assert anon.get("/api/v1/admin/users").status_code == 401

        # 2. Admin self-protection: cannot deactivate, demote, or delete self
        me = admin_client.get("/api/v1/auth/me").json()
        admin_id = me["user_id"]
        assert admin_client.patch(f"/api/v1/admin/users/{admin_id}", json={"is_active": False}).status_code == 400
        assert admin_client.patch(f"/api/v1/admin/users/{admin_id}", json={"role": "operator"}).status_code == 400
        assert admin_client.delete(f"/api/v1/admin/users/{admin_id}").status_code == 400

        # 3. Admin creates an operator with ONLY workstation:view and scan:create (no scan:delete or reports:export)
        op_res = admin_client.post("/api/v1/admin/users", json={
            "username": "line.op1",
            "full_name": "Line Operator 1",
            "password": "OpPassword1!",
            "role": "operator",
            "permissions": ["workstation:view", "scan:create"],
        })
        assert op_res.status_code == 201
        op_id = op_res.json()["user_id"]

        # 4. Operator logs in -> allowed scan:create, blocked from scan:delete (403), reports:export (403), and admin routes (403)
        op_client = TestClient(app)
        op_login = op_client.post("/api/v1/auth/login", json={
            "username": "line.op1",
            "password": "OpPassword1!",
        })
        assert op_login.status_code == 200
        op_token = op_login.json()["access_token"]
        op_client.headers.update({"Authorization": f"Bearer {op_token}"})

        assert op_client.get("/api/v1/admin/users").status_code == 403
        assert op_client.get("/api/reports/export.xlsx").status_code == 403
        scan_ok = op_client.post("/api/pieces/command-scan", json={"command": "CMD-HT101L-G1"})
        assert scan_ok.status_code == 200
        assert op_client.post("/api/pieces/command-scan", json={"command": "CMD-UNDO"}).status_code == 403

        # 5. Live permission revocation: admin revokes scan:create -> operator's next scan immediately returns 403
        rev = admin_client.patch(f"/api/v1/admin/users/{op_id}", json={"permissions": ["workstation:view"]})
        assert rev.status_code == 200
        assert op_client.post("/api/pieces/command-scan", json={"command": "CMD-HT101L-G1"}).status_code == 403

        # 6. Admin deactivates operator -> active JWT is immediately rejected with 401
        deact = admin_client.patch(f"/api/v1/admin/users/{op_id}", json={"is_active": False})
        assert deact.status_code == 200
        assert op_client.get("/api/v1/auth/me").status_code == 401

        # 7. Admin reactivates & resets password -> old password fails, new password works
        assert admin_client.patch(f"/api/v1/admin/users/{op_id}", json={"is_active": True}).status_code == 200
        assert admin_client.post(f"/api/v1/admin/users/{op_id}/reset-password", json={"new_password": "NewOpPassword2!"}).status_code == 200

        assert anon.post("/api/v1/auth/login", json={"username": "line.op1", "password": "OpPassword1!"}).status_code == 401
        assert anon.post("/api/v1/auth/login", json={"username": "line.op1", "password": "NewOpPassword2!"}).status_code == 200

        # 8. Admin deletes operator -> removed and can no longer sign in
        assert admin_client.delete(f"/api/v1/admin/users/{op_id}").status_code == 200
        assert anon.post("/api/v1/auth/login", json={"username": "line.op1", "password": "NewOpPassword2!"}).status_code == 401

        # 9. Verify Append-Only Activity Audit Log recorded full lifecycle & preserved deleted actor snapshots
        logs_res = admin_client.get("/api/v1/admin/audit-logs?limit=100")
        assert logs_res.status_code == 200
        logs_data = logs_res.json()
        actions = [item["action"] for item in logs_data["items"]]
        assert "auth.login" in actions
        assert "user.created" in actions
        assert "scan.created" in actions
        assert "user.updated" in actions
        assert "user.password_reset" in actions
        assert "user.deleted" in actions

        # Deleted operator's historical scan log still preserves denormalized actor_username & actor_full_name
        op_scan_log = next(i for i in logs_data["items"] if i["action"] == "scan.created" and i["actor_username"] == "line.op1")
        assert op_scan_log["actor_full_name"] == "Line Operator 1"
        assert op_scan_log["actor_user_id"] is None  # ON DELETE SET NULL preserved row!
        assert op_scan_log["entity_id"] == scan_ok.json()["piece"]["barcode"]

        # Password reset log NEVER contains any password string
        pw_reset_log = next(i for i in logs_data["items"] if i["action"] == "user.password_reset")
        assert "NewOpPassword2!" not in str(pw_reset_log)

        # Operator cannot access admin audit logs (403) — verify with a fresh viewer
        v_res = admin_client.post("/api/v1/admin/users", json={
            "username": "viewer1",
            "full_name": "Viewer One",
            "password": "ViewerPass1!",
            "role": "viewer",
        })
        assert v_res.status_code == 201
        v_login = anon.post("/api/v1/auth/login", json={"username": "viewer1", "password": "ViewerPass1!"}).json()
        v_client = TestClient(app)
        v_client.headers.update({"Authorization": f"Bearer {v_login['access_token']}"})
        assert v_client.get("/api/v1/admin/audit-logs").status_code == 403
        assert v_client.get("/api/v1/admin/audit-logs/export").status_code == 403

        # Audit logs have NO update or delete endpoints (405 Method Not Allowed)
        assert admin_client.delete("/api/v1/admin/audit-logs").status_code == 405

        # Filtered CSV export returns UTF-8 CSV and records a report.exported entry
        csv_res = admin_client.get("/api/v1/admin/audit-logs/export?action=scan.created")
        assert csv_res.status_code == 200
        assert "text/csv" in csv_res.headers.get("content-type", "")
        csv_text = csv_res.content.decode("utf-8-sig")
        assert "line.op1" in csv_text
        assert "scan.created" in csv_text

        post_export_logs = admin_client.get("/api/v1/admin/audit-logs?action=report.exported").json()
        assert post_export_logs["total"] >= 1
