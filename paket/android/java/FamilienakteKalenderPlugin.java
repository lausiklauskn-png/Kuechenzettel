package de.familyprojekt.notizblock;

// Erzeugt aus der Familienakte 2.28.166 mit tools/kalender-plugin.mjs. Nicht von Hand ändern.

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.provider.CalendarContract;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import org.json.JSONArray;

/**
 * Fristen in einen Kalender auf dem Gerät (Klaus 2026-11-05): Samsung-Kalender, Google-Konten und Outlook-Konten, die das
 * Gerät führt. Schreibt über CalendarContract Termin und Erinnerungen; den Abgleich mit Google oder Samsung macht das Gerät
 * selbst. Die Rechte „Kalender“ werden erst beim Verbinden erfragt. Gelesen werden die Liste der Kalender, eigene Einträge
 * (über ihre Nummer) und – seit Stufe D, nur auf ausdrücklichen Wunsch je Kalender – die Termine des gewählten Kalenders,
 * damit sie als Fristen in der Akte stehen. Fremde Termine ändert nur, wer sie in der Akte ändert (Titel und Zeit); gelöscht werden sie nie.
 */
@CapacitorPlugin(name = "FamilienakteKalender", permissions = {
    @Permission(alias = "kalender", strings = { Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR })
})
public class FamilienakteKalenderPlugin extends Plugin {
    private static final int MAX_ERINNERUNGEN = 5;

    private boolean erlaubt() { return getPermissionState("kalender") == PermissionState.GRANTED; }

    @PluginMethod public void zustand(PluginCall call) { call.resolve(new JSObject().put("erlaubt", erlaubt())); }

    @PluginMethod public void erlauben(PluginCall call) {
        if (erlaubt()) { call.resolve(new JSObject().put("erlaubt", true)); return; }
        requestPermissionForAlias("kalender", call, "erlaubenZurueck");
    }

    @PermissionCallback private void erlaubenZurueck(PluginCall call) { call.resolve(new JSObject().put("erlaubt", erlaubt())); }

    /** Kalender, in die man schreiben darf (mindestens „Mitwirkender“), sichtbar. */
    @PluginMethod public void kalender(PluginCall call) {
        if (!erlaubt()) { call.reject("FA_KALENDER_KEIN_RECHT"); return; }
        String[] spalten = { CalendarContract.Calendars._ID, CalendarContract.Calendars.CALENDAR_DISPLAY_NAME, CalendarContract.Calendars.ACCOUNT_NAME,
            CalendarContract.Calendars.ACCOUNT_TYPE, CalendarContract.Calendars.CALENDAR_COLOR, CalendarContract.Calendars.IS_PRIMARY, CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL };
        boolean alle = Boolean.TRUE.equals(call.getBoolean("alle", false)); // Notizblock: auch nur lesbare (Feiertage, freigegebene)
        String wo = CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL + " >= ? AND " + CalendarContract.Calendars.VISIBLE + " = 1";
        JSArray liste = new JSArray();
        try (Cursor c = getContext().getContentResolver().query(CalendarContract.Calendars.CONTENT_URI, spalten, wo,
                new String[] { String.valueOf(alle ? CalendarContract.Calendars.CAL_ACCESS_READ : CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR) }, null)) {
            while (c != null && c.moveToNext()) {
                liste.put(new JSObject().put("id", String.valueOf(c.getLong(0))).put("name", text(c, 1)).put("konto", text(c, 2))
                    .put("kontoTyp", text(c, 3)).put("farbe", String.format("#%06X", 0xFFFFFF & c.getInt(4))).put("haupt", c.getInt(5) == 1)
                    .put("schreibbar", c.getInt(6) >= CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR));
            }
            call.resolve(new JSObject().put("kalender", liste));
        } catch (Exception fehler) { call.reject("FA_KALENDER_LESEN"); }
    }

    /** Legt einen Termin an oder ändert den eigenen (eintragId). Erinnerungen werden jedes Mal neu gesetzt. */
    @PluginMethod public void schreiben(PluginCall call) {
        if (!erlaubt()) { call.reject("FA_KALENDER_KEIN_RECHT"); return; }
        String kalenderId = call.getString("kalenderId", "");
        String titel = call.getString("titel", "");
        Long beginn = call.getLong("beginn"), ende = call.getLong("ende");
        if (!kalenderId.matches("\\d{1,18}") || titel.isEmpty() || titel.length() > 300 || beginn == null || ende == null || ende <= beginn) { call.reject("INVALID_INPUT"); return; }
        ContentResolver cr = getContext().getContentResolver();
        ContentValues werte = new ContentValues();
        werte.put(CalendarContract.Events.CALENDAR_ID, Long.parseLong(kalenderId));
        werte.put(CalendarContract.Events.TITLE, titel);
        werte.put(CalendarContract.Events.DTSTART, beginn);
        werte.put(CalendarContract.Events.DTEND, ende);
        werte.put(CalendarContract.Events.EVENT_TIMEZONE, call.getString("zeitzone", java.util.TimeZone.getDefault().getID()));
        // Eingelesener Termin: ganztägig bleibt ganztägig (Android verlangt dafür Mitternacht UTC)
        if (call.getData().has("ganztags")) werte.put(CalendarContract.Events.ALL_DAY, Boolean.TRUE.equals(call.getBoolean("ganztags", false)) ? 1 : 0);
        // Stufe D: ein eingelesener Termin des Nutzers (ohne „beschreibung“ im Aufruf) bekommt nur Titel und Zeit; Beschreibung,
        // Sichtbarkeit, Erinnerungen und UID bleiben seine eigenen.
        // 2.28.166: `teil` = eigener Eintrag, von dem sich nur „zeit“, „erinnerungen“ oder „beides“ geändert hat. Notizen und eigene Erinnerungen des Nutzers bleiben stehen.
        String teil = call.getString("teil", "");
        boolean eigener = call.getData().has("beschreibung") || !teil.isEmpty(), ganz = eigener && teil.isEmpty(), mitErinnerungen = ganz || (eigener && !teil.equals("zeit"));
        if (!eigener && call.getData().has("fremdtext")) werte.put(CalendarContract.Events.DESCRIPTION, call.getString("fremdtext", "")); // Notizblock: der Text eines fremden Termins, wenn der Nutzer ihn hier geändert hat
        JSONArray erinnerungen = call.getArray("erinnerungen", new JSArray());
        if (ganz) {
            werte.put(CalendarContract.Events.DESCRIPTION, call.getString("beschreibung", ""));
            werte.put(CalendarContract.Events.ACCESS_LEVEL, CalendarContract.Events.ACCESS_PRIVATE);
            werte.put(CalendarContract.Events.AVAILABILITY, CalendarContract.Events.AVAILABILITY_FREE);
            String uid = call.getString("uid", "");
            if (!uid.isEmpty() && uid.length() <= 200) werte.put(CalendarContract.Events.UID_2445, uid);
        }
        if (teil.equals("erinnerungen")) werte.clear();
        if (mitErinnerungen) werte.put(CalendarContract.Events.HAS_ALARM, erinnerungen.length() > 0 ? 1 : 0);
        try {
            long id = -1;
            String alt = call.getString("eintragId", "");
            // 2.28.137: einzelne Folge einer Serie („EVENT_ID#Beginn“) – nur diese Folge ändern, nie die ganze Serie und nie einen neuen Termin anlegen
            String[] folge = folge(alt);
            if (folge != null || (!eigener && alt.matches("\\d{1,18}") && serie(cr, Long.parseLong(alt)))) {
                if (folge == null || !folgeSchreiben(cr, Long.parseLong(folge[0]), Long.parseLong(folge[1]), werte, ende - beginn)) { call.reject("FA_KALENDER_SERIE"); return; }
                call.resolve(new JSObject().put("eintragId", alt)); return;
            }
            // 2.28.157: ein Eintrag der Akte ändert nur einen Eintrag der Akte; steht unter der Nummer etwas anderes, bleibt es unberührt und der Termin wird neu angelegt
            if (alt.matches("\\d{1,18}") && vorhanden(cr, Long.parseLong(alt)) && (!eigener || altbestand(cr, Long.parseLong(alt), call) || vonDerAkte(cr, Long.parseLong(alt), call.getArray("kennungen", new JSArray())))) {
                id = Long.parseLong(alt);
                cr.update(ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, id), werte, null, null);
                if (mitErinnerungen) cr.delete(CalendarContract.Reminders.CONTENT_URI, CalendarContract.Reminders.EVENT_ID + " = ?", new String[] { String.valueOf(id) });
            } else if (!ganz) {
                // 2.28.165: ein geholter Termin, den es dort nicht mehr gibt, wird nie als neuer angelegt
                call.reject("FA_KALENDER_WEG"); return;
            } else {
                Uri neu = cr.insert(CalendarContract.Events.CONTENT_URI, werte);
                if (neu == null) { call.reject("FA_KALENDER_SCHREIBEN"); return; }
                id = ContentUris.parseId(neu);
            }
            for (int i = 0; mitErinnerungen && i < Math.min(erinnerungen.length(), MAX_ERINNERUNGEN); i++) {
                int minuten = erinnerungen.optInt(i, -1);
                if (minuten < 0 || minuten > 40320) continue;
                ContentValues r = new ContentValues();
                r.put(CalendarContract.Reminders.EVENT_ID, id);
                r.put(CalendarContract.Reminders.MINUTES, minuten);
                r.put(CalendarContract.Reminders.METHOD, CalendarContract.Reminders.METHOD_ALERT);
                cr.insert(CalendarContract.Reminders.CONTENT_URI, r);
            }
            call.resolve(new JSObject().put("eintragId", String.valueOf(id)));
        } catch (Exception fehler) { call.reject("FA_KALENDER_SCHREIBEN"); }
    }

    /** Stufe D: Termine eines Kalenders im Zeitfenster lesen (Instanzen, also auch Wiederholungen aufgelöst). Nur dieser Kalender. */
    @PluginMethod public void lesen(PluginCall call) {
        if (!erlaubt()) { call.reject("FA_KALENDER_KEIN_RECHT"); return; }
        String kalenderId = call.getString("kalenderId", "");
        Long von = call.getLong("von"), bis = call.getLong("bis");
        if (!kalenderId.matches("\\d{1,18}") || von == null || bis == null || bis <= von) { call.reject("INVALID_INPUT"); return; }
        Uri.Builder b = CalendarContract.Instances.CONTENT_URI.buildUpon();
        ContentUris.appendId(b, von); ContentUris.appendId(b, bis);
        String[] spalten = { CalendarContract.Instances.EVENT_ID, CalendarContract.Instances.TITLE, CalendarContract.Instances.BEGIN, CalendarContract.Instances.END,
            CalendarContract.Instances.ALL_DAY, CalendarContract.Instances.DESCRIPTION, CalendarContract.Instances.UID_2445,
            // Farbe des Termins, sonst die des Kalenders (Klaus 03.12.2026: sonst stehen geholte Termine alle rot da).
            CalendarContract.Instances.DISPLAY_COLOR,
            CalendarContract.Instances.RRULE, CalendarContract.Instances.RDATE, CalendarContract.Instances.ORIGINAL_ID, CalendarContract.Instances.ORIGINAL_INSTANCE_TIME };
        JSArray termine = new JSArray();
        try (Cursor c = getContext().getContentResolver().query(b.build(), spalten, CalendarContract.Instances.CALENDAR_ID + " = ?", new String[] { kalenderId }, CalendarContract.Instances.BEGIN + " ASC")) {
            int n = 0;
            while (c != null && c.moveToNext() && n++ < 2000) {
                JSObject t = new JSObject();
                t.put("eintragId", kennung(c.getLong(0), c.getLong(2), text(c, 8), text(c, 9), c.isNull(10) ? 0 : c.getLong(10), c.isNull(11) ? 0 : c.getLong(11))).put("titel", text(c, 1)).put("beginn", c.getLong(2)).put("ende", c.getLong(3))
                    .put("ganztags", c.getInt(4) == 1).put("beschreibung", text(c, 5)).put("uid", text(c, 6));
                if (!c.isNull(7)) t.put("farbe", String.format("#%06X", 0xFFFFFF & c.getInt(7)));
                termine.put(t);
            }
            call.resolve(new JSObject().put("termine", termine));
        } catch (Exception fehler) { call.reject("FA_KALENDER_LESEN"); }
    }

    @PluginMethod public void entfernen(PluginCall call) {
        if (!erlaubt()) { call.reject("FA_KALENDER_KEIN_RECHT"); return; }
        String id = call.getString("eintragId", "");
        if (!id.matches("\\d{1,18}")) { call.reject("INVALID_INPUT"); return; }
        try {
            ContentResolver cr = getContext().getContentResolver(); long nr = Long.parseLong(id);
            // 2.28.157: gelöscht wird nur, was die Akte selbst eingetragen hat – nie ein Termin des Nutzers, auch wenn die Nummer es sagt
            if (!altbestand(cr, nr, call) && !vonDerAkte(cr, nr, call.getArray("kennungen", new JSArray()))) { call.resolve(new JSObject().put("entfernt", false)); return; }
            cr.delete(ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, nr), null, null);
            call.resolve(new JSObject().put("entfernt", true));
        } catch (Exception fehler) { call.reject("FA_KALENDER_SCHREIBEN"); }
    }

    /** Hat die Akte diesen Eintrag angelegt? Erkennbar an ihrer Beschreibung oder Kennung (lib/kalender.ts kalenderEintrag). */
    static boolean vonDerAkte(String beschreibung, String uid) { return beschreibung.contains("Aus dem Notizblock") || uid.matches(".*@notizblock"); }
    private static final java.util.regex.Pattern KENNUNG = java.util.regex.Pattern.compile("\\bKennung ([0-9a-f]{16})\\b");
    /** Trägt der Eintrag eine Kennung, muss sie zu dieser Frist gehören (sonst ist er von einer anderen Frist oder der anderen Akten-App). Ältere Einträge tragen keine. */
    static boolean passt(String beschreibung, java.util.Collection<String> kennungen) { java.util.regex.Matcher m = KENNUNG.matcher(beschreibung); return !m.find() || kennungen.contains(m.group(1)); }
    private static java.util.List<String> liste(JSONArray a) { java.util.List<String> l = new java.util.ArrayList<>(); for (int i = 0; i < Math.min(a.length(), 4); i++) if (a.optString(i, "").matches("[0-9a-f]{16}")) l.add(a.optString(i)); return l; }
    private static boolean vonDerAkte(ContentResolver cr, long id, JSONArray kennungen) {
        try (Cursor c = cr.query(ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, id), new String[] { CalendarContract.Events.DESCRIPTION, CalendarContract.Events.UID_2445 }, null, null, null)) {
            return c != null && c.moveToFirst() && vonDerAkte(text(c, 0), text(c, 1)) && passt(text(c, 0), liste(kennungen));
        }
    }

    /** 2.28.157: Was steht unter diesen Nummern? Liest nur. Nummern anderer Geräte gelten hier nicht; die App prüft damit, ob es wirklich derselbe Termin ist. */
    @PluginMethod public void nachsehen(PluginCall call) {
        if (!erlaubt()) { call.reject("FA_KALENDER_KEIN_RECHT"); return; }
        JSONArray nummern = call.getArray("nummern", new JSArray());
        if (nummern.length() > 500) { call.reject("INVALID_INPUT"); return; }
        try {
            ContentResolver cr = getContext().getContentResolver(); JSArray liste = new JSArray();
            for (int i = 0; i < nummern.length(); i++) {
                String nummer = nummern.optString(i, ""); String[] folge = folge(nummer); String id = folge == null ? nummer : folge[0];
                if (!id.matches("\\d{1,18}")) continue;
                try (Cursor c = cr.query(ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, Long.parseLong(id)), new String[] { CalendarContract.Events.CALENDAR_ID, CalendarContract.Events.TITLE,
                        CalendarContract.Events.DTSTART, CalendarContract.Events.DTEND, CalendarContract.Events.ALL_DAY, CalendarContract.Events.DESCRIPTION, CalendarContract.Events.UID_2445, CalendarContract.Events.DELETED }, null, null, null)) {
                    if (c == null || !c.moveToFirst() || c.getInt(7) != 0) continue;
                    JSObject t = new JSObject().put("nummer", nummer).put("kalenderId", String.valueOf(c.getLong(0))).put("titel", text(c, 1)).put("beginn", c.getLong(2))
                        .put("ganztags", c.getInt(4) == 1).put("beschreibung", text(c, 5)).put("uid", text(c, 6));
                    if (!c.isNull(3)) t.put("ende", c.getLong(3));
                    t.put("erinnerungen", erinnerungen(cr, Long.parseLong(id)));
                    liste.put(t);
                }
            }
            call.resolve(new JSObject().put("termine", liste));
        } catch (Exception fehler) { call.reject("FA_KALENDER_LESEN"); }
    }

    private static JSArray erinnerungen(ContentResolver cr, long id) {
        JSArray l = new JSArray();
        try (Cursor c = cr.query(CalendarContract.Reminders.CONTENT_URI, new String[] { CalendarContract.Reminders.MINUTES }, CalendarContract.Reminders.EVENT_ID + " = ?", new String[] { String.valueOf(id) }, null)) {
            while (c != null && c.moveToNext()) l.put(c.getInt(0));
        }
        return l;
    }

    /** 2.28.157: Hängen zwei Geräte am selben Konto, legt nur eines den Eintrag an. Sucht genau diese Frist an ihrer Kennung (31 Tage um den Beginn); liest nur und sieht nur Einträge der Akte. */
    @PluginMethod public void finden(PluginCall call) {
        if (!erlaubt()) { call.reject("FA_KALENDER_KEIN_RECHT"); return; }
        String kalenderId = call.getString("kalenderId", ""); Long beginn = call.getLong("beginn"); java.util.List<String> kennungen = liste(call.getArray("kennungen", new JSArray()));
        if (!kalenderId.matches("\\d{1,18}") || kennungen.isEmpty() || beginn == null) { call.reject("INVALID_INPUT"); return; }
        Uri.Builder b = CalendarContract.Instances.CONTENT_URI.buildUpon(); ContentUris.appendId(b, beginn - 31 * 86400000L); ContentUris.appendId(b, beginn + 31 * 86400000L);
        try (Cursor c = getContext().getContentResolver().query(b.build(), new String[] { CalendarContract.Instances.EVENT_ID, CalendarContract.Instances.DESCRIPTION, CalendarContract.Instances.TITLE, CalendarContract.Instances.BEGIN },
                CalendarContract.Instances.CALENDAR_ID + " = ? AND " + CalendarContract.Instances.DESCRIPTION + " LIKE '%Aus dem Notizblock%Kennung %'", new String[] { kalenderId }, CalendarContract.Instances.EVENT_ID)) {
            JSArray termine = new JSArray();
            while (c != null && c.moveToNext()) if (KENNUNG.matcher(text(c, 1)).find() && passt(text(c, 1), kennungen))
                termine.put(new JSObject().put("eintragId", String.valueOf(c.getLong(0))).put("titel", text(c, 2)).put("beginn", c.getLong(3)));
            call.resolve(new JSObject().put("termine", termine));
        } catch (Exception fehler) { call.reject("FA_KALENDER_LESEN"); }
    }

    /** Kennung je Termin. Alle Folgen einer Serie tragen dieselbe EVENT_ID – sie bekommen „EVENT_ID#Beginn“ (Gerätefund 22.12.2026: sonst hing die ganze
     *  Serie an einem Eintrag der Akte, und Abgehaktes kam wieder). Eine einzeln verschobene Folge behält Serie und ursprünglichen Beginn. */
    static String kennung(long eventId, long beginn, String rrule, String rdate, long serienId, long serienBeginn) {
        if (serienId > 0 && serienBeginn > 0) return serienId + "#" + serienBeginn;
        return rrule.isEmpty() && rdate.isEmpty() ? String.valueOf(eventId) : eventId + "#" + beginn;
    }

    /** „12#1766500000000“ → { „12“, „1766500000000“ }, sonst null. */
    static String[] folge(String eintragId) { return eintragId.matches("\\d{1,18}#\\d{1,15}") ? eintragId.split("#") : null; }

    private static boolean serie(ContentResolver cr, long id) {
        try (Cursor c = cr.query(ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, id), new String[] { CalendarContract.Events.RRULE, CalendarContract.Events.RDATE }, null, null, null)) {
            return c != null && c.moveToFirst() && !(text(c, 0).isEmpty() && text(c, 1).isEmpty());
        }
    }

    /** Nummer des Eintrags zu genau dieser Folge (Serie und Beginn) im Umkreis von `tage` Tagen, sonst -1. */
    private static long folgeSuchen(ContentResolver cr, long serienBeginn, int tage, String wo, long serienId) {
        Uri.Builder b = CalendarContract.Instances.CONTENT_URI.buildUpon();
        ContentUris.appendId(b, serienBeginn - tage * 86400000L); ContentUris.appendId(b, serienBeginn + tage * 86400000L);
        try (Cursor c = cr.query(b.build(), new String[] { CalendarContract.Instances.EVENT_ID }, wo, new String[] { String.valueOf(serienId), String.valueOf(serienBeginn) }, null)) {
            return c != null && c.moveToFirst() ? c.getLong(0) : -1;
        }
    }

    /** Ändert genau eine Folge: eine schon verschobene direkt, sonst über die Ausnahme-Adresse des Kalenders (Dauer statt Ende, so verlangt es Android). */
    private static boolean folgeSchreiben(ContentResolver cr, long serienId, long serienBeginn, ContentValues werte, long dauerMs) {
        long verschoben = folgeSuchen(cr, serienBeginn, 60, CalendarContract.Instances.ORIGINAL_ID + " = ? AND " + CalendarContract.Instances.ORIGINAL_INSTANCE_TIME + " = ?", serienId);
        if (verschoben > 0) return cr.update(ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, verschoben), werte, null, null) == 1;
        // steht die Folge nicht (mehr) an ihrem Platz in der Serie, wird nichts geschrieben – sonst entstünde sie doppelt
        if (folgeSuchen(cr, serienBeginn, 1, CalendarContract.Instances.EVENT_ID + " = ? AND " + CalendarContract.Instances.BEGIN + " = ?", serienId) <= 0) return false;
        ContentValues ausnahme = new ContentValues(werte);
        ausnahme.remove(CalendarContract.Events.CALENDAR_ID); ausnahme.remove(CalendarContract.Events.DTEND);
        ausnahme.put(CalendarContract.Events.ORIGINAL_INSTANCE_TIME, serienBeginn);
        ausnahme.put(CalendarContract.Events.DURATION, "P" + Math.max(1, dauerMs / 1000) + "S");
        return cr.insert(ContentUris.withAppendedId(CalendarContract.Events.CONTENT_EXCEPTION_URI, serienId), ausnahme) != null;
    }

    /** Notizblock: was Familienakte, Private Akte oder Private Brain eingetragen haben, gehört ihnen (derselbe Satz wie in app/kalender-geraet.mjs). */
    private static final java.util.regex.Pattern ANDERE = java.util.regex.Pattern.compile("Aus (?:der Familienakte|Meiner Familienakte|der Privaten Akte|Private Brain)");
    /** Notizblock: ein Eintrag aus 1.0.0 ohne Kennung. Angefasst wird er nur, wenn unter der Nummer noch genau der Titel und Beginn steht, den die Seite eben gelesen und verglichen hat. */
    private static boolean altbestand(ContentResolver cr, long id, PluginCall call) {
        Long beginn = call.getLong("altBeginn");
        if (!Boolean.TRUE.equals(call.getBoolean("altbestand", false)) || beginn == null) return false;
        try (Cursor c = cr.query(ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, id), new String[] { CalendarContract.Events.TITLE, CalendarContract.Events.DTSTART, CalendarContract.Events.DESCRIPTION, CalendarContract.Events.RRULE }, null, null, null)) {
            return c != null && c.moveToFirst() && text(c, 0).equals(call.getString("altTitel", "")) && c.getLong(1) == beginn && text(c, 3).isEmpty() && !KENNUNG.matcher(text(c, 2)).find() && !ANDERE.matcher(text(c, 2)).find();
        }
    }

    private static boolean vorhanden(ContentResolver cr, long id) {
        try (Cursor c = cr.query(ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, id), new String[] { CalendarContract.Events._ID, CalendarContract.Events.DELETED }, null, null, null)) {
            return c != null && c.moveToFirst() && c.getInt(1) == 0;
        }
    }

    private static String text(Cursor c, int i) { String s = c.getString(i); return s == null ? "" : s; }
}
