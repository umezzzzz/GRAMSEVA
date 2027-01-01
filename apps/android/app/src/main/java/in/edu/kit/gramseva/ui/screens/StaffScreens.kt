package `in`.edu.kit.gramseva.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import `in`.edu.kit.gramseva.data.remote.ComplaintDto
import `in`.edu.kit.gramseva.ui.UiState
import `in`.edu.kit.gramseva.ui.theme.*

@Composable
fun StaffDashboardScreen(
    state: UiState,
    onUpdateStatus: (Int, String, String) -> Unit,
    onAssignDept: (Int, Int, String, String) -> Unit,
    onRefresh: () -> Unit
) {
    var selected by remember { mutableStateOf<ComplaintDto?>(null) }
    var remarks by remember { mutableStateOf("") }

    LazyColumn(
        modifier = Modifier.fillMaxSize().background(CivicSurface).padding(Spacing.sm),
        verticalArrangement = Arrangement.spacedBy(Spacing.sm)
    ) {
        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text("${state.role} Workspace", style = MaterialTheme.typography.headlineMedium)
                TextButton(onClick = onRefresh) { Text("Refresh") }
            }
        }

        item {
            state.dashboard?.let { d ->
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    StatTile("Total", d.total, Modifier.weight(1f))
                    StatTile("Pending", d.pending, Modifier.weight(1f))
                    StatTile("Resolved", d.resolved, Modifier.weight(1f))
                }
            }
        }

        if (state.volunteers.isNotEmpty()) {
            item {
                Text("Volunteers (${state.volunteers.size})", style = MaterialTheme.typography.titleMedium)
            }
            items(state.volunteers) { v ->
                Card(modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = CivicCard)) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text(v.fullName ?: "Volunteer", fontWeight = FontWeight.SemiBold)
                        Text("${v.assignedWard} • ${v.approvalStatus}", style = MaterialTheme.typography.bodyMedium, color = CivicTextSecondary)
                    }
                }
            }
        }

        item {
            Text("Managed Complaints (${state.complaints.size})", style = MaterialTheme.typography.titleMedium)
        }

        items(state.complaints) { c ->
            ComplaintCard(c = c, onClick = { selected = c })
        }
    }

    selected?.let { c ->
        AlertDialog(
            onDismissRequest = { selected = null },
            title = { Text(c.referenceId) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(c.title, fontWeight = FontWeight.SemiBold)
                    Text("Current Status: ${c.status}")
                    OutlinedTextField(
                        value = remarks,
                        onValueChange = { remarks = it },
                        label = { Text("Remarks / Notes") }
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        OutlinedButton(onClick = {
                            onUpdateStatus(c.id, "UNDER_REVIEW", remarks.ifBlank { "Reviewed via mobile" })
                            selected = null
                        }) { Text("Review") }
                        OutlinedButton(onClick = {
                            onUpdateStatus(c.id, "IN_PROGRESS", remarks.ifBlank { "Work started" })
                            selected = null
                        }) { Text("In Progress") }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Button(onClick = {
                            onUpdateStatus(c.id, "RESOLVED", remarks.ifBlank { "Resolved by Panchayat" })
                            selected = null
                        }) { Text("Resolve") }
                        state.departments.firstOrNull()?.let { d ->
                            OutlinedButton(onClick = {
                                onAssignDept(c.id, d.id, c.priority, remarks.ifBlank { "Forwarded to ${d.nameEn}" })
                                selected = null
                            }) { Text("Assign ${d.code}") }
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { selected = null }) { Text("Close") }
            }
        )
    }
}
