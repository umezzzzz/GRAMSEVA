from flask import Blueprint, g, jsonify, request
from sqlalchemy import func
from app.auth_utils import hash_password, record_audit, require_auth, require_roles
from app.extensions import db
from app.models import (
    AuditLog,
    Complaint,
    ComplaintCategory,
    Department,
    OfficialProfile,
    Role,
    User,
    VolunteerProfile,
)

admin_bp = Blueprint("admin", __name__, url_prefix="/api/v1/admin")


@admin_bp.route("/dashboard", methods=["GET"])
@require_auth
def dashboard_stats():
    """Role-scoped real database statistics (never hardcoded)."""
    user = g.current_user
    role = user.role.name if user.role else "CITIZEN"

    base_query = Complaint.query.filter(Complaint.deleted_at.is_(None))
    if role == "CITIZEN":
        base_query = base_query.filter(Complaint.citizen_id == user.id)
    elif role == "VOLUNTEER":
        base_query = base_query.filter(
            (Complaint.assigned_volunteer_id == user.id)
            | (Complaint.status.in_(["SUBMITTED", "UNDER_REVIEW", "REOPENED"]))
        )
    elif role == "DEPARTMENT_OFFICIAL":
        dept_id = user.official_profile.department_id if user.official_profile else -1
        base_query = base_query.filter(
            (Complaint.assigned_official_id == user.id) | (Complaint.department_id == dept_id)
        )

    total = base_query.count()
    status_rows = (
        base_query.with_entities(Complaint.status, func.count(Complaint.id))
        .group_by(Complaint.status)
        .all()
    )
    status_counts = {s: c for s, c in status_rows}

    category_rows = (
        base_query.join(ComplaintCategory, Complaint.category_id == ComplaintCategory.id)
        .with_entities(ComplaintCategory.name_en, ComplaintCategory.name_kn, func.count(Complaint.id))
        .group_by(ComplaintCategory.id, ComplaintCategory.name_en, ComplaintCategory.name_kn)
        .all()
    )

    dept_rows = (
        base_query.outerjoin(Department, Complaint.department_id == Department.id)
        .with_entities(Department.name_en, func.count(Complaint.id))
        .group_by(Department.name_en)
        .all()
    )

    recent = base_query.order_by(Complaint.created_at.desc()).limit(8).all()

    return (
        jsonify(
            {
                "summary": {
                    "total": total,
                    "submitted": status_counts.get("SUBMITTED", 0),
                    "under_review": status_counts.get("UNDER_REVIEW", 0),
                    "assigned": status_counts.get("ASSIGNED", 0),
                    "in_progress": status_counts.get("IN_PROGRESS", 0),
                    "resolved": status_counts.get("RESOLVED", 0),
                    "rejected": status_counts.get("REJECTED", 0),
                    "reopened": status_counts.get("REOPENED", 0),
                    "pending": status_counts.get("SUBMITTED", 0) + status_counts.get("UNDER_REVIEW", 0),
                },
                "by_status": [{"status": k, "count": v} for k, v in status_counts.items()],
                "by_category": [
                    {"name_en": en, "name_kn": kn, "count": cnt} for en, kn, cnt in category_rows
                ],
                "by_department": [
                    {"department": name or "Unassigned", "count": cnt} for name, cnt in dept_rows
                ],
                "recent_complaints": [c.to_summary_dict() for c in recent],
            }
        ),
        200,
    )


@admin_bp.route("/users", methods=["GET"])
@require_roles("PANCHAYAT_ADMIN", "SUPER_ADMIN")
def list_users():
    role_filter = request.args.get("role")
    query = User.query.filter(User.deleted_at.is_(None))
    if role_filter:
        query = query.join(Role).filter(Role.name == role_filter.upper())
    users = query.order_by(User.created_at.desc()).all()
    return jsonify({"users": [u.to_dict() for u in users]}), 200


@admin_bp.route("/users", methods=["POST"])
@require_roles("PANCHAYAT_ADMIN", "SUPER_ADMIN")
def create_staff_or_user():
    actor_role = g.current_user.role.name if g.current_user.role else ""
    data = request.get_json(silent=True) or {}

    full_name = (data.get("full_name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    phone = (data.get("phone") or "").strip() or None
    password = data.get("password") or ""
    role_name = (data.get("role") or "CITIZEN").strip().upper()
    village = (data.get("village") or "").strip()
    ward = (data.get("ward") or "").strip()
    department_id = data.get("department_id")
    designation = (data.get("designation") or "Department Officer").strip()

    if role_name in ("PANCHAYAT_ADMIN", "SUPER_ADMIN") and actor_role != "SUPER_ADMIN":
        return jsonify({"error": "Only Super Admins can create administrator accounts", "code": "FORBIDDEN"}), 403

    if len(full_name) < 2 or not email or len(password) < 8:
        return jsonify({"error": "Full name, valid email, and password (min 8 chars) are required", "code": "VALIDATION_ERROR"}), 400
    if User.query.filter_by(email=email, deleted_at=None).first():
        return jsonify({"error": "Email already exists", "code": "DUPLICATE_ACCOUNT"}), 409

    role_obj = Role.query.filter_by(name=role_name).first()
    if not role_obj:
        return jsonify({"error": "Invalid role", "code": "VALIDATION_ERROR"}), 400

    user = User(
        full_name=full_name,
        email=email,
        phone=phone,
        password_hash=hash_password(password),
        role_id=role_obj.id,
        village=village,
        ward=ward,
    )
    db.session.add(user)
    db.session.flush()

    if role_name == "VOLUNTEER":
        db.session.add(
            VolunteerProfile(
                user_id=user.id,
                assigned_ward=ward or "Ward 1",
                approval_status="APPROVED",
                approved_by_id=g.current_user.id,
            )
        )
    elif role_name == "DEPARTMENT_OFFICIAL":
        if not department_id or not db.session.get(Department, department_id):
            return jsonify({"error": "Valid department_id is required for Department Official", "code": "VALIDATION_ERROR"}), 400
        db.session.add(
            OfficialProfile(
                user_id=user.id,
                department_id=department_id,
                designation=designation,
            )
        )

    record_audit("ADMIN_USER_CREATED", "User", user.id, {"role": role_name, "email": email})
    db.session.commit()
    return jsonify({"user": user.to_dict()}), 201


@admin_bp.route("/users/<int:user_id>", methods=["PATCH"])
@require_roles("PANCHAYAT_ADMIN", "SUPER_ADMIN")
def update_user(user_id):
    actor_role = g.current_user.role.name if g.current_user.role else ""
    target = User.query.filter_by(id=user_id, deleted_at=None).first()
    if not target:
        return jsonify({"error": "User not found", "code": "NOT_FOUND"}), 404

    data = request.get_json(silent=True) or {}
    if "is_active" in data:
        if target.id == g.current_user.id and not data["is_active"]:
            return jsonify({"error": "You cannot deactivate your own account", "code": "VALIDATION_ERROR"}), 400
        target.is_active = bool(data["is_active"])

    if "role" in data:
        new_role_name = (data["role"] or "").strip().upper()
        if new_role_name in ("PANCHAYAT_ADMIN", "SUPER_ADMIN") and actor_role != "SUPER_ADMIN":
            return jsonify({"error": "Only Super Admins can assign admin roles", "code": "FORBIDDEN"}), 403
        role_obj = Role.query.filter_by(name=new_role_name).first()
        if not role_obj:
            return jsonify({"error": "Invalid role", "code": "VALIDATION_ERROR"}), 400
        target.role_id = role_obj.id

    record_audit("ADMIN_USER_UPDATED", "User", target.id, data)
    db.session.commit()
    return jsonify({"user": target.to_dict()}), 200


@admin_bp.route("/audit-logs", methods=["GET"])
@require_roles("PANCHAYAT_ADMIN", "SUPER_ADMIN")
def list_audit_logs():
    logs = AuditLog.query.order_by(AuditLog.created_at.desc()).limit(100).all()
    return jsonify({"audit_logs": [l.to_dict() for l in logs]}), 200
