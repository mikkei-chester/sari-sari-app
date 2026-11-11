package expo.modules.sarrywalletwatch

import android.content.Context
import android.content.Intent
import android.provider.Settings
import androidx.core.os.bundleOf
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.lang.ref.WeakReference

// What the app (JavaScript, src/walletWatch.ts) can ask for:
//   hasAccess()          is notification access on for Sarry?
//   openAccessSettings() opens Android's Notification access page
//   takePending()        the waiting GCash / Maya notifications (and empties the list)
//   event "onWalletNotification": a new one while the app is open
class SarryWalletWatchModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private var observer: ((Map<String, Any>) -> Unit)? = null

  override fun definition() = ModuleDefinition {
    Name("SarryWalletWatch")

    Events("onWalletNotification")

    Function("hasAccess") {
      // Android keeps the apps with notification access in one text setting
      val enabled = Settings.Secure.getString(context.contentResolver, "enabled_notification_listeners") ?: ""
      enabled.contains(context.packageName)
    }

    Function("openAccessSettings") {
      val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
    }

    Function("takePending") {
      WalletInbox.takeAll(context)
    }

    OnStartObserving("onWalletNotification") {
      val weakModule = WeakReference(this@SarryWalletWatchModule)
      val newObserver: (Map<String, Any>) -> Unit = { item ->
        weakModule.get()?.sendEvent(
          "onWalletNotification",
          bundleOf(
            "id" to item["id"],
            "packageName" to item["packageName"],
            "title" to item["title"],
            "text" to item["text"],
            "postedAt" to item["postedAt"]
          )
        )
      }
      WalletInbox.observers.add(newObserver)
      observer = newObserver
    }

    OnStopObserving("onWalletNotification") {
      observer?.let { WalletInbox.observers.remove(it) }
      observer = null
    }
  }
}
