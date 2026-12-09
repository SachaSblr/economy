const fs = require('fs');
const p = 'D:/economy/global-exporter/js/ui.js';
let s = fs.readFileSync(p, 'utf8');

const importEnd = "import { labelFor, fmt, fmtMoney, industryFactoryCost, calcFactoryUpgradeCostFor } from './state.js';\n";
const initBlock = importEnd + "const SVG_NS = 'http://www.w3.org/2000/svg';\n\nexport function initUI(handlers){\n  bindTabs();\n  bindGlobalActions(handlers);\n}\n\nfunction bindTabs(){\n  document.querySelectorAll('.tab').forEach(btn=>{\n    btn.addEventListener('click', ()=>{\n      document.querySelectorAll('.tab').forEach(b=>b.classList.remove('active'));\n      document.querySelectorAll('.tab-content').forEach(c=>c.classList.remove('active'));\n      btn.classList.add('active');\n      const target = document.getElementById('tab-'+btn.dataset.tab);\n      if(target) target.classList.add('active');\n    });\n  });\n}\n";
if(!s.includes(importEnd)) { console.log('import end not found'); process.exit(1); }
s = s.replace(importEnd, initBlock);

const mapMarker = "export function setMapHint(text){ setText('map-hint', text); }";
const mapBlock = String.raw`export function bindMap(handlers){
  const svg = document.getElementById('world-svg');
  if(!svg) return;
  if(!svg.dataset.countryBound){
    svg.querySelectorAll('.country[data-country]').forEach(group=>{
      const id = group.dataset.country;
      if(!id) return;
      group.addEventListener('click', ()=>{
        if(svg.dataset.suppressClick === '1') return;
        if(handlers.onSelectCountry) handlers.onSelectCountry(id);
      });
      group.addEventListener('mouseenter', (e)=>{
        showCountryTooltip(id, e);
        if(handlers.onHoverCountry) handlers.onHoverCountry(id);
      });
      group.addEventListener('mousemove', moveCountryTooltip);
      group.addEventListener('mouseleave', hideCountryTooltip);
    });
    svg.dataset.countryBound = '1';
  }
  bindMapControls(svg);
  bindPanZoom(svg);
}

function bindMapControls(svg){
  if(svg.dataset.zoomBound) return;
  svg.dataset.zoomBound = '1';
  const zoomIn = document.getElementById('btn-zoom-in');
  const zoomOut = document.getElementById('btn-zoom-out');
  const reset = document.getElementById('btn-zoom-reset');
  if(zoomIn) zoomIn.addEventListener('click', ()=> zoomMap(svg, 1/1.25));
  if(zoomOut) zoomOut.addEventListener('click', ()=> zoomMap(svg, 1.25));
  if(reset) reset.addEventListener('click', ()=> resetMapView(svg));
}

function baseViewBox(svg){
  if(!svg.__baseVB){
    const vb = svg.viewBox && svg.viewBox.baseVal;
    svg.__baseVB = { x: 0, y: 0, w: (vb && vb.width) || 2000, h: (vb && vb.height) || 857 };
  }
  return svg.__baseVB;
}
function currentViewBox(svg){
  if(!svg.__vb) svg.__vb = { ...baseViewBox(svg) };
  return svg.__vb;
}
function applyViewBox(svg){
  const v = currentViewBox(svg);
  svg.setAttribute('viewBox', v.x + ' ' + v.y + ' ' + v.w + ' ' + v.h);
}
function zoomMap(svg, factor, cx, cy){
  const base = baseViewBox(svg);
  const v = currentViewBox(svg);
  const w0 = v.w, h0 = v.h;
  const w = Math.max(base.w * 0.12, Math.min(base.w, w0 * factor));
  const h = w * (base.h / base.w);
  const px = (cx === undefined) ? v.x + w0/2 : cx;
  const py = (cy === undefined) ? v.y + h0/2 : cy;
  const rx = (px - v.x) / w0;
  const ry = (py - v.y) / h0;
  v.x = px - rx * w;
  v.y = py - ry * h;
  v.w = w;
  v.h = h;
  clampView(svg);
  applyViewBox(svg);
}
function clampView(svg){
  const base = baseViewBox(svg);
  const v = currentViewBox(svg);
  v.x = Math.max(base.x, Math.min(base.x + base.w - v.w, v.x));
  v.y = Math.max(base.y, Math.min(base.y + base.h - v.h, v.y));
}
function resetMapView(svg){
  svg.__vb = { ...baseViewBox(svg) };
  applyViewBox(svg);
}
function clientToSvg(svg, clientX, clientY){
  const v = currentViewBox(svg);
  const r = svg.getBoundingClientRect();
  return {
    x: v.x + ((clientX - r.left) / Math.max(1, r.width)) * v.w,
    y: v.y + ((clientY - r.top) / Math.max(1, r.height)) * v.h
  };
}
function bindPanZoom(svg){
  if(svg.dataset.panBound) return;
  svg.dataset.panBound = '1';
  let dragging = false, moved = false, lastX = 0, lastY = 0;
  svg.addEventListener('wheel', (e)=>{
    if(e.target.closest('.map-controls')) return;
    e.preventDefault();
    const p = clientToSvg(svg, e.clientX, e.clientY);
    zoomMap(svg, e.deltaY < 0 ? 1/1.2 : 1.2, p.x, p.y);
  }, { passive: false });
  svg.addEventListener('pointerdown', (e)=>{
    if(e.button !== 0) return;
    dragging = true; moved = false; lastX = e.clientX; lastY = e.clientY;
    svg.setPointerCapture(e.pointerId);
    svg.classList.add('dragging');
  });
  svg.addEventListener('pointermove', (e)=>{
    if(!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    if(Math.abs(dx) + Math.abs(dy) > 2) moved = true;
    const v = currentViewBox(svg);
    const r = svg.getBoundingClientRect();
    v.x -= dx * (v.w / Math.max(1, r.width));
    v.y -= dy * (v.h / Math.max(1, r.height));
    lastX = e.clientX; lastY = e.clientY;
    clampView(svg);
    applyViewBox(svg);
  });
  const endDrag = (e)=>{
    if(!dragging) return;
    dragging = false;
    svg.classList.remove('dragging');
    if(moved){ svg.dataset.suppressClick = '1'; setTimeout(()=>{ svg.dataset.suppressClick = '0'; }, 0); }
    try{ svg.releasePointerCapture(e.pointerId); }catch(_){}
  };
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);
  svg.addEventListener('pointerleave', ()=>{ if(dragging){ dragging = false; svg.classList.remove('dragging'); } });
}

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
  const countries = (st && st.countries) || window.__startCountriesList || [];
  const c = getCountry(countries, countryId);
  if(!c){ hideCountryTooltip(); return; }
  const p = getProduct(window.__uiSelectedProduct || 'consumer');
  const supply = (st && st.marketSupply && st.marketSupply[c.id] && st.marketSupply[c.id][p.id]) || c.demand[p.id];
  const price = calcMarketPrice(c, p.id, supply);
  const demand = calcDemandUnits(c, p.id, price, st);
  const hasFactory = !!(st && st.factories && st.factories.some(f=>f.countryId===c.id));
  const inv = (st && st.inventory && st.inventory[c.id] && st.inventory[c.id][p.id]) || 0;
  const share = st ? countryMarketShare(st, c.id) : 0;
  const macroName = MACRO_REGIONS[c.macroRegion] ? MACRO_REGIONS[c.macroRegion].name : c.macroRegion;
  const evs = ((st && st.activeEvents) || []).filter(ev=> ev.countryId===c.id || (ev.scope==='macroRegion' && ev.macroRegion===c.macroRegion) || ev.scope==='global');
  tt.innerHTML = '<div class="tt-title">'+escapeHtml(c.name)+'</div>'
    + '<div class="tt-row"><span>'+escapeHtml(macroName)+'</span><span>'+(c.landlocked?'без выхода к морю':'есть выход к морю')+'</span></div>'
    + '<div class="tt-row"><span>'+p.icon+' '+escapeHtml(p.name)+'</span><span>цена $'+price.toFixed(0)+'</span></div>'
    + '<div class="tt-row"><span>Спрос / склад</span><span>'+demand+' / '+inv+' ед.</span></div>'
    + '<div class="tt-row"><span>Налог / пошлина</span><span>'+(c.taxRate*100).toFixed(0)+'% / '+(c.tariffRate*100).toFixed(0)+'%</span></div>'
    + '<div class="tt-row"><span>Ваша доля</span><span>'+(share*100).toFixed(1)+'%</span></div>'
    + (hasFactory?'<div class="tt-badge good">Фабрика</div>':'')
    + (evs.length?'<div class="tt-badge bad">Активное событие</div>':'');
  tt.classList.remove('hidden');
  moveCountryTooltip(e);
}
function moveCountryTooltip(e){
  const tt = document.getElementById('map-tooltip');
  if(!tt || tt.classList.contains('hidden') || !e) return;
  const pad = 14;
  let x = e.clientX + pad, y = e.clientY + pad;
  const rect = tt.getBoundingClientRect();
  const w = rect.width || 260, h = rect.height || 120;
  if(x + w > window.innerWidth - 8) x = e.clientX - w - pad;
  if(y + h > window.innerHeight - 8) y = e.clientY - h - pad;
  tt.style.left = Math.max(8,x) + 'px';
  tt.style.top = Math.max(8,y) + 'px';
}
function hideCountryTooltip(){ const tt=document.getElementById('map-tooltip'); if(tt) tt.classList.add('hidden'); }

export function setMapHint(text){ setText('map-hint', text); }`;
if(!s.includes(mapMarker)) { console.log('map marker not found'); process.exit(1); }
s = s.replace(mapMarker, mapBlock);

fs.writeFileSync(p, s, 'utf8');
console.log('patched ui.js', s.length);
