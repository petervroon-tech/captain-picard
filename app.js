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
      <h3>${esc(i.t)}</h3>
      <div class="meta"><span class="tag">${LABEL[i.cat]}</span>${yrs(i)}</div>
      <div class="role">🎭 ${esc(i.role)}</div>
    </div>`).join("") : `<div class="empty">Niets gevonden.</div>`;
  el.querySelectorAll(".card").forEach(c => c.onclick = () => open(items[c.dataset.i]));
}
function sheet(html){
  const m = document.getElementById("modal");
  document.getElementById("sheet").innerHTML = html + `<p><button class="pill" id="closeBtn">Sluiten</button></p>`;
  m.classList.remove("hidden");
  document.getElementById("closeBtn").onclick = () => m.classList.add("hidden");
  m.onclick = e => { if (e.target === m) m.classList.add("hidden"); };
}
function open(i){
  sheet(`<h2>${esc(i.t)}</h2><div class="meta"><span class="tag">${LABEL[i.cat]}</span>${yrs(i)}</div>
    <p><b>Rol:</b> ${esc(i.role)}<br><b>Details:</b> ${esc(i.info || "")}</p><p>${esc(i.d)}</p><p class="meta">Bron: Wikipedia</p>
    <p><a class="pill" target="_blank" rel="noopener" href="${YT + encodeURIComponent("Patrick Stewart " + i.t)}">▶ Bekijk op YouTube</a></p>`);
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
stats(); chips(); render();
})();
