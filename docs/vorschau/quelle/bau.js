const fs=require('fs');const PA='/home/user/lausiklauskn-png/private-akte/';
const src=fs.readFileSync(PA+'app.js','utf8').split('\n');const a=src.findIndex(l=>/^const P\s*=\s*\{/.test(l)),e=src.findIndex((l,i)=>i>a&&/^\};/.test(l));
const alle=new Function(src.slice(a,e+1).join('\n')+';return P')();
const nutzt='geld kamera datei pdf scan stift muell glocke notiz buch kalender drucker schild mehr mikro hinaus haken zurueck'.split(' ');
const icons=nutzt.map(n=>{if(!alle[n])throw n;return `${n}:${JSON.stringify(alle[n])},`}).join('\n');
const bild=(p,alt)=>{const f=fs.existsSync(p)?p:alt;const t=f.endsWith('png')?'png':'webp';return `data:image/${t};base64,`+fs.readFileSync(f).toString('base64')};
const L='../logo/final/';const klein=bild(L+'logo-basic-120-rund.webp',PA+'bilder/logo-basic-120.webp'),gross=bild('gross.webp');
let css=fs.readFileSync(PA+'app.css','utf8').replace(/url\(bilder\/[^)]*\)/g,'none')+fs.readFileSync('stil.css','utf8').replace('LOGOGROSS',gross);
const js=(fs.readFileSync('k.js','utf8')+'\n'+fs.readFileSync('app.src.js','utf8').replace('/*ICONS*/',()=>icons)).replace(/<\/script/gi,'<\\/script');
const html=`<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><title>Notizblock – Voransicht</title><style>${css}</style></head>
<body><div class="app"><header class="kopf" id="kopf"><button class="logoknopf" data-geh="start" aria-label="Zur Startseite"><img class="logo" src="${klein}" alt="" width="40" height="40"></button><span class="name"><strong>Notizblock</strong><span class="fassung">Entwurf 1</span></span><div class="werkleiste" id="werkleiste" role="toolbar" aria-label="Werkzeuge"></div><div class="kopfknoepfe" id="kopfknoepfe"></div></header><nav class="nav" id="nav" aria-label="Bereiche"></nav><main id="main"></main></div>
<button class="mikfrei" id="mikfrei" data-a="sprechen" aria-label="Sprechen">${`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${alle.mikro}</svg>`}</button>
<div class="sg" id="sg"><button class="griff" id="griff" aria-label="Seitenleiste"><i></i></button><div id="sgk" hidden></div></div>
<div id="menueort"></div><div id="fensterort"></div><div class="toast" id="toast" role="status" aria-live="polite" style="visibility:hidden"></div>
<input type="file" id="dkam" accept="image/*" capture="environment" hidden><input type="file" id="ddat" multiple hidden>
<aside class="tour" aria-label="Führung durch die Vorschau"><button class="z" id="tz" aria-label="Zurück">‹</button><p><b id="tt"></b><span id="ts"></span></p><button id="tw">Weiter</button></aside>
<script>${js}</script></body></html>`;
fs.writeFileSync('notizblock-vorschau.html',html);console.log((html.length/1024|0)+' KB');
