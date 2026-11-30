package expo.modules.pausepayusage

import android.content.Context
import android.content.SharedPreferences
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

class UsagePrefs(context: Context) {

  private val prefs: SharedPreferences =
    context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  companion object {
    const val PREFS_NAME = "pausepay_usage"
    const val STARTING_CREDITS = 50
    const val UNLOCK_COST_CREDITS = 10
    const val UNLOCK_MINUTES = 5

    private const val KEY_BLOCKING_ENABLED = "blocking_enabled"
    private const val KEY_BLOCKED = "blocked_packages"
    private const val KEY_CREDITS = "credits"
    private const val KEY_UNLOCK_PREFIX = "unlock_until:"
    private const val KEY_USAGE_DATE = "usage_date"
    private const val KEY_USAGE_PREFIX = "usage_ms:"
    private const val KEY_LAST_PKG = "last_pkg"
    private const val KEY_LAST_AT = "last_at"
    private const val KEY_SCHEDULE_ENABLED = "schedule_enabled"
    private const val KEY_SCHEDULE_DAYS = "schedule_days"
    private const val KEY_SCHEDULE_START = "schedule_start_min"
    private const val KEY_SCHEDULE_END = "schedule_end_min"
    private const val KEY_HIST_PREFIX = "hist:"
    private const val MAX_EVENT_GAP_MS = 60_000L
    const val DEFAULT_SCHEDULE_START = 22 * 60
    const val DEFAULT_SCHEDULE_END = 7 * 60
  }

  var blockingEnabled: Boolean
    get() = prefs.getBoolean(KEY_BLOCKING_ENABLED, false)
    set(value) = prefs.edit().putBoolean(KEY_BLOCKING_ENABLED, value).apply()

  var blockedPackages: Set<String>
    get() = prefs.getStringSet(KEY_BLOCKED, emptySet()) ?: emptySet()
    set(value) = prefs.edit().putStringSet(KEY_BLOCKED, value.toSet()).apply()

  var credits: Int
    get() = prefs.getInt(KEY_CREDITS, STARTING_CREDITS)
    set(value) = prefs.edit().putInt(KEY_CREDITS, value).apply()

  fun addCredits(amount: Int): Int {
    credits += amount
    return credits
  }

  fun spendCredits(amount: Int): Boolean {
    if (credits < amount) return false
    credits -= amount
    return true
  }

  fun unlockUntil(packageName: String): Long =
    prefs.getLong(KEY_UNLOCK_PREFIX + packageName, 0L)

  fun isUnlocked(packageName: String, now: Long = System.currentTimeMillis()): Boolean =
    unlockUntil(packageName) > now

  fun setUnlocked(packageName: String, until: Long) {
    prefs.edit().putLong(KEY_UNLOCK_PREFIX + packageName, until).apply()
  }

  fun payForUnlock(
    packageName: String,
    minutes: Int,
    now: Long = System.currentTimeMillis()
  ): Boolean {
    if (!spendCredits(UNLOCK_COST_CREDITS)) return false
    setUnlocked(packageName, now + minutes * 60_000L)
    return true
  }

  var scheduleEnabled: Boolean
    get() = prefs.getBoolean(KEY_SCHEDULE_ENABLED, false)
    set(value) = prefs.edit().putBoolean(KEY_SCHEDULE_ENABLED, value).apply()

  var scheduleStartMinutes: Int
    get() = prefs.getInt(KEY_SCHEDULE_START, DEFAULT_SCHEDULE_START)
    set(value) = prefs.edit().putInt(KEY_SCHEDULE_START, value).apply()

  var scheduleEndMinutes: Int
    get() = prefs.getInt(KEY_SCHEDULE_END, DEFAULT_SCHEDULE_END)
    set(value) = prefs.edit().putInt(KEY_SCHEDULE_END, value).apply()

  fun scheduleDays(): Set<Int> =
    prefs.getStringSet(KEY_SCHEDULE_DAYS, emptySet())
      ?.mapNotNull { it.toIntOrNull() }
      ?.toSet()
      ?: emptySet()

  fun setScheduleDays(days: Set<Int>) {
    prefs.edit().putStringSet(KEY_SCHEDULE_DAYS, days.map { it.toString() }.toSet()).apply()
  }

  fun isScheduleActive(now: Long = System.currentTimeMillis()): Boolean {
    if (!scheduleEnabled) return false
    val calendar = Calendar.getInstance().apply { timeInMillis = now }
    if (calendar.get(Calendar.DAY_OF_WEEK) !in scheduleDays()) return false
    val minutes = calendar.get(Calendar.HOUR_OF_DAY) * 60 + calendar.get(Calendar.MINUTE)
    val start = scheduleStartMinutes
    val end = scheduleEndMinutes
    return if (start <= end) {
      minutes in start..end
    } else {
      minutes >= start || minutes <= end
    }
  }

  fun isBlockingActive(now: Long = System.currentTimeMillis()): Boolean =
    blockingEnabled || isScheduleActive(now)

  fun recordForeground(packageName: String?, now: Long = System.currentTimeMillis()) {
    val editor = prefs.edit()
    val today = todayKey()
    if (prefs.getString(KEY_USAGE_DATE, null) != today) {
      prefs.all.keys
        .filter { it.startsWith(KEY_USAGE_PREFIX) }
        .forEach { editor.remove(it) }
      editor.putString(KEY_USAGE_DATE, today)
    }
    val lastPkg = prefs.getString(KEY_LAST_PKG, null)
    val lastAt = prefs.getLong(KEY_LAST_AT, 0L)
    if (lastPkg != null && lastAt > 0L && now > lastAt) {
      val delta = (now - lastAt).coerceIn(0L, MAX_EVENT_GAP_MS)
      val current = prefs.getLong(KEY_USAGE_PREFIX + lastPkg, 0L)
      editor.putLong(KEY_USAGE_PREFIX + lastPkg, current + delta)
      editor.putLong("$KEY_HIST_PREFIX$today:$lastPkg", current + delta)
    }
    editor.putString(KEY_LAST_PKG, packageName)
    editor.putLong(KEY_LAST_AT, now)
    editor.apply()
  }

  fun usageStats(): Map<String, Long> {
    if (prefs.getString(KEY_USAGE_DATE, null) != todayKey()) return emptyMap()
    return prefs.all
      .filterKeys { it.startsWith(KEY_USAGE_PREFIX) }
      .mapKeys { it.key.removePrefix(KEY_USAGE_PREFIX) }
      .mapValues { (it.value as? Long) ?: 0L }
  }

  fun weeklyUsage(days: Int = 7): List<Pair<String, Map<String, Long>>> {
    val format = SimpleDateFormat("yyyy-MM-dd", Locale.US)
    val calendar = Calendar.getInstance()
    val result = mutableListOf<Pair<String, Map<String, Long>>>()
    for (i in days - 1 downTo 0) {
      calendar.timeInMillis = System.currentTimeMillis() - i * 86_400_000L
      val date = format.format(calendar.time)
      val perPackage = prefs.all
        .filterKeys { it.startsWith("$KEY_HIST_PREFIX$date:") }
        .mapKeys { it.key.removePrefix("$KEY_HIST_PREFIX$date:") }
        .mapValues { (it.value as? Long) ?: 0L }
      result.add(date to perPackage)
    }
    return result
  }

  private fun todayKey(): String =
    SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
}
