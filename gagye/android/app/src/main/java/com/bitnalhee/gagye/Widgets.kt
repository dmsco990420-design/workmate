package com.bitnalhee.gagye

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.view.View
import android.widget.RemoteViews
import java.text.NumberFormat
import java.util.Locale

class SmallWidget : AppWidgetProvider() {
    override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) = Widgets.updateAll(c)
}

class BigWidget : AppWidgetProvider() {
    override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) = Widgets.updateAll(c)
}

object Widgets {
    private fun won(n: Long) = NumberFormat.getInstance(Locale.KOREA).format(n) + "원"

    private fun open(c: Context, action: String, code: Int): PendingIntent =
        PendingIntent.getActivity(c, code, Intent(c, MainActivity::class.java).setAction(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

    fun updateAll(c: Context) {
        val m = AppWidgetManager.getInstance(c)
        val w = Store.widget(c)
        val pend = w.optInt("pending", 0) + Store.inboxCount(c)
        val month = w.optInt("month", java.util.Calendar.getInstance().get(java.util.Calendar.MONTH) + 1)

        m.getAppWidgetIds(ComponentName(c, SmallWidget::class.java)).forEach { id ->
            val v = RemoteViews(c.packageName, R.layout.widget_small)
            v.setTextViewText(R.id.today, won(w.optLong("today", 0)))
            val cf = java.io.File(c.filesDir, "char.png")
            val bmp = if (cf.exists()) android.graphics.BitmapFactory.decodeFile(cf.path) else null
            if (bmp != null) v.setImageViewBitmap(R.id.charImg, bmp) else v.setImageViewResource(R.id.charImg, R.drawable.char_ph)
            v.setTextViewText(R.id.month, "${month}월 ${won(w.optLong("spent", 0))}")
            v.setViewVisibility(R.id.pend, if (pend > 0) View.VISIBLE else View.GONE)
            v.setTextViewText(R.id.pend, "보관함 ${pend}건")
            v.setOnClickPendingIntent(R.id.root, open(c, if (pend > 0) "pending" else "open", 1))
            m.updateAppWidget(id, v)
        }
        m.getAppWidgetIds(ComponentName(c, BigWidget::class.java)).forEach { id ->
            val v = RemoteViews(c.packageName, R.layout.widget_big)
            val budget = w.optLong("budget", 0)
            v.setTextViewText(R.id.title, "${month}월 쓴 돈")
            v.setTextViewText(R.id.spent, won(w.optLong("spent", 0)))
            v.setTextViewText(R.id.left, if (budget > 0) "남은 예산 ${won(w.optLong("left", 0))}" else "예산을 정하면 보여요")
            v.setProgressBar(R.id.bar, 100, w.optInt("pct", 0), false)
            val rec = w.optJSONArray("rec")
            val rows = intArrayOf(R.id.r1, R.id.r2, R.id.r3)
            rows.forEachIndexed { i, rid ->
                val o = rec?.optJSONObject(i)
                v.setTextViewText(rid, when {
                    o != null -> "${o.optString("n")}  -${won(o.optLong("a"))}"
                    i == 0 -> "아직 올린 내역이 없어요"
                    else -> ""
                })
            }
            v.setViewVisibility(R.id.pend, if (pend > 0) View.VISIBLE else View.GONE)
            v.setTextViewText(R.id.pend, "보관함에 카드 알림 ${pend}건 · 눌러서 정리")
            v.setOnClickPendingIntent(R.id.root, open(c, "open", 2))
            v.setOnClickPendingIntent(R.id.pend, open(c, "pending", 3))
            v.setOnClickPendingIntent(R.id.bRcpt, open(c, "receipt", 4))
            v.setOnClickPendingIntent(R.id.bAdd, open(c, "add", 5))
            m.updateAppWidget(id, v)
        }
    }
}
