package com.bitnalhee.gagye

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

/** 카드사 문자 · 앱 알림 · 알림톡을 읽어 보관함에 넣고, "지금 올리기 / 보관해두기"를 물어봐요 */
class CardListener : NotificationListenerService() {

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        if (sbn.packageName == packageName) return
        val n = sbn.notification ?: return
        if (n.flags and Notification.FLAG_GROUP_SUMMARY != 0) return
        val text = textOf(n)
        val pay = Card.isPayment(text)
        if (Card.looksMoney(text)) Store.addLog(this, sbn.packageName, text, pay)   // 확인용 기록
        if (!pay) return
        if (Store.seenBefore(this, Card.key(text))) return
        Store.addInbox(this, text)
        Widgets.updateAll(this)
        MainActivity.live?.inboxArrived()
        if (Store.ask(this)) ask(this, text)
    }

    companion object {
        const val CH = "card"

        fun textOf(n: Notification): String {
            val e = n.extras
            val title = e.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
            val big = e.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString().orEmpty()
            val body = e.getCharSequence(Notification.EXTRA_TEXT)?.toString().orEmpty()
            val lines = e.getCharSequenceArray(Notification.EXTRA_TEXT_LINES)?.lastOrNull()?.toString().orEmpty()
            val main = when {
                big.length >= body.length && big.isNotBlank() -> big
                body.isNotBlank() -> body
                else -> lines
            }
            return if (title.isNotBlank() && !main.contains(title)) "$title\n$main" else main
        }

        fun channel(c: Context) {
            val nm = c.getSystemService(NotificationManager::class.java)
            if (nm.getNotificationChannel(CH) == null) {
                nm.createNotificationChannel(NotificationChannel(CH, "카드 결제 물어보기", NotificationManager.IMPORTANCE_HIGH).apply {
                    description = "카드 결제 알림이 오면 지금 올릴지, 보관해 둘지 물어봐요"
                })
            }
        }

        fun ask(c: Context, text: String) {
            channel(c)
            val id = (System.currentTimeMillis() % 100000).toInt()
            val amt = Card.amountText(text)
            val open = PendingIntent.getActivity(c, id, Intent(c, MainActivity::class.java).setAction("pending").putExtra("nid", id).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val keep = PendingIntent.getBroadcast(c, id, Intent(c, KeepReceiver::class.java).putExtra("id", id),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val b = Notification.Builder(c, CH)
                .setSmallIcon(R.drawable.ic_note)
                .setContentTitle(if (Card.isCancel(text)) "카드 취소 ${amt}" else "카드 결제 ${amt}")
                .setContentText(Card.short(text))
                .setStyle(Notification.BigTextStyle().bigText(Card.short(text)))
                .setContentIntent(open)
                .setAutoCancel(true)
                .addAction(Notification.Action.Builder(null, "지금 올리기", open).build())
                .addAction(Notification.Action.Builder(null, "보관해두기", keep).build())
            try { c.getSystemService(NotificationManager::class.java).notify(id, b.build()) } catch (e: SecurityException) { }
        }
    }
}

/** 결제 알림인지 가려내기 (자세히 읽는 건 앱 화면이 해요) */
object Card {
    private val PAY = Regex("승인|결제|사용|출금|취소|일시불|할부|누적|체크")
    private val AD = Regex("\\(광고\\)|이벤트|혜택|캐시백|청구|대금|결제\\s*예정|예정\\s*금액|할인쿠폰|명세서|거절|승인\\s*실패|한도\\s*초과|잔액\\s*부족")
    private val FX = Regex("(USD|EUR|JPY|CNY|GBP|HKD|SGD|AUD|CAD|VND|THB|TWD)\\s*[0-9]|[0-9]\\s*(USD|EUR|JPY|CNY|GBP|달러|엔|유로|위안)")
    private val AMT = Regex("(-?[0-9]{1,3}(?:,[0-9]{3})+|-?[0-9]+)\\s*원(?![가-힣])")
    private val ISSUER = Regex("카드|은행|뱅크|페이|신한|삼성|현대|KB|국민|롯데|하나|우리|BC|비씨|NH|농협|씨티|IBK|기업|수협|우체국|새마을|MG|신협|iM|SC제일|토스|카카오")

    fun isPayment(t: String) = t.isNotBlank() && PAY.containsMatchIn(t) && !AD.containsMatchIn(t) && (AMT.containsMatchIn(t) || FX.containsMatchIn(t)) && ISSUER.containsMatchIn(t)
    private val MONEY = Regex("[0-9][0-9,]*\\s*원|USD|JPY|EUR|달러")
    fun looksMoney(t: String) = MONEY.containsMatchIn(t)
    fun isCancel(t: String) = t.contains("취소")
    fun key(t: String) = t.replace(Regex("\\s+"), "").hashCode().toString()

    fun amountText(t: String): String {
        for (m in AMT.findAll(t)) {
            val before = t.substring(maxOf(0, m.range.first - 6), m.range.first)
            if (Regex("누적|잔액|한도|포인트|적립|잔여").containsMatchIn(before)) continue
            return m.groupValues[1].trimStart('-') + "원"
        }
        return if (FX.containsMatchIn(t)) "(해외 결제)" else ""
    }

    fun short(t: String) = t.replace("[Web발신]", "").replace(Regex("\\s+"), " ").trim().take(90)
}
