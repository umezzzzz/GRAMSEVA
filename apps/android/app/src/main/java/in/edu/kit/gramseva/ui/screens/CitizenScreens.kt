package `in`.edu.kit.gramseva.ui.screens

import android.Manifest
import android.content.pm.PackageManager
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.google.android.gms.location.LocationServices
import `in`.edu.kit.gramseva.data.remote.ComplaintDto
import `in`.edu.kit.gramseva.ui.UiState
import `in`.edu.kit.gramseva.ui.theme.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CitizenHomeScreen(
    state: UiState,
    onRefresh: () -> Unit,
    onOpenSubmit: () -> Unit,
    onOpenComplaint: (Int) -> Unit
) {
    PullToRefreshBox(
        isRefreshing = state.isRefreshing,
        onRefresh = onRefresh,
        modifier = Modifier
            .fillMaxSize()
            .background(CivicSurface)
    ) {
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(Spacing.sm),
            verticalArrangement = Arrangement.spacedBy(Spacing.sm)
        ) {
            item {
                Text(
                    if (state.language == "kn") "ನಮಸ್ಕಾರ, ${state.userName}" else "Hello, ${state.userName}",
                    style = MaterialTheme.typography.headlineMedium
                )
                Text(
                    "${state.userVillage} • ${state.role}",
                    style = MaterialTheme.typography.bodyMedium,
                    color = CivicTextSecondary
                )
            }

            item {
                state.dashboard?.let { d ->
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        StatTile("Total", d.total, Modifier.weight(1f))
                        StatTile("Pending", d.pending, Modifier.weight(1f))
                        StatTile("Active", d.inProgress + d.assigned, Modifier.weight(1f))
                        StatTile("Resolved", d.resolved, Modifier.weight(1f))
                    }
                }
            }

            item {
                Button(
                    onClick = onOpenSubmit,
                    colors = ButtonDefaults.buttonColors(containerColor = CivicTerracotta),
                    modifier = Modifier.fillMaxWidth().height(50.dp),
                    shape = RoundedCornerShape(10.dp)
                ) {
                    Icon(Icons.Default.Add, contentDescription = null)
                    Spacer(Modifier.width(8.dp))
                    Text(if (state.language == "kn") "ಹೊಸ ದೂರು ದಾಖಲಿಸಿ" else "Register New Complaint")
                }
            }

            if (state.drafts.isNotEmpty()) {
                item {
                    Text("Offline Drafts (${state.drafts.size})", style = MaterialTheme.typography.titleMedium, color = CivicTerracotta)
                }
                items(state.drafts) { draft ->
                    Card(modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = CivicTerracottaSoft)) {
                        Column(modifier = Modifier.padding(Spacing.sm)) {
                            Text(draft.title.ifBlank { "Untitled Draft" }, fontWeight = FontWeight.SemiBold)
                            Text("${draft.village} • ${draft.priority}", style = MaterialTheme.typography.bodyMedium)
                        }
                    }
                }
            }

            item {
                Text(
                    if (state.language == "kn") "ನಿಮ್ಮ ದೂರುಗಳು" else "Recent Complaints",
                    style = MaterialTheme.typography.titleMedium
                )
            }

            if (state.complaints.isEmpty()) {
                item {
                    Card(modifier = Modifier.fillMaxWidth()) {
                        Text(
                            "No complaints submitted yet.",
                            modifier = Modifier.padding(Spacing.md),
                            color = CivicTextSecondary
                        )
                    }
                }
            } else {
                items(state.complaints) { c ->
                    ComplaintCard(c = c, onClick = { onOpenComplaint(c.id) })
                }
            }
        }
    }
}

@Composable
fun StatTile(label: String, value: Int, modifier: Modifier = Modifier) {
    Card(modifier = modifier, colors = CardDefaults.cardColors(containerColor = CivicCard)) {
        Column(modifier = Modifier.padding(12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(value.toString(), style = MaterialTheme.typography.headlineMedium, color = CivicForest)
            Text(label, style = MaterialTheme.typography.labelMedium, color = CivicTextSecondary)
        }
    }
}

@Composable
fun ComplaintCard(c: ComplaintDto, onClick: () -> Unit) {
    Card(
        modifier = Modifier.fillMaxWidth().clickable(onClick = onClick),
        colors = CardDefaults.cardColors(containerColor = CivicCard)
    ) {
        Column(modifier = Modifier.padding(Spacing.sm)) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(c.referenceId, style = MaterialTheme.typography.labelMedium, color = CivicTextSecondary)
                AssistChip(onClick = onClick, label = { Text(c.status) })
            }
            Text(c.title, style = MaterialTheme.typography.titleMedium)
            Spacer(Modifier.height(4.dp))
            Text("${c.village} • ${c.category?.nameEn ?: "General"}", style = MaterialTheme.typography.bodyMedium, color = CivicTextSecondary)
        }
    }
}

@Composable
fun SubmitComplaintScreen(
    state: UiState,
    onSubmit: (String, Int, String, String, String, String, Double?, Double?, Uri?) -> Unit,
    onSaveDraft: (String, Int, String, String, String, String, Double?, Double?) -> Unit,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    var title by remember { mutableStateOf("") }
    var categoryId by remember { mutableStateOf(state.categories.firstOrNull()?.id ?: 1) }
    var description by remember { mutableStateOf("") }
    var village by remember { mutableStateOf(state.userVillage) }
    var address by remember { mutableStateOf("") }
    var priority by remember { mutableStateOf("MEDIUM") }
    var latitude by remember { mutableStateOf<Double?>(null) }
    var longitude by remember { mutableStateOf<Double?>(null) }
    var gpsText by remember { mutableStateOf("") }
    var photoUri by remember { mutableStateOf<Uri?>(null) }

    val imagePicker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        photoUri = uri
    }

    val locationLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) {
            try {
                val fused = LocationServices.getFusedLocationProviderClient(context)
                fused.lastLocation.addOnSuccessListener { loc ->
                    if (loc != null) {
                        latitude = loc.latitude
                        longitude = loc.longitude
                        gpsText = "GPS captured (${"%.4f".format(loc.latitude)}, ${"%.4f".format(loc.longitude)})"
                    } else {
                        gpsText = "GPS unavailable; manual address is sufficient."
                    }
                }
            } catch (_: SecurityException) {
            }
        } else {
            gpsText = "Location permission denied; manual address is sufficient."
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(CivicSurface)
            .padding(Spacing.sm)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(Spacing.xs)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back") }
            Text("Register Complaint", style = MaterialTheme.typography.headlineMedium)
        }

        if (state.error != null) {
            Card(colors = CardDefaults.cardColors(containerColor = Color(0xFFFDECEC)), modifier = Modifier.fillMaxWidth()) {
                Text(state.error, color = CivicDanger, modifier = Modifier.padding(Spacing.sm))
            }
        }

        OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Complaint Title") }, modifier = Modifier.fillMaxWidth())

        Text("Category", style = MaterialTheme.typography.labelMedium)
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            state.categories.take(3).forEach { cat ->
                FilterChip(
                    selected = categoryId == cat.id,
                    onClick = { categoryId = cat.id },
                    label = { Text(if (state.language == "kn") cat.nameKn else cat.nameEn) }
                )
            }
        }
        if (state.categories.size > 3) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                state.categories.drop(3).forEach { cat ->
                    FilterChip(
                        selected = categoryId == cat.id,
                        onClick = { categoryId = cat.id },
                        label = { Text(if (state.language == "kn") cat.nameKn else cat.nameEn) }
                    )
                }
            }
        }

        OutlinedTextField(
            value = description,
            onValueChange = { description = it },
            label = { Text("Detailed Description (min 15 chars)") },
            minLines = 3,
            modifier = Modifier.fillMaxWidth()
        )
        OutlinedTextField(value = village, onValueChange = { village = it }, label = { Text("Village / Locality") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(value = address, onValueChange = { address = it }, label = { Text("Address / Landmark") }, modifier = Modifier.fillMaxWidth())

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(
                onClick = {
                    val hasPerm = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                    if (hasPerm) locationLauncher.launch(Manifest.permission.ACCESS_FINE_LOCATION)
                    else locationLauncher.launch(Manifest.permission.ACCESS_FINE_LOCATION)
                },
                modifier = Modifier.weight(1f)
            ) {
                Icon(Icons.Default.LocationOn, contentDescription = null)
                Spacer(Modifier.width(4.dp))
                Text("Optional GPS")
            }
            OutlinedButton(
                onClick = { imagePicker.launch("image/*") },
                modifier = Modifier.weight(1f)
            ) {
                Icon(Icons.Default.PhotoCamera, contentDescription = null)
                Spacer(Modifier.width(4.dp))
                Text(if (photoUri != null) "Photo Selected" else "Attach Photo")
            }
        }
        if (gpsText.isNotBlank()) {
            Text(gpsText, style = MaterialTheme.typography.bodyMedium, color = CivicTextSecondary)
        }

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(
                onClick = { onSaveDraft(title, categoryId, description, village, address, priority, latitude, longitude) },
                modifier = Modifier.weight(1f)
            ) {
                Text("Save Draft")
            }
            Button(
                onClick = { onSubmit(title, categoryId, description, village, address, priority, latitude, longitude, photoUri) },
                enabled = !state.isLoading && title.length >= 5 && description.length >= 15 && village.isNotBlank() && address.length >= 5,
                modifier = Modifier.weight(1f),
                colors = ButtonDefaults.buttonColors(containerColor = CivicTerracotta)
            ) {
                Text(if (state.isLoading) "Sending..." else "Submit")
            }
        }
    }
}

@Composable
fun ConfirmationScreen(complaint: ComplaintDto?, onTrack: (String) -> Unit, onHome: () -> Unit) {
    Column(
        modifier = Modifier.fillMaxSize().background(CivicSurface).padding(Spacing.md),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Icon(Icons.Default.CheckCircle, contentDescription = null, tint = CivicForest, modifier = Modifier.size(64.dp))
        Spacer(Modifier.height(Spacing.sm))
        Text("Complaint Submitted", style = MaterialTheme.typography.headlineMedium)
        Spacer(Modifier.height(Spacing.xs))
        Text(
            complaint?.referenceId ?: "GS-2026",
            style = MaterialTheme.typography.headlineLarge,
            color = CivicTerracotta
        )
        Spacer(Modifier.height(Spacing.md))
        Button(onClick = { complaint?.referenceId?.let(onTrack) }, modifier = Modifier.fillMaxWidth()) {
            Text("Track Complaint")
        }
        Spacer(Modifier.height(Spacing.xs))
        OutlinedButton(onClick = onHome, modifier = Modifier.fillMaxWidth()) {
            Text("Back to Home")
        }
    }
}

@Composable
fun TrackAndDetailScreen(
    state: UiState,
    onSearchRef: (String) -> Unit,
    onReopen: (Int, String) -> Unit
) {
    var refInput by remember { mutableStateOf("") }
    var reopenNotes by remember { mutableStateOf("") }
    val c = state.selectedComplaint

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(CivicSurface)
            .padding(Spacing.sm)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(Spacing.sm)
    ) {
        Text("Track Complaint", style = MaterialTheme.typography.headlineMedium)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(
                value = refInput,
                onValueChange = { refInput = it },
                label = { Text("Reference ID (e.g. GS-2026-DEMO01)") },
                modifier = Modifier.weight(1f),
                singleLine = true
            )
            Button(onClick = { onSearchRef(refInput) }, modifier = Modifier.align(Alignment.CenterVertically)) {
                Text("Go")
            }
        }

        if (c != null) {
            Card(modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = CivicCard)) {
                Column(modifier = Modifier.padding(Spacing.sm), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("${c.referenceId} • ${c.status}", style = MaterialTheme.typography.labelMedium, color = CivicTerracotta)
                    Text(c.title, style = MaterialTheme.typography.titleMedium)
                    c.description?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
                    Text("Village: ${c.village} | Dept: ${c.department?.nameEn ?: "Pending"}", style = MaterialTheme.typography.bodyMedium, color = CivicTextSecondary)
                    c.resolutionRemarks?.let {
                        Text("Resolution: $it", color = CivicForest, fontWeight = FontWeight.SemiBold)
                    }
                }
            }

            c.statusHistory?.let { history ->
                Text("Status History", style = MaterialTheme.typography.titleMedium)
                history.forEach { h ->
                    Card(modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = CivicCard)) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Text("${h.toStatus} • ${h.changedBy}", fontWeight = FontWeight.SemiBold)
                            Text(h.remarks, style = MaterialTheme.typography.bodyMedium, color = CivicTextSecondary)
                        }
                    }
                }
            }

            if (c.status == "RESOLVED" && state.token != null) {
                OutlinedTextField(
                    value = reopenNotes,
                    onValueChange = { reopenNotes = it },
                    label = { Text("Reason to Reopen") },
                    modifier = Modifier.fillMaxWidth()
                )
                Button(
                    onClick = { onReopen(c.id, reopenNotes) },
                    enabled = reopenNotes.length >= 5,
                    colors = ButtonDefaults.buttonColors(containerColor = CivicTerracotta)
                ) {
                    Text("Reopen Complaint")
                }
            }
        }
    }
}

@Composable
fun NotificationsScreen(state: UiState, onMarkRead: (Int) -> Unit) {
    LazyColumn(
        modifier = Modifier.fillMaxSize().background(CivicSurface).padding(Spacing.sm),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        item { Text("Notifications", style = MaterialTheme.typography.headlineMedium) }
        if (state.notifications.isEmpty()) {
            item { Text("No notifications yet.", color = CivicTextSecondary) }
        } else {
            items(state.notifications) { n ->
                Card(
                    modifier = Modifier.fillMaxWidth().clickable { onMarkRead(n.id) },
                    colors = CardDefaults.cardColors(containerColor = if (n.isRead) CivicCard else CivicForestSoft)
                ) {
                    Column(modifier = Modifier.padding(Spacing.sm)) {
                        Text(n.title, fontWeight = FontWeight.SemiBold)
                        Text(n.message, style = MaterialTheme.typography.bodyMedium, color = CivicTextSecondary)
                    }
                }
            }
        }
    }
}

@Composable
fun ProfileSettingsScreen(
    state: UiState,
    onToggleLanguage: () -> Unit,
    onToggleNotifications: (Boolean) -> Unit,
    onLogout: () -> Unit
) {
    Column(
        modifier = Modifier.fillMaxSize().background(CivicSurface).padding(Spacing.sm),
        verticalArrangement = Arrangement.spacedBy(Spacing.sm)
    ) {
        Text("Profile & Settings", style = MaterialTheme.typography.headlineMedium)
        Card(modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = CivicCard)) {
            Column(modifier = Modifier.padding(Spacing.sm), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(state.userName, style = MaterialTheme.typography.titleMedium)
                Text(state.userEmail, color = CivicTextSecondary)
                Text("Role: ${state.role} • Village: ${state.userVillage}", color = CivicTextSecondary)
            }
        }
        Card(modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = CivicCard)) {
            Column(modifier = Modifier.padding(Spacing.sm), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text("Language: ${if (state.language == "kn") "ಕನ್ನಡ (Kannada)" else "English"}")
                    OutlinedButton(onClick = onToggleLanguage) { Text("Switch") }
                }
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text("Push Notifications")
                    Switch(checked = state.notificationsEnabled, onCheckedChange = onToggleNotifications)
                }
            }
        }
        Button(
            onClick = onLogout,
            colors = ButtonDefaults.buttonColors(containerColor = CivicDanger),
            modifier = Modifier.fillMaxWidth()
        ) {
            Text("Sign Out")
        }
    }
}
