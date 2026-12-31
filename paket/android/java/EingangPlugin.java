package de.familyprojekt.notizblock;

import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Was andere Apps an den Notizblock geben („Teilen“, „Öffnen mit“): Dateien unverändert als Bytes, oder ein Text.
 *  · hole → { dateien: [{ name, typ, b64 }], text, zuGross }, einmal abholen; kommt etwas, während die App läuft, meldet das Fenster-Ereignis nbeingang.
 */
@CapacitorPlugin(name = "Eingang")
public class EingangPlugin extends Plugin {
    private static final long GRENZE = 40L * 1024 * 1024;
    private static final String GELESEN = "nbeingang.gelesen";
    private final ExecutorService arbeit = Executors.newSingleThreadExecutor();
    private JSObject wartend;

    @Override public void load() { nimm(getActivity().getIntent()); }
    @Override protected void handleOnNewIntent(Intent i) { super.handleOnNewIntent(i); nimm(i); }

    private void nimm(Intent i) {
        if (i == null || i.getBooleanExtra(GELESEN, false)) return;
        List<Uri> l = new ArrayList<>();
        String a = i.getAction();
        if (Intent.ACTION_VIEW.equals(a)) { if (i.getData() != null) l.add(i.getData()); }
        else if (Intent.ACTION_SEND.equals(a)) { Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM); if (u != null) l.add(u); }
        else if (Intent.ACTION_SEND_MULTIPLE.equals(a)) { ArrayList<Uri> m = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM); if (m != null) l.addAll(m); }
        else return;
        // Nur Inhalte, die uns eine App freigegeben hat, nie Pfade auf dem Gerät.
        l.removeIf(u -> u == null || !"content".equals(u.getScheme()));
        CharSequence t = i.getCharSequenceExtra(Intent.EXTRA_TEXT);
        String text = l.isEmpty() && t != null && t.length() < 500_000 ? t.toString() : "";
        if (l.isEmpty() && text.isEmpty()) return;
        i.putExtra(GELESEN, true);
        String art = l.size() == 1 ? i.getType() : null;
        arbeit.execute(() -> {
            JSArray dateien = new JSArray(); long summe = 0; boolean gross = false;
            for (Uri u : l) try (InputStream ein = getContext().getContentResolver().openInputStream(u)) {
                if (ein == null) continue;
                ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] p = new byte[65536]; int n;
                while ((n = ein.read(p)) > 0) { summe += n; if (summe > GRENZE) { gross = true; break; } b.write(p, 0, n); }
                if (gross) break;
                String typ = getContext().getContentResolver().getType(u);
                dateien.put(new JSObject().put("name", name(u)).put("typ", typ != null ? typ : art != null ? art : "").put("b64", Base64.encodeToString(b.toByteArray(), Base64.NO_WRAP)));
            } catch (Exception e) { /* nicht lesbar: diese Datei fehlt dann */ }
            JSObject o = new JSObject().put("dateien", dateien).put("text", text).put("zuGross", gross);
            synchronized (this) { wartend = o; }
            getBridge().triggerWindowJSEvent("nbeingang");
        });
    }

    private String name(Uri u) {
        try (Cursor c = getContext().getContentResolver().query(u, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (c != null && c.moveToFirst() && !c.isNull(0)) return c.getString(0);
        } catch (Exception e) { /* ohne Namen */ }
        String s = u.getLastPathSegment(); return s == null ? "Datei" : s;
    }

    @PluginMethod public void hole(PluginCall call) { JSObject o; synchronized (this) { o = wartend; wartend = null; } call.resolve(o == null ? new JSObject() : o); }
}
