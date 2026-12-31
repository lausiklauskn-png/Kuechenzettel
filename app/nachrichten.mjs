/* Verschlüsselte Nachrichten (comm-core, byte-gleich mit Kochfreunde). Der Teil ist unverändert aus dem Küchenzettel hierher gezogen:
 * derselbe Schlüssel im localStorage (kz_state_v1), dasselbe Netz. Lädt erst, wenn ihn jemand unter „Einstellungen“ öffnet. */
import CommCore from "../comm-core/comm-core.js";
import { toast, esc, fenster, zu, $ } from "./basis.mjs";
// IDENTISCHER Rendezvous-Startwert wie Kochfreunde → ein Netz, mehrere Hüllen.
const RENDEZVOUS_SEED = "kf-kz-simnetz-v1";
const store = {
  get: async k => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch(e){ return null; } },
  set: async (k,v) => { localStorage.setItem(k, JSON.stringify(v)); },
  del: async k => { localStorage.removeItem(k); },
};
await CommCore.init({ store, storeKey:"kz_state_v1", seed:RENDEZVOUS_SEED, euPolicy:"frei" });
const el = (t,c,h)=>{const e=document.createElement(t); if(c)e.className=c; if(h!=null)e.innerHTML=h; return e;};
const speech=CommCore.speech.module();
const stil=document.createElement("link"); stil.rel="stylesheet"; stil.href="./assets/nachrichten.css"; document.head.append(stil);
document.body.append(el("div","",`<div id="priv"><div class="pv-top"><h2>Verschlüsselte Nachrichten</h2><span class="sp"></span><button type="button" id="pvLock" title="Schließen" aria-label="Schließen">✕</button></div><div class="pv-body" id="pvBody"></div></div>`).firstChild);
/** Blatt im Fenster der App. */
const blatt = (titel, html) => fenster(titel, `<div class="pv-blatt">${html}</div>`);
const closeOv = zu;

export async function openMessages(){
  const exists=await store.get("kz_state_v1");
  if(!exists){ setupMessages(); return; }
  if(CommCore.isUnlocked()){ openPriv(); return; }
  unlockMessages();
}
function setupMessages(){
  blatt("Verschlüsselte Nachrichten einrichten", `
    <div class="note show" style="margin:0 0 12px">Lege ein <b>Passwort</b> fest. Es schützt deine Nachrichten-Schlüssel auf diesem Gerät. Die Nachrichten selbst sind <b>Ende-zu-Ende verschlüsselt</b> — nur du und dein Kontakt können mitlesen.</div>
    <label class="fld"><span>Passwort (ein Satz ist gut, mind. 4 Zeichen)</span><input class="in" id="suP" type="password" placeholder="dein Passwort"></label>
    <div class="row"><button class="btn ghost" id="suMic">🎤 Sprechen</button><button class="btn" id="suGo" style="flex:1">Einrichten</button></div>`);
  $("#suMic").onclick=()=>{ if(!speech)return toast("Bitte tippen."); const r=speech.makeBrowserRecognizer({lang:"de-DE",onResult:t=>$("#suP").value=t,onError:m=>toast(m)}); if(r.supported)r.start(); else toast("Bitte tippen."); };
  $("#suGo").onclick=async()=>{ const p=$("#suP").value.trim(); if(p.length<4)return toast("Etwas länger bitte."); const res=await CommCore.enroll.fromSpokenPhrase(p); if(res.ok){closeOv();openPriv();toast("Eingerichtet.");} else toast(res.reason||"Fehler."); };
}
function unlockMessages(){
  blatt("Nachrichten entsperren", `
    <div class="note show" style="margin:0 0 12px">Gib dein <b>Passwort</b> ein, um deine verschlüsselten Nachrichten auf diesem Gerät zu öffnen.</div>
    <label class="fld"><span>Passwort</span><input class="in" id="ulP" type="password" placeholder="dein Passwort"></label>
    <div class="row"><button class="btn ghost" id="ulMic">🎤 Sprechen</button><button class="btn" id="ulGo" style="flex:1">Entsperren</button></div>`);
  $("#ulMic").onclick=()=>{ if(!speech)return toast("Bitte tippen."); const r=speech.makeBrowserRecognizer({lang:"de-DE",onResult:t=>$("#ulP").value=t,onError:m=>toast(m)}); if(r.supported)r.start(); else toast("Bitte tippen."); };
  $("#ulGo").onclick=async()=>{ const p=$("#ulP").value.trim(); if(!p)return; if(await CommCore.unlock.fromSpokenPhrase(p)){closeOv();openPriv();} else toast("Passwort stimmt nicht."); };
}

let curPeer=null, inboxTimer=null;
function openPriv(){ $("#priv").classList.add("show"); renderPriv(); }
function closePriv(){ $("#priv").classList.remove("show"); clearInterval(inboxTimer); inboxTimer=null; curPeer=null; }
$("#pvLock").onclick=()=>{ CommCore.unlock.lock(); closePriv(); };

function renderPriv(){
  if(curPeer){ renderThread(); return; }
  const body=$("#pvBody"), myKey=CommCore.identity.pubKey()||"—", contacts=CommCore.pairing.listContacts();
  body.innerHTML=`
    <div class="banner">Ehrliche Grenze: geschützt ist der <b>Inhalt</b> (Ende-zu-Ende), nicht „wer mit wem“. Für den Ernstfall bleiben Signal / Tor die stärkeren Werkzeuge.</div>
    <div class="pv-card"><h3>👤 Dein Schlüssel</h3><div class="muted" style="margin-bottom:6px">Gib ihn deinem Vertrauten (persönlich / vorlesen).</div>
      <div class="code" id="myKey">${esc(myKey)}</div><div class="row" style="margin-top:8px"><button class="btn dk" id="copyKey">📋 Kopieren</button></div></div>
    <div class="pv-card"><h3>➕ Vertrauten hinzufügen</h3>
      <label class="fld"><span style="color:#9fe6dc">Sein Schlüssel (64 Zeichen)</span><input class="in dk" id="cPub" placeholder="einfügen …"></label>
      <label class="fld"><span style="color:#9fe6dc">Name</span><input class="in dk" id="cName" placeholder="z. B. Sohn"></label>
      <button class="btn" id="cAdd">Hinzufügen</button></div>
    <div class="pv-card"><h3>👥 Vertrauter Kreis</h3><div id="clist">${contacts.length?"":'<div class="muted">Noch niemand hinzugefügt.</div>'}</div></div>
    <div class="pv-card"><h3>🎒 In andere App mitnehmen</h3><div class="muted" style="margin-bottom:8px">Verschlüsseltes Identitäts-Päckchen für eine Schwester-App.</div>
      <div class="row"><button class="btn dk" id="expBtn">⬆️ Erstellen</button><button class="btn dk" id="impBtn">⬇️ Laden</button></div></div>
    <div class="pv-card"><h3>📡 Verbindung</h3><div class="muted">Modus:</div>
      <div class="row" style="margin:6px 0"><button class="btn ${CommCore.mode.get()==="normal"?"":"dk"}" id="mNorm">Alltag</button><button class="btn ${CommCore.mode.get()==="vorsicht"?"":"dk"}" id="mVor">Vorsicht</button></div>
      <div class="muted" id="relInfo"></div><button class="btn dk" id="callBtn" style="margin-top:8px">📞 Anrufen (schläft — kommt später)</button></div>`;
  $("#copyKey").onclick=()=>{ navigator.clipboard?.writeText(myKey); toast("Schlüssel kopiert"); };
  $("#cAdd").onclick=async()=>{ const r=await CommCore.pairing.addContact($("#cPub").value.trim(),$("#cName").value.trim()); if(r.ok){toast("Hinzugefügt");renderPriv();} else toast(r.reason||"Ungültig"); };
  const cl=$("#clist"); contacts.forEach(c=>{ const d=el("div","contact"); d.innerHTML=`<div class="av">${esc((c.name||"?")[0]||"?").toUpperCase()}</div><div style="flex:1"><div class="nm">${esc(c.name||"Vertrauter")}</div><div class="sub">${esc(c.pub.slice(0,16))}…</div></div><span>›</span>`; d.onclick=()=>{curPeer=c.pub;renderThread();}; cl.appendChild(d); });
  $("#expBtn").onclick=exportPacket; $("#impBtn").onclick=importPacket;
  $("#mNorm").onclick=()=>{CommCore.mode.set("normal");renderPriv();}; $("#mVor").onclick=()=>{CommCore.mode.set("vorsicht");toast("Vorsicht: server-los, mehr Metadaten sichtbar.");renderPriv();};
  $("#callBtn").onclick=()=>toast(CommCore.call.start().reason);
  try{ $("#relInfo").textContent="Relais heute: "+CommCore.relay.currentByTimeSeed()[0].replace("wss://",""); }catch(e){}
}
async function exportPacket(){
  const pw=prompt("Passwort für das Päckchen (mind. 8 Zeichen):"); if(!pw) return;
  try{ const pkt=await CommCore.identity.exportPacket(pw);
    blatt("Dein Päckchen", `<div class="note show" style="margin:0 0 10px">Kopieren und in der anderen App unter „Laden“ einfügen. Verschlüsselt — ohne Passwort wertlos.</div><div class="code" style="background:#f4f6f8;color:#1f2933;border-color:#dfe4ea">${esc(pkt)}</div><button class="btn wide" id="pc" style="margin-top:12px">📋 Kopieren</button>`); $("#pc").onclick=()=>{navigator.clipboard?.writeText(pkt);toast("Kopiert");};
  }catch(e){ toast(e.message||"Fehler"); }
}
async function importPacket(){
  blatt("Päckchen laden", `
    <label class="fld"><span>Päckchen-Text</span><textarea class="in" id="ipT" placeholder="ccpkt1…"></textarea></label>
    <label class="fld"><span>Päckchen-Passwort</span><input class="in" id="ipPw" type="password"></label>
    <label class="fld"><span>Passwort für diese App (optional, für dauerhaftes Merken)</span><input class="in" id="ipPh" type="password"></label>
    <button class="btn wide" id="ipGo">Laden</button>`);
  $("#ipGo").onclick=async()=>{ const ok=await CommCore.identity.importPacket($("#ipT").value.trim(),$("#ipPw").value,$("#ipPh").value.trim()||undefined); if(ok){closeOv();toast("Identität geladen");renderPriv();} else toast("Konnte nicht laden."); };
}
async function renderThread(){
  const c=CommCore.pairing.listContacts().find(x=>x.pub===curPeer), sas=await CommCore.pairing.safetyNumber(curPeer);
  $("#pvBody").innerHTML=`<div class="row" style="align-items:center;margin-bottom:8px"><button class="btn dk" id="back">‹ zurück</button><h3 style="margin:0 0 0 6px;color:#eaf6f4">${esc(c?.name||"Vertrauter")}</h3></div>
    <div class="pv-card"><h3>🔢 Sicherheitsnummer — „lies mir die Zahlen vor“</h3><div class="muted">Stimmen sie beidseits überein, ist die Leitung echt (kein Mithörer).</div><div class="sas">${esc(sas)}</div></div>
    <div class="pv-card"><div class="thread" id="thread"><div class="muted">Lade …</div></div>
      <div class="row" style="margin-top:8px"><input class="in dk" id="msgTxt" placeholder="Nachricht …" style="flex:1"><button class="btn dk" id="voiceBtn">🎤</button><button class="btn" id="sendBtn">Senden</button></div></div>`;
  $("#back").onclick=()=>{curPeer=null;clearInterval(inboxTimer);inboxTimer=null;renderPriv();};
  $("#sendBtn").onclick=sendMsg; $("#msgTxt").addEventListener("keydown",e=>{if(e.key==="Enter")sendMsg();}); $("#voiceBtn").onclick=recordVoice;
  await refreshInbox(); clearInterval(inboxTimer); inboxTimer=setInterval(refreshInbox,12000);
}
async function refreshInbox(){
  if(!curPeer)return; const msgs=await CommCore.msg.inbox(curPeer,{waitMs:4000}); const t=$("#thread"); if(!t)return;
  if(!msgs.length){ t.innerHTML='<div class="muted">Noch keine Nachrichten.</div>'; return; }
  t.innerHTML=""; msgs.forEach(m=>{ const b=el("div","bub "+(m.direction==="out"?"out":"in")); const inner=m.kind==="voice"?"🎧 Sprachnotiz":(m.kind==="image"?"🖼️ Bild":esc(m.body)); b.innerHTML=inner+`<span class="t">${new Date(m.ts||0).toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"})}</span>`; if(m.kind==="voice"&&m.body){b.style.cursor="pointer";b.onclick=()=>playVoice(m.body);} t.appendChild(b); });
  t.scrollTop=t.scrollHeight;
}
async function sendMsg(){ const inp=$("#msgTxt"),v=inp.value.trim(); if(!v||!curPeer)return; inp.value=""; const r=await CommCore.msg.send(curPeer,{text:v}); if(!r.ok)return toast(r.reason||"Fehler"); await refreshInbox(); }
function playVoice(b64){ try{ new Audio("data:audio/webm;base64,"+b64).play(); }catch(e){ toast("Konnte nicht abspielen"); } }
async function recordVoice(){
  if(!speech)return toast("Aufnahme nicht verfügbar"); const rec=await speech.startRecording(); if(!rec.available)return toast(rec.reason||"Kein Mikrofon");
  toast("Aufnahme läuft — nochmal tippen zum Senden"); const btn=$("#voiceBtn");
  btn.onclick=async()=>{ btn.onclick=recordVoice; const out=await rec.stop(); if(out.available&&out.content&&curPeer){await CommCore.msg.send(curPeer,{voice:out.content});await refreshInbox();toast("Gesendet");} else toast("Aufnahme leer"); };
}

export { CommCore };
