"""End-to-end API & RBAC tests for Incoming Material Inspection (IQC)."""

import io
import os
import tempfile

import openpyxl
from fastapi.testclient import TestClient


def _setup_clients(tmpdir: str):
    os.environ["DB_PATH"] = os.path.join(tmpdir, "test_iqc.db")
    os.environ["UPLOAD_DIR"] = os.path.join(tmpdir, "uploads")
    os.environ["APP_ENV"] = "development"
    os.environ["JWT_SECRET"] = "test-secret-key-for-inspecto-iqc-rbac-at-least-32-chars"
    os.environ["INITIAL_ADMIN_USERNAME"] = "admin"
    os.environ["INITIAL_ADMIN_PASSWORD"] = "AdminPass123!"

    from app.controllers.auth_controller import AuthController
    from app.database import init_db
    from app.main import app
    from app.routes.auth_router import limiter

    limiter._storage.reset()
    init_db()
    AuthController().ensure_initial_admin()

    admin = TestClient(app)
    r = admin.post("/api/v1/auth/login", json={"username": "admin", "password": "AdminPass123!"})
    assert r.status_code == 200
    admin.headers.update({"Authorization": f"Bearer {r.json()['access_token']}"})

    # Create viewer user (iqc:view only, no iqc:manage)
    ur = admin.post(
        "/api/v1/admin/users",
        json={
            "username": "iqcviewer",
            "full_name": "IQC Viewer",
            "password": "ViewerPass123!",
            "role": "viewer",
        },
    )
    assert ur.status_code == 201
    viewer = TestClient(app)
    vr = viewer.post("/api/v1/auth/login", json={"username": "iqcviewer", "password": "ViewerPass123!"})
    assert vr.status_code == 200
    viewer.headers.update({"Authorization": f"Bearer {vr.json()['access_token']}"})
    return admin, viewer


def test_iqc_templates_inspections_exports_and_rbac():
    with tempfile.TemporaryDirectory() as tmpdir:
        admin, viewer = _setup_clients(tmpdir)

        # 1. List materials with IQC summary
        mats_res = admin.get("/api/v1/iqc/materials")
        assert mats_res.status_code == 200
        mats = mats_res.json()
        assert len(mats) >= 1
        mat_id = mats[0]["materialId"]
        mat_code = mats[0]["materialCode"]

        # 2. Auto-generate tailored default template for this material
        gen_res = admin.post(f"/api/v1/iqc/materials/{mat_id}/template/generate-default")
        assert gen_res.status_code == 200
        tpl = gen_res.json()
        assert tpl["hasTemplate"] is True
        assert tpl["docCode"].startswith("IQC-FRM-")
        assert len(tpl["approveSpecs"]) > 10
        assert len(tpl["rejectSpecs"]) > 10
        assert len(tpl["checklistItems"]) >= 3

        # 3. Customize template via PUT
        custom_payload = {
            "docCode": f"IQC-CUSTOM-{mat_code}",
            "revision": "2.0",
            "approveSpecs": "Zero defects, valid COA, within ±2% tolerance.",
            "rejectSpecs": "Missing COA, contamination, or out-of-spec weight.",
            "samplingPlan": "10% of drums",
            "toolsRequired": "Digital Scale, Viscometer",
            "storageConditions": "20-25 C dry room",
            "checklistItems": [
                {
                    "id": "c1",
                    "titleEn": "COA & Label Match",
                    "titleAr": "مطابقة شهادة التحليل",
                    "howToCheck": "Compare COA lot # with drum label.",
                    "approveCriteria": "100% match",
                    "rejectCriteria": "Any mismatch",
                    "testTool": "Visual",
                    "required": True,
                }
            ],
        }
        put_res = admin.put(f"/api/v1/iqc/materials/{mat_id}/template", json=custom_payload)
        assert put_res.status_code == 200
        assert put_res.json()["revision"] == "2.0"
        assert len(put_res.json()["checklistItems"]) == 1

        # 4. Export material blank checklist as .xlsx
        xlsx_res = viewer.get(f"/api/v1/iqc/materials/{mat_id}/checklist.xlsx")
        assert xlsx_res.status_code == 200
        assert "spreadsheetml" in xlsx_res.headers["content-type"]
        wb = openpyxl.load_workbook(io.BytesIO(xlsx_res.content))
        ws = wb.active
        assert mat_code in str(ws["A1"].value)

        # 5. Record an incoming lot inspection
        insp_res = admin.post(
            "/api/v1/iqc/inspections",
            json={
                "materialId": mat_id,
                "supplier": "BASF Chemical",
                "lotNumber": "LOT-2026-99",
                "poNumber": "PO-4455",
                "receivedQty": 500,
                "unit": "kg",
                "inspectedQty": 50,
                "decision": "APPROVED",
                "results": [
                    {
                        "itemId": "c1",
                        "titleEn": "COA & Label Match",
                        "titleAr": "مطابقة شهادة التحليل",
                        "howToCheck": "Compare COA lot # with drum label.",
                        "approveCriteria": "100% match",
                        "rejectCriteria": "Any mismatch",
                        "testTool": "Visual",
                        "status": "PASS",
                        "measuredValue": "Matched",
                        "notes": "Clean drums",
                    }
                ],
                "overallNotes": "Released to warehouse",
            },
        )
        assert insp_res.status_code == 200
        insp = insp_res.json()
        assert insp["inspectionNumber"].startswith("IQC-")
        assert insp["decision"] == "APPROVED"

        # 6. Export inspections log .xlsx
        log_res = viewer.get("/api/v1/iqc/inspections/export.xlsx")
        assert log_res.status_code == 200
        wb_log = openpyxl.load_workbook(io.BytesIO(log_res.content))
        assert wb_log.active.max_row == 2

        # 7. RBAC: viewer cannot mutate templates or create/delete inspections
        assert viewer.put(f"/api/v1/iqc/materials/{mat_id}/template", json=custom_payload).status_code == 403
        assert viewer.delete(f"/api/v1/iqc/inspections/{insp['id']}").status_code == 403

        # 8. Admin can delete inspection
        del_res = admin.delete(f"/api/v1/iqc/inspections/{insp['id']}")
        assert del_res.status_code == 200
        assert del_res.json()["deleted"] is True
