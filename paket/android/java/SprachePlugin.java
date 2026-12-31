package de.familyprojekt.notizblock;

// Spracheingabe des Geräts in der APK (Klaus 21.12.2026, Paket L: „Es gibt die Standard-Handy-Einstellungen für die Spracheingabe.
// Die sind meistens schon sehr gut. Nimm für Android.“). Die Android-WebView hat keinen Erkennungsdienst für die Web-Speech-Schnittstelle
// (Chromium bringt ihn nur im Browser mit); „Google“ über webkitSpeechRecognition liefert in der APK nichts. Dieses Plugin nimmt den
// SpeechRecognizer des Systems: die Spracheingabe, die am Gerät eingestellt ist (meist Google, bei Samsung auch Samsung).
// Baustein für jede Pro-App: wortgleich übernehmen, nur de.familyprojekt.notizblock wird ersetzt (paket/android/nachbessern.mjs, Schritt 12).
// Die Seite ruft es über kern/oberflaeche/diktat.mjs (spracheBruecke, geraetSprache) mit derselben Schnittstelle wie die Browser-Erkennung.
//  · verfuegbar              {da, offline}: gibt es am Gerät einen Erkenner? offline: kann er auf dem Gerät erkennen (ab Android 12)
//  · hoeren {sprache, zwischen, offline}
//                            ein Satz. Zwischenergebnisse als Ereignis "zwischen" {text}; zurück {text}, sobald der Satz fertig ist.
//                            offline: EXTRA_PREFER_OFFLINE (nur ein Wunsch); lehnt der Erkenner die Sprache offline ab, einmal ohne.
//                            Fehler als Code wie in der Browser-Erkennung (no-speech, not-allowed, audio-capture, network,
//                            language-not-supported, aborted, busy) oder kein-erkenner.
//  · halt                    hört auf; das bis dahin Gesagte kommt noch als Ergebnis an
//  · abbrechen               hört auf, ohne Ergebnis (Fehler "aborted")
// Im Hintergrund ist das Mikrofon frei. Ausnahme: Teile der App, die sichtbar über anderen Apps stehen und einen eigenen Dienst mit Mikrofon haben, setzen `weiter` (LadenAppPlugin).
// Rechte: RECORD_AUDIO steht schon im Manifest (Schritt 5); gefragt wird vorher über ModellAblage (mikroErlaubnis). Keine Stelle im Manifest.
// ⚠ Ab Android 11 braucht eine App, die den Erkenner benutzt, im Manifest <queries> mit RecognitionService (Paket-Sichtbarkeit);
//   Schritt 12 trägt es ein. Ohne den Eintrag meldet isRecognitionAvailable auf manchen Geräten „keiner“, obwohl einer da ist.

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;

@CapacitorPlugin(name = "Sprache")
public class SprachePlugin extends Plugin {
    private SpeechRecognizer erkenner;
    private PluginCall laufend;
    private String letzter = "";
    private String sprache = "de-DE";
    private boolean zwischen = true;
    private boolean offlineVersucht = false;
    static boolean weiter = false;

    @PluginMethod
    public void verfuegbar(PluginCall call) {
        JSObject r = new JSObject();
        boolean da = SpeechRecognizer.isRecognitionAvailable(getContext());
        boolean offline = false;
        if (Build.VERSION.SDK_INT >= 31) { try { offline = SpeechRecognizer.isOnDeviceRecognitionAvailable(getContext()); } catch (Exception e) { offline = false; } }
        r.put("da", da); r.put("offline", offline);
        call.resolve(r);
    }

    @PluginMethod
    public void hoeren(PluginCall call) {
        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) { call.reject("Mikrofon nicht erlaubt", "not-allowed"); return; }
        if (!SpeechRecognizer.isRecognitionAvailable(getContext())) { call.reject("Kein Erkenner am Gerät", "kein-erkenner"); return; }
        final String s = call.getString("sprache", "de-DE");
        final boolean z = Boolean.TRUE.equals(call.getBoolean("zwischen", true));
        final boolean off = Boolean.TRUE.equals(call.getBoolean("offline", true));
        getActivity().runOnUiThread(() -> {
            beenden("aborted");
            laufend = call; letzter = ""; sprache = s; zwischen = z; offlineVersucht = off;
            starte(off);
        });
    }

    @PluginMethod
    public void halt(PluginCall call) {
        getActivity().runOnUiThread(() -> { if (erkenner != null) { try { erkenner.stopListening(); } catch (Exception e) { fertig(letzter); } } call.resolve(); });
    }

    @PluginMethod
    public void abbrechen(PluginCall call) {
        getActivity().runOnUiThread(() -> { beenden("aborted"); call.resolve(); });
    }

    private void starte(boolean offline) {
        try {
            if (erkenner != null) { erkenner.destroy(); erkenner = null; }
            erkenner = SpeechRecognizer.createSpeechRecognizer(getContext());
            erkenner.setRecognitionListener(new Hoerer());
            Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, sprache);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, sprache);
            i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, zwischen);
            i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
            i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName());
            if (offline) i.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
            erkenner.startListening(i);
        } catch (Exception e) { fehler("unbekannt"); }
    }

    /** Fehler des Systems → Code der Browser-Erkennung (die Seite macht daraus ihren Satz, kern diktat.mjs fehlerArt). */
    static String code(int f) {
        switch (f) {
            case 1: case 2: case 4: case 10: case 11: return "network";   // Netz-Zeitgrenze, Netz, Server, zu viele Anfragen, Server getrennt
            case 3: return "audio-capture";
            case 5: return "aborted";                                    // ERROR_CLIENT: nach stop/cancel
            case 6: case 7: return "no-speech";                          // Zeitgrenze ohne Sprache, nichts erkannt
            case 8: return "busy";
            case 9: return "not-allowed";
            case 12: case 13: return "language-not-supported";
            default: return "unbekannt";
        }
    }

    private class Hoerer implements RecognitionListener {
        @Override public void onReadyForSpeech(Bundle b) {}
        @Override public void onBeginningOfSpeech() {}
        @Override public void onRmsChanged(float v) {}
        @Override public void onBufferReceived(byte[] b) {}
        @Override public void onEndOfSpeech() {}
        @Override public void onEvent(int t, Bundle b) {}
        @Override public void onPartialResults(Bundle b) {
            String t = erstes(b); if (t.isEmpty()) return;
            letzter = t;
            if (zwischen) notifyListeners("zwischen", new JSObject().put("text", t));
        }
        @Override public void onResults(Bundle b) { String t = erstes(b); fertig(t.isEmpty() ? letzter : t); }
        @Override public void onError(int f) {
            String c = code(f);
            /* Die Sprache gibt es offline nicht: einmal ohne den Wunsch. */
            if (offlineVersucht && (f == 12 || f == 13 || f == 11) && letzter.isEmpty()) { offlineVersucht = false; starte(false); return; }
            /* Schon etwas gehört und dann Schweigen: das Gehörte gilt. */
            if (c.equals("no-speech") && !letzter.isEmpty()) { fertig(letzter); return; }
            fehler(c);
        }
    }

    private static String erstes(Bundle b) {
        if (b == null) return "";
        ArrayList<String> l = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        return l == null || l.isEmpty() || l.get(0) == null ? "" : l.get(0);
    }

    private void fertig(String text) {
        PluginCall c = laufend; laufend = null; aufraeumen();
        if (c != null) c.resolve(new JSObject().put("text", text == null ? "" : text));
    }

    private void fehler(String code) {
        PluginCall c = laufend; laufend = null; aufraeumen();
        if (c != null) c.reject(code, code);
    }

    private void beenden(String code) {
        if (erkenner != null) { try { erkenner.cancel(); } catch (Exception e) { /* schon aus */ } }
        fehler(code);
    }

    private void aufraeumen() {
        if (erkenner != null) { try { erkenner.destroy(); } catch (Exception e) { /* schon aus */ } erkenner = null; }
    }

    @Override
    protected void handleOnPause() {
        super.handleOnPause();
        if (!weiter) getActivity().runOnUiThread(() -> beenden("aborted"));   /* im Hintergrund hört niemand zu: Mikrofon frei */
    }

    @Override
    protected void handleOnDestroy() {
        aufraeumen();
        super.handleOnDestroy();
    }
}
