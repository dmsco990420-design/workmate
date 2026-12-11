package com.bitnalhee.gagye

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/** 폰 안에만 저장: 받은 카드 알림(보관함으로 갈 것), 위젯 숫자, 설정 */
object Store {
    private fun p(c: Context) = c.getSharedPreferences("gagye", Context.MODE_PRIVATE)

    @Synchronized
    fun addInbox(c: Context, text: String): Int {
        val a = JSONArray(p(c).getString("inbox", "[]"))
        a.put(JSONObject().put("text", text).put("ts", System.currentTimeMillis()))
        p(c).edit().putString("inbox", a.toString()).apply()
        return a.length()
    }

    @Synchronized
    fun takeInbox(c: Context): String {
        val s = p(c).getString("inbox", "[]") ?: "[]"
        p(c).edit().putString("inbox", "[]").apply()
        return s
    }

    fun inboxCount(c: Context) = JSONArray(p(c).getString("inbox", "[]")).length()

    /** 같은 알림이 여러 번 올라와도 한 번만 */
    @Synchronized
    fun seenBefore(c: Context, key: String): Boolean {
        val a = JSONArray(p(c).getString("seen", "[]"))
        for (i in 0 until a.length()) if (a.getString(i) == key) return true
        a.put(key)
        val keep = JSONArray()
        val from = maxOf(0, a.length() - 200)
        for (i in from until a.length()) keep.put(a.getString(i))
        p(c).edit().putString("seen", keep.toString()).apply()
        return false
    }

    /** 확인용: 금액이 들어 있는 최근 알림 20개 (폰 안에만) */
    @Synchronized
    fun addLog(c: Context, pkg: String, text: String, ok: Boolean) {
        val a = JSONArray(p(c).getString("log", "[]"))
        a.put(JSONObject().put("pkg", pkg).put("text", text.take(300)).put("ok", ok).put("ts", System.currentTimeMillis()))
        val keep = JSONArray(); val from = maxOf(0, a.length() - 20)
        for (i in from until a.length()) keep.put(a.get(i))
        p(c).edit().putString("log", keep.toString()).apply()
    }
    fun log(c: Context): String = p(c).getString("log", "[]") ?: "[]"
    fun clearLog(c: Context) = p(c).edit().putString("log", "[]").apply()

    fun ask(c: Context) = p(c).getBoolean("ask", true)
    fun setAsk(c: Context, v: Boolean) = p(c).edit().putBoolean("ask", v).apply()

    fun widget(c: Context): JSONObject = try { JSONObject(p(c).getString("widget", "{}") ?: "{}") } catch (e: Exception) { JSONObject() }
    fun setWidget(c: Context, json: String) = p(c).edit().putString("widget", json).apply()

    fun asked(c: Context) = p(c).getBoolean("askedPerm", false)
    fun setAsked(c: Context) = p(c).edit().putBoolean("askedPerm", true).apply()
}
