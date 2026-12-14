import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

interface ZipEntry {
  name: string;
  data: Buffer;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(entries: ZipEntry[]): Buffer {
  const localChunks: Buffer[] = [];
  const centralChunks: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const crc = crc32(entry.data);
    const compressed = zlib.deflateRawSync(entry.data);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // Local file header signature
    localHeader.writeUInt16LE(20, 4); // Version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(8, 8); // Compression: Deflate
    localHeader.writeUInt16LE(0, 10); // Mod time
    localHeader.writeUInt16LE(0x5421, 12); // Mod date
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(entry.data.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // Extra length

    localChunks.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // Central directory signature
    centralHeader.writeUInt16LE(20, 4); // Version made by
    centralHeader.writeUInt16LE(20, 6); // Version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(8, 10); // Compression: Deflate
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x5421, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(entry.data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDirSize = centralChunks.reduce((s, b) => s + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDirSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, ...centralChunks, eocd]);
}

function sanitizeHttpUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // fallback below
  }
  return 'https://ais-pre-v5w4fyqgmcaem7rw7gfpyi-325812571258.asia-northeast1.run.app';
}

export function buildAndroidProjectZip(rawAppUrl: string): Buffer {
  const safeAppUrl = sanitizeHttpUrl(rawAppUrl);
  const entries: ZipEntry[] = [];

  const addText = (relPath: string, content: string) => {
    entries.push({
      name: `HealthyLife-Android/${relPath}`,
      data: Buffer.from(content, 'utf8'),
    });
  };

  addText(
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
rootProject.name = "HealthyLife"
include(":app")
`
  );

  addText(
    'build.gradle.kts',
    `plugins {
    id("com.android.application") version "8.5.2" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
}
`
  );

  addText(
    'gradle.properties',
    `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`
  );

  addText(
    'app/build.gradle.kts',
    `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.healthylife.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.healthylife.app"
        minSdk = 24
        targetSdk = 34
        versionCode = 2
        versionName = "1.1.0"
        buildConfigField("String", "APP_URL", "\\"${safeAppUrl}\\"")
    }

    buildFeatures {
        buildConfig = true
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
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
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
}
`
  );

  addText(
    'app/proguard-rules.pro',
    `# Keep WebView JS bridges
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
`
  );

  addText(
    'app/src/main/AndroidManifest.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.USE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:roundIcon="@mipmap/ic_launcher"
        android:supportsRtl="true"
        android:theme="@style/Theme.HealthyLife"
        android:usesCleartextTraffic="false">
        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|screenSize|keyboardHidden"
            android:exported="true"
            android:launchMode="singleTop">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <receiver
            android:name=".ReminderAlarmReceiver"
            android:exported="false" />

        <receiver
            android:name=".BootReceiver"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>
    </application>
</manifest>
`
  );

  addText(
    'app/src/main/res/values/strings.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Healthy Life</string>
</resources>
`
  );

  addText(
    'app/src/main/res/values/themes.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.HealthyLife" parent="Theme.Material3.DayNight.NoActionBar">
        <item name="android:statusBarColor">#0F2942</item>
    </style>
</resources>
`
  );

  addText(
    'app/src/main/java/com/healthylife/app/ReminderScheduler.kt',
    `package com.healthylife.app

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar
import java.util.TimeZone
import kotlin.math.abs

object ReminderScheduler {
    const val CHANNEL_ID = "healthy_life_reminders_v1"
    private const val PREFS_NAME = "hl_native_reminders"
    private const val KEY_REMINDERS_JSON = "reminders_json"
    private const val KEY_TIMEZONE = "timezone"
    private const val KEY_ALARM_COUNT = "alarm_count"
    private const val KEY_REQUEST_CODES = "request_codes"

    fun ensureNotificationChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val existing = nm.getNotificationChannel(CHANNEL_ID)
            if (existing != null) return

            val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
            val attrs = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()

            val channel = NotificationChannel(
                CHANNEL_ID,
                "Healthy Life Reminders",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Background water, meal, exercise, habit, and bedtime reminders."
                enableVibration(true)
                vibrationPattern = longArrayOf(0, 240, 110, 240, 110, 320)
                setSound(soundUri, attrs)
                lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
            }
            nm.createNotificationChannel(channel)
        }
    }

    fun syncAndSchedule(context: Context, remindersJson: String, timezoneId: String) {
        ensureNotificationChannel(context)
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val tz = timezoneId.ifBlank { TimeZone.getDefault().id }
        prefs.edit()
            .putString(KEY_REMINDERS_JSON, remindersJson)
            .putString(KEY_TIMEZONE, tz)
            .apply()
        rescheduleStored(context)
    }

    fun getScheduledAlarmCount(context: Context): Int {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        return prefs.getInt(KEY_ALARM_COUNT, 0)
    }

    fun rescheduleStored(context: Context) {
        ensureNotificationChannel(context)
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_REMINDERS_JSON, "[]") ?: "[]"
        val tzId = prefs.getString(KEY_TIMEZONE, TimeZone.getDefault().id) ?: TimeZone.getDefault().id
        val tz = TimeZone.getTimeZone(tzId)

        cancelAll(context)

        val arr = try { JSONArray(raw) } catch (_: Exception) { JSONArray() }
        val scheduledCodes = JSONArray()
        val nowMs = System.currentTimeMillis()

        for (i in 0 until arr.length()) {
            val item = arr.optJSONObject(i) ?: continue
            val enabledRaw = item.opt("enabled")?.toString() ?: "true"
            if (enabledRaw == "false" || enabledRaw == "0") continue

            val key = item.optString("reminder_key", "custom_\$i")
            val freq = item.optString("frequency", "daily")
            val rawTitle = item.optString("title", "Healthy Life Reminder")
            val rawTime = item.optString("time", "08:00")

            val title = when (key) {
                "water" -> "Time to drink water (+200 ml hydration check-in)"
                "breakfast" -> "Breakfast reminder: log your healthy breakfast to complete today's goal"
                "lunch" -> "Lunch reminder: enjoy & log your balanced lunch to pause alerts"
                "dinner" -> "Dinner reminder: log your light, nutritious dinner"
                "bedtime" -> "It's time to sleep and keep good health!"
                else -> rawTitle
            }

            val slotsMin = mutableListOf<Int>()
            when {
                key == "water" || freq == "every_30m" -> {
                    var m = 6 * 60
                    while (m <= 22 * 60 + 30) {
                        slotsMin.add(m)
                        m += 30
                    }
                }
                key == "breakfast" -> {
                    var m = 8 * 60
                    while (m <= 10 * 60) {
                        slotsMin.add(m)
                        m += 10
                    }
                }
                key == "lunch" -> {
                    var m = 12 * 60 + 30
                    while (m <= 14 * 60) {
                        slotsMin.add(m)
                        m += 10
                    }
                }
                key == "dinner" -> {
                    var m = 19 * 60
                    while (m <= 21 * 60) {
                        slotsMin.add(m)
                        m += 10
                    }
                }
                freq == "window_10m" -> {
                    val start = parseMinutes(rawTime, 8 * 60)
                    val end = minOf(23 * 60 + 50, start + 120)
                    var m = start
                    while (m <= end) {
                        slotsMin.add(m)
                        m += 10
                    }
                }
                freq == "hourly" -> {
                    var m = 7 * 60
                    while (m <= 22 * 60) {
                        slotsMin.add(m)
                        m += 60
                    }
                }
                else -> {
                    val target = if (key == "bedtime" && (rawTime.isBlank() || rawTime == "22:15")) "22:00" else rawTime
                    slotsMin.add(parseMinutes(target, 8 * 60))
                }
            }

            for (slot in slotsMin) {
                val cal = Calendar.getInstance(tz).apply {
                    timeInMillis = nowMs
                    set(Calendar.HOUR_OF_DAY, slot / 60)
                    set(Calendar.MINUTE, slot % 60)
                    set(Calendar.SECOND, 0)
                    set(Calendar.MILLISECOND, 0)
                    if (timeInMillis <= nowMs + 2000L) {
                        add(Calendar.DAY_OF_YEAR, 1)
                    }
                }
                if (freq == "weekdays") {
                    while (cal.get(Calendar.DAY_OF_WEEK) == Calendar.SATURDAY ||
                        cal.get(Calendar.DAY_OF_WEEK) == Calendar.SUNDAY
                    ) {
                        cal.add(Calendar.DAY_OF_YEAR, 1)
                    }
                }

                val reqCode = abs((key + "_" + slot + "_" + i).hashCode())
                scheduleExact(context, reqCode, cal.timeInMillis, key, title)
                scheduledCodes.put(reqCode)
            }
        }

        prefs.edit()
            .putString(KEY_REQUEST_CODES, scheduledCodes.toString())
            .putInt(KEY_ALARM_COUNT, scheduledCodes.length())
            .apply()
    }

    fun scheduleTestAlarm(context: Context, delaySeconds: Int) {
        ensureNotificationChannel(context)
        val delayMs = delaySeconds.coerceIn(1, 30) * 1000L
        val triggerAt = System.currentTimeMillis() + delayMs
        scheduleExact(
            context,
            991100,
            triggerAt,
            "water",
            "Hydration & posture check-in: Drink +200 ml water now! (Native Background Alarm)"
        )
    }

    fun showNotificationNow(context: Context, reminderKey: String, message: String) {
        ensureNotificationChannel(context)
        val openIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra("reminder_key", reminderKey)
        }
        val contentPending = PendingIntent.getActivity(
            context,
            abs(reminderKey.hashCode()),
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle("Healthy Life Reminder")
            .setContentText(message)
            .setStyle(NotificationCompat.BigTextStyle().bigText(message))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setAutoCancel(true)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setVibrate(longArrayOf(0, 240, 110, 240, 110, 320))
            .setContentIntent(contentPending)
            .build()

        try {
            NotificationManagerCompat.from(context).notify(abs(reminderKey.hashCode()) + 100, notification)
        } catch (_: SecurityException) {
            // Ignored if POST_NOTIFICATIONS not granted
        }
    }

    private fun scheduleExact(
        context: Context,
        requestCode: Int,
        triggerAtMillis: Long,
        reminderKey: String,
        message: String
    ) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, ReminderAlarmReceiver::class.java).apply {
            putExtra("reminder_key", reminderKey)
            putExtra("message", message)
            putExtra("is_test", requestCode == 991100)
        }
        val pi = PendingIntent.getBroadcast(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !am.canScheduleExactAlarms()) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
            } else {
                am.setExact(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
            }
        } catch (_: SecurityException) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
            }
        }
    }

    private fun cancelAll(context: Context) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_REQUEST_CODES, "[]") ?: "[]"
        val arr = try { JSONArray(raw) } catch (_: Exception) { JSONArray() }
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        for (i in 0 until arr.length()) {
            val code = arr.optInt(i, -1)
            if (code == -1) continue
            val intent = Intent(context, ReminderAlarmReceiver::class.java)
            val pi = PendingIntent.getBroadcast(
                context,
                code,
                intent,
                PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
            )
            if (pi != null) am.cancel(pi)
        }
    }

    private fun parseMinutes(hhmm: String, fallback: Int): Int {
        val parts = hhmm.split(":")
        if (parts.size < 2) return fallback
        val h = parts[0].toIntOrNull() ?: return fallback
        val m = parts[1].toIntOrNull() ?: return fallback
        return (h.coerceIn(0, 23) * 60) + m.coerceIn(0, 59)
    }
}
`
  );

  addText(
    'app/src/main/java/com/healthylife/app/ReminderAlarmReceiver.kt',
    `package com.healthylife.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class ReminderAlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val key = intent.getStringExtra("reminder_key") ?: "water"
        val message = intent.getStringExtra("message") ?: "Time for your Healthy Life check-in!"
        val isTest = intent.getBooleanExtra("is_test", false)

        ReminderScheduler.showNotificationNow(context, key, message)
        if (!isTest) {
            ReminderScheduler.rescheduleStored(context)
        }
    }
}
`
  );

  addText(
    'app/src/main/java/com/healthylife/app/BootReceiver.kt',
    `package com.healthylife.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        if (action == Intent.ACTION_BOOT_COMPLETED || action == Intent.ACTION_MY_PACKAGE_REPLACED) {
            ReminderScheduler.rescheduleStored(context)
        }
    }
}
`
  );

  addText(
    'app/src/main/java/com/healthylife/app/MainActivity.kt',
    `package com.healthylife.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private var fileUploadCallback: ValueCallback<Array<Uri>>? = null

    private val notifPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { _ -> }

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val uris = WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
        fileUploadCallback?.onReceiveValue(uris)
        fileUploadCallback = null
    }

    inner class AndroidReminderBridge(private val ctx: Context) {
        @JavascriptInterface
        fun isNativeAndroid(): Boolean = true

        @JavascriptInterface
        fun syncReminders(remindersJson: String, timezoneId: String) {
            ReminderScheduler.syncAndSchedule(ctx, remindersJson, timezoneId)
        }

        @JavascriptInterface
        fun testNativeAlarm(delaySeconds: Int) {
            ReminderScheduler.scheduleTestAlarm(ctx, delaySeconds)
        }

        @JavascriptInterface
        fun getAlarmCount(): Int = ReminderScheduler.getScheduledAlarmCount(ctx)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        ReminderScheduler.ensureNotificationChannel(this)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED
            ) {
                notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }

        webView = WebView(this)
        setContentView(webView)

        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(webView, true)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            cacheMode = WebSettings.LOAD_DEFAULT
            allowFileAccess = true
            useWideViewPort = true
            loadWithOverviewMode = true
        }

        webView.addJavascriptInterface(AndroidReminderBridge(this), "HealthyLifeAndroid")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url?.toString() ?: return false
                if (url.startsWith(BuildConfig.APP_URL) || url.startsWith("https://accounts.google.com")) {
                    return false
                }
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                return true
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                fileUploadCallback?.onReceiveValue(null)
                fileUploadCallback = filePathCallback
                val intent = fileChooserParams?.createIntent() ?: return false
                fileChooserLauncher.launch(intent)
                return true
            }
        }

        webView.setDownloadListener { url, userAgent, contentDisposition, mimeType, _ ->
            try {
                val request = DownloadManager.Request(Uri.parse(url)).apply {
                    setMimeType(mimeType)
                    addRequestHeader("Cookie", CookieManager.getInstance().getCookie(url))
                    addRequestHeader("User-Agent", userAgent)
                    val filename = URLUtil.guessFileName(url, contentDisposition, mimeType)
                    setTitle(filename)
                    setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                    setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, filename)
                }
                val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
                dm.enqueue(request)
                Toast.makeText(this, "Downloading file to Downloads folder...", Toast.LENGTH_SHORT).show()
            } catch (_: Exception) {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) webView.goBack() else finish()
            }
        })

        webView.loadUrl(BuildConfig.APP_URL)
    }
}
`
  );

  addText(
    'README.md',
    `# Healthy Life — Android App Project (with Background Alarms)

Pre-configured Android Studio project pointing to:
${safeAppUrl}

Includes native Android \`AlarmManager\` background reminders (\`ReminderScheduler\`, \`ReminderAlarmReceiver\`, \`BootReceiver\`) and high-priority sound + vibration notifications even when the app is completely closed or after device reboot.

## Option 1: Build APK in Android Studio
1. Extract this ZIP archive.
2. Open the \`HealthyLife-Android\` folder in **Android Studio**.
3. Click **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**.
4. Your installable APK will be generated at:
   \`app/build/outputs/apk/debug/app-debug.apk\` (or \`release/app-release.apk\`).

## Option 2: Build APK via Command Line
\`\`\`bash
cd HealthyLife-Android
gradle assembleDebug
\`\`\`
`
  );

  const icon512Path = path.resolve(process.cwd(), 'public', 'pwa-512x512.png');
  const icon192Path = path.resolve(process.cwd(), 'public', 'pwa-192x192.png');
  if (fs.existsSync(icon512Path)) {
    entries.push({
      name: 'HealthyLife-Android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
      data: fs.readFileSync(icon512Path),
    });
  }
  if (fs.existsSync(icon192Path)) {
    entries.push({
      name: 'HealthyLife-Android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png',
      data: fs.readFileSync(icon192Path),
    });
  }

  return buildZipBuffer(entries);
}
