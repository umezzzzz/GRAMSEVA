from datetime import datetime, timezone
from flask import Blueprint, g, jsonify, request
from app.auth_utils import hash_password, record_audit, require_auth, verify_password
from app.extensions import db
from app.models import Complaint

users_bp = Blueprint("users", __name__, url_prefix="/api/v1/users")


@users_bp.route("/profile", methods=["PATCH"])
@require_auth
def update_profile():
    user = g.current_user
    data = request.get_json(silent=True) or {}

    if "full_name" in data:
        name = (data["full_name"] or "").strip()
        if len(name) < 2:
            return jsonify({"error": "Full name must be at least 2 characters", "code": "VALIDATION_ERROR"}), 400
        user.full_name = name
    if "phone" in data:
        phone = (data["phone"] or "").strip() or None
        user.phone = phone
    if "village" in data:
        user.village = (data["village"] or "").strip()
    if "ward" in data:
        user.ward = (data["ward"] or "").strip()
    if "preferred_language" in data and data["preferred_language"] in ("en", "kn"):
        user.preferred_language = data["preferred_language"]
    if "notifications_enabled" in data:
        user.notifications_enabled = bool(data["notifications_enabled"])

    record_audit("PROFILE_UPDATED", "User", user.id)
    db.session.commit()
    return jsonify({"user": user.to_dict()}), 200


@users_bp.route("/change-password", methods=["POST"])
@require_auth
def change_password():
    user = g.current_user
    data = request.get_json(silent=True) or {}
    current_pw = data.get("current_password") or ""
    new_pw = data.get("new_password") or ""

    if not verify_password(user.password_hash, current_pw):
        return jsonify({"error": "Current password is incorrect", "code": "INVALID_CREDENTIALS"}), 400
    if len(new_pw) < 8:
        return jsonify({"error": "New password must be at least 8 characters", "code": "VALIDATION_ERROR"}), 400

    user.password_hash = hash_password(new_pw)
    record_audit("PASSWORD_CHANGED", "User", user.id)
    db.session.commit()
    return jsonify({"message": "Password updated successfully"}), 200


@users_bp.route("/data-deletion-request", methods=["POST"])
@require_auth
def request_data_deletion():
    """DPDP Act 2023 compliance: allow citizen to request account anonymization/deletion."""
    user = g.current_user
    data = request.get_json(silent=True) or {}
    password = data.get("password") or ""
    if not verify_password(user.password_hash, password):
        return jsonify({"error": "Password confirmation required for data deletion", "code": "INVALID_CREDENTIALS"}), 400

    if user.role and user.role.name != "CITIZEN":
        return jsonify({"error": "Staff accounts must be deactivated by a Super Admin", "code": "FORBIDDEN"}), 403

    # Anonymize personal identifiers while preserving anonymized civic complaint records
    anon_suffix = f"deleted_{user.id}_{int(datetime.now(timezone.utc).timestamp())}"
    user.full_name = "Deleted Citizen"
    user.email = f"{anon_suffix}@anonymized.gramseva.local"
    user.phone = None
    user.is_active = False
    user.deleted_at = datetime.now(timezone.utc)

    record_audit("DPDP_DATA_DELETION", "User", user.id, {"anonymized": True})
    db.session.commit()
    return jsonify({"message": "Your personal data has been anonymized and your account has been deactivated."}), 200
