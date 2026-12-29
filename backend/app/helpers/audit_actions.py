"""Centralized AuditAction enum for append-only activity logging."""

from enum import Enum


class AuditAction(str, Enum):
    # Auth
    AUTH_LOGIN = "auth.login"
    AUTH_PASSWORD_CHANGED = "auth.password_changed"

    # Admin User Management
    USER_CREATED = "user.created"
    USER_UPDATED = "user.updated"
    USER_PASSWORD_RESET = "user.password_reset"
    USER_DELETED = "user.deleted"

    # Production / QC
    SCAN_CREATED = "scan.created"
    SCAN_DELETED = "scan.deleted"
    DEFECT_UPDATED = "defect.updated"
    MODEL_CREATED = "model.created"
    MODEL_UPDATED = "model.updated"
    MODEL_DELETED = "model.deleted"
    MATERIAL_CREATED = "material.created"
    MATERIAL_UPDATED = "material.updated"
    MATERIAL_DELETED = "material.deleted"
    BATCH_CREATED = "batch.created"
    BATCH_UPDATED = "batch.updated"
    BATCH_ARCHIVED = "batch.archived"
    BATCH_RESTORED = "batch.restored"
    BATCH_DELETED = "batch.deleted"
    BOX_CREATED = "box.created"
    BOX_DELETED = "box.deleted"
    REPORT_EXPORTED = "report.exported"
    SETTINGS_UPDATED = "settings.updated"

    # Product Specifications, Photos & Multi-Section Materials
    SPEC_UPDATED = "spec.updated"
    SPEC_IMPORTED = "spec.imported"
    PHOTO_UPLOADED = "photo.uploaded"
    PHOTO_DELETED = "photo.deleted"
    SECTION_CREATED = "section.created"
    SECTION_UPDATED = "section.updated"
    BOM_UPDATED = "bom.updated"

    # Incoming Material Inspection (IQC)
    IQC_TEMPLATE_UPDATED = "iqc.template_updated"
    IQC_INSPECTION_CREATED = "iqc.inspection_created"
    IQC_INSPECTION_DELETED = "iqc.inspection_deleted"
    IQC_EXPORTED = "iqc.exported"
