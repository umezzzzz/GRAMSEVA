package `in`.edu.kit.gramseva.ui

import android.app.Application
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import `in`.edu.kit.gramseva.GramSevaApp
import `in`.edu.kit.gramseva.data.local.ComplaintDraftEntity
import `in`.edu.kit.gramseva.data.remote.*
import `in`.edu.kit.gramseva.notifications.NotificationHelper
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.MultipartBody
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.ByteArrayOutputStream
import java.util.UUID

data class UiState(
    val isLoading: Boolean = false,
    val isRefreshing: Boolean = false,
    val error: String? = null,
    val message: String? = null,
    val token: String? = null,
    val role: String = "CITIZEN",
    val userName: String = "",
    val userEmail: String = "",
    val userVillage: String = "",
    val language: String = "en",
    val onboardingDone: Boolean = false,
    val notificationsEnabled: Boolean = true,
    val categories: List<CategoryDto> = emptyList(),
    val departments: List<DepartmentDto> = emptyList(),
    val complaints: List<ComplaintDto> = emptyList(),
    val selectedComplaint: ComplaintDto? = null,
    val lastSubmitted: ComplaintDto? = null,
    val dashboard: DashboardSummaryDto? = null,
    val notifications: List<NotificationDto> = emptyList(),
    val volunteers: List<VolunteerDto> = emptyList(),
    val drafts: List<ComplaintDraftEntity> = emptyList()
)

class GramSevaViewModel(application: Application) : AndroidViewModel(application) {
    private val app = application as GramSevaApp
    private val prefs = app.preferences
    private val api = app.api
    private val draftDao = app.database.draftDao()

    private val _state = MutableStateFlow(UiState())
    val state: StateFlow<UiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            combine(
                prefs.tokenFlow,
                prefs.roleFlow,
                prefs.nameFlow,
                prefs.emailFlow,
                prefs.villageFlow
            ) { token, role, name, email, village ->
                listOf(token, role, name, email, village)
            }.collect { vals ->
                _state.update {
                    it.copy(
                        token = vals[0],
                        role = vals[1] ?: "CITIZEN",
                        userName = vals[2] ?: "",
                        userEmail = vals[3] ?: "",
                        userVillage = vals[4] ?: ""
                    )
                }
                if (vals[0] != null) {
                    refreshAll()
                }
            }
        }
        viewModelScope.launch {
            prefs.languageFlow.collect { lang -> _state.update { it.copy(language = lang) } }
        }
        viewModelScope.launch {
            prefs.onboardingDoneFlow.collect { done -> _state.update { it.copy(onboardingDone = done) } }
        }
        viewModelScope.launch {
            prefs.notificationsEnabledFlow.collect { enabled -> _state.update { it.copy(notificationsEnabled = enabled) } }
        }
        viewModelScope.launch {
            draftDao.getAllDrafts().collect { list -> _state.update { it.copy(drafts = list) } }
        }
        loadCatalog()
    }

    fun clearFeedback() {
        _state.update { it.copy(error = null, message = null) }
    }

    fun completeOnboarding() {
        viewModelScope.launch { prefs.setOnboardingDone() }
    }

    fun toggleLanguage() {
        viewModelScope.launch {
            val next = if (_state.value.language == "en") "kn" else "en"
            prefs.setLanguage(next)
        }
    }

    fun setNotificationsEnabled(enabled: Boolean) {
        viewModelScope.launch { prefs.setNotificationsEnabled(enabled) }
    }

    private fun loadCatalog() {
        viewModelScope.launch {
            try {
                val cats = api.getCategories().categories
                val depts = api.getDepartments().departments
                _state.update { it.copy(categories = cats, departments = depts) }
            } catch (_: Exception) {
            }
        }
    }

    fun login(identifier: String, password: String, onSuccess: () -> Unit) {
        viewModelScope.launch {
            _state.update { it.copy(isLoading = true, error = null) }
            try {
                val res = api.login(LoginRequest(identifier.trim(), password))
                prefs.saveSession(
                    token = res.accessToken,
                    role = res.user.role,
                    name = res.user.fullName,
                    email = res.user.email,
                    village = res.user.village
                )
                _state.update { it.copy(isLoading = false) }
                onSuccess()
            } catch (e: Exception) {
                _state.update { it.copy(isLoading = false, error = e.message ?: "Login failed") }
            }
        }
    }

    fun register(
        fullName: String,
        email: String,
        phone: String?,
        village: String,
        ward: String,
        password: String,
        requestedRole: String,
        consentAccepted: Boolean,
        onSuccess: () -> Unit
    ) {
        viewModelScope.launch {
            _state.update { it.copy(isLoading = true, error = null) }
            try {
                val res = api.register(
                    RegisterRequest(
                        fullName = fullName.trim(),
                        email = email.trim(),
                        phone = phone?.takeIf { it.isNotBlank() },
                        password = password,
                        village = village.trim(),
                        ward = ward.trim(),
                        requestedRole = requestedRole,
                        consentAccepted = consentAccepted
                    )
                )
                prefs.saveSession(
                    token = res.accessToken,
                    role = res.user.role,
                    name = res.user.fullName,
                    email = res.user.email,
                    village = res.user.village
                )
                _state.update { it.copy(isLoading = false) }
                onSuccess()
            } catch (e: Exception) {
                _state.update { it.copy(isLoading = false, error = e.message ?: "Registration failed") }
            }
        }
    }

    fun logout() {
        viewModelScope.launch {
            prefs.clearSession()
            _state.update { it.copy(complaints = emptyList(), dashboard = null, notifications = emptyList()) }
        }
    }

    fun refreshAll() {
        val token = _state.value.token ?: return
        val bearer = "Bearer $token"
        viewModelScope.launch {
            _state.update { it.copy(isRefreshing = true) }
            try {
                val dash = api.getDashboard(bearer).summary
                val list = api.getComplaints(bearer).complaints
                val notifs = api.getNotifications(bearer).notifications
                val vols = if (_state.value.role in listOf("PANCHAYAT_ADMIN", "SUPER_ADMIN")) {
                    api.getVolunteers(bearer).volunteers
                } else emptyList()

                _state.update {
                    it.copy(
                        isRefreshing = false,
                        dashboard = dash,
                        complaints = list,
                        notifications = notifs,
                        volunteers = vols
                    )
                }
            } catch (e: Exception) {
                _state.update { it.copy(isRefreshing = false, error = e.message) }
            }
        }
    }

    fun submitComplaint(
        title: String,
        categoryId: Int,
        description: String,
        village: String,
        address: String,
        priority: String,
        latitude: Double?,
        longitude: Double?,
        imageUri: Uri?,
        onSuccess: (ComplaintDto) -> Unit
    ) {
        val token = _state.value.token ?: return
        val bearer = "Bearer $token"
        viewModelScope.launch {
            _state.update { it.copy(isLoading = true, error = null) }
            try {
                val res = api.createComplaint(
                    bearer,
                    CreateComplaintRequest(
                        title = title.trim(),
                        categoryId = categoryId,
                        description = description.trim(),
                        village = village.trim(),
                        address = address.trim(),
                        priority = priority,
                        latitude = latitude,
                        longitude = longitude,
                        idempotencyKey = UUID.randomUUID().toString()
                    )
                )
                if (imageUri != null) {
                    compressAndUpload(bearer, res.complaint.id, imageUri)
                }
                if (_state.value.notificationsEnabled) {
                    NotificationHelper.showNotification(
                        app,
                        res.complaint.id,
                        "Complaint ${res.complaint.referenceId} Submitted",
                        "Registered for ${res.complaint.village}."
                    )
                }
                _state.update { it.copy(isLoading = false, lastSubmitted = res.complaint) }
                refreshAll()
                onSuccess(res.complaint)
            } catch (e: Exception) {
                _state.update { it.copy(isLoading = false, error = e.message ?: "Submission failed") }
            }
        }
    }

    private suspend fun compressAndUpload(bearer: String, complaintId: Int, uri: Uri) {
        try {
            val stream = app.contentResolver.openInputStream(uri) ?: return
            val bitmap = BitmapFactory.decodeStream(stream)
            stream.close()
            if (bitmap != null) {
                val out = ByteArrayOutputStream()
                bitmap.compress(Bitmap.CompressFormat.JPEG, 78, out)
                val bytes = out.toByteArray()
                val reqBody = bytes.toRequestBody("image/jpeg".toMediaTypeOrNull())
                val part = MultipartBody.Part.createFormData("file", "evidence.jpg", reqBody)
                api.uploadAttachment(bearer, complaintId, part)
            }
        } catch (_: Exception) {
        }
    }

    fun saveDraft(
        title: String,
        categoryId: Int,
        description: String,
        village: String,
        address: String,
        priority: String,
        latitude: Double?,
        longitude: Double?
    ) {
        viewModelScope.launch {
            draftDao.insertDraft(
                ComplaintDraftEntity(
                    title = title,
                    categoryId = categoryId,
                    description = description,
                    village = village,
                    address = address,
                    priority = priority,
                    latitude = latitude,
                    longitude = longitude
                )
            )
            _state.update { it.copy(message = "Saved as offline draft") }
        }
    }

    fun deleteDraft(id: Int) {
        viewModelScope.launch { draftDao.deleteDraft(id) }
    }

    fun trackByReference(ref: String) {
        viewModelScope.launch {
            _state.update { it.copy(isLoading = true, error = null) }
            try {
                val res = api.trackComplaint(ref.trim().uppercase())
                _state.update { it.copy(isLoading = false, selectedComplaint = res.complaint) }
            } catch (e: Exception) {
                _state.update { it.copy(isLoading = false, error = "Complaint not found: ${e.message}") }
            }
        }
    }

    fun loadComplaintDetail(id: Int) {
        val token = _state.value.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(isLoading = true, error = null) }
            try {
                val res = api.getComplaintDetail("Bearer $token", id)
                _state.update { it.copy(isLoading = false, selectedComplaint = res.complaint) }
            } catch (e: Exception) {
                _state.update { it.copy(isLoading = false, error = e.message) }
            }
        }
    }

    fun updateComplaintStatus(id: Int, status: String, remarks: String) {
        val token = _state.value.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(isLoading = true, error = null) }
            try {
                val res = api.updateStatus("Bearer $token", id, StatusUpdateRequest(status, remarks))
                _state.update { it.copy(isLoading = false, selectedComplaint = res.complaint, message = "Status updated to $status") }
                refreshAll()
            } catch (e: Exception) {
                _state.update { it.copy(isLoading = false, error = e.message) }
            }
        }
    }

    fun assignDepartment(id: Int, departmentId: Int, priority: String, notes: String) {
        val token = _state.value.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(isLoading = true, error = null) }
            try {
                val res = api.assignComplaint("Bearer $token", id, AssignRequest(departmentId, priority, notes))
                _state.update { it.copy(isLoading = false, selectedComplaint = res.complaint, message = "Assigned to department") }
                refreshAll()
            } catch (e: Exception) {
                _state.update { it.copy(isLoading = false, error = e.message) }
            }
        }
    }

    fun markNotificationRead(id: Int) {
        val token = _state.value.token ?: return
        viewModelScope.launch {
            try {
                api.markNotificationRead("Bearer $token", id)
                refreshAll()
            } catch (_: Exception) {
            }
        }
    }
}
