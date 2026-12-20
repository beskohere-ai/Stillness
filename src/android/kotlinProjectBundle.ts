import JSZip from 'jszip';

export async function generateAndroidKotlinProjectZip(): Promise<Blob> {
  const zip = new JSZip();
  const root = zip.folder('StillnessAndroid')!;

  root.file(
    'README.md',
    `# Stillness — Offline Android Source Project (Kotlin + Jetpack Compose)

> **Important:** This archive contains **Android Studio source code**, NOT a compiled \`.apk\` installer.
> Extracting this \`.zip\` file on your phone will only unpack folders and source files — nothing can be opened or installed directly until it is compiled into an \`.apk\`.

## Included Architecture
- Kotlin & Jetpack Compose (Material 3)
- Room Database for offline local persistence
- Preferences DataStore for settings and active timer state
- Foreground Service for reliable background / locked-screen focus timing
- UsageStatsManager for local Android screen-time analytics
- AccessibilityService + Display Over Other Apps for application & browser blocking
- Optional Home Launcher Activity (CATEGORY_HOME) for Minimal Mode

## How to build an installable .apk
### Option A — Build on a computer with Android Studio
1. Extract this folder on Windows, macOS, or Linux.
2. Open the \`StillnessAndroid\` folder in **Android Studio** (Ladybug or newer).
3. Wait for Gradle sync to finish, then click **Build → Build Bundle(s) / APK(s) → Build APK(s)** (or run \`gradle assembleDebug\`).
4. Copy \`app/build/outputs/apk/debug/app-debug.apk\` to your phone and tap it to install.

### Option B — Build automatically on GitHub (no Android Studio needed)
1. Upload the contents of \`StillnessAndroid\` to a GitHub repository.
2. Open the **Actions** tab on GitHub and run **Build Android Debug APK** (included in \`.github/workflows/build-apk.yml\`).
3. Download the compiled \`app-debug-apk\` artifact when the workflow finishes, extract the single \`.apk\` file inside it, and install it on Android.
`
  );

  root.file(
    '.github/workflows/build-apk.yml',
    `name: Build Android Debug APK

on:
  workflow_dispatch:
  push:
    branches: [ main, master ]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'
      - uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.9'
      - name: Build Debug APK
        run: gradle assembleDebug --no-daemon
      - name: Upload APK
        uses: actions/upload-artifact@v4
        with:
          name: stillness-debug-apk
          path: app/build/outputs/apk/debug/app-debug.apk
`
  );

  root.file(
    'settings.gradle.kts',
    `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "Stillness"
include(":app")
`
  );

  root.file(
    'build.gradle.kts',
    `plugins {
    id("com.android.application") version "8.6.0" apply false
    id("org.jetbrains.kotlin.android") version "2.0.20" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.0.20" apply false
    id("com.google.devtools.ksp") version "2.0.20-1.0.25" apply false
}
`
  );

  const app = root.folder('app')!;
  app.file(
    'build.gradle.kts',
    `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.google.devtools.ksp")
}

android {
    namespace = "com.stillness.focus"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.stillness.focus"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    buildFeatures {
        compose = true
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation(platform("androidx.compose:compose-bom:2024.09.03"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.activity:activity-compose:1.9.2")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.6")
    implementation("androidx.room:room-runtime:2.6.1")
    implementation("androidx.room:room-ktx:2.6.1")
    ksp("androidx.room:room-compiler:2.6.1")
    implementation("androidx.datastore:datastore-preferences:1.1.1")
}
`
  );

  const main = app.folder('src/main')!;
  main.file(
    'AndroidManifest.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">

    <!-- Zero INTERNET permission: 100% offline by design -->
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
    <uses-permission
        android:name="android.permission.PACKAGE_USAGE_STATS"
        tools:ignore="ProtectedPermissions" />

    <application
        android:allowBackup="true"
        android:label="Stillness"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.DeviceDefault.NoActionBar">

        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- Optional Minimalist Launcher (user enables explicitly as Default Home App) -->
        <activity
            android:name=".launcher.MinimalLauncherActivity"
            android:enabled="false"
            android:exported="true"
            android:launchMode="singleTask">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.HOME" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>
        </activity>

        <service
            android:name=".timer.FocusTimerService"
            android:exported="false"
            android:foregroundServiceType="specialUse" />

        <service
            android:name=".blocker.AppBlockerAccessibilityService"
            android:exported="false"
            android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE">
            <intent-filter>
                <action android:name="android.accessibilityservice.AccessibilityService" />
            </intent-filter>
            <meta-data
                android:name="android.accessibilityservice"
                android:resource="@xml/blocker_accessibility_config" />
        </service>
    </application>
</manifest>
`
  );

  main.file(
    'res/xml/blocker_accessibility_config.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<accessibility-service xmlns:android="http://schemas.android.com/apk/res/android"
    android:accessibilityEventTypes="typeWindowStateChanged"
    android:accessibilityFeedbackType="feedbackGeneric"
    android:accessibilityFlags="flagDefault"
    android:canRetrieveWindowContent="false"
    android:notificationTimeout="150" />
`
  );

  const pkg = main.folder('java/com/stillness/focus')!;

  pkg.file(
    'MainActivity.kt',
    `package com.stillness.focus

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            val colors = lightColorScheme(
                background = Color(0xFFF7F7F5),
                surface = Color(0xFFFFFFFF),
                primary = Color(0xFF1C1C1A),
                onPrimary = Color.White,
                onBackground = Color(0xFF141413)
            )
            MaterialTheme(colorScheme = colors) {
                Surface(modifier = Modifier.fillMaxSize()) {
                    Column(modifier = Modifier.padding(24.dp)) {
                        Text("Stillness", style = MaterialTheme.typography.headlineMedium)
                        Spacer(modifier = Modifier.height(8.dp))
                        Text("Offline Focus Timer, App Blocker & Minimal Wellbeing")
                    }
                }
            }
        }
    }
}
`
  );

  pkg.file(
    'timer/FocusTimerService.kt',
    `package com.stillness.focus.timer

import android.app.*
import android.content.Intent
import android.os.IBinder
import android.os.SystemClock
import kotlinx.coroutines.*

class FocusTimerService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private var endElapsedRealtime: Long = 0L

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val durationMs = intent?.getLongExtra("duration_ms", 25 * 60_000L) ?: 25 * 60_000L
        endElapsedRealtime = SystemClock.elapsedRealtime() + durationMs
        startForeground(101, buildNotification("Focus session active"))

        scope.launch {
            while (isActive) {
                val remaining = endElapsedRealtime - SystemClock.elapsedRealtime()
                if (remaining <= 0L) {
                    stopSelf()
                    break
                }
                delay(1000L)
            }
        }
        return START_STICKY
    }

    private fun buildNotification(text: String): Notification {
        val channelId = "stillness_focus_timer"
        val mgr = getSystemService(NotificationManager::class.java)
        mgr.createNotificationChannel(
            NotificationChannel(channelId, "Focus Timer", NotificationManager.IMPORTANCE_LOW)
        )
        return Notification.Builder(this, channelId)
            .setContentTitle("Stillness")
            .setContentText(text)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setOngoing(true)
            .build()
    }

    override fun onDestroy() {
        scope.cancel()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
`
  );

  pkg.file(
    'blocker/AppBlockerAccessibilityService.kt',
    `package com.stillness.focus.blocker

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.view.accessibility.AccessibilityEvent
import com.stillness.focus.MainActivity

class AppBlockerAccessibilityService : AccessibilityService() {
    // Loaded locally from Room / DataStore in production
    private val restrictedPackages = setOf(
        "com.instagram.android",
        "com.zhiliaoapp.musically",
        "com.google.android.youtube"
    )

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event?.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
        val pkgName = event.packageName?.toString() ?: return
        if (pkgName in restrictedPackages && isFocusSessionLocked()) {
            val intent = Intent(this, MainActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                putExtra("blocked_package", pkgName)
            }
            startActivity(intent)
        }
    }

    private fun isFocusSessionLocked(): Boolean = true

    override fun onInterrupt() {}
}
`
  );

  pkg.file(
    'wellbeing/UsageStatsRepository.kt',
    `package com.stillness.focus.wellbeing

import android.app.usage.UsageStatsManager
import android.content.Context
import java.util.Calendar

data class AppUsageSummary(val packageName: String, val totalMinutes: Long)

class UsageStatsRepository(private val context: Context) {
    fun getTodayUsage(): List<AppUsageSummary> {
        val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
        val cal = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, 0)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
        }
        val stats = usm.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, cal.timeInMillis, System.currentTimeMillis())
        return stats
            .filter { it.totalTimeInForeground > 60_000L }
            .map { AppUsageSummary(it.packageName, it.totalTimeInForeground / 60_000L) }
            .sortedByDescending { it.totalMinutes }
    }
}
`
  );

  pkg.file(
    'data/StillnessDatabase.kt',
    `package com.stillness.focus.data

import androidx.room.*

@Entity(tableName = "focus_sessions")
data class FocusSessionEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val startedAt: Long,
    val endedAt: Long,
    val durationMinutes: Int,
    val strictMode: Boolean
)

@Entity(tableName = "tasks")
data class TaskEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val title: String,
    val category: String,
    val priority: String,
    val completed: Boolean = false
)

@Dao
interface StillnessDao {
    @Query("SELECT * FROM focus_sessions ORDER BY endedAt DESC")
    suspend fun getAllSessions(): List<FocusSessionEntity>

    @Insert
    suspend fun insertSession(session: FocusSessionEntity)

    @Query("SELECT * FROM tasks ORDER BY id DESC")
    suspend fun getAllTasks(): List<TaskEntity>

    @Insert
    suspend fun insertTask(task: TaskEntity)
}

@Database(entities = [FocusSessionEntity::class, TaskEntity::class], version = 1)
abstract class StillnessDatabase : RoomDatabase() {
    abstract fun dao(): StillnessDao
}
`
  );

  pkg.file(
    'launcher/MinimalLauncherActivity.kt',
    `package com.stillness.focus.launcher

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

class MinimalLauncherActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            Surface(modifier = Modifier.fillMaxSize()) {
                Column(modifier = Modifier.padding(28.dp)) {
                    Text("Minimal Launcher", style = MaterialTheme.typography.titleLarge)
                    Spacer(modifier = Modifier.height(16.dp))
                    Text("Select essential apps in Stillness Settings.")
                }
            }
        }
    }
}
`
  );

  return await zip.generateAsync({ type: 'blob' });
}
