package `in`.edu.kit.gramseva

import android.app.Application
import `in`.edu.kit.gramseva.data.local.AppPreferences
import `in`.edu.kit.gramseva.data.local.GramSevaDatabase
import `in`.edu.kit.gramseva.data.remote.ApiClient
import `in`.edu.kit.gramseva.data.remote.GramSevaApi
import `in`.edu.kit.gramseva.notifications.NotificationHelper

class GramSevaApp : Application() {
    lateinit var preferences: AppPreferences
        private set
    lateinit var database: GramSevaDatabase
        private set
    lateinit var api: GramSevaApi
        private set

    override fun onCreate() {
        super.onCreate()
        preferences = AppPreferences(this)
        database = GramSevaDatabase.getInstance(this)
        api = ApiClient.create(BuildConfig.API_BASE_URL)
        NotificationHelper.createChannels(this)
    }
}
