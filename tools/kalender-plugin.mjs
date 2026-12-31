/* Holt den Kalender-Baustein für Android aus der Familienakte (die Vorlage) und passt ihn an den Notizblock an. Geändert wird nur hier, nie in der erzeugten Datei.
 *   node tools/kalender-plugin.mjs <Ordner der Familienakte> [--pruefen]
 * Anders als in der Familienakte: Paketname; eigene Einträge tragen „Aus dem Notizblock“ am ENDE der Beschreibung (davor steht der Text des Zettels); beim Auflisten auf Wunsch auch nur lesbare Kalender;
 * der Text eines fremden Termins darf mit; Einträge aus Fassung 1.0.0 tragen noch keine Kennung („altbestand“, die Seite hat Titel und Zeit verglichen). */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [quelle, pruefen] = process.argv.slice(2), ZIEL = new URL("../paket/android/java/FamilienakteKalenderPlugin.java", import.meta.url); if (!quelle) { console.error("Ordner der Familienakte fehlt."); process.exit(2); }
let t = readFileSync(join(quelle, "android/app/src/main/java/de/familyprojekt/familienakte/FamilienakteKalenderPlugin.java"), "utf8");
const fassung = JSON.parse(readFileSync(join(quelle, "package.json"), "utf8")).version;
const setze = (a, b, n = 1) => { const z = t.split(a).length - 1; if (z !== n) { console.error(`Anker ${z}× statt ${n}×: ${a.slice(0, 90)}`); process.exit(1); } t = t.split(a).join(b); };
setze("package de.familyprojekt.familienakte;", `package de.familyprojekt.notizblock;\n\n// Erzeugt aus der Familienakte ${fassung} mit tools/kalender-plugin.mjs. Nicht von Hand ändern.`);
setze('beschreibung.contains("Aus der Familienakte") || uid.matches("fa-.*@familienakte")', 'beschreibung.contains("Aus dem Notizblock") || uid.matches(".*@notizblock")');
setze("LIKE 'Aus der Familienakte%Kennung %'", "LIKE '%Aus dem Notizblock%Kennung %'");
setze("CalendarContract.Calendars.CALENDAR_COLOR, CalendarContract.Calendars.IS_PRIMARY };", 'CalendarContract.Calendars.CALENDAR_COLOR, CalendarContract.Calendars.IS_PRIMARY, CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL };\n        boolean alle = Boolean.TRUE.equals(call.getBoolean("alle", false)); // Notizblock: auch nur lesbare (Feiertage, freigegebene)');
setze("new String[] { String.valueOf(CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR) }", "new String[] { String.valueOf(alle ? CalendarContract.Calendars.CAL_ACCESS_READ : CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR) }");
setze('.put("haupt", c.getInt(5) == 1));', '.put("haupt", c.getInt(5) == 1)\n                    .put("schreibbar", c.getInt(6) >= CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR));');
setze('        boolean eigener = call.getData().has("beschreibung");\n', '        boolean eigener = call.getData().has("beschreibung");\n        if (!eigener && call.getData().has("fremdtext")) werte.put(CalendarContract.Events.DESCRIPTION, call.getString("fremdtext", "")); // Notizblock: der Text eines fremden Termins, wenn der Nutzer ihn hier geändert hat\n');
setze('(!eigener || vonDerAkte(cr, Long.parseLong(alt), call.getArray("kennungen", new JSArray())))', '(!eigener || Boolean.TRUE.equals(call.getBoolean("altbestand", false)) || vonDerAkte(cr, Long.parseLong(alt), call.getArray("kennungen", new JSArray())))');
setze('if (!vonDerAkte(cr, nr, call.getArray("kennungen", new JSArray())))', 'if (!Boolean.TRUE.equals(call.getBoolean("altbestand", false)) && !vonDerAkte(cr, nr, call.getArray("kennungen", new JSArray())))');
if (pruefen) { const gleich = readFileSync(ZIEL, "utf8") === t; console.log(gleich ? "Kalender-Baustein: wie die Familienakte" : "Kalender-Baustein weicht ab"); process.exit(gleich ? 0 : 1); }
writeFileSync(ZIEL, t); console.log(`Kalender-Baustein aus der Familienakte ${fassung}`);
