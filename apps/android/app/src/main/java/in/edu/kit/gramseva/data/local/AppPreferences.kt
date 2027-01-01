package `in`.edu.kit.gramseva.data.local

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "gramseva_prefs")

class AppPreferences(private val context: Context) {
    companion object {
        private val TOKEN_KEY = stringPreferencesKey("auth_token")
        private val ROLE_KEY = stringPreferencesKey("user_role")
        private val NAME_KEY = stringPreferencesKey("user_name")
        private val EMAIL_KEY = stringPreferencesKey("user_email")
        private val VILLAGE_KEY = stringPreferencesKey("user_village")
        private val LANG_KEY = stringPreferencesKey("language")
        private val ONBOARDING_KEY = booleanPreferencesKey("onboarding_done")
        private val NOTIF_KEY = booleanPreferencesKey("notifications_enabled")
    }

    val tokenFlow: Flow<String?> = context.dataStore.data.map { it[TOKEN_KEY] }
    val roleFlow: Flow<String> = context.dataStore.data.map { it[ROLE_KEY] ?: "CITIZEN" }
    val nameFlow: Flow<String> = context.dataStore.data.map { it[NAME_KEY] ?: "" }
    val emailFlow: Flow<String> = context.dataStore.data.map { it[EMAIL_KEY] ?: "" }
    val villageFlow: Flow<String> = context.dataStore.data.map { it[VILLAGE_KEY] ?: "" }
    val languageFlow: Flow<String> = context.dataStore.data.map { it[LANG_KEY] ?: "en" }
    val onboardingDoneFlow: Flow<Boolean> = context.dataStore.data.map { it[ONBOARDING_KEY] ?: false }
    val notificationsEnabledFlow: Flow<Boolean> = context.dataStore.data.map { it[NOTIF_KEY] ?: true }

    suspend fun saveSession(token: String, role: String, name: String, email: String, village: String) {
        context.dataStore.edit { prefs ->
            prefs[TOKEN_KEY] = token
            prefs[ROLE_KEY] = role
            prefs[NAME_KEY] = name
            prefs[EMAIL_KEY] = email
            prefs[VILLAGE_KEY] = village
        }
    }

    suspend fun clearSession() {
        context.dataStore.edit { prefs ->
            prefs.remove(TOKEN_KEY)
            prefs.remove(ROLE_KEY)
            prefs.remove(NAME_KEY)
            prefs.remove(EMAIL_KEY)
        }
    }

    suspend fun setLanguage(lang: String) {
        context.dataStore.edit { it[LANG_KEY] = lang }
    }

    suspend fun setOnboardingDone() {
        context.dataStore.edit { it[ONBOARDING_KEY] = true }
    }

    suspend fun setNotificationsEnabled(enabled: Boolean) {
        context.dataStore.edit { it[NOTIF_KEY] = enabled }
    }
}
