from datetime import datetime, timezone
import os
import secrets
import uuid
from flask import Blueprint, current_app, g, jsonify, request, send_from_directory
from sqlalchemy import or_
from werkzeug.utils import secure_filename
from app.auth_utils import (
    ADMIN_ROLES,
    STAFF_ROLES,
    get_current_user,
    notify_user,
    record_audit,
    require_auth,
    require_roles,
)
from app.extensions import db, limiter
from app.models import (
    COMPLAINT_PRIORITIES,
    COMPLAINT_STATUSES,
    Attachment,
    Complaint,
    ComplaintAssignment,
    ComplaintCategory,
    ComplaintComment,
    ComplaintStatusHistory,
    Department,
    OfficialProfile,
    User,
)

complaints_bp = Blueprint("complaints", __name__, url_prefix="/api/v1/complaints")

ALLOWED_TRANSITIONS = {
    "SUBMITTED": {"UNDER_REVIEW", "ASSIGNED", "REJECTED"},
    "UNDER_REVIEW": {"ASSIGNED", "IN_PROGRESS", "REJECTED"},
    "ASSIGNED": {"IN_PROGRESS", "UNDER_REVIEW", "RESOLVED", "REJECTED"},
    "IN_PROGRESS": {"RESOLVED", "ASSIGNED", "REJECTED"},
    "RESOLVED": {"REOPENED"},
    "REJECTED": {"UNDER_REVIEW"},
    "REOPENED": {"UNDER_REVIEW", "ASSIGNED", "IN_PROGRESS", "RESOLVED"},
}


def generate_reference_id():
    year = datetime.now(timezone.utc).year
    for _ in range(10):
        code = secrets.token_hex(3).upper()
        ref = f"GS-{year}-{code}"
        if not Complaint.query.filter_by(reference_id=ref).first():
            return ref
    return f"GS-{year}-{uuid.uuid4().hex[:8].upper()}"


def can_view_complaint(user: User, complaint: Complaint) -> bool:
    role = user.role.name if user.role else "CITIZEN"
    if role in ADMIN_ROLES:
        return True
    if role == "CITIZEN":
        return complaint.citizen_id == user.id
    if role == "VOLUNTEER":
        return (
            complaint.assigned_volunteer_id == user.id
            or complaint.status in ("SUBMITTED", "UNDER_REVIEW", "REOPENED")
        )
    if role == "DEPARTMENT_OFFICIAL":
        dept_id = user.official_profile.department_id if user.official_profile else None
        return (
            complaint.assigned_official_id == user.id
            or (dept_id is not None and complaint.department_id == dept_id)
        )
    return False


def allowed_file(filename: str) -> bool:
    if "." not in filename:
        return False
    ext = filename.rsplit(".", 1)[1].lower()
    return ext in current_app.config["ALLOWED_EXTENSIONS"]


@complaints_bp.route("", methods=["GET"])
@require_auth
def list_complaints():
    user = g.current_user
    role = user.role.name if user.role else "CITIZEN"

    query = Complaint.query.filter(Complaint.deleted_at.is_(None))

    if role == "CITIZEN":
        query = query.filter(Complaint.citizen_id == user.id)
    elif role == "VOLUNTEER":
        scope = request.args.get("scope", "all")
        if scope == "mine":
            query = query.filter(Complaint.assigned_volunteer_id == user.id)
        elif scope == "queue":
            query = query.filter(Complaint.status.in_(["SUBMITTED", "UNDER_REVIEW", "REOPENED"]))
        else:
            query = query.filter(
                or_(
                    Complaint.assigned_volunteer_id == user.id,
                    Complaint.status.in_(["SUBMITTED", "UNDER_REVIEW", "REOPENED"]),
                )
            )
    elif role == "DEPARTMENT_OFFICIAL":
        dept_id = user.official_profile.department_id if user.official_profile else -1
        query = query.filter(
            or_(
                Complaint.assigned_official_id == user.id,
                Complaint.department_id == dept_id,
            )
        )

    # Filters
    status = request.args.get("status")
    if status and status in COMPLAINT_STATUSES:
        query = query.filter(Complaint.status == status)

    category_id = request.args.get("category_id", type=int)
    if category_id:
        query = query.filter(Complaint.category_id == category_id)

    department_id = request.args.get("department_id", type=int)
    if department_id:
        query = query.filter(Complaint.department_id == department_id)

    priority = request.args.get("priority")
    if priority and priority in COMPLAINT_PRIORITIES:
        query = query.filter(Complaint.priority == priority)

    search = (request.args.get("search") or "").strip()
    if search:
        like_term = f"%{search}%"
        query = query.filter(
            or_(
                Complaint.reference_id.ilike(like_term),
                Complaint.title.ilike(like_term),
                Complaint.village.ilike(like_term),
                Complaint.address.ilike(like_term),
            )
        )

    date_from = request.args.get("date_from")
    if date_from:
        try:
            dt = datetime.fromisoformat(date_from)
            query = query.filter(Complaint.created_at >= dt)
        except ValueError:
            pass

    date_to = request.args.get("date_to")
    if date_to:
        try:
            dt = datetime.fromisoformat(date_to)
            query = query.filter(Complaint.created_at <= dt)
        except ValueError:
            pass

    sort = request.args.get("sort", "newest")
    if sort == "oldest":
        query = query.order_by(Complaint.created_at.asc())
    else:
        query = query.order_by(Complaint.created_at.desc())

    page = max(1, request.args.get("page", 1, type=int))
    per_page = min(100, max(1, request.args.get("per_page", 20, type=int)))
    pagination = query.paginate(page=page, per_page=per_page, error_out=False)

    return (
        jsonify(
            {
                "complaints": [c.to_summary_dict() for c in pagination.items],
                "pagination": {
                    "page": pagination.page,
                    "per_page": pagination.per_page,
                    "total": pagination.total,
                    "pages": pagination.pages,
                },
            }
        ),
        200,
    )


@complaints_bp.route("/track/<string:reference_id>", methods=["GET"])
@limiter.limit("60 per hour")
def track_by_reference(reference_id):
    """Public complaint tracking by reference ID (redacts private citizen info unless authorized)."""
    ref = reference_id.strip().upper()
    complaint = Complaint.query.filter_by(reference_id=ref, deleted_at=None).first()
    if not complaint:
        return jsonify({"error": "No complaint found with that reference ID", "code": "NOT_FOUND"}), 404

    current_user = get_current_user()
    if current_user and can_view_complaint(current_user, complaint):
        include_internal = (current_user.role.name in STAFF_ROLES) if current_user.role else False
        return jsonify({"complaint": complaint.to_detail_dict(include_internal_comments=include_internal), "access": "full"}), 200

    # Public safe view: status, timeline, department, category, village (no citizen PII or internal notes)
    return (
        jsonify(
            {
                "access": "public_summary",
                "complaint": {
                    "reference_id": complaint.reference_id,
                    "title": complaint.title,
                    "category": complaint.category.to_dict() if complaint.category else None,
                    "village": complaint.village,
                    "status": complaint.status,
                    "priority": complaint.priority,
                    "department": complaint.department.to_dict() if complaint.department else None,
                    "resolution_remarks": complaint.resolution_remarks,
                    "rejection_reason": complaint.rejection_reason,
                    "is_demo": complaint.is_demo,
                    "created_at": complaint.created_at.isoformat() if complaint.created_at else None,
                    "updated_at": complaint.updated_at.isoformat() if complaint.updated_at else None,
                    "resolved_at": complaint.resolved_at.isoformat() if complaint.resolved_at else None,
                    "status_history": [h.to_dict() for h in complaint.status_history],
                },
            }
        ),
        200,
    )


@complaints_bp.route("", methods=["POST"])
@require_auth
@limiter.limit("30 per hour")
def create_complaint():
    user = g.current_user
    data = request.get_json(silent=True) or {}

    idempotency_key = (data.get("idempotency_key") or "").strip() or None
    if idempotency_key:
        existing = Complaint.query.filter_by(idempotency_key=idempotency_key, citizen_id=user.id).first()
        if existing:
            return jsonify({"complaint": existing.to_detail_dict(), "duplicate_prevented": True}), 200

    title = (data.get("title") or "").strip()
    description = (data.get("description") or "").strip()
    category_id = data.get("category_id")
    village = (data.get("village") or user.village or "").strip()
    address = (data.get("address") or "").strip()
    latitude = data.get("latitude")
    longitude = data.get("longitude")
    priority = (data.get("priority") or "MEDIUM").strip().upper()

    if len(title) < 5 or len(title) > 180:
        return jsonify({"error": "Title must be between 5 and 180 characters", "code": "VALIDATION_ERROR"}), 400
    if len(description) < 15:
        return jsonify({"error": "Please provide a detailed description (at least 15 characters)", "code": "VALIDATION_ERROR"}), 400
    if not category_id:
        return jsonify({"error": "Complaint category is required", "code": "VALIDATION_ERROR"}), 400
    category = db.session.get(ComplaintCategory, category_id)
    if not category:
        return jsonify({"error": "Invalid complaint category", "code": "VALIDATION_ERROR"}), 400
    if len(village) < 2:
        return jsonify({"error": "Village or locality is required", "code": "VALIDATION_ERROR"}), 400
    if len(address) < 5:
        return jsonify({"error": "Address or location description is required", "code": "VALIDATION_ERROR"}), 400
    if priority not in COMPLAINT_PRIORITIES:
        priority = "MEDIUM"

    if latitude is not None:
        try:
            latitude = float(latitude)
            if not (-90 <= latitude <= 90):
                raise ValueError
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid latitude value", "code": "VALIDATION_ERROR"}), 400
    if longitude is not None:
        try:
            longitude = float(longitude)
            if not (-180 <= longitude <= 180):
                raise ValueError
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid longitude value", "code": "VALIDATION_ERROR"}), 400

    complaint = Complaint(
        reference_id=generate_reference_id(),
        title=title,
        description=description,
        category_id=category.id,
        citizen_id=user.id,
        department_id=category.default_department_id,
        village=village,
        address=address,
        latitude=latitude,
        longitude=longitude,
        priority=priority,
        status="SUBMITTED",
        idempotency_key=idempotency_key,
    )
    db.session.add(complaint)
    db.session.flush()

    history = ComplaintStatusHistory(
        complaint_id=complaint.id,
        from_status=None,
        to_status="SUBMITTED",
        changed_by_id=user.id,
        remarks="Complaint submitted by citizen via GramSeva portal.",
    )
    db.session.add(history)

    notify_user(
        user.id,
        f"Complaint {complaint.reference_id} Submitted",
        f"Your complaint '{complaint.title}' has been registered and is awaiting volunteer review.",
        "SUBMISSION",
        complaint.id,
    )
    record_audit("COMPLAINT_CREATED", "Complaint", complaint.id, {"reference_id": complaint.reference_id})
    db.session.commit()

    return jsonify({"complaint": complaint.to_detail_dict()}), 201


@complaints_bp.route("/<int:complaint_id>", methods=["GET"])
@require_auth
def get_complaint(complaint_id):
    complaint = Complaint.query.filter_by(id=complaint_id, deleted_at=None).first()
    if not complaint:
        return jsonify({"error": "Complaint not found", "code": "NOT_FOUND"}), 404
    if not can_view_complaint(g.current_user, complaint):
        return jsonify({"error": "Access denied to this complaint record", "code": "FORBIDDEN"}), 403

    include_internal = (g.current_user.role.name in STAFF_ROLES) if g.current_user.role else False
    return jsonify({"complaint": complaint.to_detail_dict(include_internal_comments=include_internal)}), 200


@complaints_bp.route("/<int:complaint_id>/status", methods=["PATCH"])
@require_auth
def update_complaint_status(complaint_id):
    user = g.current_user
    role = user.role.name if user.role else "CITIZEN"
    complaint = Complaint.query.filter_by(id=complaint_id, deleted_at=None).first()
    if not complaint:
        return jsonify({"error": "Complaint not found", "code": "NOT_FOUND"}), 404

    data = request.get_json(silent=True) or {}
    new_status = (data.get("status") or "").strip().upper()
    remarks = (data.get("remarks") or "").strip()

    if new_status not in COMPLAINT_STATUSES:
        return jsonify({"error": "Invalid complaint status", "code": "VALIDATION_ERROR"}), 400

    # Role-based transition permissions
    if role == "CITIZEN":
        if complaint.citizen_id != user.id:
            return jsonify({"error": "Forbidden", "code": "FORBIDDEN"}), 403
        if new_status != "REOPENED" or complaint.status != "RESOLVED":
            return jsonify({"error": "Citizens can only reopen a resolved complaint", "code": "FORBIDDEN"}), 403
        if len(remarks) < 5:
            return jsonify({"error": "Please explain why the complaint is being reopened", "code": "VALIDATION_ERROR"}), 400
    elif role == "VOLUNTEER":
        if not can_view_complaint(user, complaint):
            return jsonify({"error": "Forbidden", "code": "FORBIDDEN"}), 403
        if new_status not in ("UNDER_REVIEW", "ASSIGNED", "IN_PROGRESS"):
            return jsonify({"error": "Volunteers can move complaints to Under Review, Assigned, or In Progress only", "code": "FORBIDDEN"}), 403
    elif role == "DEPARTMENT_OFFICIAL":
        if not can_view_complaint(user, complaint):
            return jsonify({"error": "Forbidden", "code": "FORBIDDEN"}), 403
        if new_status not in ("IN_PROGRESS", "RESOLVED", "REJECTED"):
            return jsonify({"error": "Officials can update status to In Progress, Resolved, or Rejected", "code": "FORBIDDEN"}), 403
    elif role not in ADMIN_ROLES:
        return jsonify({"error": "Forbidden", "code": "FORBIDDEN"}), 403

    if new_status == complaint.status:
        return jsonify({"error": f"Complaint is already in {new_status} status", "code": "VALIDATION_ERROR"}), 400

    allowed = ALLOWED_TRANSITIONS.get(complaint.status, set())
    if new_status not in allowed:
        return (
            jsonify(
                {
                    "error": f"Cannot transition directly from {complaint.status} to {new_status}",
                    "code": "INVALID_TRANSITION",
                }
            ),
            400,
        )

    if new_status == "REJECTED" and len(remarks) < 10:
        return jsonify({"error": "A detailed explanation (min 10 chars) is mandatory when rejecting a complaint", "code": "VALIDATION_ERROR"}), 400

    old_status = complaint.status
    complaint.status = new_status
    if new_status == "RESOLVED":
        complaint.resolved_at = datetime.now(timezone.utc)
        if remarks:
            complaint.resolution_remarks = remarks
    elif new_status == "REJECTED":
        complaint.rejection_reason = remarks
    elif new_status == "REOPENED":
        complaint.resolved_at = None

    history = ComplaintStatusHistory(
        complaint_id=complaint.id,
        from_status=old_status,
        to_status=new_status,
        changed_by_id=user.id,
        remarks=remarks or f"Status updated from {old_status} to {new_status}",
    )
    db.session.add(history)

    notify_user(
        complaint.citizen_id,
        f"Complaint {complaint.reference_id}: {new_status.replace('_', ' ').title()}",
        remarks or f"Status changed from {old_status} to {new_status}.",
        "STATUS_UPDATE",
        complaint.id,
    )
    record_audit(
        "COMPLAINT_STATUS_CHANGED",
        "Complaint",
        complaint.id,
        {"from": old_status, "to": new_status, "remarks": remarks},
    )
    db.session.commit()

    include_internal = role in STAFF_ROLES
    return jsonify({"complaint": complaint.to_detail_dict(include_internal_comments=include_internal)}), 200


@complaints_bp.route("/<int:complaint_id>/assign", methods=["POST"])
@require_roles("VOLUNTEER", "PANCHAYAT_ADMIN", "SUPER_ADMIN")
def assign_complaint(complaint_id):
    user = g.current_user
    role = user.role.name if user.role else ""
    complaint = Complaint.query.filter_by(id=complaint_id, deleted_at=None).first()
    if not complaint:
        return jsonify({"error": "Complaint not found", "code": "NOT_FOUND"}), 404

    data = request.get_json(silent=True) or {}
    department_id = data.get("department_id")
    official_id = data.get("official_id")
    volunteer_id = data.get("volunteer_id")
    priority = (data.get("priority") or "").strip().upper()
    notes = (data.get("notes") or "").strip()

    if priority and priority in COMPLAINT_PRIORITIES:
        complaint.priority = priority

    if department_id is not None:
        dept = db.session.get(Department, department_id)
        if not dept:
            return jsonify({"error": "Invalid department", "code": "VALIDATION_ERROR"}), 400
        complaint.department_id = dept.id

    if official_id is not None:
        official = OfficialProfile.query.filter_by(user_id=official_id).first()
        if not official:
            return jsonify({"error": "Selected user is not a registered department official", "code": "VALIDATION_ERROR"}), 400
        complaint.assigned_official_id = official_id
        if not department_id:
            complaint.department_id = official.department_id

    if volunteer_id is not None:
        if role not in ADMIN_ROLES and volunteer_id != user.id:
            return jsonify({"error": "Only administrators can assign other volunteers", "code": "FORBIDDEN"}), 403
        vol = db.session.get(User, volunteer_id)
        if not vol or not vol.role or vol.role.name != "VOLUNTEER":
            return jsonify({"error": "Selected user is not an active volunteer", "code": "VALIDATION_ERROR"}), 400
        complaint.assigned_volunteer_id = volunteer_id

    assignment = ComplaintAssignment(
        complaint_id=complaint.id,
        assigned_by_id=user.id,
        volunteer_id=volunteer_id,
        department_id=complaint.department_id,
        official_id=official_id,
        notes=notes,
    )
    db.session.add(assignment)

    if complaint.status in ("SUBMITTED", "UNDER_REVIEW", "REOPENED") and (complaint.department_id or complaint.assigned_official_id):
        old_status = complaint.status
        complaint.status = "ASSIGNED"
        db.session.add(
            ComplaintStatusHistory(
                complaint_id=complaint.id,
                from_status=old_status,
                to_status="ASSIGNED",
                changed_by_id=user.id,
                remarks=notes or "Complaint assigned to responsible department/official.",
            )
        )

    if complaint.assigned_official_id:
        notify_user(
            complaint.assigned_official_id,
            f"New Assignment: {complaint.reference_id}",
            f"You have been assigned complaint '{complaint.title}' ({complaint.village}).",
            "ASSIGNMENT",
            complaint.id,
        )
    notify_user(
        complaint.citizen_id,
        f"Complaint {complaint.reference_id} Assigned",
        "Your complaint has been forwarded to the responsible Panchayat department.",
        "ASSIGNMENT",
        complaint.id,
    )

    record_audit(
        "COMPLAINT_ASSIGNED",
        "Complaint",
        complaint.id,
        {"department_id": complaint.department_id, "official_id": official_id, "volunteer_id": volunteer_id},
    )
    db.session.commit()

    return jsonify({"complaint": complaint.to_detail_dict(include_internal_comments=True)}), 200


@complaints_bp.route("/<int:complaint_id>/comments", methods=["POST"])
@require_auth
def add_comment(complaint_id):
    user = g.current_user
    role = user.role.name if user.role else "CITIZEN"
    complaint = Complaint.query.filter_by(id=complaint_id, deleted_at=None).first()
    if not complaint:
        return jsonify({"error": "Complaint not found", "code": "NOT_FOUND"}), 404
    if not can_view_complaint(user, complaint):
        return jsonify({"error": "Forbidden", "code": "FORBIDDEN"}), 403

    data = request.get_json(silent=True) or {}
    body = (data.get("body") or "").strip()
    is_internal = bool(data.get("is_internal", False))

    if len(body) < 2:
        return jsonify({"error": "Comment cannot be empty", "code": "VALIDATION_ERROR"}), 400
    if is_internal and role not in STAFF_ROLES:
        is_internal = False

    comment = ComplaintComment(
        complaint_id=complaint.id,
        author_id=user.id,
        body=body,
        is_internal=is_internal,
    )
    db.session.add(comment)

    if not is_internal and user.id != complaint.citizen_id:
        notify_user(
            complaint.citizen_id,
            f"New Update on {complaint.reference_id}",
            body[:180],
            "COMMENT",
            complaint.id,
        )

    record_audit("COMPLAINT_COMMENT_ADDED", "Complaint", complaint.id, {"is_internal": is_internal})
    db.session.commit()
    return jsonify({"comment": comment.to_dict()}), 201


@complaints_bp.route("/<int:complaint_id>/attachments", methods=["POST"])
@require_auth
def upload_attachment(complaint_id):
    user = g.current_user
    complaint = Complaint.query.filter_by(id=complaint_id, deleted_at=None).first()
    if not complaint:
        return jsonify({"error": "Complaint not found", "code": "NOT_FOUND"}), 404
    if not can_view_complaint(user, complaint):
        return jsonify({"error": "Forbidden", "code": "FORBIDDEN"}), 403

    if "file" not in request.files:
        return jsonify({"error": "No file provided", "code": "VALIDATION_ERROR"}), 400
    file = request.files["file"]
    if not file or not file.filename:
        return jsonify({"error": "Empty filename", "code": "VALIDATION_ERROR"}), 400
    if not allowed_file(file.filename):
        return jsonify({"error": "Unsupported file type. Allowed: png, jpg, jpeg, webp", "code": "INVALID_FILE_TYPE"}), 400

    original = secure_filename(file.filename)
    ext = original.rsplit(".", 1)[1].lower()
    stored_name = f"{uuid.uuid4().hex}.{ext}"

    upload_dir = current_app.config["UPLOAD_FOLDER"]
    os.makedirs(upload_dir, exist_ok=True)
    save_path = os.path.join(upload_dir, stored_name)
    file.save(save_path)
    file_size = os.path.getsize(save_path)

    attachment = Attachment(
        complaint_id=complaint.id,
        uploaded_by_id=user.id,
        stored_filename=stored_name,
        original_filename=original,
        mime_type=file.mimetype or f"image/{ext}",
        file_size=file_size,
    )
    db.session.add(attachment)
    record_audit("ATTACHMENT_UPLOADED", "Complaint", complaint.id, {"filename": original})
    db.session.commit()

    return jsonify({"attachment": attachment.to_dict()}), 201


@complaints_bp.route("/<int:complaint_id>/attachments/<string:public_token>", methods=["GET"])
@require_auth
def get_attachment(complaint_id, public_token):
    """Serve evidence securely only to authorized users for that complaint."""
    complaint = Complaint.query.filter_by(id=complaint_id, deleted_at=None).first()
    if not complaint:
        return jsonify({"error": "Complaint not found", "code": "NOT_FOUND"}), 404
    if not can_view_complaint(g.current_user, complaint):
        return jsonify({"error": "Forbidden", "code": "FORBIDDEN"}), 403

    attachment = Attachment.query.filter_by(complaint_id=complaint_id, public_token=public_token).first()
    if not attachment:
        return jsonify({"error": "Attachment not found", "code": "NOT_FOUND"}), 404

    return send_from_directory(current_app.config["UPLOAD_FOLDER"], attachment.stored_filename)
