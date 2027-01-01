from datetime import datetime, timedelta, timezone
import secrets
from flask import Blueprint, g, jsonify, request
from sqlalchemy import or_
from app.auth_utils import (
    create_access_token,
    hash_password,
    record_audit,
    require_auth,
    verify_password,
)
from app.extensions import db, limiter
from app.models import Role, User, VolunteerProfile

auth_bp = Blueprint("auth", __name__, url_prefix="/api/v1/auth")


@auth_bp.route("/register", methods=["POST"])
@limiter.limit("20 per hour")
def register():
    data = request.get_json(silent=True) or {}
    full_name = (data.get("full_name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    phone = (data.get("phone") or "").strip() or None
    password = data.get("password") or ""
    village = (data.get("village") or "").strip()
    ward = (data.get("ward") or "").strip()
    preferred_language = (data.get("preferred_language") or "en").strip()
    consent_accepted = bool(data.get("consent_accepted", False))
    requested_role = (data.get("requested_role") or "CITIZEN").strip().upper()

    if not full_name or len(full_name) < 2:
        return jsonify({"error": "Full name is required (min 2 characters)", "code": "VALIDATION_ERROR"}), 400
    if not email or "@" not in email:
        return jsonify({"error": "Valid email address is required", "code": "VALIDATION_ERROR"}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters", "code": "VALIDATION_ERROR"}), 400
    if not consent_accepted:
        return jsonify({"error": "You must accept the Privacy Policy and Data Consent terms", "code": "CONSENT_REQUIRED"}), 400
    if preferred_language not in ("en", "kn"):
        preferred_language = "en"

    # Duplicate account prevention
    filters = [User.email == email]
    if phone:
        filters.append(User.phone == phone)
    existing = User.query.filter(or_(*filters), User.deleted_at.is_(None)).first()
    if existing:
        return jsonify({"error": "An account with this email or phone already exists", "code": "DUPLICATE_ACCOUNT"}), 409

    # Never allow self-registration as ADMIN or OFFICIAL directly; only CITIZEN or pending VOLUNTEER
    citizen_role = Role.query.filter_by(name="CITIZEN").first()
    if not citizen_role:
        return jsonify({"error": "System roles not initialized", "code": "SERVER_ERROR"}), 500

    user = User(
        full_name=full_name,
        email=email,
        phone=phone,
        password_hash=hash_password(password),
        role_id=citizen_role.id,
        village=village,
        ward=ward,
        preferred_language=preferred_language,
        consent_accepted=True,
        consent_timestamp=datetime.now(timezone.utc),
    )
    db.session.add(user)
    db.session.flush()

    volunteer_pending = False
    if requested_role == "VOLUNTEER":
        vp = VolunteerProfile(
            user_id=user.id,
            assigned_ward=ward or "Ward 1",
            approval_status="PENDING",
            responsibilities=(data.get("responsibilities") or "Field verification and citizen assistance").strip(),
        )
        db.session.add(vp)
        volunteer_pending = True

    record_audit("USER_REGISTERED", "User", user.id, {"email": email, "volunteer_requested": volunteer_pending}, actor_id=user.id)
    db.session.commit()

    token = create_access_token(user)
    return (
        jsonify(
            {
                "access_token": token,
                "user": user.to_dict(),
                "volunteer_pending": volunteer_pending,
            }
        ),
        201,
    )


@auth_bp.route("/login", methods=["POST"])
@limiter.limit("40 per hour")
def login():
    data = request.get_json(silent=True) or {}
    identifier = (data.get("email") or data.get("identifier") or "").strip().lower()
    password = data.get("password") or ""

    if not identifier or not password:
        return jsonify({"error": "Email/phone and password are required", "code": "VALIDATION_ERROR"}), 400

    user = User.query.filter(
        or_(User.email == identifier, User.phone == identifier),
        User.deleted_at.is_(None),
    ).first()

    if not user or not verify_password(user.password_hash, password):
        return jsonify({"error": "Invalid credentials", "code": "INVALID_CREDENTIALS"}), 401

    if not user.is_active:
        return jsonify({"error": "Account is deactivated. Contact Gram Panchayat administration.", "code": "ACCOUNT_DISABLED"}), 403

    token = create_access_token(user)
    record_audit("USER_LOGIN", "User", user.id, {"role": user.role.name if user.role else None}, actor_id=user.id)
    db.session.commit()

    return jsonify({"access_token": token, "user": user.to_dict()}), 200


@auth_bp.route("/logout", methods=["POST"])
@require_auth
def logout():
    record_audit("USER_LOGOUT", "User", g.current_user.id)
    db.session.commit()
    return jsonify({"message": "Logged out successfully"}), 200


@auth_bp.route("/me", methods=["GET"])
@require_auth
def me():
    return jsonify({"user": g.current_user.to_dict()}), 200


@auth_bp.route("/forgot-password", methods=["POST"])
@limiter.limit("10 per hour")
def forgot_password():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    if not email:
        return jsonify({"error": "Email is required", "code": "VALIDATION_ERROR"}), 400

    user = User.query.filter_by(email=email, deleted_at=None).first()
    response = {"message": "If an account exists for that email, a password reset token has been generated."}
    if user:
        token = secrets.token_urlsafe(24)
        user.reset_token = token
        user.reset_token_expires = datetime.now(timezone.utc) + timedelta(hours=1)
        record_audit("PASSWORD_RESET_REQUESTED", "User", user.id, actor_id=user.id)
        db.session.commit()
        # In local/academic demo mode without SMTP, return reset_token in non-production debug if needed;
        # we include a demo_reset_hint only when TESTING or DEBUG is enabled.
        from flask import current_app
        if current_app.debug or current_app.testing:
            response["demo_reset_token"] = token
    return jsonify(response), 200


@auth_bp.route("/reset-password", methods=["POST"])
@limiter.limit("15 per hour")
def reset_password():
    data = request.get_json(silent=True) or {}
    token = (data.get("token") or "").strip()
    new_password = data.get("new_password") or ""
    if not token or len(new_password) < 8:
        return jsonify({"error": "Valid reset token and new password (min 8 chars) are required", "code": "VALIDATION_ERROR"}), 400

    user = User.query.filter_by(reset_token=token, deleted_at=None).first()
    if not user or not user.reset_token_expires:
        return jsonify({"error": "Invalid or expired reset token", "code": "INVALID_TOKEN"}), 400

    expires = user.reset_token_expires
    if expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if expires < datetime.now(timezone.utc):
        return jsonify({"error": "Reset token has expired", "code": "EXPIRED_TOKEN"}), 400

    user.password_hash = hash_password(new_password)
    user.reset_token = None
    user.reset_token_expires = None
    record_audit("PASSWORD_RESET_COMPLETED", "User", user.id, actor_id=user.id)
    db.session.commit()
    return jsonify({"message": "Password reset successful. Please sign in with your new password."}), 200
