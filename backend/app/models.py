from datetime import datetime, timezone
import uuid
from sqlalchemy import Index
from app.extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class Role(db.Model):
    __tablename__ = "roles"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(40), unique=True, nullable=False, index=True)
    description = db.Column(db.String(255), nullable=False, default="")

    permissions = db.relationship("Permission", secondary="role_permissions", lazy="joined")


class Permission(db.Model):
    __tablename__ = "permissions"

    id = db.Column(db.Integer, primary_key=True)
    code = db.Column(db.String(80), unique=True, nullable=False)
    description = db.Column(db.String(255), nullable=False, default="")


class RolePermission(db.Model):
    __tablename__ = "role_permissions"

    role_id = db.Column(db.Integer, db.ForeignKey("roles.id", ondelete="CASCADE"), primary_key=True)
    permission_id = db.Column(db.Integer, db.ForeignKey("permissions.id", ondelete="CASCADE"), primary_key=True)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(160), unique=True, nullable=False, index=True)
    phone = db.Column(db.String(20), unique=True, nullable=True, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role_id = db.Column(db.Integer, db.ForeignKey("roles.id"), nullable=False, index=True)
    village = db.Column(db.String(120), nullable=False, default="")
    ward = db.Column(db.String(60), nullable=False, default="")
    preferred_language = db.Column(db.String(10), nullable=False, default="en")
    notifications_enabled = db.Column(db.Boolean, nullable=False, default=True)
    consent_accepted = db.Column(db.Boolean, nullable=False, default=True)
    consent_timestamp = db.Column(db.DateTime(timezone=True), nullable=True)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    reset_token = db.Column(db.String(128), nullable=True)
    reset_token_expires = db.Column(db.DateTime(timezone=True), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)
    deleted_at = db.Column(db.DateTime(timezone=True), nullable=True)

    role = db.relationship("Role", lazy="joined")
    volunteer_profile = db.relationship(
        "VolunteerProfile",
        foreign_keys="VolunteerProfile.user_id",
        back_populates="user",
        uselist=False,
    )
    official_profile = db.relationship(
        "OfficialProfile",
        foreign_keys="OfficialProfile.user_id",
        back_populates="user",
        uselist=False,
    )

    def to_dict(self):
        return {
            "id": self.id,
            "full_name": self.full_name,
            "email": self.email,
            "phone": self.phone,
            "role": self.role.name if self.role else "CITIZEN",
            "village": self.village,
            "ward": self.ward,
            "preferred_language": self.preferred_language,
            "notifications_enabled": self.notifications_enabled,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Department(db.Model):
    __tablename__ = "departments"

    id = db.Column(db.Integer, primary_key=True)
    code = db.Column(db.String(30), unique=True, nullable=False, index=True)
    name_en = db.Column(db.String(120), nullable=False)
    name_kn = db.Column(db.String(160), nullable=False)
    description = db.Column(db.String(400), nullable=False, default="")
    contact_email = db.Column(db.String(160), nullable=True)
    head_official_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    head_official = db.relationship("User", foreign_keys=[head_official_id])

    def to_dict(self):
        return {
            "id": self.id,
            "code": self.code,
            "name_en": self.name_en,
            "name_kn": self.name_kn,
            "description": self.description,
            "contact_email": self.contact_email,
            "head_official_id": self.head_official_id,
            "head_official_name": self.head_official.full_name if self.head_official else None,
            "is_active": self.is_active,
        }


class VolunteerProfile(db.Model):
    __tablename__ = "volunteers"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    assigned_ward = db.Column(db.String(80), nullable=False, default="Ward 1")
    approval_status = db.Column(db.String(20), nullable=False, default="PENDING", index=True)  # PENDING, APPROVED, REJECTED
    responsibilities = db.Column(db.String(300), nullable=False, default="Field verification and citizen assistance")
    approved_by_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    user = db.relationship("User", foreign_keys=[user_id], back_populates="volunteer_profile")
    approved_by = db.relationship("User", foreign_keys=[approved_by_id])

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "full_name": self.user.full_name if self.user else None,
            "email": self.user.email if self.user else None,
            "phone": self.user.phone if self.user else None,
            "village": self.user.village if self.user else None,
            "assigned_ward": self.assigned_ward,
            "approval_status": self.approval_status,
            "responsibilities": self.responsibilities,
            "is_active": self.user.is_active if self.user else False,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class OfficialProfile(db.Model):
    __tablename__ = "officials"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    department_id = db.Column(db.Integer, db.ForeignKey("departments.id"), nullable=False, index=True)
    designation = db.Column(db.String(120), nullable=False, default="Department Officer")
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    user = db.relationship("User", foreign_keys=[user_id], back_populates="official_profile")
    department = db.relationship("Department", foreign_keys=[department_id])

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "full_name": self.user.full_name if self.user else None,
            "email": self.user.email if self.user else None,
            "department_id": self.department_id,
            "department_name": self.department.name_en if self.department else None,
            "designation": self.designation,
            "is_active": self.user.is_active if self.user else False,
        }


class ComplaintCategory(db.Model):
    __tablename__ = "complaint_categories"

    id = db.Column(db.Integer, primary_key=True)
    slug = db.Column(db.String(40), unique=True, nullable=False, index=True)
    name_en = db.Column(db.String(100), nullable=False)
    name_kn = db.Column(db.String(140), nullable=False)
    description_en = db.Column(db.String(300), nullable=False, default="")
    description_kn = db.Column(db.String(400), nullable=False, default="")
    icon = db.Column(db.String(40), nullable=False, default="civic")
    default_department_id = db.Column(db.Integer, db.ForeignKey("departments.id"), nullable=True)

    default_department = db.relationship("Department")

    def to_dict(self):
        return {
            "id": self.id,
            "slug": self.slug,
            "name_en": self.name_en,
            "name_kn": self.name_kn,
            "description_en": self.description_en,
            "description_kn": self.description_kn,
            "icon": self.icon,
            "default_department_id": self.default_department_id,
        }


COMPLAINT_STATUSES = (
    "SUBMITTED",
    "UNDER_REVIEW",
    "ASSIGNED",
    "IN_PROGRESS",
    "RESOLVED",
    "REJECTED",
    "REOPENED",
)

COMPLAINT_PRIORITIES = ("LOW", "MEDIUM", "HIGH", "URGENT")


class Complaint(db.Model):
    __tablename__ = "complaints"

    id = db.Column(db.Integer, primary_key=True)
    reference_id = db.Column(db.String(24), unique=True, nullable=False, index=True)
    title = db.Column(db.String(180), nullable=False)
    description = db.Column(db.Text, nullable=False)
    category_id = db.Column(db.Integer, db.ForeignKey("complaint_categories.id"), nullable=False, index=True)
    citizen_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    department_id = db.Column(db.Integer, db.ForeignKey("departments.id"), nullable=True, index=True)
    assigned_volunteer_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True, index=True)
    assigned_official_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True, index=True)

    village = db.Column(db.String(120), nullable=False, index=True)
    address = db.Column(db.String(300), nullable=False)
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)

    priority = db.Column(db.String(20), nullable=False, default="MEDIUM", index=True)
    status = db.Column(db.String(24), nullable=False, default="SUBMITTED", index=True)
    resolution_remarks = db.Column(db.Text, nullable=True)
    rejection_reason = db.Column(db.Text, nullable=True)
    is_demo = db.Column(db.Boolean, nullable=False, default=False)
    idempotency_key = db.Column(db.String(64), unique=True, nullable=True)

    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, index=True)
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)
    resolved_at = db.Column(db.DateTime(timezone=True), nullable=True)
    deleted_at = db.Column(db.DateTime(timezone=True), nullable=True)

    category = db.relationship("ComplaintCategory", lazy="joined")
    citizen = db.relationship("User", foreign_keys=[citizen_id], lazy="joined")
    department = db.relationship("Department", foreign_keys=[department_id], lazy="joined")
    assigned_volunteer = db.relationship("User", foreign_keys=[assigned_volunteer_id], lazy="joined")
    assigned_official = db.relationship("User", foreign_keys=[assigned_official_id], lazy="joined")

    status_history = db.relationship(
        "ComplaintStatusHistory",
        back_populates="complaint",
        order_by="ComplaintStatusHistory.created_at.asc()",
        cascade="all, delete-orphan",
    )
    comments = db.relationship(
        "ComplaintComment",
        back_populates="complaint",
        order_by="ComplaintComment.created_at.asc()",
        cascade="all, delete-orphan",
    )
    attachments = db.relationship(
        "Attachment",
        back_populates="complaint",
        order_by="Attachment.created_at.asc()",
        cascade="all, delete-orphan",
    )

    __table_args__ = (
        Index("ix_complaints_status_created", "status", "created_at"),
    )

    def to_summary_dict(self):
        return {
            "id": self.id,
            "reference_id": self.reference_id,
            "title": self.title,
            "category": self.category.to_dict() if self.category else None,
            "village": self.village,
            "address": self.address,
            "priority": self.priority,
            "status": self.status,
            "department": self.department.to_dict() if self.department else None,
            "citizen_name": self.citizen.full_name if self.citizen else None,
            "assigned_volunteer_name": self.assigned_volunteer.full_name if self.assigned_volunteer else None,
            "assigned_official_name": self.assigned_official.full_name if self.assigned_official else None,
            "is_demo": self.is_demo,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
            "resolved_at": self.resolved_at.isoformat() if self.resolved_at else None,
        }

    def to_detail_dict(self, include_internal_comments=False):
        data = self.to_summary_dict()
        data.update(
            {
                "description": self.description,
                "latitude": self.latitude,
                "longitude": self.longitude,
                "resolution_remarks": self.resolution_remarks,
                "rejection_reason": self.rejection_reason,
                "citizen_id": self.citizen_id,
                "department_id": self.department_id,
                "assigned_volunteer_id": self.assigned_volunteer_id,
                "assigned_official_id": self.assigned_official_id,
                "status_history": [h.to_dict() for h in self.status_history],
                "comments": [
                    c.to_dict()
                    for c in self.comments
                    if include_internal_comments or not c.is_internal
                ],
                "attachments": [a.to_dict() for a in self.attachments],
            }
        )
        return data


class ComplaintAssignment(db.Model):
    __tablename__ = "complaint_assignments"

    id = db.Column(db.Integer, primary_key=True)
    complaint_id = db.Column(db.Integer, db.ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False, index=True)
    assigned_by_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    volunteer_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    department_id = db.Column(db.Integer, db.ForeignKey("departments.id"), nullable=True)
    official_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    notes = db.Column(db.String(400), nullable=False, default="")
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    assigned_by = db.relationship("User", foreign_keys=[assigned_by_id])
    volunteer = db.relationship("User", foreign_keys=[volunteer_id])
    department = db.relationship("Department", foreign_keys=[department_id])
    official = db.relationship("User", foreign_keys=[official_id])

    def to_dict(self):
        return {
            "id": self.id,
            "complaint_id": self.complaint_id,
            "assigned_by": self.assigned_by.full_name if self.assigned_by else None,
            "volunteer_name": self.volunteer.full_name if self.volunteer else None,
            "department_name": self.department.name_en if self.department else None,
            "official_name": self.official.full_name if self.official else None,
            "notes": self.notes,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class ComplaintStatusHistory(db.Model):
    __tablename__ = "complaint_status_history"

    id = db.Column(db.Integer, primary_key=True)
    complaint_id = db.Column(db.Integer, db.ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False, index=True)
    from_status = db.Column(db.String(24), nullable=True)
    to_status = db.Column(db.String(24), nullable=False)
    changed_by_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    remarks = db.Column(db.Text, nullable=False, default="")
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    complaint = db.relationship("Complaint", back_populates="status_history")
    changed_by = db.relationship("User", foreign_keys=[changed_by_id], lazy="joined")

    def to_dict(self):
        return {
            "id": self.id,
            "from_status": self.from_status,
            "to_status": self.to_status,
            "changed_by": self.changed_by.full_name if self.changed_by else "System",
            "changed_by_role": self.changed_by.role.name if self.changed_by and self.changed_by.role else None,
            "remarks": self.remarks,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class ComplaintComment(db.Model):
    __tablename__ = "complaint_comments"

    id = db.Column(db.Integer, primary_key=True)
    complaint_id = db.Column(db.Integer, db.ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False, index=True)
    author_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    body = db.Column(db.Text, nullable=False)
    is_internal = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    complaint = db.relationship("Complaint", back_populates="comments")
    author = db.relationship("User", foreign_keys=[author_id], lazy="joined")

    def to_dict(self):
        return {
            "id": self.id,
            "author_id": self.author_id,
            "author_name": self.author.full_name if self.author else "Unknown",
            "author_role": self.author.role.name if self.author and self.author.role else None,
            "body": self.body,
            "is_internal": self.is_internal,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Attachment(db.Model):
    __tablename__ = "attachments"

    id = db.Column(db.Integer, primary_key=True)
    public_token = db.Column(db.String(40), unique=True, nullable=False, default=lambda: uuid.uuid4().hex)
    complaint_id = db.Column(db.Integer, db.ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False, index=True)
    uploaded_by_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    stored_filename = db.Column(db.String(200), nullable=False)
    original_filename = db.Column(db.String(200), nullable=False)
    mime_type = db.Column(db.String(80), nullable=False)
    file_size = db.Column(db.Integer, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    complaint = db.relationship("Complaint", back_populates="attachments")

    def to_dict(self):
        return {
            "id": self.id,
            "public_token": self.public_token,
            "original_filename": self.original_filename,
            "mime_type": self.mime_type,
            "file_size": self.file_size,
            "url": f"/api/v1/complaints/{self.complaint_id}/attachments/{self.public_token}",
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Notification(db.Model):
    __tablename__ = "notifications"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    complaint_id = db.Column(db.Integer, db.ForeignKey("complaints.id", ondelete="SET NULL"), nullable=True)
    title = db.Column(db.String(160), nullable=False)
    message = db.Column(db.String(400), nullable=False)
    type = db.Column(db.String(40), nullable=False, default="STATUS_UPDATE")
    is_read = db.Column(db.Boolean, nullable=False, default=False, index=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "complaint_id": self.complaint_id,
            "title": self.title,
            "message": self.message,
            "type": self.type,
            "is_read": self.is_read,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class AuditLog(db.Model):
    __tablename__ = "audit_logs"

    id = db.Column(db.Integer, primary_key=True)
    actor_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True, index=True)
    action = db.Column(db.String(80), nullable=False, index=True)
    entity_type = db.Column(db.String(60), nullable=False)
    entity_id = db.Column(db.String(60), nullable=True)
    details = db.Column(db.Text, nullable=False, default="{}")
    ip_address = db.Column(db.String(64), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, index=True)

    actor = db.relationship("User", foreign_keys=[actor_id])

    def to_dict(self):
        return {
            "id": self.id,
            "actor_id": self.actor_id,
            "actor_name": self.actor.full_name if self.actor else "System",
            "action": self.action,
            "entity_type": self.entity_type,
            "entity_id": self.entity_id,
            "details": self.details,
            "ip_address": self.ip_address,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
