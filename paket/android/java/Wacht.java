package de.familyprojekt.notizblock;

import android.app.AlertDialog;
import android.os.Build;
import android.os.SystemClock;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import android.webkit.WebViewRenderProcess;
import android.webkit.WebViewRenderProcessClient;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

/**
 * Passt auf, dass die App nie als schwarzes Fenster stehen bleibt (Klaus 31.12.2026).
 * Ist die Seite abgestürzt oder von Android beendet worden, baut sich das Fenster neu auf; Gespeichertes ist wieder da.
 * Reagiert sie länger nicht mehr (ab Android 10), fragt die App: warten oder neu laden. Von selbst beendet sie nichts.
 */
final class Wacht {
    private static final long GEDULD = 10_000;
    private static long zuletzt;
    private static int hintereinander;
    private static AlertDialog frage;

    static void an(BridgeActivity a) {
        a.getBridge().addWebViewListener(new WebViewListener() {
            @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail d) {
                weg();
                long jetzt = SystemClock.elapsedRealtime();
                hintereinander = jetzt - zuletzt < 15_000 ? hintereinander + 1 : 1;
                zuletzt = jetzt;
                // Stürzt sie immer wieder gleich ab, hilft neu aufbauen nicht: lieber zu als eine Endlosschleife.
                a.runOnUiThread(() -> { if (a.isFinishing() || a.isDestroyed()) return; if (hintereinander > 3) a.finishAndRemoveTask(); else a.recreate(); });
                return true;
            }
        });
        if (Build.VERSION.SDK_INT >= 29) a.getBridge().getWebView().setWebViewRenderProcessClient(a.getMainExecutor(), new Langsam(a));
    }

    private static void weg() {
        try { if (frage != null) frage.dismiss(); } catch (RuntimeException e) { /* das Fenster dazu gibt es schon nicht mehr */ }
        frage = null;
    }

    @androidx.annotation.RequiresApi(29)
    private static final class Langsam extends WebViewRenderProcessClient {
        private final BridgeActivity a;
        private long seit;
        Langsam(BridgeActivity a) { this.a = a; }
        @Override public void onRenderProcessUnresponsive(WebView w, WebViewRenderProcess p) {
            long jetzt = SystemClock.elapsedRealtime();
            if (seit == 0) seit = jetzt;
            // Android meldet sich etwa alle fünf Sekunden, das erste Mal nach fünf.
            if (jetzt - seit < GEDULD - 5_000 || frage != null || a.isFinishing() || p == null) return;
            frage = new AlertDialog.Builder(a).setTitle("Der Notizblock reagiert nicht").setMessage("Was gespeichert ist, bleibt erhalten.")
                .setPositiveButton("Neu laden", (d, n) -> { frage = null; p.terminate(); })
                .setNegativeButton("Warten", (d, n) -> { frage = null; seit = SystemClock.elapsedRealtime() + 15_000; })
                .setCancelable(false).show();
        }
        @Override public void onRenderProcessResponsive(WebView w, WebViewRenderProcess p) { seit = 0; weg(); }
    }

    private Wacht() { }
}
