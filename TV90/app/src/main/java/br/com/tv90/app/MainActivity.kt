package br.com.tv90.app

import android.annotation.SuppressLint
import android.app.Activity
import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout

class MainActivity : Activity() {
    private lateinit var webView: WebView
    private var fullScreenView: View? = null
    private var fullScreenContainer: FrameLayout? = null
    private var customViewCallback: WebChromeClient.CustomViewCallback? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        window.statusBarColor = Color.BLACK
        window.navigationBarColor = Color.BLACK

        webView = WebView(this).apply {
            setBackgroundColor(Color.BLACK)
            isFocusable = true
            isFocusableInTouchMode = true
            requestFocus(View.FOCUS_DOWN)
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.loadsImagesAutomatically = true
            settings.javaScriptCanOpenWindowsAutomatically = true
            settings.setSupportMultipleWindows(false)
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            CookieManager.getInstance().setAcceptCookie(true)
            CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                    val uri = request?.url ?: return false
                    return uri.scheme != "https" && uri.scheme != "http"
                }
            }
            webChromeClient = object : WebChromeClient() {
                override fun onShowCustomView(view: View, callback: CustomViewCallback) {
                    if (fullScreenView != null) {
                        callback.onCustomViewHidden()
                        return
                    }
                    fullScreenView = view
                    customViewCallback = callback
                    val container = FrameLayout(this@MainActivity)
                    container.setBackgroundColor(Color.BLACK)
                    container.addView(view, FrameLayout.LayoutParams(-1, -1))
                    fullScreenContainer = container
                    setContentView(container)
                    enterImmersiveMode()
                }

                override fun onHideCustomView() {
                    fullScreenContainer?.removeAllViews()
                    fullScreenContainer = null
                    fullScreenView = null
                    customViewCallback = null
                    setContentView(webView)
                    enterImmersiveMode()
                }
            }
        }
        setContentView(webView)
        enterImmersiveMode()
        webView.loadUrl(TV_URL)
    }

    private fun enterImmersiveMode() {
        window.decorView.systemUiVisibility = (
            View.SYSTEM_UI_FLAG_FULLSCREEN
                or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            )
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) enterImmersiveMode()
    }

    @Deprecated("Deprecated in Android API, retained for TV remote compatibility")
    override fun onBackPressed() {
        if (fullScreenView != null) {
            customViewCallback?.onCustomViewHidden()
            fullScreenContainer?.removeAllViews()
            fullScreenContainer = null
            fullScreenView = null
            customViewCallback = null
            setContentView(webView)
            enterImmersiveMode()
        } else if (webView.canGoBack()) {
            webView.goBack()
        } else {
            webView.loadUrl(TV_URL)
        }
    }

    override fun onDestroy() {
        if (::webView.isInitialized) webView.destroy()
        super.onDestroy()
    }

    companion object {
        // The slash is significant: /tv redirects to HTTP on this host, while /tv/ serves HTTPS.
        private const val TV_URL = "https://tv90.com.br/tv/"
    }
}
