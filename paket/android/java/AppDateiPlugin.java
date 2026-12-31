package de.familyprojekt.notizblock;

// Dateien aus der App hinaus und hinein (Klaus 07.12.2026, Schritt 3.2). Baustein für jede Pro-App: wortgleich übernehmen, nur de.familyprojekt.notizblock
// wird ersetzt (paket/android/nachbessern.mjs, Schritt 9). Die Seite ruft es über kern/oberflaeche/dateiausgabe.mjs.
//  · speichern {name, typ, b64}   Androids Speichern-Dialog (ACTION_CREATE_DOCUMENT); zurück {ort} = der Name, unter dem es liegt,
//                                 ohne Wahl {} (abgebrochen). Keine Sonderrechte: Android gibt nur diese eine Datei frei.
//  · teilen {name, typ, titel, b64}  Datei in den Cache (teilen/), Teilen-Menü über den FileProvider der App.
//  · teileText {text, titel}      Text oder Link über Androids Teilen-Menü (ACTION_SEND text/plain, EXTRA_TEXT), ohne Datei
//                                 (Klaus 08.12.2026: „Teilen wird nur in die Zwischenablage kopiert.“ – die WebView kennt navigator.share
//                                 nicht). Die App selbst steht nicht in der Auswahl (sie nimmt geteilten Text für Bons an).
//  · eingang                      eine Datei, die mit „Öffnen mit“ (VIEW) oder „Teilen“ (SEND) an die App ging: {name, text} oder {},
//                                 einmal abholen. Trifft eine neue ein, während die App läuft, kommt das Fenster-Ereignis appdateieingang.
//                                 Höchstens 50 MB; gelesen wird als UTF-8-Text, die Seite prüft den Inhalt selbst.
//                                 Ein PDF (Kassenbon vom Scanner, Klaus 07.12.2026 „Quanto costa?“) kommt als {name, typ, b64}; geteilter
//                                 Text ohne Datei (SEND mit EXTRA_TEXT) als {name:"geteilt.txt", typ:"text/plain", text}.

import android.content.ComponentName;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "AppDatei")
public class AppDateiPlugin extends Plugin {
    static final long GRENZE = 50L * 1024 * 1024;
    static final String GELESEN = "appdatei.gelesen";
    private final ExecutorService arbeit = Executors.newSingleThreadExecutor();
    private JSObject wartend = null;

    @Override
    public void load() { nimm(getActivity().getIntent()); }

    @Override
    protected void handleOnNewIntent(Intent intent) { super.handleOnNewIntent(intent); nimm(intent); }

    /** Eine Datei aus „Öffnen mit“ oder „Teilen“ lesen; das Schema der App (geteilte Rezepte) bleibt beim App-Plugin. */
    private void nimm(Intent i) {
        if (i == null || i.getBooleanExtra(GELESEN, false)) return;
        Uri u = null;
        if (Intent.ACTION_VIEW.equals(i.getAction())) u = i.getData();
        else if (Intent.ACTION_SEND.equals(i.getAction())) u = i.getParcelableExtra(Intent.EXTRA_STREAM);
        if (u == null && Intent.ACTION_SEND.equals(i.getAction()) && "text/plain".equals(i.getType())) {
            CharSequence t = i.getCharSequenceExtra(Intent.EXTRA_TEXT);
            if (t == null || t.length() == 0 || t.length() > GRENZE) return;
            i.putExtra(GELESEN, true);
            JSObject o = new JSObject(); o.put("name", "geteilt.txt"); o.put("typ", "text/plain"); o.put("text", t.toString());
            synchronized (this) { wartend = o; }
            getBridge().triggerWindowJSEvent("appdateieingang");
            return;
        }
        if (u == null || !("content".equals(u.getScheme()) || "file".equals(u.getScheme()))) return;
        i.putExtra(GELESEN, true);
        final Uri quelle = u;
        final String typ = i.getType() != null ? i.getType() : getContext().getContentResolver().getType(u);
        arbeit.execute(() -> {
            try (InputStream ein = getContext().getContentResolver().openInputStream(quelle)) {
                if (ein == null) return;
                ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] puffer = new byte[65536]; int n; long summe = 0;
                while ((n = ein.read(puffer)) > 0) { summe += n; if (summe > GRENZE) return; b.write(puffer, 0, n); }
                String name = anzeigeName(quelle);
                boolean pdf = "application/pdf".equals(typ) || name.toLowerCase().endsWith(".pdf");
                JSObject o = new JSObject(); o.put("name", name); if (typ != null) o.put("typ", pdf ? "application/pdf" : typ);
                if (pdf) o.put("b64", Base64.encodeToString(b.toByteArray(), Base64.NO_WRAP));
                else o.put("text", new String(b.toByteArray(), StandardCharsets.UTF_8));
                synchronized (this) { wartend = o; }
                getBridge().triggerWindowJSEvent("appdateieingang");
            } catch (Exception e) { /* nicht lesbar: nichts geschieht, die Seite bleibt, wie sie war */ }
        });
    }

    private String anzeigeName(Uri u) {
        try (Cursor c = getContext().getContentResolver().query(u, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (c != null && c.moveToFirst() && !c.isNull(0)) return c.getString(0);
        } catch (Exception e) { /* ohne Namen */ }
        String s = u.getLastPathSegment(); return s == null ? "" : s;
    }

    @PluginMethod
    public void eingang(PluginCall call) {
        JSObject o; synchronized (this) { o = wartend; wartend = null; }
        call.resolve(o == null ? new JSObject() : o);
    }

    // Klaus 07.12.2026: eine große Sicherung kam als Datei mit 0 KB an. Während Androids Speichern-Dialog offen ist, legt Capacitor den
    // offenen Aufruf samt aller Daten im Sicherungs-Bundle der Activity ab; das Bundle trägt nur etwa 1 MB, eine Sicherung mit Bildern
    // mehrere. Die Daten gingen verloren, übrig blieb die leere Datei, die der Dialog schon angelegt hatte. Deshalb liegen die Bytes vorher
    // in einer Zwischendatei (cache/speichern/), der Aufruf trägt nur noch ihren Namen. Schlägt das Schreiben fehl, wird die leere Datei
    // wieder gelöscht, damit keine 0-KB-Datei stehen bleibt.
    @PluginMethod
    public void speichern(PluginCall call) {
        String b64 = call.getString("b64");
        if (b64 == null) { call.reject("b64 fehlt"); return; }
        File zw;
        try {
            File ordner = new File(getContext().getCacheDir(), "speichern"); ordner.mkdirs();
            zw = new File(ordner, "ausstehend-" + System.currentTimeMillis() + ".bin");
            try (FileOutputStream aus = new FileOutputStream(zw)) { aus.write(Base64.decode(b64, Base64.DEFAULT)); }
        } catch (Exception e) { call.reject("Speichern fehlgeschlagen: " + e.getMessage()); return; }
        call.getData().remove("b64");
        call.getData().put("zwischen", zw.getName());
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType(call.getString("typ", "application/octet-stream"));
        i.putExtra(Intent.EXTRA_TITLE, call.getString("name", "datei"));
        startActivityForResult(call, i, "speichernFertig");
    }

    @ActivityCallback
    private void speichernFertig(PluginCall call, ActivityResult r) {
        if (call == null) return;
        File zw = new File(new File(getContext().getCacheDir(), "speichern"), call.getString("zwischen", "-"));
        Uri u = r.getData() == null ? null : r.getData().getData();
        if (r.getResultCode() != android.app.Activity.RESULT_OK || u == null) { zw.delete(); call.resolve(new JSObject()); return; }
        arbeit.execute(() -> {
            boolean gut = false;
            try (InputStream ein = new java.io.FileInputStream(zw); OutputStream aus = getContext().getContentResolver().openOutputStream(u, "wt")) {
                if (aus == null) { call.reject("Die Datei ließ sich nicht öffnen"); return; }
                byte[] puffer = new byte[65536]; int n; long summe = 0;
                while ((n = ein.read(puffer)) > 0) { aus.write(puffer, 0, n); summe += n; }
                aus.flush();
                if (summe == 0) { call.reject("Die Sicherung war leer"); return; }
                gut = true;
                JSObject o = new JSObject(); o.put("ort", anzeigeName(u)); call.resolve(o);
            } catch (Exception e) { call.reject("Speichern fehlgeschlagen: " + e.getMessage()); }
            finally {
                zw.delete();
                if (!gut) { try { android.provider.DocumentsContract.deleteDocument(getContext().getContentResolver(), u); } catch (Exception egal) { /* bleibt stehen */ } }
            }
        });
    }

    @PluginMethod
    public void teilen(PluginCall call) {
        String b64 = call.getString("b64"); if (b64 == null) { call.reject("b64 fehlt"); return; }
        String name = call.getString("name", "datei").replaceAll("[\\\\/:*?\"<>|]", "_");
        arbeit.execute(() -> {
            try {
                File ordner = new File(getContext().getCacheDir(), "teilen"); ordner.mkdirs();
                File[] alt = ordner.listFiles(); if (alt != null) for (File f : alt) f.delete();
                File datei = new File(ordner, name);
                try (FileOutputStream aus = new FileOutputStream(datei)) { aus.write(Base64.decode(b64, Base64.DEFAULT)); }
                Uri u = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", datei);
                Intent s = new Intent(Intent.ACTION_SEND);
                s.setType(call.getString("typ", "application/octet-stream"));
                s.putExtra(Intent.EXTRA_STREAM, u);
                s.putExtra(Intent.EXTRA_SUBJECT, call.getString("titel", name));
                s.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                Intent wahl = Intent.createChooser(s, call.getString("titel", name));
                wahl.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                getActivity().runOnUiThread(() -> { try { getActivity().startActivity(wahl); call.resolve(); } catch (Exception e) { call.reject("Teilen fehlgeschlagen: " + e.getMessage()); } });
            } catch (Exception e) { call.reject("Teilen fehlgeschlagen: " + e.getMessage()); }
        });
    }

    @PluginMethod
    public void teileText(PluginCall call) {
        String text = call.getString("text");
        if (text == null || text.isEmpty()) { call.reject("text fehlt"); return; }
        if (text.length() > 200000) { call.reject("Text zu lang zum Teilen"); return; }
        String titel = call.getString("titel", "");
        Intent s = new Intent(Intent.ACTION_SEND);
        s.setType("text/plain");
        s.putExtra(Intent.EXTRA_TEXT, text);
        if (!titel.isEmpty()) s.putExtra(Intent.EXTRA_SUBJECT, titel);
        Intent wahl = Intent.createChooser(s, titel.isEmpty() ? null : titel);
        if (android.os.Build.VERSION.SDK_INT >= 24) wahl.putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS, new ComponentName[] { new ComponentName(getContext(), getActivity().getClass()) });
        getActivity().runOnUiThread(() -> { try { getActivity().startActivity(wahl); call.resolve(); } catch (Exception e) { call.reject("Teilen fehlgeschlagen: " + e.getMessage()); } });
    }
}
