package `in`.edu.kit.gramseva.data.remote

import com.google.gson.annotations.SerializedName

data class UserDto(
    val id: Int,
    @SerializedName("full_name") val fullName: String,
    val email: String,
    val phone: String?,
    val role: String,
    val village: String,
    val ward: String,
    @SerializedName("preferred_language") val preferredLanguage: String,
    @SerializedName("notifications_enabled") val notificationsEnabled: Boolean
)

data class AuthResponse(
    @SerializedName("access_token") val accessToken: String,
    val user: UserDto
)

data class LoginRequest(val identifier: String, val password: String)

data class RegisterRequest(
    @SerializedName("full_name") val fullName: String,
    val email: String,
    val phone: String?,
    val password: String,
    val village: String,
    val ward: String,
    @SerializedName("requested_role") val requestedRole: String,
    @SerializedName("consent_accepted") val consentAccepted: Boolean
)

data class CategoryDto(
    val id: Int,
    val slug: String,
    @SerializedName("name_en") val nameEn: String,
    @SerializedName("name_kn") val nameKn: String,
    @SerializedName("description_en") val descriptionEn: String,
    @SerializedName("description_kn") val descriptionKn: String
)

data class CategoriesResponse(val categories: List<CategoryDto>)

data class DepartmentDto(
    val id: Int,
    val code: String,
    @SerializedName("name_en") val nameEn: String,
    @SerializedName("name_kn") val nameKn: String
)

data class DepartmentsResponse(val departments: List<DepartmentDto>)

data class StatusHistoryDto(
    val id: Int,
    @SerializedName("from_status") val fromStatus: String?,
    @SerializedName("to_status") val toStatus: String,
    @SerializedName("changed_by") val changedBy: String,
    val remarks: String,
    @SerializedName("created_at") val createdAt: String
)

data class ComplaintDto(
    val id: Int,
    @SerializedName("reference_id") val referenceId: String,
    val title: String,
    val description: String?,
    val category: CategoryDto?,
    val department: DepartmentDto?,
    val village: String,
    val address: String,
    val priority: String,
    val status: String,
    @SerializedName("resolution_remarks") val resolutionRemarks: String?,
    @SerializedName("rejection_reason") val rejectionReason: String?,
    @SerializedName("is_demo") val isDemo: Boolean,
    @SerializedName("created_at") val createdAt: String,
    @SerializedName("status_history") val statusHistory: List<StatusHistoryDto>?
)

data class ComplaintsListResponse(val complaints: List<ComplaintDto>)
data class ComplaintDetailResponse(val complaint: ComplaintDto)

data class CreateComplaintRequest(
    val title: String,
    @SerializedName("category_id") val categoryId: Int,
    val description: String,
    val village: String,
    val address: String,
    val priority: String,
    val latitude: Double?,
    val longitude: Double?,
    @SerializedName("idempotency_key") val idempotencyKey: String
)

data class StatusUpdateRequest(val status: String, val remarks: String)
data class AssignRequest(
    @SerializedName("department_id") val departmentId: Int?,
    val priority: String?,
    val notes: String?
)

data class DashboardSummaryDto(
    val total: Int,
    val pending: Int,
    @SerializedName("in_progress") val inProgress: Int,
    val assigned: Int,
    val resolved: Int,
    val reopened: Int
)

data class DashboardResponse(val summary: DashboardSummaryDto)

data class NotificationDto(
    val id: Int,
    val title: String,
    val message: String,
    @SerializedName("is_read") val isRead: Boolean,
    @SerializedName("created_at") val createdAt: String
)

data class NotificationsResponse(val notifications: List<NotificationDto>)

data class VolunteerDto(
    val id: Int,
    @SerializedName("full_name") val fullName: String?,
    val email: String?,
    @SerializedName("assigned_ward") val assignedWard: String,
    @SerializedName("approval_status") val approvalStatus: String
)

data class VolunteersResponse(val volunteers: List<VolunteerDto>)
