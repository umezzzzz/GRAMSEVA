package `in`.edu.kit.gramseva.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.TrackChanges
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import `in`.edu.kit.gramseva.ui.UiState
import `in`.edu.kit.gramseva.ui.theme.*
import kotlinx.coroutines.delay

@Composable
fun SplashScreen(onDone: () -> Unit) {
    LaunchedEffect(Unit) {
        delay(900)
        onDone()
    }
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(CivicForest),
        contentAlignment = Alignment.Center
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
                text = "GRAMSEVA",
                style = MaterialTheme.typography.headlineLarge,
                color = Color.White
            )
            Spacer(modifier = Modifier.height(Spacing.xs))
            Text(
                text = "Digital Complaint Portal for Gram Panchayats",
                style = MaterialTheme.typography.bodyMedium,
                color = Color(0xFFCFE0D7)
            )
        }
    }
}

@Composable
fun OnboardingScreen(onContinue: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(CivicSurface)
            .padding(Spacing.md)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        Column {
            Spacer(modifier = Modifier.height(Spacing.lg))
            Text("GRAMSEVA", style = MaterialTheme.typography.labelMedium, color = CivicTerracotta)
            Spacer(modifier = Modifier.height(Spacing.xs))
            Text(
                "Transparent civic governance for every village.",
                style = MaterialTheme.typography.headlineLarge,
                color = CivicTextPrimary
            )
            Spacer(modifier = Modifier.height(Spacing.md))

            listOf(
                Triple(Icons.Default.CheckCircle, "Report Civic Issues", "Submit water, streetlight, sanitation, drainage, and road complaints in seconds."),
                Triple(Icons.Default.VerifiedUser, "Volunteer & Official Review", "Gram Panchayat volunteers verify and route issues to responsible departments."),
                Triple(Icons.Default.TrackChanges, "Real-Time Reference Tracking", "Track every stage from submission to resolution with full history.")
            ).forEach { (icon, title, desc) ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = Spacing.xs),
                    verticalAlignment = Alignment.Top
                ) {
                    Icon(icon, contentDescription = null, tint = CivicForest, modifier = Modifier.size(28.dp))
                    Spacer(modifier = Modifier.width(Spacing.sm))
                    Column {
                        Text(title, style = MaterialTheme.typography.titleMedium)
                        Text(desc, style = MaterialTheme.typography.bodyMedium, color = CivicTextSecondary)
                    }
                }
            }
        }

        Button(
            onClick = onContinue,
            modifier = Modifier
                .fillMaxWidth()
                .height(52.dp),
            shape = RoundedCornerShape(10.dp)
        ) {
            Text("Get Started")
        }
    }
}

@Composable
fun LoginScreen(
    state: UiState,
    onLogin: (String, String) -> Unit,
    onNavigateRegister: () -> Unit,
    onTrackPublic: () -> Unit
) {
    var identifier by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(CivicSurface)
            .padding(Spacing.md)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.Center
    ) {
        Text("Sign in to GRAMSEVA", style = MaterialTheme.typography.headlineMedium)
        Spacer(modifier = Modifier.height(Spacing.xs))
        Text("Citizens, Volunteers, Officials & Administrators", style = MaterialTheme.typography.bodyMedium, color = CivicTextSecondary)
        Spacer(modifier = Modifier.height(Spacing.md))

        if (state.error != null) {
            Card(colors = CardDefaults.cardColors(containerColor = Color(0xFFFDECEC)), modifier = Modifier.fillMaxWidth()) {
                Text(state.error, color = CivicDanger, modifier = Modifier.padding(Spacing.sm))
            }
            Spacer(modifier = Modifier.height(Spacing.sm))
        }

        OutlinedTextField(
            value = identifier,
            onValueChange = { identifier = it },
            label = { Text("Email or Phone") },
            modifier = Modifier.fillMaxWidth(),
            singleLine = true
        )
        Spacer(modifier = Modifier.height(Spacing.sm))
        OutlinedTextField(
            value = password,
            onValueChange = { password = it },
            label = { Text("Password") },
            visualTransformation = PasswordVisualTransformation(),
            modifier = Modifier.fillMaxWidth(),
            singleLine = true
        )
        Spacer(modifier = Modifier.height(Spacing.md))

        Button(
            onClick = { onLogin(identifier, password) },
            enabled = !state.isLoading && identifier.isNotBlank() && password.isNotBlank(),
            modifier = Modifier
                .fillMaxWidth()
                .height(50.dp),
            shape = RoundedCornerShape(10.dp)
        ) {
            if (state.isLoading) CircularProgressIndicator(color = Color.White, modifier = Modifier.size(20.dp))
            else Text("Sign In")
        }

        Spacer(modifier = Modifier.height(Spacing.sm))
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            TextButton(onClick = onNavigateRegister) { Text("Create Account") }
            TextButton(onClick = onTrackPublic) { Text("Track by Ref ID") }
        }

        Spacer(modifier = Modifier.height(Spacing.md))
        Text("Demo Accounts (GramSeva@2026):", style = MaterialTheme.typography.labelMedium, color = CivicTextSecondary)
        Spacer(modifier = Modifier.height(Spacing.xs))
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf(
                "Citizen" to "citizen@gramseva.demo",
                "Volunteer" to "volunteer@gramseva.demo",
                "Admin" to "admin@gramseva.demo"
            ).forEach { (label, email) ->
                OutlinedButton(
                    onClick = {
                        identifier = email
                        password = "GramSeva@2026"
                    },
                    modifier = Modifier.weight(1f)
                ) {
                    Text(label, fontWeight = FontWeight.SemiBold)
                }
            }
        }
    }
}

@Composable
fun RegisterScreen(
    state: UiState,
    onRegister: (String, String, String?, String, String, String, String, Boolean) -> Unit,
    onBackToLogin: () -> Unit
) {
    var fullName by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var village by remember { mutableStateOf("") }
    var ward by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var role by remember { mutableStateOf("CITIZEN") }
    var consent by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(CivicSurface)
            .padding(Spacing.md)
            .verticalScroll(rememberScrollState())
    ) {
        Text("Create Account", style = MaterialTheme.typography.headlineMedium)
        Spacer(modifier = Modifier.height(Spacing.sm))

        if (state.error != null) {
            Card(colors = CardDefaults.cardColors(containerColor = Color(0xFFFDECEC)), modifier = Modifier.fillMaxWidth()) {
                Text(state.error, color = CivicDanger, modifier = Modifier.padding(Spacing.sm))
            }
            Spacer(modifier = Modifier.height(Spacing.sm))
        }

        OutlinedTextField(value = fullName, onValueChange = { fullName = it }, label = { Text("Full Name") }, modifier = Modifier.fillMaxWidth())
        Spacer(modifier = Modifier.height(Spacing.xs))
        OutlinedTextField(value = email, onValueChange = { email = it }, label = { Text("Email") }, modifier = Modifier.fillMaxWidth())
        Spacer(modifier = Modifier.height(Spacing.xs))
        OutlinedTextField(value = phone, onValueChange = { phone = it }, label = { Text("Phone (Optional)") }, modifier = Modifier.fillMaxWidth())
        Spacer(modifier = Modifier.height(Spacing.xs))
        OutlinedTextField(value = village, onValueChange = { village = it }, label = { Text("Village / Locality") }, modifier = Modifier.fillMaxWidth())
        Spacer(modifier = Modifier.height(Spacing.xs))
        OutlinedTextField(value = ward, onValueChange = { ward = it }, label = { Text("Ward Number") }, modifier = Modifier.fillMaxWidth())
        Spacer(modifier = Modifier.height(Spacing.xs))
        OutlinedTextField(
            value = password,
            onValueChange = { password = it },
            label = { Text("Password (min 8 chars)") },
            visualTransformation = PasswordVisualTransformation(),
            modifier = Modifier.fillMaxWidth()
        )
        Spacer(modifier = Modifier.height(Spacing.sm))

        Row(verticalAlignment = Alignment.CenterVertically) {
            RadioButton(selected = role == "CITIZEN", onClick = { role = "CITIZEN" })
            Text("Citizen")
            Spacer(modifier = Modifier.width(Spacing.sm))
            RadioButton(selected = role == "VOLUNTEER", onClick = { role = "VOLUNTEER" })
            Text("Volunteer")
        }

        Row(verticalAlignment = Alignment.CenterVertically) {
            Checkbox(checked = consent, onCheckedChange = { consent = it })
            Text("I accept the DPDP Privacy Policy & consent terms", style = MaterialTheme.typography.bodyMedium)
        }

        Spacer(modifier = Modifier.height(Spacing.sm))
        Button(
            onClick = { onRegister(fullName, email, phone, village, ward, password, role, consent) },
            enabled = !state.isLoading && fullName.isNotBlank() && email.isNotBlank() && password.length >= 8 && consent,
            modifier = Modifier.fillMaxWidth().height(50.dp),
            shape = RoundedCornerShape(10.dp)
        ) {
            Text("Register")
        }
        TextButton(onClick = onBackToLogin, modifier = Modifier.align(Alignment.CenterHorizontally)) {
            Text("Already have an account? Sign In")
        }
    }
}
