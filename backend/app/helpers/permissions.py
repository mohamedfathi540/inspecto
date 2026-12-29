"""Centralized RBAC role presets and granular permission registry for Inspecto."""

from enum import Enum
from typing import Dict, List


class UserRole(str, Enum):
    ADMIN = "admin"
    SUPERVISOR = "supervisor"
    OPERATOR = "operator"
    WAREHOUSE = "warehouse"
    VIEWER = "viewer"


class Permission(str, Enum):
    # Print & Scan Workstation
    WORKSTATION_VIEW = "workstation:view"
    SCAN_CREATE = "scan:create"
    SCAN_DELETE = "scan:delete"

    # Warehouse Box Packing
    BOXES_VIEW = "boxes:view"
    BOXES_MANAGE = "boxes:manage"

    # Traceability & Reports
    LOOKUP_VIEW = "lookup:view"
    REPORTS_VIEW = "reports:view"
    REPORTS_EXPORT = "reports:export"

    # Master Data (Models, Raw Materials, Production Batches, Control Sheet)
    MODELS_VIEW = "models:view"
    MODELS_MANAGE = "models:manage"
    MATERIALS_VIEW = "materials:view"
    MATERIALS_MANAGE = "materials:manage"
    SECTIONS_MANAGE = "sections:manage"
    CONTROL_SHEET_VIEW = "control_sheet:view"

    # Product Specifications & Photos
    SPECS_VIEW = "specs:view"
    SPECS_MANAGE = "specs:manage"

    # Incoming Material Inspection (IQC)
    IQC_VIEW = "iqc:view"
    IQC_MANAGE = "iqc:manage"

    # System & Admin
    BACKUP_MANAGE = "backup:manage"
    USERS_MANAGE = "users:manage"


PERMISSION_CATALOG: List[Dict[str, str]] = [
    {
        "key": Permission.WORKSTATION_VIEW.value,
        "label": "View Print & Scan Workstation",
        "group": "QC Inspection",
        "description": "Access the Print & Scan tab and live shift KPIs.",
    },
    {
        "key": Permission.SCAN_CREATE.value,
        "label": "Generate & Scan Barcodes",
        "group": "QC Inspection",
        "description": "Generate piece barcodes, record QC scans, use 1-Scan commands, and log G2/Scrap defect reasons.",
    },
    {
        "key": Permission.SCAN_DELETE.value,
        "label": "Delete / Undo Scans",
        "group": "QC Inspection",
        "description": "Undo last scan (CMD-UNDO), delete piece records, or clear scan history.",
    },
    {
        "key": Permission.BOXES_VIEW.value,
        "label": "View Box Packing",
        "group": "Warehouse Packing",
        "description": "View the Daily Packing Plan and Packed Boxes Log.",
    },
    {
        "key": Permission.BOXES_MANAGE.value,
        "label": "Generate & Delete Box Labels",
        "group": "Warehouse Packing",
        "description": "Generate, print, and delete warehouse carton/box barcode labels.",
    },
    {
        "key": Permission.LOOKUP_VIEW.value,
        "label": "Piece Traceability",
        "group": "Traceability & Reports",
        "description": "Lookup piece barcodes, view raw materials used, and inspect production orders.",
    },
    {
        "key": Permission.REPORTS_VIEW.value,
        "label": "View Reports & Daily Archive",
        "group": "Traceability & Reports",
        "description": "View End-of-Day charts, summaries, and the Daily Production Archive.",
    },
    {
        "key": Permission.REPORTS_EXPORT.value,
        "label": "Export Excel Reports",
        "group": "Traceability & Reports",
        "description": "Download native .xlsx End-of-Day QC reports.",
    },
    {
        "key": Permission.MODELS_VIEW.value,
        "label": "View Models Database",
        "group": "Master Data",
        "description": "Browse product models and standard box quantities.",
    },
    {
        "key": Permission.MODELS_MANAGE.value,
        "label": "Manage Models & Std Box Qty",
        "group": "Master Data",
        "description": "Add, edit, delete product models and update standard box quantities.",
    },
    {
        "key": Permission.MATERIALS_VIEW.value,
        "label": "View Materials & Batches",
        "group": "Master Data",
        "description": "View raw materials library and production order configurations.",
    },
    {
        "key": Permission.MATERIALS_MANAGE.value,
        "label": "Manage Materials & Production Orders",
        "group": "Materials Master",
        "description": "Add, edit, archive, activate, or delete raw materials and production orders.",
    },
    {
        "key": Permission.SECTIONS_MANAGE.value,
        "label": "Manage Factory Material Sections",
        "group": "Materials Master",
        "description": "Create or edit factory material sections and custom field schemas.",
    },
    {
        "key": Permission.SPECS_VIEW.value,
        "label": "View Product Specifications & Photos",
        "group": "Product Specifications",
        "description": "View Product Categories, Full Specs, and Photos.",
    },
    {
        "key": Permission.SPECS_MANAGE.value,
        "label": "Manage Product Specifications & Photos",
        "group": "Product Specifications",
        "description": "Create/edit product specs, upload/delete photos, import XLSM files, and edit product BOM.",
    },
    {
        "key": Permission.IQC_VIEW.value,
        "label": "View Incoming Material Inspection (IQC)",
        "group": "Incoming QC (IQC)",
        "description": "View material acceptance/rejection specs, print & export inspection checklists, and view inspection logs.",
    },
    {
        "key": Permission.IQC_MANAGE.value,
        "label": "Manage IQC Specs & Record Inspections",
        "group": "Incoming QC (IQC)",
        "description": "Edit material approve/reject specs, customize checklists, and record/delete incoming lot inspections.",
    },
    {
        "key": Permission.CONTROL_SHEET_VIEW.value,
        "label": "Control Sheet (A4)",
        "group": "Master Data",
        "description": "Configure and print the laminated A4 1-Scan Command Control Sheet.",
    },
    {
        "key": Permission.BACKUP_MANAGE.value,
        "label": "Backup & Restore Data",
        "group": "Administration",
        "description": "Export and import full JSON database backups.",
    },
    {
        "key": Permission.USERS_MANAGE.value,
        "label": "Manage Users & Permissions",
        "group": "Administration",
        "description": "Create, edit, reset passwords, deactivate, or delete user accounts (Admin only).",
    },
]

ALL_PERMISSIONS: List[Permission] = list(Permission)

ROLE_PRESETS: Dict[UserRole, List[Permission]] = {
    UserRole.ADMIN: ALL_PERMISSIONS,
    UserRole.SUPERVISOR: [
        Permission.WORKSTATION_VIEW,
        Permission.SCAN_CREATE,
        Permission.SCAN_DELETE,
        Permission.BOXES_VIEW,
        Permission.BOXES_MANAGE,
        Permission.LOOKUP_VIEW,
        Permission.REPORTS_VIEW,
        Permission.REPORTS_EXPORT,
        Permission.MODELS_VIEW,
        Permission.MODELS_MANAGE,
        Permission.MATERIALS_VIEW,
        Permission.MATERIALS_MANAGE,
        Permission.SPECS_VIEW,
        Permission.SPECS_MANAGE,
        Permission.IQC_VIEW,
        Permission.IQC_MANAGE,
        Permission.CONTROL_SHEET_VIEW,
        Permission.BACKUP_MANAGE,
    ],
    UserRole.OPERATOR: [
        Permission.WORKSTATION_VIEW,
        Permission.SCAN_CREATE,
        Permission.LOOKUP_VIEW,
        Permission.REPORTS_VIEW,
        Permission.MODELS_VIEW,
        Permission.MATERIALS_VIEW,
        Permission.SPECS_VIEW,
        Permission.IQC_VIEW,
        Permission.CONTROL_SHEET_VIEW,
    ],
    UserRole.WAREHOUSE: [
        Permission.BOXES_VIEW,
        Permission.BOXES_MANAGE,
        Permission.LOOKUP_VIEW,
        Permission.MODELS_VIEW,
        Permission.MATERIALS_VIEW,
        Permission.SPECS_VIEW,
        Permission.IQC_VIEW,
    ],
    UserRole.VIEWER: [
        Permission.LOOKUP_VIEW,
        Permission.REPORTS_VIEW,
        Permission.REPORTS_EXPORT,
        Permission.MODELS_VIEW,
        Permission.MATERIALS_VIEW,
        Permission.SPECS_VIEW,
        Permission.IQC_VIEW,
        Permission.BOXES_VIEW,
    ],
}

VALID_PERMISSION_VALUES = {p.value for p in Permission}


def normalize_permissions(perms: List[str]) -> List[str]:
    """Validate permission keys against Permission enum and return deduplicated sorted list."""
    cleaned = {str(p).strip() for p in (perms or []) if str(p).strip() in VALID_PERMISSION_VALUES}
    return sorted(cleaned)


def get_role_preset_values(role: UserRole) -> List[str]:
    return sorted(p.value for p in ROLE_PRESETS.get(role, []))
