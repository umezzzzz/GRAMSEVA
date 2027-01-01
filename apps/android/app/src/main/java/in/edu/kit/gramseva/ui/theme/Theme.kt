package `in`.edu.kit.gramseva.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// Strict 60-30-10 Brand Palette
val CivicSurface = Color(0xFFF7F6F2)       // 60% Neutral
val CivicCard = Color(0xFFFFFFFF)
val CivicHairline = Color(0xFFE0DDD2)

val CivicForest = Color(0xFF1B4332)        // 30% Primary Institutional
val CivicForestSoft = Color(0xFFEBF2EE)

val CivicTerracotta = Color(0xFFC85A17)    // 10% Accent Action
val CivicTerracottaSoft = Color(0xFFFDF1EA)

val CivicTextPrimary = Color(0xFF1A2421)
val CivicTextSecondary = Color(0xFF4A5953)
val CivicDanger = Color(0xFF9B2226)

// 8-pt Spacing Tokens
object Spacing {
    val xs = 8.dp
    val sm = 16.dp
    val md = 24.dp
    val lg = 32.dp
    val xl = 48.dp
}

private val GramSevaColors = lightColorScheme(
    primary = CivicForest,
    onPrimary = Color.White,
    primaryContainer = CivicForestSoft,
    onPrimaryContainer = CivicForest,
    secondary = CivicTerracotta,
    onSecondary = Color.White,
    secondaryContainer = CivicTerracottaSoft,
    onSecondaryContainer = CivicTerracotta,
    background = CivicSurface,
    onBackground = CivicTextPrimary,
    surface = CivicCard,
    onSurface = CivicTextPrimary,
    surfaceVariant = CivicSurface,
    onSurfaceVariant = CivicTextSecondary,
    outline = CivicHairline,
    error = CivicDanger,
)

private val GramSevaTypography = Typography(
    headlineLarge = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.Bold,
        fontSize = 28.sp,
        lineHeight = 34.sp
    ),
    headlineMedium = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 22.sp,
        lineHeight = 28.sp
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        lineHeight = 22.sp
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 12.sp,
        lineHeight = 16.sp
    )
)

@Composable
fun GramSevaTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = GramSevaColors,
        typography = GramSevaTypography,
        content = content
    )
}
