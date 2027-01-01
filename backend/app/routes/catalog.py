from flask import Blueprint, jsonify, request
from app.auth_utils import record_audit, require_roles
from app.extensions import db
from app.models import ComplaintCategory, Department, OfficialProfile, User

catalog_bp = Blueprint("catalog", __name__, url_prefix="/api/v1")


@catalog_bp.route("/health", methods=["GET"])
def health_check():
    try:
        db.session.execute(db.text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False
    return (
        jsonify(
            {
                "status": "ok" if db_ok else "degraded",
                "service": "gramseva-api",
                "version": "1.0.0",
                "database": "connected" if db_ok else "disconnected",
            }
        ),
        200 if db_ok else 503,
    )


@catalog_bp.route("/categories", methods=["GET"])
def list_categories():
    categories = ComplaintCategory.query.order_by(ComplaintCategory.id.asc()).all()
    return jsonify({"categories": [c.to_dict() for c in categories]}), 200


@catalog_bp.route("/departments", methods=["GET"])
def list_departments():
    departments = Department.query.filter_by(is_active=True).order_by(Department.id.asc()).all()
    return jsonify({"departments": [d.to_dict() for d in departments]}), 200


@catalog_bp.route("/departments", methods=["POST"])
@require_roles("PANCHAYAT_ADMIN", "SUPER_ADMIN")
def create_department():
    data = request.get_json(silent=True) or {}
    code = (data.get("code") or "").strip().upper()
    name_en = (data.get("name_en") or "").strip()
    name_kn = (data.get("name_kn") or "").strip() or name_en
    description = (data.get("description") or "").strip()
    contact_email = (data.get("contact_email") or "").strip() or None
    head_official_id = data.get("head_official_id")

    if not code or not name_en:
        return jsonify({"error": "Department code and English name are required", "code": "VALIDATION_ERROR"}), 400
    if Department.query.filter_by(code=code).first():
        return jsonify({"error": "Department code already exists", "code": "DUPLICATE_DEPARTMENT"}), 409

    dept = Department(
        code=code,
        name_en=name_en,
        name_kn=name_kn,
        description=description,
        contact_email=contact_email,
        head_official_id=head_official_id,
    )
    db.session.add(dept)
    db.session.flush()
    record_audit("DEPARTMENT_CREATED", "Department", dept.id, {"code": code})
    db.session.commit()
    return jsonify({"department": dept.to_dict()}), 201


@catalog_bp.route("/departments/<int:dept_id>", methods=["PATCH"])
@require_roles("PANCHAYAT_ADMIN", "SUPER_ADMIN")
def update_department(dept_id):
    dept = db.session.get(Department, dept_id)
    if not dept:
        return jsonify({"error": "Department not found", "code": "NOT_FOUND"}), 404

    data = request.get_json(silent=True) or {}
    if "name_en" in data and (data["name_en"] or "").strip():
        dept.name_en = data["name_en"].strip()
    if "name_kn" in data and (data["name_kn"] or "").strip():
        dept.name_kn = data["name_kn"].strip()
    if "description" in data:
        dept.description = (data["description"] or "").strip()
    if "contact_email" in data:
        dept.contact_email = (data["contact_email"] or "").strip() or None
    if "head_official_id" in data:
        dept.head_official_id = data["head_official_id"]
    if "is_active" in data:
        dept.is_active = bool(data["is_active"])

    record_audit("DEPARTMENT_UPDATED", "Department", dept.id)
    db.session.commit()
    return jsonify({"department": dept.to_dict()}), 200


@catalog_bp.route("/officials", methods=["GET"])
@require_roles("VOLUNTEER", "DEPARTMENT_OFFICIAL", "PANCHAYAT_ADMIN", "SUPER_ADMIN")
def list_officials():
    officials = OfficialProfile.query.all()
    return jsonify({"officials": [o.to_dict() for o in officials]}), 200
