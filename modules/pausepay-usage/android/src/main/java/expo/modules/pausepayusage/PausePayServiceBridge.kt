package expo.modules.pausepayusage

import android.os.Bundle

object PausePayServiceBridge {

  @Volatile
  var listener: ((String, Bundle?) -> Unit)? = null

  fun emit(name: String, payload: Bundle? = null) {
    listener?.invoke(name, payload)
  }

  fun emitBlocked(packageName: String, label: String) {
    val payload = Bundle().apply {
      putString("packageName", packageName)
      putString("label", label)
    }
    emit("onBlockedAppOpened", payload)
  }
}
