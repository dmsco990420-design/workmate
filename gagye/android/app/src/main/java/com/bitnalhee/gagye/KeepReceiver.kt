package com.bitnalhee.gagye

import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.widget.Toast

/** "보관해두기": 이미 보관함에 들어가 있으니 알림만 닫아요 */
class KeepReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        c.getSystemService(NotificationManager::class.java).cancel(i.getIntExtra("id", 0))
        Toast.makeText(c, "보관했어요 · 앱을 열면 한 번에 정리해요", Toast.LENGTH_SHORT).show()
    }
}
