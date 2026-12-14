/* App do bar — carta, favoritos e checklist */
const D = window.DRINKS.map((x,i)=>Object.assign({id:i},x));
const $ = id => document.getElementById(id);

/* armazenamento que não quebra (pré-visualização, anônima, file://) */
const MEM = {}; let LS = null;
try { LS = window.localStorage; LS.setItem('__t','1'); LS.removeItem('__t'); } catch(e){ LS = null; }
function store(k,v){
  try{
    if(v === undefined){ const r = LS ? LS.getItem(k) : MEM[k]; return r ? JSON.parse(r) : null; }
    const s = JSON.stringify(v);
    if(LS) LS.setItem(k,s); else MEM[k] = s;
  }catch(e){ if(v !== undefined) MEM[k] = JSON.stringify(v); }
  return v === undefined ? null : undefined;
}
const notasD = {};
try { Object.assign(notasD, JSON.parse(sessionStorage.getItem('notas')||'{}')); } catch(e){}

let favs  = store('favs')  || [];
let check = store('check') || {
  "Abertura":["Ligar a máquina de gelo","Conferir estoque de destilados","Limpar bancada e utensílios"],
  "Mise en place":["Cortar limões e laranjas","Preparar xarope simples","Separar hortelã e alecrim","Gelar as taças"],
  "Fechamento":["Guardar frutas na geladeira","Lavar coqueteleiras e mixing glass","Anotar o que acabou"]
};
const save = () => { store('favs',favs); store('check',check); };
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

/* ---------- carta ---------- */
let cat = 'Todos', met = 'Todos';
function chips(el, arr, cur, fn){
  el.innerHTML = arr.map(a=>`<button class="chip ${a===cur?'on':''}" onclick="${fn}('${a}')">${a}</button>`).join('');
}
function card(d){
  return `<a class="card" href="drink.html?id=${d.id}">
    <h3>${favs.includes(d.id)?'⭐ ':''}${d.d}</h3>
    <span class="tag">${d.cat}</span><span class="tag">${d.m}</span>
    <div class="meta">Copo: ${d.glass}</div></a>`;
}
function setCat(c){ cat=c; render(); }
function setMet(m){ met=m; render(); }
function render(){
  chips($('cats'),['Todos','Coquetéis','Sem álcool'],cat,'setCat');
  chips($('mets'),['Todos','Montado','Batido','Mexido'],met,'setMet');
  const q = norm($('q').value.trim());
  const r = D.filter(d => (cat==='Todos'||d.cat===cat) && (met==='Todos'||d.m===met) &&
      (!q || norm(d.d+' '+d.ing.join(' ')+' '+d.glass).includes(q)));
  $('lista').innerHTML = r.map(card).join('') || '<p class="meta">Nada encontrado.</p>';
  $('contagem').textContent = r.length + ' drink(s) de ' + D.length;
}
if ($('q')) { $('q').addEventListener('input', render); render(); }

/* ---------- favoritos ---------- */
if ($('favs')) {
  $('favs').innerHTML = favs.length
    ? D.filter(d=>favs.includes(d.id)).map(card).join('')
    : '<p class="meta">Você ainda não favoritou nenhum drink. Abra um drink e toque em ☆ Favoritar.</p>';
}

/* ---------- página do drink ---------- */
if ($('detalhe')) {
  const id = Number(new URLSearchParams(location.search).get('id'));
  const d = D.find(x=>x.id===id);
  if (!d) {
    $('detalhe').innerHTML = '<h2>Drink não encontrado</h2><p><a href="index.html">Voltar para a carta</a></p>';
  } else {
    document.title = d.d + ' — Meu Bar';
    $('detalhe').innerHTML = `
      <p class="meta"><a href="index.html">← Voltar para a carta</a></p>
      <h2>${d.d}</h2>
      <p><span class="tag">${d.cat}</span><span class="tag">${d.m}</span></p>
      <p class="meta">Copo: ${d.glass}</p>
      <h3>Ingredientes</h3><ul>${d.ing.map(x=>`<li>${x}</li>`).join('')}</ul>
      <h3>Preparo</h3><ol>${d.prep.map(x=>`<li>${x}</li>`).join('')}</ol>
      <h3>Minhas anotações</h3>
      <textarea id="nota" rows="3" placeholder="Dicas, ajustes, o que aprendeu…"></textarea>
      <p class="meta">As anotações ficam salvas no seu aparelho.</p>
      <p><a class="btn gold" href="pdf.html#page=${d.pg}">📄 Ver no PDF — página ${d.pg}</a>
         <button class="btn" id="btnFav">${favs.includes(d.id)?'★ Remover dos favoritos':'☆ Favoritar'}</button></p>`;
    $('nota').value = notasD[d.id] || '';
    $('nota').addEventListener('input', () => { notasD[d.id] = $('nota').value; try{ sessionStorage.setItem('notas', JSON.stringify(notasD)); }catch(e){} });
    $('btnFav').addEventListener('click', () => {
      favs = favs.includes(d.id) ? favs.filter(x=>x!==d.id) : [...favs, d.id];
      save(); $('btnFav').textContent = favs.includes(d.id) ? '★ Remover dos favoritos' : '☆ Favoritar';
    });
  }
}

/* ---------- checklist ---------- */
const T = x => typeof x === 'string' ? {t:x, d:false} : x;
const secOf = i => Object.keys(check)[i];
const bol = i => $('i'+i).value.trim();
function drawC(){
  if (!$('secs')) return;
  let tot = 0, done = 0;
  Object.keys(check).forEach(s => { check[s] = check[s].map(T); });
  $('secs').innerHTML = Object.keys(check).map((s,i) => {
    const L = check[s]; tot += L.length; done += L.filter(x=>x.d).length;
    return `<section class="bloco">
      <div class="sec"><h3>${s}</h3>
        <span><button class="btn sm" onclick="renSec(${i})">Renomear</button>
              <button class="btn sm" onclick="delSec(${i})">Apagar</button></span></div>
      ${L.map((x,j)=>`<div class="item ${x.d?'done':''}">
          <input type="checkbox" ${x.d?'checked':''} onchange="tg(${i},${j})">
          <span>${x.t}</span>
          <button class="btn sm" onclick="edIt(${i},${j})">Editar</button>
          <button class="btn sm" onclick="delIt(${i},${j})">X</button></div>`).join('')}
      <div class="row"><input id="i${i}" placeholder="Novo item…" style="flex:1">
        <button class="btn gold" onclick="addIt(${i})">Adicionar</button></div>
    </section>`;
  }).join('');
  $('prog').textContent = `${done} de ${tot} concluídos`;
  $('barra').style.width = (tot ? done/tot*100 : 0) + '%';
}
function tg(i,j){ const k=secOf(i); check[k][j].d = !check[k][j].d; save(); drawC(); }
function addIt(i){ const v=bol(i); if(!v) return; check[secOf(i)].push({t:v,d:false}); save(); drawC(); }
function edIt(i,j){ const k=secOf(i), v=prompt('Editar item:', check[k][j].t); if(v&&v.trim()){ check[k][j].t=v.trim(); save(); drawC(); } }
function delIt(i,j){ check[secOf(i)].splice(j,1); save(); drawC(); }
function addSec(){ const v=$('nova').value.trim(); if(!v||check[v]) return; check[v]=[]; $('nova').value=''; save(); drawC(); }
function renSec(i){ const k=secOf(i), v=prompt('Novo nome da seção:',k); if(!v||!v.trim()||v===k) return;
  const n={}; Object.keys(check).forEach(x=>{ n[x===k?v.trim():x]=check[x]; }); check=n; save(); drawC(); }
function delSec(i){ if(confirm('Apagar a seção "'+secOf(i)+'" e seus itens?')){ delete check[secOf(i)]; save(); drawC(); } }
function reset(){ Object.values(check).forEach(L=>L.forEach(x=>x.d=false)); save(); drawC(); }
if ($('secs')) drawC();

/* ---------- PDF ---------- */
function abrirPdf(alvo, titulo, botao){
  const url = window.SITE_PDF || 'assets/carta-de-drinks.pdf';
  const marca = (location.hash || '').replace('#','');
  try {
    const b64 = url.indexOf('base64,') > -1 ? url.split('base64,')[1] : null;
    if (b64) { const bin = atob(b64); const u8 = new Uint8Array(bin.length);
      for (let i=0;i<bin.length;i++) u8[i] = bin.charCodeAt(i);
      const u = URL.createObjectURL(new Blob([u8],{type:'application/pdf'}));
      $(alvo).src = u + (marca ? '#'+marca : ''); $(botao).href = u + (marca ? '#'+marca : '');
      $(titulo).textContent = 'Carta original — pronta para ver e baixar.';
      return;
    }
  } catch(e){}
  $(alvo).src = url + (marca ? '#'+marca : '');
  $(botao).href = url;
  $(titulo).textContent = 'Carta original — pronta para ver e baixar.';
}
