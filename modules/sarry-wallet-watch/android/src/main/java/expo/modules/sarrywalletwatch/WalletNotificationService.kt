package expo.modules.sarrywalletwatch

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

// Android starts this service once the owner turns on notification access
// for Sarry (Settings → Notification access). It's told about EVERY
// notification on the phone, and keeps only GCash's and Maya's: their app id
// contains "gcash" or "maya". Everything else is ignored at once and never
// saved. Nothing leaves the phone.
class WalletNotificationService : NotificationListenerService() {
  override fun onNotificationPosted(sbn: StatusBarNotification?) {
    if (sbn == null) {
      return
    }
    val packageName = sbn.packageName ?: return
    val lower = packageName.lowercase()
    if (!lower.contains("gcash") && !lower.contains("maya")) {
      return
    }
    val extras = sbn.notification?.extras ?: return
    val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString() ?: ""
    // The long text when there is one (the full message), else the short one
    val text = extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString()
      ?: extras.getCharSequence(Notification.EXTRA_TEXT)?.toString()
      ?: ""
    if (title.isBlank() && text.isBlank()) {
      return
    }
    WalletInbox.add(applicationContext, packageName, title, text, sbn.postTime)
  }
}
