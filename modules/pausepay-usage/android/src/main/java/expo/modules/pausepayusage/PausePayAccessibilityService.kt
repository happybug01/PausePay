package expo.modules.pausepayusage

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Handler
import android.os.Looper
import android.view.accessibility.AccessibilityEvent

class PausePayAccessibilityService : AccessibilityService() {

  companion object {
    private const val REBLOCK_DEBOUNCE_MS = 2_000L

    @Volatile
    var instance: PausePayAccessibilityService? = null
      private set
  }

  private val handler = Handler(Looper.getMainLooper())
  private lateinit var prefs: UsagePrefs
  private var lastBlockedPackage: String? = null
  private var lastBlockedAt = 0L

  override fun onServiceConnected() {
    super.onServiceConnected()
    instance = this
    prefs = UsagePrefs(this)
    PausePayServiceBridge.emit("onServiceConnected")
    checkCurrentForeground()
  }

  override fun onDestroy() {
    super.onDestroy()
    if (instance === this) instance = null
    PausePayServiceBridge.emit("onServiceDisconnected")
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent) {
    if (event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
    val packageName = event.packageName?.toString() ?: return
    if (packageName == this.packageName) return
    prefs.recordForeground(packageName)
    maybeBlock(packageName)
  }

  override fun onInterrupt() = Unit

  fun checkCurrentForeground() {
    if (!::prefs.isInitialized) return
    val root = rootInActiveWindow ?: return
    val packageName = root.packageName?.toString() ?: return
    if (packageName != this.packageName) {
      prefs.recordForeground(packageName)
      maybeBlock(packageName)
    }
  }

  private fun maybeBlock(packageName: String) {
    if (!prefs.isBlockingActive()) return
    if (!prefs.blockedPackages.contains(packageName)) return
    if (prefs.isUnlocked(packageName)) return

    val now = System.currentTimeMillis()
    if (packageName == lastBlockedPackage && now - lastBlockedAt < REBLOCK_DEBOUNCE_MS) return
    lastBlockedPackage = packageName
    lastBlockedAt = now

    val label = resolveLabel(packageName)
    PausePayServiceBridge.emitBlocked(packageName, label)

    val overlay = Intent(this, BlockOverlayActivity::class.java).apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      putExtra(BlockOverlayActivity.EXTRA_PACKAGE, packageName)
      putExtra(BlockOverlayActivity.EXTRA_LABEL, label)
    }
    startActivity(overlay)
    handler.postDelayed({ performGlobalAction(GLOBAL_ACTION_BACK) }, 250L)
  }

  private fun resolveLabel(packageName: String): String = try {
    val appInfo = packageManager.getApplicationInfo(packageName, 0)
    packageManager.getApplicationLabel(appInfo).toString()
  } catch (_: PackageManager.NameNotFoundException) {
    packageName
  }
}
