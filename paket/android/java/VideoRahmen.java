package de.familyprojekt.notizblock;

/** Video-Handbuch (Klaus 01.01.2027): der Abspieler der Videoseite läuft in einem Rahmen in der App. Nur diese Seite, nur über https, nur im Rahmen;
 *  die App selbst wird nie weggeleitet, und die Brücke zur App gibt es im Rahmen nicht (Capacitor nimmt nur Nachrichten der Hauptseite). */
final class VideoRahmen {
    static final String WIRT = "lausiklauskn-png.github.io", PFAD = "/Family-Projekt.de-Video/";
    private VideoRahmen() {}
    static boolean erlaubt(String schema, String wirt, int port, String pfad, boolean hauptseite) {
        return !hauptseite && "https".equals(schema) && WIRT.equals(wirt) && port == -1 && pfad != null && pfad.startsWith(PFAD) && !pfad.contains("..");
    }
}
