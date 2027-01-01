from datetime import datetime, timezone
from functools import wraps
import json
import jwt
from flask import current_app, g, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash
from app.extensions import db
from app.models import AuditLog, Notification, User

STAFF_ROLES = {"VOLUNTEER", "DEPARTMENT_OFFICIAL", "PANCHAYAT_ADMIN", "SUPER_ADMIN"}
ADMIN_ROLES = {"PANCHAYAT_ADMIN", "SUPER_ADMIN"}


def hash_password(password: str) -> str:
    return generate_password_hash(password, method="pbkdf2:sha256", salt_length=16)


def verify_password(password_hash: str, password: str) -> bool:
    return check_password_hash(password_hash, password)


def create_access_token(user: User) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user.id),
        "role": user.role.name if user.role else "CITIZEN",
        "iat": now,
        "exp": now + current_app.config["JWT_ACCESS_TOKEN_EXPIRES"],
        "type": "access",
    }
    return jwt.encode(payload, current_app.config["JWT_SECRET_KEY"], algorithm="HS256")


def decode_token(token: str) -> dict:
    return jwt.decode(token, current_app.config["JWT_SECRET_KEY"], algorithms=["HS256"])


def get_current_user():
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return None
    token = auth_header.split(" ", 1)[1].strip()
    if not token:
        return None
    try:
        payload = decode_token(token)
        user_id = int(payload["sub"])
    except Exception:
        return None
    user = db.session.get(User, user_id)
    if not user or not user.is_active or user.deleted_at is not None:
        return None
    return user


def require_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = get_current_user()
        if not user:
            return jsonify({"error": "Authentication required", "code": "UNAUTHORIZED"}), 401
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def require_roles(*allowed_roles):
    def decorator(fn):
        @wraps(fn)
        @require_auth
        def wrapper(*args, **kwargs):
            user_role = g.current_user.role.name if g.current_user.role else ""
            if user_role not in allowed_roles:
                return (
                    jsonify(
                        {
                            "error": "You do not have permission to perform this action",
                            "code": "FORBIDDEN",
                        }
                    ),
                    403,
                )
            return fn(*args, **kwargs)

        return wrapper

    return decorator


def record_audit(action: str, entity_type: str, entity_id=None, details=None, actor_id=None):
    if actor_id is None and hasattr(g, "current_user") and g.current_user:
        actor_id = g.current_user.id
    ip = request.remote_addr if request else None
    entry = AuditLog(
        actor_id=actor_id,
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id) if entity_id is not None else None,
        details=json.dumps(details or {}),
        ip_address=ip,
    )
    db.session.add(entry)


def notify_user(user_id: int, title: str, message: str, notif_type: str = "STATUS_UPDATE", complaint_id=None):
    user = db.session.get(User, user_id)
    if not user or not user.notifications_enabled:
        return
    notif = Notification(
        user_id=user_id,
        complaint_id=complaint_id,
        title=title,
        message=message,
        type=notif_type,
    )
    db.session.add(notif)
