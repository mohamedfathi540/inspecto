"""Comprehensive API & Security tests for Inspecto v3.0 Multi-Module Platform."""

import io
import os
import tempfile

import openpyxl
from openpyxl.drawing.image import Image as XLImage
from PIL import Image
from fastapi.testclient import TestClient


def _make_clients(tmpdir: str):
    os.environ["DB_PATH"] = os.path.join(tmpdir, "test_v3.db")
    os.environ["UPLOAD_DIR"] = os.path.join(tmpdir, "uploads")
    os.environ["APP_ENV"] = "development"
    os.environ["JWT_SECRET"] = "test-secret-key-for-inspecto-v3-rbac-at-least-32-chars"
    os.environ["INITIAL_ADMIN_USERNAME"] = "admin"
    os.environ["INITIAL_ADMIN_PASSWORD"] = "AdminPass123!"

    from app.controllers.auth_controller import AuthController
    from app.database import init_db
    from app.main import app
    from app.routes.auth_router import limiter

    limiter._storage.reset()
    init_db()
    AuthController().ensure_initial_admin()

    admin_client = TestClient(app)
    login = admin_client.post(
        "/api/v1/auth/login",
        json={"username": "admin", "password": "AdminPass123!"},
    )
    assert login.status_code == 200
    admin_client.headers.update({"Authorization": f"Bearer {login.json()['access_token']}"})

    # Create an operator user (read-only specs & materials)
    op_res = admin_client.post(
        "/api/v1/admin/users",
        json={
            "username": "op1",
            "full_name": "Line Operator",
            "password": "OperatorPass123!",
            "role": "operator",
        },
    )
    assert op_res.status_code == 201

    op_client = TestClient(app)
    op_login = op_client.post(
        "/api/v1/auth/login",
        json={"username": "op1", "password": "OperatorPass123!"},
    )
    assert op_login.status_code == 200
    op_client.headers.update({"Authorization": f"Bearer {op_login.json()['access_token']}"})

    return admin_client, op_client


def _make_png_bytes(color=(30, 120, 200)) -> bytes:
    buf = io.BytesIO()
    img = Image.new("RGB", (64, 64), color=color)
    img.save(buf, format="PNG")
    return buf.getvalue()


def _make_sample_workbook_bytes() -> bytes:
    wb = openpyxl.Workbook()
    ws_summary = wb.active
    ws_summary.title = "Specs"
    ws_summary["A1"] = "Summary"

    ws = wb.create_sheet(title="HT101L")
    rows = [
        ("اسم المنتج", "Orthopedic Memory Pillow / مخدة طبية ميموري فوم"),
        ("كود المنتج", "HT101L"),
        ("العلامة التجارية", "HT Medical"),
        ("نوع الخامة", "Memory Foam"),
        ("وزن الايزوسيانيت", 320),
        ("وزن البوليول", 780),
        ("اجمالي وزن الخامة", 1100),
        ("نسبة الخلط", "100:41"),
        ("جل تبريد", "Yes - Cool Gel Pad"),
        ("مكونات الكسوة الخارجية", "Bamboo Knitted Fabric 280 GSM"),
        ("الأبعاد", "60 x 40 x 12 cm"),
        ("عدد القطع فى الكرتون", 6),
        ("الوزن الصافي", "1100 g ± 5%"),
        ("الوصف", "مخدة طبية لدعم الرقبة"),
        ("Description", "Ergonomic cervical support pillow"),
        ("تصنيف الجهاز", "Class I Medical Device"),
        ("توافق المنتج مع المعايير", "ISO 13485:2016"),
    ]
    for r in rows:
        ws.append(list(r))

    img_stream = io.BytesIO(_make_png_bytes((20, 180, 140)))
    xl_img = XLImage(img_stream)
    ws.add_image(xl_img, "D2")

    out = io.BytesIO()
    wb.save(out)
    return out.getvalue()


def test_v3_specs_photos_xlsm_materials_bom_and_rbac():
    with tempfile.TemporaryDirectory() as tmpdir:
        admin, op = _make_clients(tmpdir)

        # 1. Categories seeded (5)
        cats = admin.get("/api/v1/specs/categories")
        assert cats.status_code == 200
        slugs = [c["slug"] for c in cats.json()]
        assert slugs == ["matt", "pillows", "seats", "support", "shoes"]

        # 2. Import XLSM/XLSX with embedded photo -> idempotent on 2nd run
        wb_bytes = _make_sample_workbook_bytes()
        imp1 = admin.post(
            "/api/v1/specs/import-xlsm",
            data={"category_slug": "pillows"},
            files={"file": ("Product_FullSpec Pillows.xlsx", wb_bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
        )
        assert imp1.status_code == 200
        assert imp1.json()["specsUpserted"] == 1
        assert imp1.json()["photosImported"] == 1

        imp2 = admin.post(
            "/api/v1/specs/import-xlsm",
            data={"category_slug": "pillows"},
            files={"file": ("Product_FullSpec Pillows.xlsx", wb_bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
        )
        assert imp2.status_code == 200
        assert imp2.json()["photosImported"] == 0  # Deduplicated by SHA-256!

        # 3. Verify full product detail & media serving
        det = op.get("/api/v1/specs/products/HT101L")
        assert det.status_code == 200
        body = det.json()
        assert body["categorySlug"] == "pillows"
        assert body["stdBoxQty"] == 6
        assert body["spec"]["isocyanateWeightG"] == 320.0
        assert body["spec"]["deviceClassification"] == "Class I Medical Device"
        assert len(body["photos"]) == 1
        assert body["photos"][0]["isPrimary"] is True

        media_resp = admin.get(body["photos"][0]["url"])
        assert media_resp.status_code == 200
        assert media_resp.headers["content-type"] == "image/webp"
        assert "immutable" in media_resp.headers.get("cache-control", "")

        # Path traversal attempt on media endpoint rejected
        bad_media = admin.get("/api/v1/media/../../etc/passwd")
        assert bad_media.status_code in (400, 404)

        # 4. Upload second photo, set primary, delete original
        up = admin.post(
            "/api/v1/specs/products/HT101L/photos",
            data={"caption": "Side angle", "isPrimary": "false"},
            files={"file": ("side.png", _make_png_bytes((220, 80, 60)), "image/png")},
        )
        assert up.status_code == 201
        photo2_id = up.json()["id"]

        # Reject invalid MIME / fake image
        bad_up = admin.post(
            "/api/v1/specs/products/HT101L/photos",
            data={"caption": "bad"},
            files={"file": ("evil.png", b"not-an-image", "image/png")},
        )
        assert bad_up.status_code == 400

        set_prim = admin.patch(f"/api/v1/specs/products/HT101L/photos/{photo2_id}/primary")
        assert set_prim.status_code == 200

        del_p = admin.delete(f"/api/v1/specs/products/HT101L/photos/{body['photos'][0]['id']}")
        assert del_p.status_code == 200

        # 5. Update spec via PUT
        put_spec = admin.put(
            "/api/v1/specs/products/HT101L",
            json={
                "categorySlug": "pillows",
                "material": "Memory Foam",
                "brand": "HT Medical",
                "nameEn": "Orthopedic Memory Pillow Updated",
                "nameAr": "مخدة طبية ميموري فوم",
                "stdBoxQty": 8,
                "spec": {
                    "isocyanateWeightG": 325,
                    "polyolWeightG": 780,
                    "dimensionsCm": "60 x 40 x 12 cm",
                    "warranty": "2 Years",
                },
            },
        )
        assert put_spec.status_code == 200
        assert put_spec.json()["stdBoxQty"] == 8
        assert put_spec.json()["spec"]["warranty"] == "2 Years"

        # 6. 4-Section Factory Materials Master & Shared Foam Injection
        secs = admin.get("/api/v1/factory-sections")
        assert secs.status_code == 200
        assert [s["slug"] for s in secs.json()] == [
            "foam_injection",
            "sewing_line",
            "shoes_line",
            "packaging_general",
        ]

        # Add Sewing fabric material
        fab = admin.post(
            "/api/materials",
            json={
                "code": "FAB-BAMBOO-280",
                "name": "Bamboo Knitted Fabric",
                "sectionSlug": "sewing_line",
                "subCategory": "Outer Cover",
                "supplier": "Nile Textiles",
                "unit": "m",
                "specs": {
                    "fabric_type": "Bamboo Knit",
                    "gsm": 280,
                    "roll_width_cm": 210,
                    "spreading_length_m": 6.5,
                    "custom_finish": "Anti-bacterial",
                },
            },
        )
        assert fab.status_code == 201
        fab_id = fab.json()["id"]
        assert fab.json()["specs"]["gsm"] == 280

        # Add Shoes leather material
        shoe_mat = admin.post(
            "/api/materials",
            json={
                "code": "SHOE-PU-SOLE",
                "name": "Medical PU Outsole Compound",
                "sectionSlug": "shoes_line",
                "subCategory": "Outsole",
                "supplier": "MedSole Co",
                "unit": "kg",
                "specs": {"thickness_mm": 14, "hardness_shore_a": 55},
            },
        )
        assert shoe_mat.status_code == 201

        # Filter materials by section
        sewing_list = admin.get("/api/materials?section=sewing_line")
        assert sewing_list.status_code == 200
        assert len(sewing_list.json()) == 1
        assert sewing_list.json()[0]["code"] == "FAB-BAMBOO-280"

        # 7. Link material to Product BOM
        bom_put = admin.put(
            "/api/v1/specs/products/HT101L/bom",
            json=[
                {
                    "materialId": fab_id,
                    "usageStage": "sewing_line",
                    "qtyPerUnit": 0.65,
                    "unit": "m",
                    "notes": "Outer removable zippered cover",
                }
            ],
        )
        assert bom_put.status_code == 200
        assert len(bom_put.json()) == 1
        assert bom_put.json()[0]["materialCode"] == "FAB-BAMBOO-280"

        # 8. Deleting a Foam material referenced by a production batch returns 409 Conflict
        foam_mats = admin.get("/api/materials?section=foam_injection").json()
        first_foam_id = foam_mats[0]["id"]
        batch_res = admin.post(
            "/api/batches",
            json={
                "productionNumber": "PO-V3-001",
                "materialCategory": "Foam",
                "isActive": True,
                "materials": [{"materialId": first_foam_id, "lotNumber": "LOT-1", "ratio": "100"}],
            },
        )
        assert batch_res.status_code == 201
        del_conflict = admin.delete(f"/api/materials/{first_foam_id}")
        assert del_conflict.status_code == 409

        # 9. RBAC: operator cannot mutate specs, upload photos, import xlsm, or create materials
        assert op.put("/api/v1/specs/products/HT101L", json={"nameEn": "Hack"}).status_code == 403
        assert op.post(
            "/api/v1/specs/products/HT101L/photos",
            files={"file": ("x.png", _make_png_bytes(), "image/png")},
        ).status_code == 403
        assert op.post("/api/materials", json={"code": "NOPE", "name": "Nope"}).status_code == 403
        assert op.put("/api/v1/specs/products/HT101L/bom", json=[]).status_code == 403

        # 9b. Product Part Process Flowchart CRUD + photo upload + reorder + RBAC
        fc_create_1 = admin.post(
            "/api/v1/specs/products/HT101L/flowchart/steps",
            json={
                "partSlug": "foam_injection",
                "title": "Pre-heat mold to 42C",
                "description": "Apply release wax and verify mold temp.",
                "nodeType": "start",
                "qcCriteria": "40C - 45C",
            },
        )
        assert fc_create_1.status_code == 201
        s1_id = fc_create_1.json()["id"]

        fc_create_2 = admin.post(
            "/api/v1/specs/products/HT101L/flowchart/steps",
            json={
                "partSlug": "foam_injection",
                "title": "Inject Memory Foam",
                "description": "Pour Iso + Polyol mix.",
                "nodeType": "qc_check",
                "qcCriteria": "Total raw weight 940g ± 15g",
            },
        )
        assert fc_create_2.status_code == 201
        s2_id = fc_create_2.json()["id"]

        # Upload photo to step 2 -> auto-optimized to WebP
        fc_photo = admin.post(
            f"/api/v1/specs/products/HT101L/flowchart/steps/{s2_id}/photo",
            files={"file": ("step.png", _make_png_bytes(), "image/png")},
        )
        assert fc_photo.status_code == 200
        assert fc_photo.json()["photoUrl"].endswith(".webp")
        fc_media = admin.get(fc_photo.json()["photoUrl"])
        assert fc_media.status_code == 200
        assert fc_media.headers["content-type"] == "image/webp"

        # Reorder steps
        fc_reord = admin.put(
            "/api/v1/specs/products/HT101L/flowchart/reorder",
            json={"partSlug": "foam_injection", "stepIds": [s2_id, s1_id]},
        )
        assert fc_reord.status_code == 200
        assert [s["id"] for s in fc_reord.json()] == [s2_id, s1_id]

        # Operator can view flowchart, cannot mutate
        assert op.get("/api/v1/specs/products/HT101L/flowchart").status_code == 200
        assert (
            op.post(
                "/api/v1/specs/products/HT101L/flowchart/steps",
                json={"partSlug": "packing", "title": "Hack"},
            ).status_code
            == 403
        )

        # Delete step cleans up cleanly
        assert admin.delete(f"/api/v1/specs/products/HT101L/flowchart/steps/{s2_id}").status_code == 200
        remaining_fc = op.get("/api/v1/specs/products/HT101L/flowchart?part=foam_injection").json()
        assert len(remaining_fc) == 1
        assert remaining_fc[0]["id"] == s1_id
        assert remaining_fc[0]["stepOrder"] == 1

        # List flowchart sources & copy flowchart to another product
        sources = op.get("/api/v1/specs/flowchart/sources")
        assert sources.status_code == 200
        assert any(s["modelCode"] == "HT101L" and s["totalSteps"] == 1 for s in sources.json())

        # Create target product HT101M and copy flowchart from HT101L
        assert admin.put(
            "/api/v1/specs/products/HT101M",
            json={"categorySlug": "pillows", "material": "Memory Foam", "nameEn": "Med Contour Pillow"},
        ).status_code == 200
        copied = admin.post(
            "/api/v1/specs/products/HT101M/flowchart/copy-from",
            json={"sourceModelCode": "HT101L", "partSlug": "foam_injection", "replaceExisting": True},
        )
        assert copied.status_code == 200
        assert len(copied.json()) == 1
        assert copied.json()[0]["title"] == "Pre-heat mold to 42C"

        # 9c. Versioned Brand Brochures (HT & MAX) — Option B storage + WebP preview + RBAC
        import pymupdf

        def _make_pdf_bytes(text: str) -> bytes:
            doc = pymupdf.open()
            page = doc.new_page(width=400, height=560)
            page.insert_text((40, 80), text, fontsize=18)
            data = doc.tobytes()
            doc.close()
            return data

        b1 = admin.post(
            "/api/v1/specs/products/HT101L/brochures",
            data={"brand": "HT", "changeNotes": "Initial HT brochure"},
            files={"file": ("HT101L_HT.pdf", _make_pdf_bytes("HT Medical v1"), "application/pdf")},
        )
        assert b1.status_code == 201
        b1_json = b1.json()
        assert b1_json["version"] == 1
        assert b1_json["isCurrent"] is True
        assert b1_json["previewUrl"].endswith(".webp")
        assert b1_json["originalPdfUrl"] is not None

        # Verify PDF & preview media serving
        pdf_resp = op.get(b1_json["viewPdfUrl"])
        assert pdf_resp.status_code == 200
        assert pdf_resp.headers["content-type"] == "application/pdf"
        prev_resp = op.get(b1_json["previewUrl"])
        assert prev_resp.status_code == 200
        assert prev_resp.headers["content-type"] == "image/webp"

        # Upload v2 for HT -> Option B prunes v1 print original while keeping v1 screen PDF
        b2 = admin.post(
            "/api/v1/specs/products/HT101L/brochures",
            data={"brand": "HT", "changeNotes": "Updated logo"},
            files={"file": ("HT101L_HT_v2.pdf", _make_pdf_bytes("HT Medical v2"), "application/pdf")},
        )
        assert b2.status_code == 201
        assert b2.json()["version"] == 2
        assert b2.json()["originalPdfUrl"] is not None

        b_list = op.get("/api/v1/specs/products/HT101L/brochures?brand=HT").json()
        assert len(b_list) == 2
        v2_row = next(x for x in b_list if x["version"] == 2)
        v1_row = next(x for x in b_list if x["version"] == 1)
        assert v2_row["isCurrent"] is True and v2_row["originalPdfUrl"] is not None
        assert v1_row["isCurrent"] is False and v1_row["originalPdfUrl"] is None
        assert op.get(v1_row["viewPdfUrl"]).status_code == 200  # v1 screen PDF still viewable!

        # Operator cannot upload brochures
        assert (
            op.post(
                "/api/v1/specs/products/HT101L/brochures",
                data={"brand": "MAX"},
                files={"file": ("x.pdf", _make_pdf_bytes("Hack"), "application/pdf")},
            ).status_code
            == 403
        )

        # Catalog summary shows brochureBrands badge
        cards = op.get("/api/v1/specs/products?search=HT101L").json()
        assert "HT" in cards[0]["brochureBrands"]

        # 10. Audit logs recorded all new v3 actions
        logs = admin.get("/api/v1/admin/audit-logs?limit=50")
        assert logs.status_code == 200
        actions = {item["action"] for item in logs.json()["items"]}
        for expected in (
            "spec.imported",
            "spec.updated",
            "photo.uploaded",
            "photo.deleted",
            "material.created",
            "bom.updated",
        ):
            assert expected in actions, f"Missing audit action: {expected}"
