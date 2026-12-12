(function(){
const D = window.PICARD_DATA;
const CATS = [
  ["alles","Alles"],["trek","Star Trek"],["serie","Series"],["stem","Stemrollen"],
  ["mini","Miniseries"],["gast","Gastrollen"],["tvfilm","TV-films"],["film","Films"],["yt","▶ YouTube"]
];
const LABEL = {trek:"Star Trek",serie:"Serie",stem:"Stemrol",mini:"Miniserie",gast:"Gastrol",tvfilm:"TV-film",film:"Film"};
let cat = "alles", q = "";

const items = [
  ...D.series.map(s => ({d:"Televisieproductie waarin Patrick Stewart de rol van "+s.role+" speelde.", ...s, kind:"serie"})),
  ...D.tvfilms.map(s => ({...s, cat:"tvfilm", y2:s.y1, d:"Televisieproductie waarin Patrick Stewart de rol van "+s.role+" speelde."})),
  ...D.films.map(s => ({...s, cat:"film", y2:s.y1, info:s.info || "Bioscoopfilm", d:"Film waarin Patrick Stewart de rol van "+s.role+" speelde."}))
].sort((a,b) => a.y1 - b.y1);

const yrs = i => i.y2 === i.y1 ? ""+i.y1 : i.y1 + "–" + (i.y2 || "heden");
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

function stats(){
  const n = c => items.filter(i => i.cat === c).length;
  const seriesCount = D.series.length;
  document.getElementById("stats").innerHTML =
    [[seriesCount,"Series"],[n("film"),"Films"],[n("tvfilm"),"TV-films"]]
    .map(([a,b]) => `<div class="stat"><b>${a}</b><span>${b}</span></div>`).join("");
}
function chips(){
  const el = document.getElementById("chips");
  el.innerHTML = CATS.map(([k,l]) => `<button class="pill ${k===cat?"on":""}" data-k="${k}">${l}</button>`).join("");
  el.querySelectorAll("button").forEach(b => b.onclick = () => { cat = b.dataset.k; chips(); render(); });
}
const YT = "https://www.youtube.com/results?search_query=";
const PRESETS = ["Patrick Stewart","Patrick Stewart interview","Captain Picard best moments","Star Trek The Next Generation full episode","Star Trek Picard trailer","Patrick Stewart X-Men Professor X scenes","Patrick Stewart Shakespeare","Patrick Stewart American Dad","Patrick Stewart Legion","Patrick Stewart Blunt Talk","Patrick Stewart Moby Dick","Patrick Stewart Extras"];
let ytq = "Patrick Stewart";
async function ytSearch(query){
  const key = localStorage.getItem("yt_key");
  const out = document.getElementById("ytOut");
  if (!key){ out.innerHTML = `<div class="empty">Voor video's direct in de app: voeg een gratis YouTube API-sleutel toe (hieronder). Zonder sleutel opent een tik de zoekresultaten op YouTube.</div>`; return; }
  out.innerHTML = `<div class="empty">Laden…</div>`;
  try {
    const r = await fetch("https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=25&videoEmbeddable=true&q=" + encodeURIComponent(query) + "&key=" + encodeURIComponent(key));
    const j = await r.json();
    if (j.error) throw new Error(j.error.message);
    out.innerHTML = j.items.map(v => `<div class="card yt" data-id="${esc(v.id.videoId)}"><h3>${esc(v.snippet.title)}</h3><div class="meta">${esc(v.snippet.channelTitle)}</div></div>`).join("") || `<div class="empty">Niets gevonden.</div>`;
    out.querySelectorAll(".yt").forEach(c => c.onclick = () => sheet(`<div style="position:relative;padding-top:56.25%"><iframe style="position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:14px" src="https://www.youtube.com/embed/${c.dataset.id}?autoplay=1" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe></div>`));
  } catch(e){ out.innerHTML = `<div class="empty">Fout: ${esc(e.message)}</div>`; }
}
function renderYT(){
  const el = document.getElementById("list");
  el.style.gridTemplateColumns = "1fr";
  el.innerHTML = `<div class="card"><h3>▶ Patrick Stewart op YouTube</h3><div class="meta">Kies een onderwerp</div><div class="chips" style="flex-wrap:wrap">${PRESETS.map(p => `<a class="pill" target="_blank" rel="noopener" href="${YT + encodeURIComponent(p)}" data-p="${esc(p)}">${esc(p)}</a>`).join("")}</div></div>
  <div class="card"><h3>Video's in de app</h3><div class="meta">Optioneel met gratis YouTube Data API-sleutel (blijft alleen op dit apparaat)</div>
  <p><input id="ytKey" type="password" placeholder="API-sleutel" value="${esc(localStorage.getItem("yt_key")||"")}" style="width:100%;border-radius:999px;border:1px solid var(--neon);background:var(--glass);color:var(--text);padding:10px 16px"></p>
  <button class="pill" id="ytSave">Opslaan &amp; zoeken</button></div><div id="ytOut" class="list"></div>`;
  el.querySelectorAll("a[data-p]").forEach(a => a.addEventListener("click", e => { if (localStorage.getItem("yt_key")){ e.preventDefault(); ytSearch(a.dataset.p); } }));
  document.getElementById("ytSave").onclick = () => { localStorage.setItem("yt_key", document.getElementById("ytKey").value.trim()); ytSearch(ytq); };
  ytSearch(ytq);
}
function render(){
  document.getElementById("list").style.gridTemplateColumns = "";
  if (cat === "yt") return renderYT();
  const list = items.filter(i =>
    (cat === "alles" || i.cat === cat) &&
    (!q || (i.t + " " + i.role).toLowerCase().includes(q)));
  const el = document.getElementById("list");
  el.innerHTML = list.length ? list.map(i => `
    <div class="card" data-i="${items.indexOf(i)}">
      <div class="thumb g-${i.cat}" data-w="${esc(i.w || i.t)}" data-f="${esc(ROLEPAGE(i))}"><span>${EMOJI[i.cat]}</span>${i.v ? '<em class="vbadge">\u25b6 video</em>' : ''}</div>
      <h3>${esc(i.t)}</h3>
      <div class="meta"><span class="tag">${LABEL[i.cat]}</span>${yrs(i)}</div>
      <div class="role">🎭 ${esc(i.role)}</div>
    </div>`).join("") : `<div class="empty">Niets gevonden.</div>`;
  el.querySelectorAll(".card").forEach(c => c.onclick = () => open(items[c.dataset.i]));
  applyThumbs();
}
function sheet(html){
  const m = document.getElementById("modal");
  document.getElementById("sheet").innerHTML = html + `<p><button class="pill" id="closeBtn">Sluiten</button></p>`;
  m.classList.remove("hidden");
  document.getElementById("closeBtn").onclick = () => m.classList.add("hidden");
  m.onclick = e => { if (e.target === m) m.classList.add("hidden"); };
}
const ROLEPAGE = i => /Picard/.test(i.role) ? "Jean-Luc Picard" : /Xavier/.test(i.role) ? "Charles Xavier (film character)" : "";
const EMOJI = {trek:"🖖",serie:"📺",stem:"🎙️",mini:"🎞️",gast:"⭐",tvfilm:"📼",film:"🎬"};
const THUMBS = {};
let POOL = [];
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
async function loadPool(){
  try {
    const im = await (await fetch("https://en.wikipedia.org/w/api.php?format=json&origin=*&action=query&redirects=1&generator=images&titles=Patrick%20Stewart&gimlimit=50&prop=imageinfo&iiprop=url|mime&iiurlwidth=500")).json();
    POOL = Object.values((im.query && im.query.pages) || {}).map(p => p.imageinfo && p.imageinfo[0]).filter(x => x && x.mime === "image/jpeg" && !/logo|icon|flag|commons-|symbol|edit-/i.test(x.url)).map(x => ({s:x.thumburl || x.url, p:x.descriptionurl}));
  } catch(e){}
}
const poolFor = k => POOL.length ? POOL[hash(k) % POOL.length] : null;
const FEATURED = ["Star Trek: The Next Generation","Star Trek: Picard","X-Men","Logan","Star Trek: First Contact","Dune","I, Claudius","American Dad"];
function applyThumbs(){
  document.querySelectorAll("[data-w]").forEach(e => {
    const f = e.dataset.f ? THUMBS[e.dataset.f] : null;
    const u = f || THUMBS[e.dataset.w] || (poolFor(e.dataset.w) || {}).s;
    if (u && !e.dataset.done){ e.dataset.done = 1; e.style.backgroundImage = `linear-gradient(180deg,transparent 50%,rgba(6,10,20,.85)),url("${u}")`; e.classList.add("has-img"); }
  });
}
async function thumbBatch(titles){
  const url = "https://en.wikipedia.org/w/api.php?format=json&origin=*&action=query&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=500&titles=" + encodeURIComponent(titles.join("|"));
  try {
    const r = (await (await fetch(url)).json()).query || {};
    const norm = {}, redir = {}, byTitle = {};
    (r.normalized || []).forEach(n => norm[n.from] = n.to);
    (r.redirects || []).forEach(n => redir[n.from] = n.to);
    Object.values(r.pages || {}).forEach(p => { if (p.thumbnail) byTitle[p.title] = p.thumbnail.source; });
    titles.forEach(t => { let k = norm[t] || t; k = redir[k] || k; if (byTitle[k] && !/logo|\.svg/i.test(byTitle[k])) THUMBS[t] = byTitle[k]; });
  } catch(e){}
}
async function loadThumbs(){
  const ts = [...new Set(items.map(i => i.w || i.t).concat(["Patrick Stewart","Jean-Luc Picard","Charles Xavier (film character)"]))];
  const chunks = [];
  for (let n = 0; n < ts.length; n += 40) chunks.push(ts.slice(n, n + 40));
  await Promise.all(chunks.map(c => thumbBatch(c).then(applyThumbs)).concat(loadPool()));
  applyThumbs();
  const hero = document.getElementById("heroBg");
  if (THUMBS["Patrick Stewart"]) hero.style.backgroundImage = `url("${THUMBS["Patrick Stewart"].replace(/\/\d+px-/, "/900px-")}")`;
}
function featured(){
  const el = document.getElementById("featured");
  const list = FEATURED.map(t => items.find(i => i.t.replace(/!$/,"") === t)).filter(Boolean);
  el.innerHTML = list.map(i => `<div class="fcard" data-i="${items.indexOf(i)}"><div class="fthumb g-${i.cat}" data-w="${esc(i.w || i.t)}" data-f="${esc(ROLEPAGE(i))}"><span>${EMOJI[i.cat]}</span></div><b>${esc(i.t)}</b><small>${esc(i.role.split(",")[0])}</small></div>`).join("");
  el.querySelectorAll(".fcard").forEach(c => c.onclick = () => open(items[c.dataset.i]));
}
const WIKI = {};
async function wikiInfo(i){
  const t = i.w || i.t;
  if (WIKI[t]) return WIKI[t];
  const api = lang => "https://" + lang + ".wikipedia.org/w/api.php?format=json&origin=*&action=query&redirects=1&";
  const out = {text:"", lang:"en", img:null, photos:[], url:"https://en.wikipedia.org/wiki/" + encodeURIComponent(t.replace(/ /g,"_"))};
  try {
    const r = await (await fetch(api("en") + "titles=" + encodeURIComponent(t) + "&prop=extracts|pageimages|langlinks&exintro=1&explaintext=1&exchars=1200&piprop=thumbnail&pithumbsize=700&lllang=nl")).json();
    const pg = Object.values(r.query.pages)[0] || {};
    out.text = pg.extract || ""; out.img = pg.thumbnail ? pg.thumbnail.source : null;
    const nl = pg.langlinks && pg.langlinks[0] && pg.langlinks[0]["*"];
    if (nl){
      try {
        const n = await (await fetch(api("nl") + "titles=" + encodeURIComponent(nl) + "&prop=extracts&exintro=1&explaintext=1&exchars=1200")).json();
        const np = Object.values(n.query.pages)[0];
        if (np && np.extract){ out.text = np.extract; out.lang = "nl"; out.url = "https://nl.wikipedia.org/wiki/" + encodeURIComponent(nl.replace(/ /g,"_")); }
      } catch(e){}
    }
    const im = await (await fetch(api("en") + "generator=images&titles=" + encodeURIComponent(t) + "&gimlimit=40&prop=imageinfo&iiprop=url|mime&iiurlwidth=500")).json();
    out.photos = Object.values((im.query && im.query.pages) || {}).map(p => p.imageinfo && p.imageinfo[0]).filter(x => x && /image\/(jpeg|png)/.test(x.mime) && !/logo|icon|flag|commons-|symbol|edit-/i.test(x.url)).slice(0, 8).map(x => ({s:x.thumburl || x.url, p:x.descriptionurl}));
  } catch(e){}
  return WIKI[t] = out;
}
function facts(i){
  const f = [];
  f.push(`Rol: ${i.role}`);
  if (i.info) f.push(i.info);
  const y = yrs(i);
  f.push(i.cat === "film" || i.cat === "tvfilm" ? `Uitgebracht in ${i.y1}` : `Looptijd van Patrick Stewart's rol: ${y}`);
  if (i.cat === "trek") f.push("Stewart's Picard is een van de bekendste sciencefictionpersonages ooit.");
  if (/executive producer|co-producer/i.test(i.info || "")) f.push("Stewart was bij deze productie ook producent.");
  if (/voice/i.test(i.info || "")) f.push("Stewart sprak hier alleen de stem in.");
  return f;
}
async function ytEmbed(query){
  const key = localStorage.getItem("yt_key");
  if (!key) return "";
  try {
    const j = await (await fetch("https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=3&videoEmbeddable=true&q=" + encodeURIComponent(query) + "&key=" + encodeURIComponent(key))).json();
    return (j.items || []).map(v => `<div style="position:relative;padding-top:56.25%;margin:8px 0"><iframe style="position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:14px" loading="lazy" src="https://www.youtube.com/embed/${esc(v.id.videoId)}" allowfullscreen></iframe></div>`).join("");
  } catch(e){ return ""; }
}
function open(i){
  const q = "Patrick Stewart " + i.t;
  sheet(`<h2>${esc(i.t)}</h2><div class="meta"><span class="tag">${LABEL[i.cat]}</span>${yrs(i)}</div>
    <div id="wImg"></div>
    <h3>Wetenswaardigheden</h3><ul class="facts">${facts(i).map(x => `<li>${esc(x)}</li>`).join("")}</ul>
    <div id="wText" class="meta">Meer informatie laden\u2026</div>
    <h3>Foto's</h3><div id="wPhotos" class="gallery meta">Laden\u2026</div>
    <h3>Video's</h3><div id="wVideo"></div>
    <p><a class="pill" target="_blank" rel="noopener" href="${YT + encodeURIComponent(q)}">\u25b6 Alle video's op YouTube</a>
    <a class="pill" target="_blank" rel="noopener" href="${YT + encodeURIComponent(i.t + (i.cat==='film'||i.cat==='tvfilm'?' trailer':' intro scenes'))}">\ud83c\udfac Trailer &amp; scenes</a></p>`);
  wikiInfo(i).then(w => {
    const set = (id, h) => { const e = document.getElementById(id); if (e) e.innerHTML = h; };
    set("wImg", w.img ? `<img src="${esc(w.img)}" alt="" style="width:100%;border-radius:14px;margin:8px 0" loading="lazy">` : "");
    set("wText", w.text ? `<p>${esc(w.text)}</p><p class="meta">Bron: Wikipedia${w.lang==="en" ? " (Engels)" : ""} \u00b7 <a href="${esc(w.url)}" target="_blank" rel="noopener" style="color:var(--cyan)">Lees meer</a></p>` : `<p class="meta">Geen extra tekst gevonden.</p>`);
    let ph = (w.img ? [{s:w.img,p:w.url}] : []).concat(w.photos);
    if (!ph.length) ph = POOL.slice(0, 6);
    set("wPhotos", ph.length ? ph.map(x => `<a href="${esc(x.p)}" target="_blank" rel="noopener"><img src="${esc(x.s)}" alt="" loading="lazy"></a>`).join("") : "Geen foto's gevonden.");
  });
  const direct = (i.v || []).map(id => `<div style="position:relative;padding-top:56.25%;margin:8px 0"><iframe style="position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:14px" loading="lazy" src="https://www.youtube-nocookie.com/embed/${esc(id)}" allowfullscreen></iframe></div>`).join("");
  (direct ? Promise.resolve(direct) : ytEmbed(q + (i.cat==='film'||i.cat==='tvfilm' ? " trailer" : ""))).then(h => {
    const e = document.getElementById("wVideo");
    if (e) e.innerHTML = h || `<p class="meta">Voeg in de \u25b6 YouTube-tab een gratis API-sleutel toe om hier video's direct af te spelen.</p>`;
  });
}
async function help(){
  let v = {version:"1.0.0", build:"0", git_hash:"", timestamp:""};
  try { v = await (await fetch("version.json?nocache=" + Date.now())).json(); } catch(e){}
  sheet(`<h2>Captain Picard</h2><p>Overzicht van alle series en films met Sir Patrick Stewart – van Jean-Luc Picard tot Professor X.</p>
    <p>Versie <b>${esc(v.version)}</b> · build <b>${esc(v.build)}</b> ${v.git_hash?`· ${esc(String(v.git_hash).slice(0,7))}`:""}</p>
    <span class="badge">✓ Altijd Actueel</span>`);
}
document.getElementById("search").oninput = e => { q = e.target.value.trim().toLowerCase(); render(); };
document.getElementById("helpBtn").onclick = help;
document.getElementById("tributeBtn").onclick = () => sheet(`<h2>In memoriam</h2>
  <div class="meta">Sir Patrick Stewart · 13 juli 1940 – 29 oktober 2026</div>
  <p>Van het toneel van de Royal Shakespeare Company tot de brug van de USS Enterprise: Patrick Stewart gaf met zijn stem, zijn waardigheid en zijn warmte vorm aan Captain Jean-Luc Picard, Professor Charles Xavier en tientallen andere rollen.</p>
  <p>Hij werd geboren in Mirfield, Yorkshire, werd in 2010 geridderd en bleef tot het einde een van de grote acteurs van zijn generatie.</p>
  <p class="quote">"Make it so." &nbsp;— Dank voor alles, Captain.</p>`);
const EMOJI_INIT = 0;
stats(); chips(); render(); featured(); loadThumbs();
})();
