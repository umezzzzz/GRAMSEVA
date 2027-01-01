package `in`.edu.kit.gramseva

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import `in`.edu.kit.gramseva.ui.GramSevaViewModel
import `in`.edu.kit.gramseva.ui.screens.*
import `in`.edu.kit.gramseva.ui.theme.GramSevaTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            GramSevaTheme {
                GramSevaAppRoot()
            }
        }
    }
}

@Composable
fun GramSevaAppRoot(vm: GramSevaViewModel = viewModel()) {
    val state by vm.state.collectAsState()
    val navController = rememberNavController()
    var showSplash by remember { mutableStateOf(true) }

    if (showSplash) {
        SplashScreen(onDone = { showSplash = false })
        return
    }

    if (!state.onboardingDone) {
        OnboardingScreen(onContinue = { vm.completeOnboarding() })
        return
    }

    val isStaff = state.role in listOf("VOLUNTEER", "DEPARTMENT_OFFICIAL", "PANCHAYAT_ADMIN", "SUPER_ADMIN")

    Scaffold(
        bottomBar = {
            if (state.token != null) {
                NavigationBar {
                    NavigationBarItem(
                        selected = false,
                        onClick = { navController.navigate("home") { launchSingleTop = true } },
                        icon = { Icon(Icons.Default.Home, contentDescription = "Home") },
                        label = { Text("Home") }
                    )
                    NavigationBarItem(
                        selected = false,
                        onClick = { navController.navigate("track") { launchSingleTop = true } },
                        icon = { Icon(Icons.Default.Search, contentDescription = "Track") },
                        label = { Text("Track") }
                    )
                    if (isStaff) {
                        NavigationBarItem(
                            selected = false,
                            onClick = { navController.navigate("staff") { launchSingleTop = true } },
                            icon = { Icon(Icons.Default.AdminPanelSettings, contentDescription = "Staff") },
                            label = { Text("Portal") }
                        )
                    }
                    NavigationBarItem(
                        selected = false,
                        onClick = { navController.navigate("notifications") { launchSingleTop = true } },
                        icon = { Icon(Icons.Default.Notifications, contentDescription = "Alerts") },
                        label = { Text("Alerts") }
                    )
                    NavigationBarItem(
                        selected = false,
                        onClick = { navController.navigate("profile") { launchSingleTop = true } },
                        icon = { Icon(Icons.Default.Person, contentDescription = "Profile") },
                        label = { Text("Profile") }
                    )
                }
            }
        }
    ) { padding ->
        NavHost(
            navController = navController,
            startDestination = if (state.token != null) "home" else "login",
            modifier = Modifier.padding(padding)
        ) {
            composable("login") {
                LoginScreen(
                    state = state,
                    onLogin = { id, pw ->
                        vm.login(id, pw) {
                            navController.navigate("home") { popUpTo("login") { inclusive = true } }
                        }
                    },
                    onNavigateRegister = { navController.navigate("register") },
                    onTrackPublic = { navController.navigate("track") }
                )
            }
            composable("register") {
                RegisterScreen(
                    state = state,
                    onRegister = { name, email, phone, village, ward, pw, role, consent ->
                        vm.register(name, email, phone, village, ward, pw, role, consent) {
                            navController.navigate("home") { popUpTo("login") { inclusive = true } }
                        }
                    },
                    onBackToLogin = { navController.popBackStack() }
                )
            }
            composable("home") {
                CitizenHomeScreen(
                    state = state,
                    onRefresh = { vm.refreshAll() },
                    onOpenSubmit = { navController.navigate("submit") },
                    onOpenComplaint = { id ->
                        vm.loadComplaintDetail(id)
                        navController.navigate("track")
                    }
                )
            }
            composable("submit") {
                SubmitComplaintScreen(
                    state = state,
                    onSubmit = { t, cat, desc, v, addr, p, lat, lng, uri ->
                        vm.submitComplaint(t, cat, desc, v, addr, p, lat, lng, uri) {
                            navController.navigate("confirm")
                        }
                    },
                    onSaveDraft = { t, cat, desc, v, addr, p, lat, lng ->
                        vm.saveDraft(t, cat, desc, v, addr, p, lat, lng)
                        navController.popBackStack()
                    },
                    onBack = { navController.popBackStack() }
                )
            }
            composable("confirm") {
                ConfirmationScreen(
                    complaint = state.lastSubmitted,
                    onTrack = { ref ->
                        vm.trackByReference(ref)
                        navController.navigate("track")
                    },
                    onHome = { navController.navigate("home") { popUpTo("home") { inclusive = true } } }
                )
            }
            composable("track") {
                TrackAndDetailScreen(
                    state = state,
                    onSearchRef = { ref -> vm.trackByReference(ref) },
                    onReopen = { id, notes -> vm.updateComplaintStatus(id, "REOPENED", notes) }
                )
            }
            composable("staff") {
                StaffDashboardScreen(
                    state = state,
                    onUpdateStatus = { id, st, rem -> vm.updateComplaintStatus(id, st, rem) },
                    onAssignDept = { id, dId, pr, notes -> vm.assignDepartment(id, dId, pr, notes) },
                    onRefresh = { vm.refreshAll() }
                )
            }
            composable("notifications") {
                NotificationsScreen(state = state, onMarkRead = { vm.markNotificationRead(it) })
            }
            composable("profile") {
                ProfileSettingsScreen(
                    state = state,
                    onToggleLanguage = { vm.toggleLanguage() },
                    onToggleNotifications = { vm.setNotificationsEnabled(it) },
                    onLogout = {
                        vm.logout()
                        navController.navigate("login") { popUpTo(0) { inclusive = true } }
                    }
                )
            }
        }
    }
}
