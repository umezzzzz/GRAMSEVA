from flask import Blueprint, g, jsonify, request
from app.auth_utils import hash_password, notify_user, record_audit, require_roles
from app.extensions import db
from app.models import Role, User, VolunteerProfile

volunteers_bp = Blueprint("volunteers", __name__, url_prefix="/api/v1/volunteers")


@volunteers_bp.route("", methods=["GET"])
@require_roles("PANCHAYAT_ADMIN", "SUPER_ADMIN")
def list_volunteers():
    status = request.args.get("status")
    query = VolunteerProfile.query
    if status in ("PENDING", "APPROVED", "REJECTED"):
        query = query.filter_by(approval_status=status)
    volunteers = query.order_by(VolunteerProfile.created_at.desc()).all()
    return jsonify({"volunteers": [v.to_dict() for v in volunteers]}), 200


@volunteers_bp.route("", methods=["POST"])
@require_roles("PANCHAYAT_ADMIN", "SUPER_ADMIN")
def create_volunteer():
    data = request.get_json(silent=True) or {}
    full_name = (data.get("full_name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    phone = (data.get("phone") or "").strip() or None
    password = data.get("password") or ""
    village = (data.get("village") or "").strip()
    assigned_ward = (data.get("assigned_ward") or "Ward 1").strip()
    responsibilities = (data.get("responsibilities") or "Field verification and citizen assistance").strip()

    if len(full_name) < 2 or not email or len(password) < 8:
        return jsonify({"error": "Full name, valid email, and password (min 8 chars) are required", "code": "VALIDATION_ERROR"}), 400
    if User.query.filter_by(email=email, deleted_at=None).first():
        return jsonify({"error": "Email already registered", "code": "DUPLICATE_ACCOUNT"}), 409

    vol_role = Role.query.filter_by(name="VOLUNTEER").first()
    user = User(
        full_name=full_name,
        email=email,
        phone=phone,
        password_hash=hash_password(password),
        role_id=vol_role.id,
        village=village,
        ward=assigned_ward,
        is_active=True,
    )
    db.session.add(user)
    db.session.flush()

    vp = VolunteerProfile(
        user_id=user.id,
        assigned_ward=assigned_ward,
        approval_status="APPROVED",
        responsibilities=responsibilities,
        approved_by_id=g.current_user.id,
    )
    db.session.add(vp)
    record_audit("VOLUNTEER_CREATED", "VolunteerProfile", user.id, {"email": email, "ward": assigned_ward})
    db.session.commit()

    return jsonify({"volunteer": vp.to_dict()}), 201


@volunteers_bp.route("/<int:volunteer_id>", methods=["PATCH"])
@require_roles("PANCHAYAT_ADMIN", "SUPER_ADMIN")
def update_volunteer(volunteer_id):
    vp = db.session.get(VolunteerProfile, volunteer_id)
    if not vp:
        return jsonify({"error": "Volunteer not found", "code": "NOT_FOUND"}), 404

    data = request.get_json(silent=True) or {}
    if "approval_status" in data and data["approval_status"] in ("PENDING", "APPROVED", "REJECTED"):
        new_approval = data["approval_status"]
        vp.approval_status = new_approval
        vp.approved_by_id = g.current_user.id
        if new_approval == "APPROVED":
            vol_role = Role.query.filter_by(name="VOLUNTEER").first()
            if vol_role and vp.user:
                vp.user.role_id = vol_role.id
                vp.user.is_active = True
                notify_user(
                    vp.user_id,
                    "Volunteer Application Approved",
                    f"You are now an approved Gram Panchayat Volunteer for {vp.assigned_ward}.",
                    "VOLUNTEER_APPROVAL",
                )
        elif new_approval == "REJECTED":
            citizen_role = Role.query.filter_by(name="CITIZEN").first()
            if citizen_role and vp.user:
                vp.user.role_id = citizen_role.id

    if "assigned_ward" in data and (data["assigned_ward"] or "").strip():
        vp.assigned_ward = data["assigned_ward"].strip()
        if vp.user:
            vp.user.ward = vp.assigned_ward
    if "responsibilities" in data:
        vp.responsibilities = (data["responsibilities"] or "").strip()
    if "is_active" in data and vp.user:
        vp.user.is_active = bool(data["is_active"])
    if "full_name" in data and vp.user and (data["full_name"] or "").strip():
        vp.user.full_name = data["full_name"].strip()

    record_audit("VOLUNTEER_UPDATED", "VolunteerProfile", vp.id, {"status": vp.approval_status})
    db.session.commit()
    return jsonify({"volunteer": vp.to_dict()}), 200
