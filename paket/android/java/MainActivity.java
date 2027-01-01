package de.familyprojekt.notizblock;

import android.content.res.Configuration;
import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import de.familyprojekt.fenster.FensterRaender;
import de.familyprojekt.fenster.TastenStreifen;

/** Hülle des Notizblocks um dieselbe Seite wie die PWA. Die Plugins sind Bausteine der Schwester-Apps (Herkunft: paket/android/HERKUNFT.md). */
public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle state) {
        registerPlugin(AppDateiPlugin.class);
        registerPlugin(DruckenPlugin.class);
        registerPlugin(SprachePlugin.class);
        registerPlugin(FamilienakteKalenderPlugin.class);
        registerPlugin(GeraetPlugin.class);
        registerPlugin(SchwebePlugin.class);
        registerPlugin(EingangPlugin.class);
        registerPlugin(de.familyprojekt.dateiorganizer.DoUpdatesPlugin.class);
        super.onCreate(state);
        if (getBridge() != null) {
            Wacht.an(this);
            getBridge().setWebViewClient(new com.getcapacitor.BridgeWebViewClient(getBridge()) {
                @Override public boolean shouldOverrideUrlLoading(android.webkit.WebView w, android.webkit.WebResourceRequest r) {
                    android.net.Uri u = r.getUrl();
                    return !VideoRahmen.erlaubt(u.getScheme(), u.getHost(), u.getPort(), u.getPath(), r.isForMainFrame()) && super.shouldOverrideUrlLoading(w, r);
                }
            });
        }
        // Nur in der Prüf-App und nur, wenn der Emulator es über adb einschaltet: die Probe darf in die Seite schauen.
        if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0 && "1".equals(android.provider.Settings.Global.getString(getContentResolver(), "notizblock_probe"))) android.webkit.WebView.setWebContentsDebuggingEnabled(true);
        FensterRaender.anInhalt(this);
        TastenStreifen.anwenden(this);
        // Zurück: erst fragt die App selbst (Fenster zu, vorige Ansicht); auf der Startseite geht sie in den Hintergrund.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                if (getBridge() == null || getBridge().getWebView() == null) { moveTaskToBack(true); return; }
                getBridge().getWebView().evaluateJavascript("!!(window.__nbZurueck && window.__nbZurueck())", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
            }
        });
    }

    /** Kamera, Teilen, Dateiauswahl: die App kommt gleich zurück, der schwebende Knopf bleibt weg. */
    @Override public void startActivityForResult(android.content.Intent i, int code, Bundle o) { SchwebePlugin.selbst = System.currentTimeMillis(); super.startActivityForResult(i, code, o); }

    /** Größere Schrift am Gerät zieht GeraetPlugin nach; Getipptes bleibt stehen. */
    @Override public void onConfigurationChanged(Configuration neu) {
        super.onConfigurationChanged(neu);
        TastenStreifen.anwenden(this);
    }
}
