const fs=require('fs'); let s=fs.readFileSync('D:/economy/global-exporter/js/ui.js','utf8');
const marker='function onMapMouseUp(){';
const idx=s.indexOf(marker); console.log('idx',idx);
const insert = `
/* ---------------- Tooltip ---------------- */
function ensureTooltip(){
  let el = document.getElementById('map-tooltip');
  if(!el){
    el = document.createElement('div');
    el.id = 'map-tooltip';
    el.className = 'map-tooltip hidden';
    document.body.appendChild(el);
  }
  return el;
}

function showCountryTooltip(countryId, e){
  const st = window.__gameState;
  const tt = ensureTooltip();
  const countries = st?.countries || window.__startCountriesList || [];
  const c = getCountry(countries, countryId);
  if(!c){ tt.classList.add('hidden'); return; }
  const p = getProduct(window.__uiSelectedProduct || 'consumer');
  const supply = st?.marketSupply?.[c.id]?.[p.id] || c.demand[p.id];
  const price = calcMarketPrice(c, p.id, supply);
  const demand = calcDemandUnits(c, p.id, price, st);
  const hasFactory = !!st?.factories?.some(f=>f.countryId===c.id);
  const inv = (st?.inventory?.[c.id]?.[p.id]||0);
  const share = st ? countryMarketShare(st, c.id) : 0;
  const macroName = MACRO_REGIONS[c.macroRegion]?.name || c.macroRegion;
  const ev = (st?.activeEvents||[]).filter(ev=>ev.countryId===c.id || (ev.scope==='macroRegion' && ev.macroRegion===c.macroRegion) || ev.scope==='global');
  tt.innerHTML = '<div class="tt-title">'+escapeHtml(c.name)+'</div>'
    + '<div class="tt-row"><span>'+escapeHtml(macroName)+'</span><span>'+(c.landlocked?'без выхода к морю':'есть выход к морю')+'</span></div>'
    + '<div class="tt-row"><span>'+p.icon+' '+escapeHtml(p.name)+'</span><span>цена $'+price.toFixed(0)+'</span></div>'
    + '<div class="tt-row"><span>Спрос / склад</span><span>'+demand+' / '+inv+' ед.</span></div>'
    + '<div class="tt-row"><span>Налог / пошлина</span><span>'+(c.taxRate*100).toFixed(0)+'% / '+(c.tariffRate*100).toFixed(0)+'%</span></div>'
    + '<div class="tt-row"><span>Ваша доля</span><span>'+(share*100).toFixed(1)+'%</span></div>'
    + (hasFactory?'<div class="tt-badge good">🏭 Ваша фабрика</div>':'')
    + (ev.length?'<div class="tt-badge bad">⚡ Активное событие</div>':'');
  tt.classList.remove('hidden');
  moveCountryTooltip(e);
}
function moveCountryTooltip(e){
  const tt = document.getElementById('map-tooltip');
  if(!tt || tt.classList.contains('hidden')) return;
  const pad = 14;
  let x = e.clientX + pad, y = e.clientY + pad;
  const rect = tt.getBoundingClientRect();
  const w = rect.width || 260;
  const h = rect.height || 120;
  if(x + w > window.innerWidth - 8) x = e.clientX - w - pad;
  if(y + h > window.innerHeight - 8) y = e.clientY - h - pad;
  tt.style.left = x + 'px';
  tt.style.top = y + 'px';
}
function hideCountryTooltip(){ const tt=document.getElementById('map-tooltip'); if(tt) tt.classList.add('hidden'); }

`;
if(idx<0) process.exit(1);
if(!s.includes('function showCountryTooltip')) fs.writeFileSync('D:/economy/global-exporter/js/ui.js', s.slice(0,idx)+insert+s.slice(idx), 'utf8');
console.log('done',s.includes('function showCountryTooltip'));
