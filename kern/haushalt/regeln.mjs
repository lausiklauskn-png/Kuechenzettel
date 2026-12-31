// Aus der Privaten Akte, src/haushalt/regeln.ts, ohne Typen. Erzeugt von tools/kern-holen.mjs, nicht von Hand ändern.
/** Haushaltsbuch: in welches Fach gehört ein Laden? Erst, was der Nutzer beigebracht hat („Immer so“), dann feste Wörter, sonst „Sonstiges“. Rein. */
import { SONSTIGES, woerter } from "./rechnen.mjs";
/** Laden als Schlüssel zum Merken: die ersten beiden Wörter, die etwas sagen („EDEKA Beispiel, Ort, 2“ → „edeka beispiel“). */
export const ladenSchluessel = (t) => woerter(t).slice(0, 2).join(" ");
const FEST = [
    ["gesundheit", /apothe|zahnarzt|hausarzt|\barzt|praxis|optik|h(?:ö|oe)rger|sanit(?:ä|ae)tshaus|physio|krankenhaus|klinik/],
    ["auto", /tankstell|\btank|jet\b|\baral|\bshell\b|\besso\b|totalenergies|\bstar tank|\bhem\b|\bavia\b|parkhaus|parken|\bpark\b|parkgeb|werkstatt|kfz|autohaus|\bt(?:ü|ue)v\b|dekra|deutsche bahn|db vertrieb|\bbahn\b|fahrkarte|\btaxi|nahverkehr|\bhvv\b|\bbvg\b|\bmvv\b|waschanlage|benzin|diesel/],
    ["wohnen", /\bmiete|vermiet|hausverwaltung|wohnungsbau|stadtwerke|\bstrom|\bgas\b|energie|heizung|\bwasser|abfall|m(?:ü|ue)llabfuhr|nebenkosten|grundsteuer|schornstein/],
    ["vertraege", /versicher|haftpflicht|telekom|vodafone|telef[oó]nica|\bo2\b|1&1|\bhandy|internet|mobilfunk|rundfunk|beitragsservice|vereinsbeitrag|mitgliedsbeitrag|netflix|spotify|\babo\b|bausparen/],
    ["haushalt", /\bdm\b|dm-drogerie|dm drogerie|rossmann|\bm(?:ü|ue)ller\b.*drogerie|drogerie|budni|waschmittel|reinigung/],
    ["lebensmittel", /edeka|\brewe\b|\baldi\b|\blidl\b|\bpenny\b|\bnetto\b|kaufland|\bnorma\b|\btegut\b|\bglobus\b|konsum|\bspar\b|supermarkt|lebensmittel|b(?:ä|ae)cker|bäckerei|b(?:ä|ae)ckerei|konditorei|fleischer|metzger|obst|gem(?:ü|ue)se|bioladen|\balnatura\b|denns|getr(?:ä|ae)nkemarkt|wochenmarkt|\bkiosk/],
    ["kleidung", /schuh|kleidung|textil|\bh&m\b|\bc&a\b|\bkik\b|zalando|\bmode\b|jeans|deichmann|\bzara\b/],
    ["freizeit", /restaurant|gastst(?:ä|ae)tte|gasthaus|\bcaf[eé]|pizzeria|imbiss|\bd(?:ö|oe)ner|burger|\bbar\b|biergarten|kino|theater|museum|\bzoo\b|schwimmbad|fitness|konzert|\bhotel|pension|reise|buchhandlung|zeitschrift/],
    ["anschaffungen", /baumarkt|\bobi\b|hornbach|bauhaus|toom|\bikea\b|m(?:ö|oe)bel|mediamarkt|media markt|saturn|elektro|haushaltswaren|\btedi\b|\bwoolworth\b/],
];
export function fachFuer(text, gelernt = {}) {
    const k = ladenSchluessel(text);
    if (k && Object.prototype.hasOwnProperty.call(gelernt, k))
        return gelernt[k];
    const erstes = k.split(" ")[0];
    if (erstes && Object.prototype.hasOwnProperty.call(gelernt, erstes))
        return gelernt[erstes];
    const t = text.toLocaleLowerCase("de");
    for (const [f, m] of FEST)
        if (m.test(t))
            return f;
    return SONSTIGES;
}
