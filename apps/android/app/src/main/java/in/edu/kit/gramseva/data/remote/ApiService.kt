package `in`.edu.kit.gramseva.data.remote

import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.Header
import retrofit2.http.Multipart
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.Part
import retrofit2.http.Path
import retrofit2.http.Query

interface GramSevaApi {
    @POST("api/v1/auth/login")
    suspend fun login(@Body body: LoginRequest): AuthResponse

    @POST("api/v1/auth/register")
    suspend fun register(@Body body: RegisterRequest): AuthResponse

    @GET("api/v1/categories")
    suspend fun getCategories(): CategoriesResponse

    @GET("api/v1/departments")
    suspend fun getDepartments(): DepartmentsResponse

    @GET("api/v1/admin/dashboard")
    suspend fun getDashboard(@Header("Authorization") bearer: String): DashboardResponse

    @GET("api/v1/complaints")
    suspend fun getComplaints(
        @Header("Authorization") bearer: String,
        @Query("status") status: String? = null,
        @Query("search") search: String? = null
    ): ComplaintsListResponse

    @GET("api/v1/complaints/track/{ref}")
    suspend fun trackComplaint(@Path("ref") referenceId: String): ComplaintDetailResponse

    @GET("api/v1/complaints/{id}")
    suspend fun getComplaintDetail(
        @Header("Authorization") bearer: String,
        @Path("id") id: Int
    ): ComplaintDetailResponse

    @POST("api/v1/complaints")
    suspend fun createComplaint(
        @Header("Authorization") bearer: String,
        @Body body: CreateComplaintRequest
    ): ComplaintDetailResponse

    @Multipart
    @POST("api/v1/complaints/{id}/attachments")
    suspend fun uploadAttachment(
        @Header("Authorization") bearer: String,
        @Path("id") id: Int,
        @Part file: MultipartBody.Part
    )

    @PATCH("api/v1/complaints/{id}/status")
    suspend fun updateStatus(
        @Header("Authorization") bearer: String,
        @Path("id") id: Int,
        @Body body: StatusUpdateRequest
    ): ComplaintDetailResponse

    @POST("api/v1/complaints/{id}/assign")
    suspend fun assignComplaint(
        @Header("Authorization") bearer: String,
        @Path("id") id: Int,
        @Body body: AssignRequest
    ): ComplaintDetailResponse

    @GET("api/v1/notifications")
    suspend fun getNotifications(@Header("Authorization") bearer: String): NotificationsResponse

    @PATCH("api/v1/notifications/{id}/read")
    suspend fun markNotificationRead(
        @Header("Authorization") bearer: String,
        @Path("id") id: Int
    )

    @GET("api/v1/volunteers")
    suspend fun getVolunteers(@Header("Authorization") bearer: String): VolunteersResponse
}

object ApiClient {
    fun create(baseUrl: String): GramSevaApi {
        val logging = HttpLoggingInterceptor().apply {
            level = HttpLoggingInterceptor.Level.BASIC
        }
        val client = OkHttpClient.Builder()
            .addInterceptor(logging)
            .build()

        return Retrofit.Builder()
            .baseUrl(baseUrl)
            .client(client)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(GramSevaApi::class.java)
    }
}
