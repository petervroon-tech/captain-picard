(function(){
"use strict";
const D = window.PICARD_DATA; const X = window.PICARD_EXTRA || {official:[],crew:[]};
const TABS = [["alles","Alles"],["trek","Star Trek"],["serie","Series"],["stem","Stemrollen"],["mini","Miniseries"],["gast","Gastrollen"],["tvfilm","TV-films"],["film","Films"],["crew","🖖 Crew"],["yt","▶ YouTube"]];
const LABEL = {trek:"Star Trek",serie:"Serie",stem:"Stemrol",mini:"Miniserie",gast:"Gastrol",tvfilm:"TV-film",film:"Film"};
const EMOJI = {trek:"🖖",serie:"📺",stem:"🎙️",mini:"🎞️",gast:"⭐",tvfilm:"📼",film:"🎬"};
const FEATURED = ["Star Trek: The Next Generation","Star Trek: Picard","X-Men","Logan","Star Trek: First Contact","Dune","I, Claudius","American Dad"];
const YT = "https://www.youtube.com/results?search_query=";
const PRESETS = ["Patrick Stewart","Patrick Stewart interview","Captain Picard best moments","Star Trek The Next Generation full episode","Star Trek Picard trailer","Patrick Stewart X-Men Professor X","Patrick Stewart Shakespeare","Patrick Stewart American Dad"];

const items = [
  ...D.series.map(s => ({d:"", ...s})),
  ...D.tvfilms.map(s => ({...s, cat:"tvfilm", y2:s.y1})),
  ...D.films.map(s => ({...s, cat:"film", y2:s.y1}))
].sort((a,b) => a.y1 - b.y1 || a.t.localeCompare(b.t)).map((s,n) => ({...s, n}));

let tab = "alles", q = "", sort = "nieuw", view = [], current = -1;
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const yrs = i => i.y2 === i.y1 || !i.y2 && i.cat === "film" ? "" + i.y1 : i.y1 + "–" + (i.y2 || "heden");
const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const isMovie = i => i.cat === "film" || i.cat === "tvfilm";
const rolePage = i => /Picard/.test(i.role) ? "Jean-Luc Picard" : /Xavier/.test(i.role) ? "Charles Xavier (film character)" : "";
const roleShort = i => i.role.split(/[;,(]/)[0].trim();

/* ---------- Foto's (Wikipedia) ---------- */
const THUMBS = {}; let POOL = [];
async function thumbBatch(titles){
  const url = "https://en.wikipedia.org/w/api.php?format=json&origin=*&action=query&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=600&titles=" + encodeURIComponent(titles.join("|"));
  try {
    const r = (await (await fetch(url)).json()).query || {};
    const norm = {}, redir = {}, by = {};
    (r.normalized || []).forEach(n => norm[n.from] = n.to);
    (r.redirects || []).forEach(n => redir[n.from] = n.to);
    Object.values(r.pages || {}).forEach(p => { if (p.thumbnail) by[p.title] = p.thumbnail.source; });
    titles.forEach(t => { let k = norm[t] || t; k = redir[k] || k; if (by[k] && !/logo|\.svg/i.test(by[k])) THUMBS[t] = by[k]; });
  } catch(e){}
}
async function loadPool(){
  try {
    const im = await (await fetch("https://en.wikipedia.org/w/api.php?format=json&origin=*&action=query&redirects=1&generator=images&titles=Patrick%20Stewart&gimlimit=50&prop=imageinfo&iiprop=url|mime&iiurlwidth=600")).json();
    POOL = Object.values((im.query && im.query.pages) || {}).map(p => p.imageinfo && p.imageinfo[0]).filter(x => x && x.mime === "image/jpeg" && !/logo|icon|flag|commons-|symbol|edit-/i.test(x.url)).map(x => ({s:x.thumburl || x.url, p:x.descriptionurl}));
  } catch(e){}
}
const photoFor = i => (rolePage(i) && THUMBS[rolePage(i)]) || THUMBS[i.w || i.t] || (POOL.length ? POOL[hash(i.t) % POOL.length].s : "");
function applyImages(){
  document.querySelectorAll(".card-media[data-n]").forEach(m => {
    if (m.dataset.done) return;
    const i = items[+m.dataset.n]; const u = photoFor(i);
    if (!u) return;
    m.dataset.done = 1;
    const img = document.createElement("img"); img.alt = ""; img.referrerPolicy = "no-referrer"; img.decoding = "async";
    img.onload = () => { const e = m.querySelector(".card-media-emoji"); if (e) e.style.display = "none"; };
    img.onerror = () => { img.remove(); delete m.dataset.done; };
    img.src = u; m.insertBefore(img, m.firstChild);
  });
}
async function loadImages(){
  const ts = [...new Set(items.map(i => i.w || i.t).concat(X.crew.map(c => c.w)).concat(["Patrick Stewart","Jean-Luc Picard","Charles Xavier (film character)"]))];
  const chunks = []; for (let n = 0; n < ts.length; n += 40) chunks.push(ts.slice(n, n + 40));
  await Promise.all(chunks.map(c => thumbBatch(c).then(() => { applyImages(); if (tab === "crew") applyCrewImages(); })).concat(loadPool()));
  applyImages(); if (tab === "crew") applyCrewImages();
  if (THUMBS["Patrick Stewart"]) $("heroBg").style.backgroundImage = `url("${THUMBS["Patrick Stewart"].replace(/\/\d+px-/, "/900px-")}")`;
}

/* ---------- Kaarten ---------- */
function card(i){
  return `<article class="item" data-n="${i.n}">
    <div class="card-media g-${i.cat}" data-n="${i.n}">
      <span class="card-media-emoji">${EMOJI[i.cat]}</span><div class="card-media-overlay"></div>
      <div class="card-badges-top"><span class="st">${LABEL[i.cat]}</span>${i.v ? '<span class="vid-pill">▶ video</span>' : '<span class="price-pill">' + yrs(i) + '</span>'}</div>
    </div>
    <div class="card-body"><h3>${esc(i.t)}</h3>
      <div class="item-desc">🎭 ${esc(roleShort(i))}${i.info ? " · " + esc(i.info) : ""}</div>
      <div class="card-footer"><span class="price-pill" style="background:transparent">${yrs(i)}</span><span class="btn-info-sm">ℹ️ Info</span></div>
    </div></article>`;
}
function bindCards(root){ root.querySelectorAll(".item").forEach(c => c.onclick = () => openDetail(+c.dataset.n)); }
function filtered(){
  let l = items.filter(i => (tab === "alles" || i.cat === tab) && (!q || (i.t + " " + i.role + " " + (i.info||"")).toLowerCase().includes(q)));
  if (sort === "az") l.sort((a,b) => a.t.localeCompare(b.t));
  else if (sort === "oud") l.sort((a,b) => a.y1 - b.y1);
  else l.sort((a,b) => b.y1 - a.y1);
  return l;
}
function render(){
  document.body.dataset.sector = tab;
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.k === tab));
  $("featuredWrap").classList.toggle("hidden", !(tab === "alles" && !q));
  const isYT = tab === "yt";
  document.querySelector(".search-row").classList.toggle("hidden", isYT);
  if (isYT){ $("count").textContent = ""; return renderYT(); }
  if (tab === "crew"){ document.querySelector(".search-row").classList.add("hidden"); $("count").textContent = ""; return renderCrew(); }
  view = filtered();
  $("count").textContent = view.length + " titels" + (q ? " voor “" + q + "”" : "");
  let html = "", last = "";
  view.forEach(i => {
    if (sort !== "az"){ const dec = Math.floor(i.y1 / 10) * 10 + "s"; if (dec !== last){ html += `<h3 class="yr">${dec}</h3>`; last = dec; } }
    html += card(i);
  });
  $("list").innerHTML = html || `<div class="empty">Niets gevonden.</div>`;
  bindCards($("list")); applyImages();
}
function featured(){
  const l = FEATURED.map(t => items.find(i => i.t.replace(/!$/, "") === t)).filter(Boolean);
  $("featured").innerHTML = l.map(card).join("");
  bindCards($("featured")); applyImages();
}

/* ---------- Detail ---------- */
const WIKI = {};
async function wikiInfo(i){
  const t = i.w || i.t; if (WIKI[t]) return WIKI[t];
  const api = lang => "https://" + lang + ".wikipedia.org/w/api.php?format=json&origin=*&action=query&redirects=1&";
  const out = {text:"", lang:"en", photos:[], url:"https://en.wikipedia.org/wiki/" + encodeURIComponent(t.replace(/ /g,"_"))};
  try {
    const r = await (await fetch(api("en") + "titles=" + encodeURIComponent(t) + "&prop=extracts|langlinks&exintro=1&explaintext=1&exchars=1200&lllang=nl")).json();
    const pg = Object.values(r.query.pages)[0] || {};
    out.text = pg.extract || "";
    const nl = pg.langlinks && pg.langlinks[0] && pg.langlinks[0]["*"];
    if (nl){
      try {
        const n = await (await fetch(api("nl") + "titles=" + encodeURIComponent(nl) + "&prop=extracts&exintro=1&explaintext=1&exchars=1200")).json();
        const np = Object.values(n.query.pages)[0];
        if (np && np.extract){ out.text = np.extract; out.lang = "nl"; out.url = "https://nl.wikipedia.org/wiki/" + encodeURIComponent(nl.replace(/ /g,"_")); }
      } catch(e){}
    }
    const im = await (await fetch(api("en") + "generator=images&titles=" + encodeURIComponent(t) + "&gimlimit=40&prop=imageinfo&iiprop=url|mime&iiurlwidth=600")).json();
    out.photos = Object.values((im.query && im.query.pages) || {}).map(p => p.imageinfo && p.imageinfo[0]).filter(x => x && /image\/(jpeg|png)/.test(x.mime) && !/logo|icon|flag|commons-|symbol|edit-/i.test(x.url)).slice(0, 10).map(x => ({s:x.thumburl || x.url, p:x.descriptionurl}));
  } catch(e){}
  return WIKI[t] = out;
}
function facts(i){
  const f = [`Rol: ${i.role}`];
  if (i.info) f.push(i.info);
  f.push(isMovie(i) ? `Uitgebracht in ${i.y1}` : `Looptijd van zijn rol: ${yrs(i)}`);
  if (i.cat === "trek") f.push("Stewarts Picard is een van de bekendste sciencefictionpersonages ooit.");
  if (/executive producer|co-producer/i.test(i.info || "")) f.push("Stewart was bij deze productie ook producent.");
  if (/voice/i.test(i.info || "")) f.push("Stewart sprak hier alleen de stem in.");
  return f;
}
const vid = id => `<div class="vid"><iframe loading="lazy" src="https://www.youtube-nocookie.com/embed/${esc(id)}" allowfullscreen></iframe></div>`;
async function ytEmbed(query){
  const key = localStorage.getItem("yt_key"); if (!key) return "";
  try {
    const j = await (await fetch("https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=3&videoEmbeddable=true&q=" + encodeURIComponent(query) + "&key=" + encodeURIComponent(key))).json();
    return (j.items || []).map(v => vid(v.id.videoId)).join("");
  } catch(e){ return ""; }
}
function openModal(id){ $(id).classList.add("open"); }
function closeModal(id){ $(id).classList.remove("open"); const f = $(id).querySelector("iframe"); if (f) f.src = ""; }
function openDetail(n){
  const i = items[n]; current = n;
  const pos = view.findIndex(x => x.n === n);
  const q2 = "Patrick Stewart " + i.t;
  const hero = photoFor(i);
  $("detailCard").innerHTML = `
    <div class="modal-head"><div><h2>${esc(i.t)}</h2>
      <div class="modal-badges"><span class="st">${LABEL[i.cat]}</span><span class="price-pill">${yrs(i)}</span>${i.v ? '<span class="vid-pill">▶ video</span>' : ""}</div></div>
      <div class="detail-nav-btns"><button class="btn-nav-sm" id="dPrev" type="button">‹</button><button class="btn-nav-sm" id="dNext" type="button">›</button><button class="btn-close" id="dClose" type="button">✕</button></div></div>
    <div class="info-hero-wrap g-${i.cat}" id="dHero" style="min-height:120px">${hero ? `<img src="${esc(hero)}" alt=""><span class="zoom-hint">🔍 Vergroten</span>` : ""}</div>
    <div class="info-tiles">
      <div class="info-tile gold"><div class="info-tile-lbl">Rol</div><div class="info-tile-val">${esc(i.role)}</div></div>
      <div class="info-tile teal"><div class="info-tile-lbl">${isMovie(i) ? "Jaar" : "Periode"}</div><div class="info-tile-val">${yrs(i) || i.y1}${i.info ? " · " + esc(i.info) : ""}</div></div>
    </div>
    <div class="fact-box vivid"><h4>💡 Wetenswaardigheden</h4><ul>${facts(i).map(x => `<li>${esc(x)}</li>`).join("")}</ul><div id="wText" style="margin-top:8px">Meer informatie laden…</div></div>
    <div class="fact-box"><h4>📸 Foto's</h4><div id="wPhotos" class="gallery">Laden…</div></div>
    <div class="fact-box"><h4>▶ Video's</h4><div id="wVideo">Laden…</div></div>
    <div class="detail-actions">
      <a class="detail-cta" target="_blank" rel="noopener" href="${YT + encodeURIComponent(q2)}">▶ Alle video's op YouTube</a>
      <a class="detail-cta secondary" target="_blank" rel="noopener" href="${YT + encodeURIComponent(i.t + (isMovie(i) ? " trailer" : " scenes"))}">🎬 Trailer &amp; scenes</a>
    </div>
    <p class="help-meta">${pos >= 0 ? (pos + 1) + " / " + view.length + " · " : ""}Swipe of gebruik ‹ › om te bladeren</p>`;
  openModal("detailModal"); $("detailCard").scrollTop = 0;
  $("dClose").onclick = () => closeModal("detailModal");
  $("dPrev").onclick = () => step(-1); $("dNext").onclick = () => step(1);
  const dh = $("dHero"); if (hero) dh.onclick = () => lightbox(hero, i.t);
  wikiInfo(i).then(w => {
    if (current !== n) return;
    $("wText").innerHTML = w.text ? `<p>${esc(w.text)}</p><p class="help-meta">Bron: Wikipedia${w.lang === "en" ? " (Engels)" : ""} · <a href="${esc(w.url)}" target="_blank" rel="noopener">Lees meer</a></p>` : `<p class="help-meta">Geen extra tekst gevonden.</p>`;
    let ph = w.photos; if (!ph.length) ph = POOL.slice(0, 8);
    $("wPhotos").innerHTML = ph.length ? ph.map(x => `<img src="${esc(x.s)}" alt="" loading="lazy" data-full="${esc(x.s)}">`).join("") : "Geen foto's gevonden.";
    $("wPhotos").querySelectorAll("img").forEach(im => im.onclick = () => lightbox(im.dataset.full, i.t));
    if (!hero && ph[0]){ dh.innerHTML = `<img src="${esc(ph[0].s)}" alt="">`; dh.onclick = () => lightbox(ph[0].s, i.t); }
  });
  const direct = (i.v || []).map(vid).join("");
  (direct ? Promise.resolve(direct) : ytEmbed(q2 + (isMovie(i) ? " trailer" : ""))).then(h => {
    if (current !== n) return;
    $("wVideo").innerHTML = h || `<p class="help-meta">Voor video's direct in de app: voeg in de ▶ YouTube-tab een gratis API-sleutel toe. Of tik op de knoppen hieronder.</p>`;
  });
}
function step(d){
  const pos = view.findIndex(x => x.n === current); if (pos < 0 || !view.length) return;
  openDetail(view[(pos + d + view.length) % view.length].n);
}
function lightbox(src, cap){ $("lbImg").src = src; $("lbImg").classList.remove("zoomed"); $("lbCap").textContent = cap; $("lightbox").classList.add("open"); }
$("lbImg").onclick = () => $("lbImg").classList.toggle("zoomed");
$("lbClose").onclick = () => $("lightbox").classList.remove("open");
$("lightbox").onclick = e => { if (e.target === $("lightbox")) $("lightbox").classList.remove("open"); };
let sx = 0, sy = 0;
$("detailCard").addEventListener("touchstart", e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, {passive:true});
$("detailCard").addEventListener("touchend", e => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) step(dx < 0 ? 1 : -1); }, {passive:true});
["detailModal","infoModal"].forEach(id => $(id).onclick = e => { if (e.target === $(id)) closeModal(id); });
document.addEventListener("keydown", e => { if (e.key === "Escape"){ closeModal("detailModal"); closeModal("infoModal"); $("lightbox").classList.remove("open"); } if ($("detailModal").classList.contains("open")){ if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); } });

/* ---------- Crew & officiële video's ---------- */
function renderCrew(){
  const crew = X.crew.map(c => `<article class="item" data-crew="${esc(c.w)}"><div class="card-media g-trek" data-w="${esc(c.w)}"><span class="card-media-emoji">🖖</span><div class="card-media-overlay"></div><div class="card-badges-top"><span class="st">Star Trek: TNG</span></div></div>
    <div class="card-body"><h3>${esc(c.n)}</h3><div class="item-desc">🎭 ${esc(c.r)}</div>
    <div class="card-footer"><a class="btn-info-sm" target="_blank" rel="noopener" href="${YT + encodeURIComponent(c.n + " Star Trek interview")}">▶ Interviews</a><a class="btn-info-sm" target="_blank" rel="noopener" href="${YT + encodeURIComponent(c.n + " Patrick Stewart")}">▶ Met Stewart</a></div></div></article>`).join("");
  const off = X.official.map(v => `<article class="item" data-id="${esc(v.id)}"><div class="card-media g-film"><img src="https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg" alt=""><div class="card-media-overlay"></div><div class="card-badges-top"><span class="vid-pill">▶ video</span><span class="price-pill">${esc(v.date)}</span></div></div><div class="card-body"><h3>${esc(v.title)}</h3><div class="item-desc">Officieel Star Trek-kanaal</div></div></article>`).join("");
  $("list").innerHTML = `<h3 class="yr">De crew van de Enterprise-D</h3>${crew}
    <h3 class="yr">Officiële Star Trek-video's op YouTube (nieuwste)</h3>${off}
    <div class="hero-card"><p>Meer video's over Patrick Stewart en de crew:</p><div class="quick-pills">
    <a class="chip" target="_blank" rel="noopener" href="https://www.youtube.com/channel/${esc(X.channel)}/videos">Volledig Star Trek-kanaal</a>
    <a class="chip" target="_blank" rel="noopener" href="${YT + encodeURIComponent("Star Trek The Next Generation cast reunion")}">Cast reunion</a>
    <a class="chip" target="_blank" rel="noopener" href="${YT + encodeURIComponent("Patrick Stewart Jonathan Frakes")}">Stewart &amp; Frakes</a>
    <a class="chip" target="_blank" rel="noopener" href="${YT + encodeURIComponent("Star Trek The Next Generation behind the scenes")}">Achter de schermen</a></div></div>`;
  $("list").querySelectorAll("[data-id]").forEach(c => c.onclick = () => { $("detailCard").innerHTML = `<div class="modal-head"><h2>${esc(c.querySelector("h3").textContent)}</h2><button class="btn-close" id="dClose" type="button">✕</button></div>${vid(c.dataset.id)}`; openModal("detailModal"); $("dClose").onclick = () => closeModal("detailModal"); });
  applyCrewImages();
}
function applyCrewImages(){
  document.querySelectorAll(".card-media[data-w]").forEach(m => {
    if (m.dataset.done) return; const u = THUMBS[m.dataset.w]; if (!u) return; m.dataset.done = 1;
    const img = document.createElement("img"); img.alt = ""; img.onload = () => { const e = m.querySelector(".card-media-emoji"); if (e) e.style.display = "none"; };
    img.onerror = () => { img.remove(); delete m.dataset.done; }; img.src = u; m.insertBefore(img, m.firstChild);
  });
}

/* ---------- YouTube-tab ---------- */
async function ytSearch(query){
  const key = localStorage.getItem("yt_key"), out = $("ytOut");
  if (!key){ out.innerHTML = `<div class="empty">Zonder API-sleutel openen de knoppen hierboven YouTube. Voeg een gratis sleutel toe om video's direct in de app te zien.</div>`; return; }
  out.innerHTML = `<div class="empty">Laden…</div>`;
  try {
    const j = await (await fetch("https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=24&videoEmbeddable=true&q=" + encodeURIComponent(query) + "&key=" + encodeURIComponent(key))).json();
    if (j.error) throw new Error(j.error.message);
    out.innerHTML = (j.items || []).map(v => `<article class="item" data-id="${esc(v.id.videoId)}"><div class="card-media g-film"><img src="${esc(v.snippet.thumbnails.medium.url)}" alt=""><div class="card-media-overlay"></div><div class="card-badges-top"><span class="vid-pill">▶ video</span></div></div><div class="card-body"><h3>${esc(v.snippet.title)}</h3><div class="item-desc">${esc(v.snippet.channelTitle)}</div></div></article>`).join("") || `<div class="empty">Niets gevonden.</div>`;
    out.querySelectorAll(".item").forEach(c => c.onclick = () => { $("detailCard").innerHTML = `<div class="modal-head"><h2>Video</h2><button class="btn-close" id="dClose" type="button">✕</button></div>${vid(c.dataset.id)}`; openModal("detailModal"); $("dClose").onclick = () => closeModal("detailModal"); });
  } catch(e){ out.innerHTML = `<div class="empty">Fout: ${esc(e.message)}</div>`; }
}
function renderYT(){
  $("list").innerHTML = `<div class="hero-card"><h3 class="sect" style="margin:0">▶ Patrick Stewart op YouTube</h3><p>Kies een onderwerp. Met een gratis YouTube Data API-sleutel (blijft alleen op dit apparaat) zie je de video's direct in de app.</p>
    <div class="quick-pills">${PRESETS.map(p => `<a class="chip" data-p="${esc(p)}" target="_blank" rel="noopener" href="${YT + encodeURIComponent(p)}">${esc(p)}</a>`).join("")}</div>
    <input id="ytKey" class="api-input" type="password" placeholder="YouTube API-sleutel (optioneel)" value="${esc(localStorage.getItem("yt_key") || "")}">
    <div><button class="btn-pill" id="ytSave" type="button">Opslaan &amp; zoeken</button></div></div><div id="ytOut" class="list" style="grid-column:1/-1"></div>`;
  document.querySelectorAll("a[data-p]").forEach(a => a.addEventListener("click", e => { if (localStorage.getItem("yt_key")){ e.preventDefault(); ytSearch(a.dataset.p); } }));
  $("ytSave").onclick = () => { localStorage.setItem("yt_key", $("ytKey").value.trim()); ytSearch("Patrick Stewart"); };
  ytSearch("Patrick Stewart");
}

/* ---------- Info, eerbetoon, versie ---------- */
function infoCard(html){
  $("infoCard").innerHTML = `<div class="modal-head"><div></div><button class="btn-close" id="iClose" type="button">✕</button></div>${html}`;
  openModal("infoModal"); $("iClose").onclick = () => closeModal("infoModal");
}
async function version(){
  try { return await (await fetch("version.json?nocache=" + Date.now())).json(); } catch(e){ return {version:"1.0.0", build:"", features:[]}; }
}
$("btnHelp").onclick = async () => {
  const v = await version();
  infoCard(`<h2 style="font-family:Georgia,serif">Captain Picard</h2><p>Overzicht van alle series en films met Sir Patrick Stewart — van Jean-Luc Picard tot Professor X. Bron: Wikipedia en Wikidata.</p>
    <p class="help-meta">Versie ${esc(v.version)} · build ${esc(v.build)} ${v.git_hash ? "· " + esc(String(v.git_hash).slice(0,7)) : ""}</p><span class="pill-tag green" style="align-self:flex-start">✓ Altijd Actueel</span>
    <div class="fact-box"><h4>Wat is nieuw</h4><ul>${(v.features || []).map(f => `<li>${esc(f)}</li>`).join("")}</ul></div>`);
};
$("btnTribute").onclick = () => infoCard(`<h2 style="font-family:Georgia,serif">In memoriam</h2><p class="help-meta">Sir Patrick Stewart · 13 juli 1940 – 29 oktober 2026</p>
  <p>Van het toneel van de Royal Shakespeare Company tot de brug van de USS Enterprise: Patrick Stewart gaf met zijn stem, zijn waardigheid en zijn warmte vorm aan Captain Jean-Luc Picard, Professor Charles Xavier en tientallen andere rollen.</p>
  <p>Hij werd geboren in Mirfield, Yorkshire, werd in 2010 geridderd en bleef tot het einde een van de grote acteurs van zijn generatie.</p>
  <p class="quote">“Make it so.” — Dank voor alles, Captain.</p>`);
$("btnRefresh").onclick = () => { location.href = location.pathname + "?v=" + Date.now(); };
version().then(v => { $("versionBadge").textContent = "v" + v.version + (v.build ? " (#" + v.build + ")" : ""); });

/* ---------- Start ---------- */
$("tabs").innerHTML = TABS.map(([k,l]) => `<button class="tab" data-k="${k}" type="button">${l}</button>`).join("");
document.querySelectorAll(".tab").forEach(b => b.onclick = () => { tab = b.dataset.k; render(); window.scrollTo({top:0}); });
$("q").oninput = e => { q = e.target.value.trim().toLowerCase(); render(); };
$("sortSel").onchange = e => { sort = e.target.value; render(); };
$("heroCount").textContent = D.series.length + " tv-rollen · " + D.tvfilms.length + " TV-films · " + D.films.length + " films";
featured(); render(); loadImages();
})();
