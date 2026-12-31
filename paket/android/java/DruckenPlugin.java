package de.familyprojekt.notizblock;

// Drucken in der APK (Klaus 08.12.2026, Paket A, APK 0.28.2: „Buch als PDF“ mit 42 Rezepten wartete über 300 s, kein Druckfenster;
// Drucken aus dem Rezept ging auch nicht). In der Android-WebView ist window.print() stumm: kein Dialog, kein afterprint.
// Baustein für jede Pro-App: wortgleich übernehmen, nur de.familyprojekt.notizblock wird ersetzt (paket/android/nachbessern.mjs, Schritt 11).
// Die Seite ruft es über kern/ausgabe/druck.mjs (drucke).
//  · beginne                 legt eine leere Zwischendatei im Cache an (drucken/<id>.html), zurück {id}. Räumt Reste älter als 1 h.
//  · teil {id, text}         hängt ein Stück an. Das Dokument kommt in Stücken, nie als ein riesiger Aufruf (Lehre aus der leeren
//                            Sicherung, 0.26.1). Höchstens 200 MB.
//  · drucke {id, name}       lädt die Datei in eine unsichtbare WebView (ohne Skript, ohne Netz) und öffnet nach onPageFinished
//                            Androids Druckdialog (PrintManager) mit „Als PDF speichern“. Zurück {art:"geoeffnet"}, sobald der Dialog
//                            angefordert ist. Die WebView lebt, bis Android den Druckauftrag beendet (onFinish); dann ist auch die
//                            Zwischendatei weg.
// Keine Sonderrechte, keine Stelle im Manifest.

import android.content.Context;
import android.net.Uri;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "Drucken")
public class DruckenPlugin extends Plugin {
    static final long GRENZE = 200L * 1024 * 1024;
    private final ExecutorService arbeit = Executors.newSingleThreadExecutor();
    private final Map<String, File> offen = new HashMap<>();
    private final Set<WebView> laufend = new HashSet<>();

    private File ordner() { File d = new File(getContext().getCacheDir(), "drucken"); d.mkdirs(); return d; }

    @PluginMethod
    public void beginne(PluginCall call) {
        arbeit.execute(() -> {
            try {
                File d = ordner(); File[] alt = d.listFiles(); long jetzt = System.currentTimeMillis();
                if (alt != null) for (File f : alt) if (jetzt - f.lastModified() > 3600_000L) f.delete();
                String id = UUID.randomUUID().toString(); File f = new File(d, id + ".html");
                new FileOutputStream(f).close();
                synchronized (offen) { offen.put(id, f); }
                JSObject o = new JSObject(); o.put("id", id); call.resolve(o);
            } catch (Exception e) { call.reject("Drucken: " + e.getMessage()); }
        });
    }

    @PluginMethod
    public void teil(PluginCall call) {
        final String id = call.getString("id"), t = call.getString("text");
        arbeit.execute(() -> {
            File f; synchronized (offen) { f = offen.get(id); }
            if (f == null || t == null) { call.reject("Drucken: unbekannter Auftrag"); return; }
            byte[] b = t.getBytes(StandardCharsets.UTF_8);
            if (f.length() + b.length > GRENZE) { synchronized (offen) { offen.remove(id); } f.delete(); call.reject("Drucken: Dokument über 200 MB"); return; }
            try (FileOutputStream aus = new FileOutputStream(f, true)) { aus.write(b); call.resolve(); }
            catch (Exception e) { call.reject("Drucken: " + e.getMessage()); }
        });
    }

    @PluginMethod
    public void drucke(PluginCall call) {
        final String id = call.getString("id"), roh = call.getString("name", "Dokument");
        final String name = roh == null || roh.trim().isEmpty() ? "Dokument" : roh.trim();
        arbeit.execute(() -> {   /* erst nach allen Stücken: derselbe Strang wie teil */
            final File f; synchronized (offen) { f = offen.remove(id); }
            if (f == null) { call.reject("Drucken: unbekannter Auftrag"); return; }
            getActivity().runOnUiThread(() -> {
                try {
                    final WebView wv = new WebView(getActivity());
                    WebSettings s = wv.getSettings();
                    s.setJavaScriptEnabled(false);
                    s.setAllowFileAccess(true);   /* nur diese eine Datei im eigenen Cache */
                    s.setAllowContentAccess(false);
                    s.setBlockNetworkLoads(true);   /* Bilder sind data:-Adressen; nichts aus dem Netz */
                    wv.setWebViewClient(new WebViewClient() {
                        private boolean fertig = false;
                        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
                        @Override public void onPageFinished(WebView v, String url) {
                            if (fertig) return; fertig = true;
                            try {
                                PrintManager pm = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                                PrintAttributes a = new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build();
                                pm.print(name, new Huelle(v.createPrintDocumentAdapter(name), v, f), a);
                                JSObject o = new JSObject(); o.put("art", "geoeffnet"); call.resolve(o);
                            } catch (Exception e) { weg(v, f); call.reject("Drucken: " + e.getMessage()); }
                        }
                    });
                    laufend.add(wv);
                    wv.loadUrl(Uri.fromFile(f).toString());
                } catch (Exception e) { f.delete(); call.reject("Drucken: " + e.getMessage()); }
            });
        });
    }

    private void weg(WebView v, File f) {
        laufend.remove(v);
        try { v.destroy(); } catch (Exception e) { /* schon weg */ }
        f.delete();
    }

    /** Reicht alles an den Adapter der WebView weiter; wenn Android den Auftrag beendet (gedruckt, gespeichert oder abgebrochen),
     *  werden WebView und Zwischendatei freigegeben. */
    private class Huelle extends PrintDocumentAdapter {
        private final PrintDocumentAdapter innen; private final WebView v; private final File f;
        Huelle(PrintDocumentAdapter innen, WebView v, File f) { this.innen = innen; this.v = v; this.f = f; }
        @Override public void onStart() { innen.onStart(); }
        @Override public void onLayout(PrintAttributes alt, PrintAttributes neu, CancellationSignal c, LayoutResultCallback r, Bundle x) { innen.onLayout(alt, neu, c, r, x); }
        @Override public void onWrite(PageRange[] s, ParcelFileDescriptor d, CancellationSignal c, WriteResultCallback r) { innen.onWrite(s, d, c, r); }
        @Override public void onFinish() { try { innen.onFinish(); } finally { weg(v, f); } }
    }
}
