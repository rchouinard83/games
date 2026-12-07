package com.pantherstudios.arcade

import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/**
 * Fullscreen WebView shell that loads the Alien Arcade launcher from assets.
 *
 * The launcher is the hub: it links to every bundled game, and each game's
 * "Back to Alien Arcade" link returns here. The Android back button goes
 * back one page inside a game; on the launcher it closes the app.
 */
class MainActivity : Activity() {

    private lateinit var webView: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        webView = WebView(this).apply {
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true          // localStorage for Best scores
                databaseEnabled = true
                mediaPlaybackRequiresUserGesture = false // boot-intro audio autoplays
                loadWithOverviewMode = true
                useWideViewPort = true
                builtInZoomControls = false
                displayZoomControls = false
                cacheMode = android.webkit.WebSettings.LOAD_DEFAULT
            }
            webViewClient = object : WebViewClient() {
                // Keep game navigation inside the WebView, but hand mailto:
                // links to the system email app — the WebView cannot show the
                // Android app chooser on its own, so taps would do nothing.
                override fun shouldOverrideUrlLoading(
                    view: WebView,
                    url: String
                ): Boolean {
                    // Web links (the Panther Studios site, GitHub downloads) open in the
                    // phone's browser: the games themselves are local files.
                    if (url.startsWith("mailto:") || url.startsWith("http://") || url.startsWith("https://")) {
                        try {
                            startActivity(
                                Intent(Intent.ACTION_VIEW, Uri.parse(url))
                            )
                        } catch (_: ActivityNotFoundException) {
                            // No app to open it with; stay in the game.
                        }
                        return true
                    }
                    return false
                }
            }
            webChromeClient = WebChromeClient()
            isSoundEffectsEnabled = false
        }
        setContentView(webView)

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            webView.loadUrl(ARCADE_URL)
        }
        enterImmersiveMode()
        checkForUpdate()
    }

    /**
     * Quiet update check: asks GitHub for the newest release and compares its
     * versionCode with this build. When a newer one exists, offers to open the
     * permanent download link (the browser downloads it and Android updates
     * the app in place — best scores and settings survive).
     * Runs off the main thread; silent on any failure (offline, rate limits).
     */
    private fun checkForUpdate() {
        Thread {
            try {
                val conn = (URL(LATEST_RELEASE_API).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 8000
                    readTimeout = 8000
                    setRequestProperty("Accept", "application/vnd.github+json")
                }
                if (conn.responseCode != HttpURLConnection.HTTP_OK) return@Thread
                val text = conn.inputStream.bufferedReader().use { it.readText() }
                val json = JSONObject(text)
                // The release notes carry "versionCode: N" so we can compare
                // builds without the tag name encoding a version.
                val match = Regex("versionCode:\\s*(\\d+)").find(json.optString("body"))
                    ?: return@Thread
                val remoteCode = match.groupValues[1].toIntOrNull() ?: return@Thread
                if (remoteCode > BuildConfig.VERSION_CODE) {
                    runOnUiThread { offerUpdate() }
                }
            } catch (_: Exception) {
                // Offline or blocked: no nagging, just play.
            }
        }.start()
    }

    private fun offerUpdate() {
        if (isFinishing || isDestroyed) return
        android.app.AlertDialog.Builder(this)
            .setTitle("Alien Arcade update")
            .setMessage("A newer version is available. Download it to update — your best scores are kept.")
            .setPositiveButton("Download") { _, _ ->
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(LATEST_APK_URL)))
                } catch (_: ActivityNotFoundException) {
                    // No browser: nothing else we can do.
                }
            }
            .setNegativeButton("Not now", null)
            .show()
    }

    /**
     * Back button: inside a game go back a page; on the launcher, close the app.
     */
    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack()
        } else {
            @Suppress("DEPRECATION")
            super.onBackPressed()
        }
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) enterImmersiveMode()
    }

    @Suppress("DEPRECATION")
    private fun enterImmersiveMode() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false)
            window.insetsController?.apply {
                hide(WindowInsets.Type.systemBars())
                systemBarsBehavior =
                    WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            }
        } else {
            window.decorView.systemUiVisibility = (
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    or View.SYSTEM_UI_FLAG_FULLSCREEN
                    or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                )
        }
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onPause() {
        webView.onPause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
        enterImmersiveMode()
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }

    companion object {
        // The Arcade launcher is the hub page; games live beside it under www/.
        private const val ARCADE_URL =
            "file:///android_asset/www/AlienGameLauncher/AlienGameLauncher.html"

        // Permanent update endpoints: the "latest" release is overwritten with
        // each new build, so these URLs never change.
        private const val LATEST_RELEASE_API =
            "https://api.github.com/repos/rchouinard83/games/releases/latest"
        private const val LATEST_APK_URL =
            "https://github.com/rchouinard83/games/releases/download/latest/AlienArcade.apk"
    }
}