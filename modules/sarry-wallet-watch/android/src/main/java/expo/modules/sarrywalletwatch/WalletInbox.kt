package expo.modules.sarrywalletwatch

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

// The wallet notifications waiting for Sarry, kept in the phone's own small
// settings file (SharedPreferences), so one that arrives while Sarry is
// closed is still there when the app opens. The app takes them with
// takeAll(), which also empties the list. At most MAX are kept (newest).
object WalletInbox {
  private const val FILE = "sarry_wallet_inbox"
  private const val KEY = "items"
  private const val MAX = 30

  // While the app is open: called with each new one, so it shows at once
  val observers: MutableSet<(Map<String, Any>) -> Unit> = mutableSetOf()

  @Synchronized
  fun add(context: Context, packageName: String, title: String, text: String, postedAt: Long) {
    val prefs = context.getSharedPreferences(FILE, Context.MODE_PRIVATE)
    val list = JSONArray(prefs.getString(KEY, "[]"))
    // The same notification can be posted again (updated): keep it once
    val id = "$postedAt-${text.hashCode()}"
    for (i in 0 until list.length()) {
      if (list.getJSONObject(i).optString("id") == id) {
        return
      }
    }
    val item = JSONObject()
    item.put("id", id)
    item.put("packageName", packageName)
    item.put("title", title)
    item.put("text", text)
    item.put("postedAt", postedAt.toDouble())
    list.put(item)
    // Too many: drop the oldest
    val kept = JSONArray()
    val start = if (list.length() > MAX) list.length() - MAX else 0
    for (i in start until list.length()) {
      kept.put(list.getJSONObject(i))
    }
    prefs.edit().putString(KEY, kept.toString()).apply()

    val asMap = toMap(item)
    for (observer in observers.toList()) {
      observer(asMap)
    }
  }

  // Every waiting one, oldest first, and the list is emptied
  @Synchronized
  fun takeAll(context: Context): List<Map<String, Any>> {
    val prefs = context.getSharedPreferences(FILE, Context.MODE_PRIVATE)
    val list = JSONArray(prefs.getString(KEY, "[]"))
    prefs.edit().putString(KEY, "[]").apply()
    val result = mutableListOf<Map<String, Any>>()
    for (i in 0 until list.length()) {
      result.add(toMap(list.getJSONObject(i)))
    }
    return result
  }

  private fun toMap(item: JSONObject): Map<String, Any> {
    return mapOf(
      "id" to item.optString("id"),
      "packageName" to item.optString("packageName"),
      "title" to item.optString("title"),
      "text" to item.optString("text"),
      "postedAt" to item.optDouble("postedAt")
    )
  }
}
