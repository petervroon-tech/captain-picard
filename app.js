(function(){
const D = window.PICARD_DATA;
const CATS = [
  ["alles","Alles"],["trek","Star Trek"],["serie","Series"],["stem","Stemrollen"],
  ["mini","Miniseries"],["gast","Gastrollen"],["tvfilm","TV-films"],["film","Films"]
];
const LABEL = {trek:"Star Trek",serie:"Serie",stem:"Stemrol",mini:"Miniserie",gast:"Gastrol",tvfilm:"TV-film",film:"Film"};
let cat = "alles", q = "";

const items = [
  ...D.series.map(s => ({...s, kind:"serie"})),
  ...D.tvfilms.map(s => ({...s, cat:"tvfilm", y2:s.y1, info:"Televisiefilm", d:"Televisieproductie waarin Patrick Stewart de rol van "+s.role+" speelde."})),
  ...D.films.map(s => ({...s, cat:"film", y2:s.y1, info:"Bioscoopfilm", d:"Bioscoopfilm waarin Patrick Stewart de rol van "+s.role+" speelde."}))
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
function render(){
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
    <p><b>Rol:</b> ${esc(i.role)}<br><b>Details:</b> ${esc(i.info)}</p><p>${esc(i.d)}</p>`);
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
stats(); chips(); render();
})();
