/* Was der nächste gesprochene Satz ergänzt, wenn die App nachgefragt hat: { art: 'notiz' | 'drauf' | 'laden' | 'einkauf' | 'blatt', laden? }. Gilt eine Minute. */
const FRIST = 60000; let offen = null;
export const erwarte = (o) => { offen = o && { ...o, bis: Date.now() + FRIST }; };
export const wartetNoch = () => !!offen && offen.bis > Date.now();
/** Nimmt die Frage heraus: danach ist sie beantwortet. */
export const offeneFrage = () => { const o = wartetNoch() ? offen : null; offen = null; return o; };
