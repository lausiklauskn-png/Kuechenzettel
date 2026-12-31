package de.familyprojekt.notizblock;

import android.Manifest;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.res.Configuration;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/** Fragt vor dem ersten Hören nach dem Mikrofon: { erlaubt }. */
@CapacitorPlugin(name = "Geraet", permissions = { @Permission(alias = "mikrofon", strings = { Manifest.permission.RECORD_AUDIO }) })
public class GeraetPlugin extends Plugin {
    /**
     * Die WebView vergrößert mit der Systemschrift jeden Text, auch den auf dem Notizblatt und im Kalender; dort verrutscht dann der Umbruch.
     * Darum bleibt sie bei 100 %, und die Seite bekommt die Schriftgröße des Geräts gesagt: assets/tor.js wendet sie an, bevor etwas gezeichnet ist.
     */
    @Override public void load() {
        WebSettings s = getBridge().getWebView().getSettings();
        s.setUseWideViewPort(true); s.setLoadWithOverviewMode(false);   // A··A geht über die Angabe viewport der Seite
        s.setTextZoom(100); s.setMinimumFontSize(1); s.setMinimumLogicalFontSize(1);
        getBridge().getWebView().addJavascriptInterface(new Schrift(), "NotizblockGeraet");
    }

    private volatile float groesse = 0;
    private float jetzt() { return groesse > 0 ? groesse : getContext().getResources().getConfiguration().fontScale; }
    public final class Schrift { @JavascriptInterface public float schrift() { return jetzt(); } }

    @Override protected void handleOnConfigurationChanged(Configuration neu) {
        super.handleOnConfigurationChanged(neu);
        if (neu.fontScale <= 0) return;
        groesse = neu.fontScale;
        getBridge().getWebView().evaluateJavascript("window.__nbSchrift && __nbSchrift()", null);
    }

    /** Der Text der Zwischenablage für „Einfügen“ im Menü der rechten Maustaste: die WebView gibt ihn der Seite nicht. */
    @PluginMethod public void ablage(PluginCall call) {
        ClipboardManager m = (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
        ClipData d = m == null ? null : m.getPrimaryClip();
        CharSequence t = d == null || d.getItemCount() == 0 ? "" : d.getItemAt(0).coerceToText(getContext());
        call.resolve(new JSObject().put("text", t == null ? "" : t.toString()));
    }

    private boolean erlaubt() { return getPermissionState("mikrofon") == PermissionState.GRANTED; }

    @PluginMethod public void mikrofon(PluginCall call) {
        if (erlaubt()) { call.resolve(new JSObject().put("erlaubt", true)); return; }
        requestPermissionForAlias("mikrofon", call, "mikrofonZurueck");
    }

    @PermissionCallback private void mikrofonZurueck(PluginCall call) { call.resolve(new JSObject().put("erlaubt", erlaubt())); }
}
