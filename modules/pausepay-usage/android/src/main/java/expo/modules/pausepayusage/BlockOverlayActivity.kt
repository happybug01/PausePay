package expo.modules.pausepayusage

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.widget.Button
import android.widget.TextView
import android.widget.Toast

class BlockOverlayActivity : Activity() {

  companion object {
    const val EXTRA_PACKAGE = "extra_package"
    const val EXTRA_LABEL = "extra_label"
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    setContentView(R.layout.activity_block_overlay)

    val packageName = intent.getStringExtra(EXTRA_PACKAGE) ?: ""
    val label = intent.getStringExtra(EXTRA_LABEL).takeIf { !it.isNullOrEmpty() } ?: packageName
    val prefs = UsagePrefs(this)

    findViewById<TextView>(R.id.blockTitle).text = getString(R.string.block_title, label)
    findViewById<TextView>(R.id.blockMessage).text = getString(R.string.block_message)
    findViewById<TextView>(R.id.blockCredits).text =
      getString(R.string.block_credits, prefs.credits)

    val payButton = findViewById<Button>(R.id.blockPayButton)
    val canPay = prefs.credits >= UsagePrefs.UNLOCK_COST_CREDITS
    payButton.isEnabled = canPay
    if (!canPay) {
      payButton.text = getString(R.string.block_pay_disabled)
    }
    payButton.setOnClickListener {
      if (prefs.payForUnlock(packageName, UsagePrefs.UNLOCK_MINUTES)) {
        relaunch(packageName)
      } else {
        Toast.makeText(this, R.string.block_pay_disabled, Toast.LENGTH_SHORT).show()
      }
      finish()
    }

    findViewById<Button>(R.id.blockCloseButton).setOnClickListener {
      goHome()
      finish()
    }
  }

  private fun goHome() {
    val home = Intent(Intent.ACTION_MAIN).apply {
      addCategory(Intent.CATEGORY_HOME)
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    startActivity(home)
  }

  private fun relaunch(packageName: String) {
    val launch = packageManager.getLaunchIntentForPackage(packageName) ?: return
    launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    startActivity(launch)
  }
}
