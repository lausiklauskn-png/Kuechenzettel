package de.familyprojekt.notizblock;

// Das Mikrofon des Notizblocks über allen Apps (Klaus 31.12.2026: „ein Mikrofon mit einer transparenten Feld, was auch über Apps funktioniert“).
// Nach SchwebePlugin aus Mein-Rezeptbuch @ f857cf6: runder Knopf, frei verschiebbar, der Platz ist gemerkt; Antippen hört zu und klappt das halb durchsichtige Feld auf.
// Anders als dort: er kommt von selbst, sobald man den Notizblock verlässt (wenn eingeschaltet), hat eine Kamera, und ✕ schließt nur ihn.
// Aus fremden Apps wird nichts gelesen und kein Bild gemacht.
//  · darf  {ueber}   · erlauben {info}  öffnet die Einstellung „Über anderen Apps anzeigen“   · an {an, zu, klein, sprechen, foto, gut, hinweis, titel}
//  · apps · oeffnen {paket, hinweis}   die App eines Ladens, der Knopf darüber   · nachHinten
//  · sage {text, an, rueck}   · Ereignisse "mikro", "kamera", "zurueck", "gut", "zu"
// Der Dienst (Art „microphone“) beginnt, solange die App noch vorn ist; nur dann lässt Android das Mikrofon danach weiter zu. Er endet mit ✕, beim Zurückkommen und nach einer Stunde ohne Tipp.

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.content.pm.ServiceInfo;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.WebView;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.activity.result.ActivityResult;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.HashSet;
import java.util.Set;

@CapacitorPlugin(name = "Schweben")
public class SchwebePlugin extends Plugin {
    static final int GRUND = 0x990B3154, KNOPF = 0xB30B6F7A, HOERT = 0xD9C62828, GUT = 0xD92F6A4A;   // halb durchsichtig
    static final Handler HAUPT = new Handler(Looper.getMainLooper());
    private static SchwebePlugin aktuell;
    private static Dienst dienst;
    static String zu = "", klein = "", sprechen = "", foto = "", gut = "", hinweis = "", titel = "";
    /** Die App hat selbst etwas geöffnet (Kamera, Teilen, Dateiauswahl): dann kommt der Knopf nicht. */
    static long selbst = 0;
    private static boolean verlassen = false, einmal = false;
    private View melder;

    static boolean laeuft() { return dienst != null; }

    @Override public void load() { aktuell = this; }

    private boolean darfUeber() { return Build.VERSION.SDK_INT >= 26 && Settings.canDrawOverlays(getContext()); }

    @PluginMethod
    public void darf(PluginCall call) { call.resolve(new JSObject().put("ueber", darfUeber())); }

    @PluginMethod
    public void erlauben(PluginCall call) {
        Uri ich = Uri.parse("package:" + getContext().getPackageName()); boolean info = Boolean.TRUE.equals(call.getBoolean("info", false));
        try { startActivityForResult(call, new Intent(info ? Settings.ACTION_APPLICATION_DETAILS_SETTINGS : Settings.ACTION_MANAGE_OVERLAY_PERMISSION, ich), "erlaubt"); }
        catch (Exception e) { call.resolve(new JSObject().put("ueber", darfUeber())); }
    }

    @ActivityCallback
    private void erlaubt(PluginCall call, ActivityResult r) { if (call != null) call.resolve(new JSObject().put("ueber", darfUeber())); }

    private SharedPreferences wahl() { return getContext().getSharedPreferences("schweben", Context.MODE_PRIVATE); }

    @PluginMethod
    public void an(PluginCall call) {
        boolean an = Boolean.TRUE.equals(call.getBoolean("an", false)); wahl().edit().putBoolean("an", an).apply();
        zu = call.getString("zu", ""); klein = call.getString("klein", ""); sprechen = call.getString("sprechen", ""); foto = call.getString("foto", ""); gut = call.getString("gut", ""); hinweis = call.getString("hinweis", ""); titel = call.getString("titel", "");
        call.resolve(new JSObject().put("an", an && darfUeber()));
    }

    /** {apps:[{paket, name}]}: was sich auf dem Gerät öffnen lässt. Bleibt auf dem Gerät. */
    @PluginMethod
    public void apps(PluginCall call) {
        PackageManager p = getContext().getPackageManager(); JSArray l = new JSArray(); Set<String> da = new HashSet<>();
        for (ResolveInfo r : p.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)) {
            String paket = r.activityInfo.packageName; if (paket.equals(getContext().getPackageName()) || !da.add(paket)) continue;
            l.put(new JSObject().put("paket", paket).put("name", String.valueOf(r.loadLabel(p))));
        }
        call.resolve(new JSObject().put("apps", l));
    }

    /** Die App eines Ladens öffnen {paket, hinweis}; der Knopf steht diesmal darüber, auch wenn er sonst aus ist. */
    @PluginMethod
    public void oeffnen(PluginCall call) {
        Intent i = getContext().getPackageManager().getLaunchIntentForPackage(call.getString("paket", "")); if (i == null) { call.reject("APP_FEHLT"); return; }
        hinweis = call.getString("hinweis", hinweis); getActivity().runOnUiThread(() -> { selbst = 0; einmal = true; try { getActivity().startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); call.resolve(); } catch (Exception e) { einmal = false; call.reject("APP_FEHLT"); } });
    }

    /** „Sprechen“ in der Leiste: zurück zu dem, was davor offen war, der Knopf bleibt darüber stehen. */
    @PluginMethod
    public void nachHinten(PluginCall call) { getActivity().runOnUiThread(() -> { selbst = 0; getActivity().moveTaskToBack(true); call.resolve(); }); }

    /** Die App geht nach hinten: der Dienst beginnt jetzt, zu sehen ist der Knopf erst, wenn sie wirklich weg ist (nicht bei einem Fenster von Android darüber). */
    @Override protected void handleOnPause() {
        super.handleOnPause(); verlassen = false; Activity a = getActivity();
        if (a == null || a.isFinishing() || !(einmal || wahl().getBoolean("an", false)) || !darfUeber() || System.currentTimeMillis() - selbst < 3000) return;
        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) return;
        try { ContextCompat.startForegroundService(getContext(), new Intent(getContext(), Dienst.class)); } catch (Exception e) { /* dann ohne Knopf */ }
    }
    @Override protected void handleOnStop() { super.handleOnStop(); verlassen = true; if (dienst != null) dienst.zeigen(); }

    @PluginMethod
    public void sage(PluginCall call) {
        final String text = call.getString("text"), wort = call.getString("rueck"); final Boolean an = call.getBoolean("an");
        HAUPT.post(() -> { if (dienst != null) dienst.sage(text, wort, an); call.resolve(); });
    }

    @PluginMethod
    public void schliessen(PluginCall call) { HAUPT.post(() -> { beenden(); call.resolve(); }); }

    static void melde(String was) { if (aktuell != null) aktuell.notifyListeners(was, new JSObject()); }
    private static void beenden() { if (dienst != null) dienst.schluss(); }

    /** Der Dienst steht (oder nicht). */
    private static void bereit() { if (aktuell != null) aktuell.wachHalten(dienst != null); }

    /** Fünf Minuten verdeckt, und die WebView friert die Seite ein; dann käme kein gesprochener Satz mehr an. Solange die Leiste steht, gilt das Fenster ihr als sichtbar (Weg aus Private Brain Pro). */
    private void wachHalten(boolean an) {
        final WebView w = getBridge() == null ? null : getBridge().getWebView(); if (w == null || Build.VERSION.SDK_INT < 26) return;
        try {
            w.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, !an);
            if (melder == null && an && w.getParent() instanceof ViewGroup) {
                melder = new View(w.getContext()) {
                    @Override protected void onWindowVisibilityChanged(int s) { super.onWindowVisibilityChanged(s); if (s != VISIBLE) HAUPT.post(() -> { if (laeuft() && aktuell == SchwebePlugin.this) w.dispatchWindowVisibilityChanged(VISIBLE); }); }
                };
                melder.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO); ((ViewGroup) w.getParent()).addView(melder, new ViewGroup.LayoutParams(0, 0));
            }
            if (w.getWindowVisibility() != View.VISIBLE) w.dispatchWindowVisibilityChanged(an ? View.VISIBLE : w.getWindowVisibility());
        } catch (RuntimeException e) { /* nur eine Hilfe, nie ein Grund abzustürzen */ }
    }

    /** Wieder in der eigenen App: die Leiste hat hier nichts zu suchen. */
    @Override protected void handleOnResume() { super.handleOnResume(); verlassen = einmal = false; beenden(); }
    @Override protected void handleOnDestroy() { beenden(); if (aktuell == this) aktuell = null; super.handleOnDestroy(); }

    public static class Dienst extends Service {
        private static final String KANAL = "schweben", ENDE = "ende";
        private static final int NUMMER = 4711;
        private WindowManager fenster;
        private WindowManager.LayoutParams lage;
        private LinearLayout leiste, mitte, antwort;
        private TextView zeile, rueck;
        private ImageButton mikro;
        private View weg, minus, kamera;
        private boolean schmal, hoert;
        private final Runnable ruhe = this::schluss, falten = () -> { if (leiste != null && !schmal && !hoert) schmal(true); };
        private static final int LANG = 450, RUHE_ANTWORT = 9000;

        private int dp(float n) { return Math.round(n * getResources().getDisplayMetrics().density); }
        private static GradientDrawable flaeche(int farbe, float rund) { GradientDrawable d = new GradientDrawable(); d.setColor(farbe); d.setCornerRadius(rund); return d; }
        private SharedPreferences merk() { return getSharedPreferences("schweben", MODE_PRIVATE); }

        @Override public IBinder onBind(Intent i) { return null; }

        @Override public int onStartCommand(Intent i, int flags, int id) {
            try {
                ServiceCompat.startForeground(this, NUMMER, mitteilung(), Build.VERSION.SDK_INT >= 30 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE : 0);
                if (i == null || ENDE.equals(i.getAction()) || aktuell == null) { schluss(); return START_NOT_STICKY; }
                if (leiste != null) fenster.removeView(leiste);
                bauen(); dienst = this; if (verlassen) zeigen(); SprachePlugin.weiter = true; angefasst();   // das Mikrofon hört weiter, obwohl gleich eine andere App vorn ist
            } catch (Exception e) { leiste = null; schluss(); }
            bereit(); return START_NOT_STICKY;
        }

        private Notification mitteilung() {
            NotificationManager n = getSystemService(NotificationManager.class);
            if (Build.VERSION.SDK_INT >= 26) { NotificationChannel k = new NotificationChannel(KANAL, sprechen.isEmpty() ? "Sprechen" : sprechen, NotificationManager.IMPORTANCE_LOW); k.setShowBadge(false); n.createNotificationChannel(k); }
            NotificationCompat.Builder b = new NotificationCompat.Builder(this, KANAL).setSmallIcon(android.R.drawable.ic_btn_speak_now).setContentTitle(titel).setOngoing(true).setSilent(true).setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
                .addAction(0, zu, PendingIntent.getService(this, 1, new Intent(this, Dienst.class).setAction(ENDE), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            Intent auf = heim(); if (auf != null) b.setContentIntent(PendingIntent.getActivity(this, 0, auf, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            return b.build();
        }
        private Intent heim() { Intent a = getPackageManager().getLaunchIntentForPackage(getPackageName()); return a == null ? null : a.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP); }

        private TextView zeichen(String z, String name, float gross) { TextView t = new TextView(this); t.setText(z); t.setTextColor(Color.WHITE); t.setTextSize(gross); t.setGravity(Gravity.CENTER); t.setContentDescription(name); return t; }

        private void bauen() {
            fenster = getSystemService(WindowManager.class); schmal = false;
            leiste = new LinearLayout(this); leiste.setGravity(Gravity.CENTER_VERTICAL); leiste.setBackground(flaeche(GRUND, dp(30)));
            weg = zeichen("\u2715", zu, 18); weg.setOnClickListener(v -> schluss());   // bis man den Notizblock das nächste Mal verlässt
            minus = zeichen("\u2013", klein, 22); minus.setOnClickListener(v -> schmal(true));   // aus dem Weg, etwa an der Kasse
            leiste.addView(weg, new LinearLayout.LayoutParams(dp(44), dp(56))); leiste.addView(minus, new LinearLayout.LayoutParams(dp(40), dp(56)));
            mitte = new LinearLayout(this); mitte.setOrientation(LinearLayout.VERTICAL); mitte.setPadding(dp(4), dp(2), dp(8), dp(2));
            zeile = new TextView(this); zeile.setTextColor(Color.WHITE); zeile.setTextSize(14); zeile.setMaxLines(5); zeile.setEllipsize(TextUtils.TruncateAt.END); zeile.setText(hinweis); zeile.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
            zeile.setOnClickListener(v -> { Intent a = heim(); if (a != null) try { startActivity(a); } catch (Exception e) { /* bleibt, wo man ist */ } }); mitte.addView(zeile, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
            // „Rückgängig“ und der Haken weit auseinander, wie über dem Prospekt
            antwort = new LinearLayout(this); antwort.setGravity(Gravity.CENTER_VERTICAL); antwort.setVisibility(View.GONE); mitte.addView(antwort, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
            rueck = zeichen("", "", 14); rueck.setContentDescription(null); rueck.setTypeface(null, Typeface.BOLD); rueck.setPadding(0, 0, dp(10), 0); rueck.setOnClickListener(v -> { angefasst(); melde("zurueck"); }); antwort.addView(rueck, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(44)));
            antwort.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
            TextView haken = zeichen("\u2713", gut, 22); haken.setTypeface(null, Typeface.BOLD); haken.setBackground(flaeche(GUT, dp(22))); haken.setOnClickListener(v -> { angefasst(); melde("gut"); schmal(true); }); antwort.addView(haken, new LinearLayout.LayoutParams(dp(56), dp(44)));
            leiste.addView(mitte, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
            TextView bild = zeichen("\uD83D\uDCF7", foto, 20); bild.setOnClickListener(v -> { angefasst(); melde("kamera"); Intent a = heim(); if (a != null) try { startActivity(a); } catch (Exception e) { /* bleibt, wo man ist */ } }); kamera = bild; leiste.addView(bild, new LinearLayout.LayoutParams(dp(44), dp(56)));
            mikro = new ImageButton(this); mikro.setImageResource(android.R.drawable.ic_btn_speak_now); mikro.setColorFilter(Color.WHITE); mikro.setScaleType(ImageView.ScaleType.CENTER); mikro.setBackground(flaeche(KNOPF, dp(28))); mikro.setContentDescription(sprechen);
            mikro.setOnClickListener(v -> { angefasst(); if (schmal) schmal(false); faltenIn(RUHE_ANTWORT); melde("mikro"); }); mikro.setOnLongClickListener(v -> { if (schmal) { schmal(false); faltenIn(RUHE_ANTWORT); } return true; }); leiste.addView(mikro, new LinearLayout.LayoutParams(dp(56), dp(56)));
            ziehbar(zeile); ziehbar(mikro);
            // Über der unteren Leiste der fremden App; verschiebbar, die Höhe ist gemerkt. Alles daneben gehört der anderen App.
            lage = new WindowManager.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT);
            lage.setTitle("Notizblock-Mikrofon"); lage.gravity = Gravity.BOTTOM | Gravity.END; breite();
            schmal(true); leiste.setVisibility(View.GONE); fenster.addView(leiste, lage);
        }
        void zeigen() { if (leiste != null) leiste.setVisibility(View.VISIBLE); }
        /** Platz des Knopfs als Anteil von rechts und unten: er stimmt auch nach dem Drehen und Aufklappen. Die Leiste liegt auf seiner Höhe, so breit wie der Schirm. */
        private int frei(boolean quer) { android.util.DisplayMetrics m = getResources().getDisplayMetrics(); return Math.max(1, (quer ? m.widthPixels : m.heightPixels) - dp(quer ? 56 : 110)); }
        private static int im(int w, int bis) { return Math.max(0, Math.min(w, bis)); }
        private void breite() {
            int b = getResources().getDisplayMetrics().widthPixels, voll = Math.min(b - dp(20), dp(560)), x = Math.round(merk().getFloat("fx", 0f) * frei(true)); lage.y = im(Math.round(merk().getFloat("fy", dp(104) / (float) frei(false)) * frei(false)), frei(false));
            lage.width = schmal ? dp(56) : voll; lage.x = schmal ? im(x, frei(true)) : (b - voll) / 2;
        }
        /** Losgelassen springt der Knopf an die nähere Seite, damit er nichts verdeckt. */
        private void anDenRand() { if (!schmal) return; lage.x = lage.x < frei(true) / 2 ? 0 : frei(true); neu(); }
        private void platzMerken() { SharedPreferences.Editor e = merk().edit().putFloat("fy", lage.y / (float) frei(false)); if (schmal) e.putFloat("fx", lage.x / (float) frei(true)); e.apply(); }
        @Override public void onConfigurationChanged(android.content.res.Configuration c) { super.onConfigurationChanged(c); if (leiste != null) { breite(); neu(); } }
        private void neu() { try { fenster.updateViewLayout(leiste, lage); } catch (Exception e) { /* gerade weg */ } }

        private void faltenIn(int ms) { HAUPT.removeCallbacks(falten); if (ms > 0) HAUPT.postDelayed(falten, ms); }
        private void schmal(boolean an) { faltenIn(0); angefasst(); schmal = an; int s = an ? View.GONE : View.VISIBLE; weg.setVisibility(s); minus.setVisibility(s); mitte.setVisibility(s); kamera.setVisibility(s); breite(); neu(); }

        private void ziehbar(View v) {
            final int weit = ViewConfiguration.get(this).getScaledTouchSlop(); final float[] ab = new float[4]; final boolean[] zieht = new boolean[2];
            final Runnable lang = () -> { if (!zieht[0] && schmal && v == mikro) { zieht[1] = true; v.performLongClick(); } };
            v.setOnTouchListener((x, e) -> {
                switch (e.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN: ab[0] = e.getRawY(); ab[1] = lage.y; ab[2] = e.getRawX(); ab[3] = lage.x; zieht[0] = zieht[1] = false; HAUPT.postDelayed(lang, LANG); return true;
                    case MotionEvent.ACTION_MOVE: float d = ab[0] - e.getRawY(), q = ab[2] - e.getRawX(); if (zieht[1] || (!zieht[0] && Math.abs(d) < weit && Math.abs(q) < weit)) return true; if (!zieht[0]) { zieht[0] = true; HAUPT.removeCallbacks(lang); faltenIn(0); }
                        lage.y = im(Math.round(ab[1] + d), frei(false)); if (schmal) lage.x = im(Math.round(ab[3] + q), frei(true)); neu(); return true;
                    case MotionEvent.ACTION_UP: HAUPT.removeCallbacks(lang); if (zieht[0]) { angefasst(); anDenRand(); platzMerken(); if (!schmal) faltenIn(RUHE_ANTWORT); } else if (!zieht[1]) x.performClick(); return true;
                    default: HAUPT.removeCallbacks(lang); return true;
                }
            });
        }

        void sage(String text, String wort, Boolean an) {
            if (leiste == null) return; angefasst(); if (an != null) hoert = an; if (schmal && (text != null && !text.isEmpty()) && (hoert || (wort != null && !wort.isEmpty()))) schmal(false);   // etwas zu sagen: aufklappen
            if (text != null) zeile.setText(text);
            if (wort != null) { rueck.setText(wort); antwort.setVisibility(wort.isEmpty() ? View.GONE : View.VISIBLE); }
            if (an != null) { mikro.setBackground(flaeche(an ? HOERT : KNOPF, dp(28))); mikro.setSelected(an); }
            if (hoert) faltenIn(0); else if (!schmal) faltenIn(RUHE_ANTWORT);
        }
        private void angefasst() { HAUPT.removeCallbacks(ruhe); HAUPT.postDelayed(ruhe, 3600000L); }

        void schluss() {
            HAUPT.removeCallbacks(ruhe); faltenIn(0); boolean war = dienst == this;
            if (leiste != null) { try { fenster.removeView(leiste); } catch (Exception e) { /* schon weg */ } leiste = null; }
            if (war) { dienst = null; SprachePlugin.weiter = false; if (aktuell != null) aktuell.wachHalten(false); melde("zu"); }
            ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE); stopSelf();
        }
        /** App aus der Übersicht gewischt: niemand hört mehr zu. */
        @Override public void onTaskRemoved(Intent i) { schluss(); }
        @Override public void onDestroy() { schluss(); super.onDestroy(); }
    }
}
