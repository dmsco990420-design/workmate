package com.bitnalhee.gagye

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.app.NotificationManager
import android.content.ContentValues
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Rect
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.MediaStore
import android.provider.Settings
import android.util.Base64
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.exifinterface.media.ExifInterface
import androidx.webkit.WebViewAssetLoader
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.Text
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.korean.KoreanTextRecognizerOptions
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File

class MainActivity : ComponentActivity() {

    companion object {
        @Volatile var live: MainActivity? = null
        const val HOME = "https://appassets.androidplatform.net/assets/www/index.html"
    }

    private lateinit var web: WebView
    private var ready = false
    private var pendingAction: String? = null
    private var fileCb: ValueCallback<Array<Uri>>? = null
    private var shotUri: Uri? = null
    private var saveText: String = ""

    // ── 사진 · 파일 고르기
    private val takePicture = registerForActivityResult(ActivityResultContracts.TakePicture()) { ok ->
        val u = shotUri
        if (ok && u != null) readReceipt(u) else js("__receiptDone(null)")
    }
    private val pickImage = registerForActivityResult(ActivityResultContracts.GetContent()) { u ->
        if (u != null) readReceipt(u) else js("__receiptDone(null)")
    }
    private val chooser = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        fileCb?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(r.resultCode, r.data))
        fileCb = null
    }
    private val createDoc = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val u = r.data?.data
        if (r.resultCode == Activity.RESULT_OK && u != null) {
            try { contentResolver.openOutputStream(u)?.use { it.write(saveText.toByteArray()) }; toast("저장했어요") } catch (e: Exception) { toast("저장하지 못했어요") }
        }
    }
    private val notifPerm = registerForActivityResult(ActivityResultContracts.RequestPermission()) { }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        live = this
        CardListener.channel(this)
        val loader = WebViewAssetLoader.Builder().addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this)).build()
        web = WebView(this)
        web.setBackgroundColor(Color.parseColor("#f4f4f1"))
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = false
            textZoom = 100
            mediaPlaybackRequiresUserGesture = true
        }
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(v: WebView, req: WebResourceRequest): WebResourceResponse? = loader.shouldInterceptRequest(req.url)
            override fun shouldOverrideUrlLoading(v: WebView, req: WebResourceRequest): Boolean {
                if (req.url.host == "appassets.androidplatform.net") return false
                try { startActivity(Intent(Intent.ACTION_VIEW, req.url)) } catch (e: Exception) { }
                return true
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(m: android.webkit.ConsoleMessage): Boolean {
                android.util.Log.d("GagyeTest", "${m.messageLevel()} ${m.message()} @${m.lineNumber()}"); return true
            }
            override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                fileCb?.onReceiveValue(null)
                fileCb = cb
                return try { chooser.launch(p.createIntent()); true } catch (e: Exception) { fileCb = null; false }
            }
        }
        web.addJavascriptInterface(Bridge(), "GagyeAndroid")
        setContentView(web)
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                web.evaluateJavascript("window.__back && __back()") { r -> if (r != "true") finish() }
            }
        })
        pendingAction = actionOf(intent)
        web.loadUrl(HOME)

        if (Build.VERSION.SDK_INT >= 33 && !Store.asked(this) &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            Store.setAsked(this)
            notifPerm.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        val a = actionOf(intent) ?: return
        if (ready) js("__action('$a')") else pendingAction = a
    }

    override fun onResume() {
        super.onResume()
        // 알림 읽기가 끊겼으면 다시 붙여요
        if (NotificationManagerCompat.getEnabledListenerPackages(this).contains(packageName))
            try { android.service.notification.NotificationListenerService.requestRebind(android.content.ComponentName(this, CardListener::class.java)) } catch (e: Exception) { }
    }

    override fun onDestroy() { if (live === this) live = null; super.onDestroy() }

    private fun actionOf(i: Intent?): String? {
        val nid = i?.getIntExtra("nid", 0) ?: 0
        if (nid != 0) getSystemService(NotificationManager::class.java).cancel(nid)
        return when (i?.action) { "add", "receipt", "pending" -> i.action; else -> null }
    }

    fun inboxArrived() = runOnUiThread { if (ready) js("window.__inbox && __inbox()") }

    private fun js(code: String) = runOnUiThread { web.evaluateJavascript(code, null) }
    private fun toast(t: String) = runOnUiThread { Toast.makeText(this, t, Toast.LENGTH_SHORT).show() }

    // ── 영수증: 찍거나 골라서 → 글자 읽기 (폰 안에서, 인터넷 없이)
    private fun askReceipt() = runOnUiThread {
        AlertDialog.Builder(this)
            .setTitle("영수증")
            .setItems(arrayOf("사진 찍기", "앨범에서 고르기")) { _, w ->
                if (w == 0) {
                    val dir = File(cacheDir, "shots").apply { mkdirs() }
                    val f = File(dir, "r_${System.currentTimeMillis()}.jpg")
                    shotUri = FileProvider.getUriForFile(this, "com.bitnalhee.gagye.files", f)
                    try { takePicture.launch(shotUri!!) } catch (e: Exception) { toast("카메라를 열지 못했어요"); js("__receiptDone(null)") }
                } else pickImage.launch("image/*")
            }
            .setOnCancelListener { js("__receiptDone(null)") }
            .show()
    }

    private fun loadBitmap(u: Uri, max: Int): Bitmap? {
        val o = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        contentResolver.openInputStream(u)?.use { BitmapFactory.decodeStream(it, null, o) }
        var s = 1
        while (maxOf(o.outWidth, o.outHeight) / (s * 2) >= max) s *= 2
        val bmp = contentResolver.openInputStream(u)?.use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = s }) } ?: return null
        val rot = try {
            contentResolver.openInputStream(u)?.use { ExifInterface(it).rotationDegrees } ?: 0
        } catch (e: Exception) { 0 }
        return if (rot == 0) bmp else Bitmap.createBitmap(bmp, 0, 0, bmp.width, bmp.height, Matrix().apply { postRotate(rot.toFloat()) }, true)
    }

    private fun thumb(b: Bitmap): String {
        val k = 240f / maxOf(b.width, b.height)
        val t = Bitmap.createScaledBitmap(b, maxOf(1, (b.width * k).toInt()), maxOf(1, (b.height * k).toInt()), true)
        val out = ByteArrayOutputStream()
        t.compress(Bitmap.CompressFormat.JPEG, 70, out)
        return "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
    }

    private fun readReceipt(u: Uri) {
        val bmp = try { loadBitmap(u, 2200) } catch (e: Exception) { null }
        if (bmp == null) { toast("사진을 열지 못했어요"); js("__receiptDone(null)"); return }
        val photo = thumb(bmp)
        js("__receiptBusy(" + JSONObject.quote(photo) + ")")
        TextRecognition.getClient(KoreanTextRecognizerOptions.Builder().build())
            .process(InputImage.fromBitmap(bmp, 0))
            .addOnSuccessListener { t -> js("__receiptDone(" + JSONObject().put("text", rows(t)).put("photo", photo).toString() + ")") }
            .addOnFailureListener { js("__receiptDone(" + JSONObject().put("text", "").put("photo", photo).toString() + ")") }
    }

    /** 영수증은 이름과 금액이 멀리 떨어져 있어서, 같은 높이의 글자를 한 줄로 다시 묶어요 */
    private fun rows(t: Text): String {
        data class L(val s: String, val r: Rect)
        val ls = t.textBlocks.flatMap { b -> b.lines.mapNotNull { l -> l.boundingBox?.let { L(l.text, it) } } }.sortedBy { it.r.centerY() }
        val groups = mutableListOf<MutableList<L>>()
        for (l in ls) {
            val g = groups.lastOrNull()
            if (g != null) {
                val cy = g.map { it.r.centerY() }.average()
                val h = minOf(g.map { it.r.height() }.average(), l.r.height().toDouble())
                if (Math.abs(l.r.centerY() - cy) < h * 0.55) { g.add(l); continue }
            }
            groups.add(mutableListOf(l))
        }
        return groups.joinToString("\n") { g -> g.sortedBy { it.r.left }.joinToString(" ") { it.s } }
    }

    // ── 화면(자바스크립트)에서 부르는 것들
    inner class Bridge {
        @JavascriptInterface fun ready() = runOnUiThread {
            ready = true
            pendingAction?.let { js("__action('$it')") }
            pendingAction = null
        }
        @JavascriptInterface fun takeInbox(): String = Store.takeInbox(this@MainActivity)
        @JavascriptInterface fun setWidget(json: String) { Store.setWidget(this@MainActivity, json); Widgets.updateAll(this@MainActivity) }
        @JavascriptInterface fun listenerOn(): Boolean = NotificationManagerCompat.getEnabledListenerPackages(this@MainActivity).contains(packageName)
        @JavascriptInterface fun openListenerSettings() = runOnUiThread {
            try { startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)) } catch (e: Exception) { startActivity(Intent(Settings.ACTION_SETTINGS)) }
        }
        @JavascriptInterface fun getAsk(): Boolean = Store.ask(this@MainActivity)
        @JavascriptInterface fun getLog(): String = Store.log(this@MainActivity)
        @JavascriptInterface fun clearLog() = Store.clearLog(this@MainActivity)
        @JavascriptInterface fun appName(pkg: String): String = try { packageManager.getApplicationLabel(packageManager.getApplicationInfo(pkg, 0)).toString() } catch (e: Exception) { pkg }
        @JavascriptInterface fun batteryOk(): Boolean = (getSystemService(POWER_SERVICE) as android.os.PowerManager).isIgnoringBatteryOptimizations(packageName)
        @SuppressLint("BatteryLife")
        @JavascriptInterface fun openBattery() = runOnUiThread {
            try { startActivity(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:$packageName"))) }
            catch (e: Exception) { try { startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)) } catch (e2: Exception) { } }
        }
        @JavascriptInterface fun setAsk(v: Boolean) {
            Store.setAsk(this@MainActivity, v)
            if (v && Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
                runOnUiThread { notifPerm.launch(Manifest.permission.POST_NOTIFICATIONS) }
        }
        @JavascriptInterface fun testNotify() {
            val t = "[Web발신]\n가계부메이트 시험\n카드 승인 4,500원 일시불\n카페 다온"
            if (!NotificationManagerCompat.from(this@MainActivity).areNotificationsEnabled()) { toast("알림이 꺼져 있어요 · 설정에서 가계부메이트 알림을 켜 주세요"); return }
            CardListener.ask(this@MainActivity, t)
        }
        @JavascriptInterface fun pickReceipt() = askReceipt()
        /** 내가 고른 캐릭터 그림을 위젯에도 쓰게 저장 (빈 값이면 기본 그림) */
        @JavascriptInterface fun setChar(dataUrl: String) {
            val f = File(filesDir, "char.png")
            try {
                if (dataUrl.isBlank()) f.delete()
                else f.writeBytes(Base64.decode(dataUrl.substringAfter(","), Base64.DEFAULT))
            } catch (e: Exception) { f.delete() }
            Widgets.updateAll(this@MainActivity)
        }
        @JavascriptInterface fun setDark(d: Boolean) = runOnUiThread {
            val c = Color.parseColor(if (d) "#121413" else "#f4f4f1")
            window.statusBarColor = c; window.navigationBarColor = c
            web.setBackgroundColor(c)
            var f = window.decorView.systemUiVisibility
            f = if (d) f and View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR.inv() and View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR.inv()
                else f or View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
            window.decorView.systemUiVisibility = f
        }
        @JavascriptInterface fun saveFile(name: String, text: String, mime: String) {
            if (Build.VERSION.SDK_INT >= 29) {
                try {
                    val v = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, name)
                        put(MediaStore.Downloads.MIME_TYPE, mime)
                    }
                    val u = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v) ?: throw Exception()
                    contentResolver.openOutputStream(u)?.use { it.write(text.toByteArray()) }
                    toast("다운로드 폴더에 저장했어요")
                } catch (e: Exception) { toast("저장하지 못했어요") }
            } else runOnUiThread {
                saveText = text
                createDoc.launch(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE, name))
            }
        }
    }
}
