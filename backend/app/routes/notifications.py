from flask import Blueprint, g, jsonify
from app.auth_utils import require_auth
from app.extensions import db
from app.models import Notification

notifications_bp = Blueprint("notifications", __name__, url_prefix="/api/v1/notifications")


@notifications_bp.route("", methods=["GET"])
@require_auth
def list_notifications():
    notifs = (
        Notification.query.filter_by(user_id=g.current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(50)
        .all()
    )
    unread_count = Notification.query.filter_by(user_id=g.current_user.id, is_read=False).count()
    return jsonify({"notifications": [n.to_dict() for n in notifs], "unread_count": unread_count}), 200


@notifications_bp.route("/<int:notif_id>/read", methods=["PATCH"])
@require_auth
def mark_read(notif_id):
    notif = Notification.query.filter_by(id=notif_id, user_id=g.current_user.id).first()
    if not notif:
        return jsonify({"error": "Notification not found", "code": "NOT_FOUND"}), 404
    notif.is_read = True
    db.session.commit()
    return jsonify({"notification": notif.to_dict()}), 200


@notifications_bp.route("/read-all", methods=["POST"])
@require_auth
def mark_all_read():
    Notification.query.filter_by(user_id=g.current_user.id, is_read=False).update({"is_read": True})
    db.session.commit()
    return jsonify({"message": "All notifications marked as read"}), 200
