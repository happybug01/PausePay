package expo.modules.pausepayusage

import android.content.ComponentName
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.provider.Settings
import android.util.Base64
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream

data class AppInfo(
  val packageName: String,
  val label: String,
  val icon: String?
)

data class ScheduleInfo(
  val enabled: Boolean,
  val days: List<Int>,
  val startMinutes: Int,
  val endMinutes: Int
)

data class WeeklyDayUsage(
  val date: String,
  val totalMs: Long,
  val perPackage: Map<String, Long>
)

class PausePayUsageModule : Module() {

  private val prefs: UsagePrefs by lazy { UsagePrefs(appContext) }

  override fun definition() = ModuleDefinition {
    Name("PausePayUsage")

    AsyncFunction("isAccessibilityEnabled") {
      isServiceEnabled()
    }

    AsyncFunction("openAccessibilitySettings") {
      val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      appContext.startActivity(intent)
    }

    AsyncFunction("listLaunchableApps") {
      listLaunchableApps()
    }

    AsyncFunction("getBlockedPackages") {
      prefs.blockedPackages.toList().sorted()
    }

    AsyncFunction("setBlockedPackages") { packages: List<String> ->
      prefs.blockedPackages = packages.toSet()
    }

    AsyncFunction("isBlockingEnabled") {
      prefs.blockingEnabled
    }

    AsyncFunction("isBlockingActive") {
      prefs.isBlockingActive()
    }

    AsyncFunction("getSchedule") {
      ScheduleInfo(
        enabled = prefs.scheduleEnabled,
        days = prefs.scheduleDays().toList().sorted(),
        startMinutes = prefs.scheduleStartMinutes,
        endMinutes = prefs.scheduleEndMinutes
      )
    }

    AsyncFunction("setSchedule") { enabled: Boolean, days: List<Int>, startMinutes: Int, endMinutes: Int ->
      prefs.scheduleEnabled = enabled
      prefs.setScheduleDays(days.toSet())
      prefs.scheduleStartMinutes = startMinutes
      prefs.scheduleEndMinutes = endMinutes
      if (enabled) {
        PausePayAccessibilityService.instance?.checkCurrentForeground()
      }
    }

    AsyncFunction("getWeeklyUsage") {
      prefs.weeklyUsage().map { (date, perPackage) ->
        WeeklyDayUsage(
          date = date,
          totalMs = perPackage.values.sum(),
          perPackage = perPackage
        )
      }
    }

    AsyncFunction("setBlockingEnabled") { enabled: Boolean ->
      prefs.blockingEnabled = enabled
      if (enabled) {
        PausePayAccessibilityService.instance?.checkCurrentForeground()
      }
    }

    AsyncFunction("getCredits") {
      prefs.credits
    }

    AsyncFunction("addCredits") { amount: Int ->
      prefs.addCredits(amount)
    }

    AsyncFunction("spendCredits") { amount: Int ->
      prefs.spendCredits(amount)
    }

    AsyncFunction("payForUnlock") { packageName: String, minutes: Int ->
      prefs.payForUnlock(packageName, minutes)
    }

    AsyncFunction("isAppUnlocked") { packageName: String ->
      prefs.isUnlocked(packageName)
    }

    AsyncFunction("unlockUntil") { packageName: String ->
      prefs.unlockUntil(packageName)
    }

    AsyncFunction("getUsageStats") {
      prefs.usageStats()
    }

    AsyncFunction("resetCredits") {
      prefs.credits = UsagePrefs.STARTING_CREDITS
      prefs.credits
    }

    OnCreate {
      PausePayServiceBridge.listener = { name, payload ->
        sendEvent(name, payload)
      }
    }

    Events("onBlockedAppOpened", "onServiceConnected", "onServiceDisconnected")
  }

  private fun isServiceEnabled(): Boolean {
    val resolver = appContext.contentResolver
    if (Settings.Secure.getInt(resolver, Settings.Secure.ACCESSIBILITY_ENABLED, 0) != 1) {
      return false
    }
    val enabledServices =
      Settings.Secure.getString(resolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES)
        ?: return false
    val target =
      ComponentName(appContext, PausePayAccessibilityService::class.java).flattenToString()
    return enabledServices.split(':').any { it.equals(target, ignoreCase = true) }
  }

  private fun listLaunchableApps(): List<AppInfo> {
    val packageManager = appContext.packageManager
    val intent = Intent(Intent.ACTION_MAIN, null).apply {
      addCategory(Intent.CATEGORY_LAUNCHER)
    }
    return packageManager.queryIntentActivities(intent, 0)
      .mapNotNull { resolveInfo ->
        val activityInfo = resolveInfo.activityInfo ?: return@mapNotNull null
        val packageName = activityInfo.packageName
        val label = resolveInfo.loadLabel(packageManager).toString()
        val icon = try {
          drawableToDataUri(resolveInfo.loadIcon(packageManager))
        } catch (_: Exception) {
          null
        }
        AppInfo(packageName = packageName, label = label, icon = icon)
      }
      .distinctBy { it.packageName }
  }

  private fun drawableToDataUri(drawable: Drawable, sizePx: Int = 96): String? {
    val bitmap = when (drawable) {
      is BitmapDrawable -> drawable.bitmap
      else -> {
        val width = drawable.intrinsicWidth.coerceAtLeast(1)
        val height = drawable.intrinsicHeight.coerceAtLeast(1)
        val bmp = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bmp)
        drawable.setBounds(0, 0, canvas.width, canvas.height)
        drawable.draw(canvas)
        bmp
      }
    }
    val scaled = Bitmap.createScaledBitmap(bitmap, sizePx, sizePx, true)
    val stream = ByteArrayOutputStream()
    scaled.compress(Bitmap.CompressFormat.PNG, 100, stream)
    val base64 = Base64.encodeToString(stream.toByteArray(), Base64.NO_WRAP)
    return "data:image/png;base64,$base64"
  }
}
