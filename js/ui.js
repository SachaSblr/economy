import { PRODUCTS, TRANSPORT, FACTORY, INDUSTRIES, CREDIT, MACRO_REGIONS, MACRO_REGION_LIST } from './config.js';
import { getCountry, getProduct, calcCOGS, calcMarketPrice, calcDemandUnits, calcProductionCapacity, allowedTransports, estimateUnitProfit, countryMarketShare, globalMarketShare, netWorth } from './economy.js';
import { labelFor, fmt, fmtMoney, industryFactoryCost, calcFactoryUpgradeCostFor } from './state.js';
const SVG_NS = 'http://www.w3.org/2000/svg';

let startPopoverEl = null;
let startPopoverCountryId = null;
let startPopoverRaf = 0;
let startModalIndustryId = null;

export function getSelectedIndustryId(){ return startModalIndustryId; }

export function initUI(handlers){
  handlersRef = handlers;
  bindTabs();
  bindGlobalActions(handlers);
}

// Переназначение обработчиков (используется для переключения режимов сингл/лига).
// Все обработчики вызываются через handlersRef.*, поэтому мутация объекта достаточно.
let handlersRef = {};
export function rebindHandlers(newHandlers){
  Object.assign(handlersRef, newHandlers);
}

function bindTabs(){
  document.querySelectorAll('.tab').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      document.querySelectorAll('.tab').forEach(b=>b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c=>c.classList.remove('active'));
      btn.classList.add('active');
      const target = document.getElementById('tab-'+btn.dataset.tab);
      if(target) target.classList.add('active');
    });
  });
}
/* ---------------- Overlay / drawing ---------------- */
function isTouchDevice(){
  try{ if(window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return true; }catch(_){}
  return 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
}
function ensureWrapClones(svg){
  if(svg.__wrapCloned) return;
  const main = svg.querySelector('#map-world-main');
  if(!main){ svg.__wrapCloned = true; return; }
  const base = baseViewBox(svg);
  let left = svg.querySelector('#map-wrap-left'), right = svg.querySelector('#map-wrap-right');
  if(!left){
    left = document.createElementNS(SVG_NS,'use');
    left.id = 'map-wrap-left';
    left.setAttribute('href', '#map-world-main');
    left.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href','#map-world-main');
    left.setAttribute('x', String(-base.w));
  }
  if(!right){
    right = document.createElementNS(SVG_NS,'use');
    right.id = 'map-wrap-right';
    right.setAttribute('href', '#map-world-main');
    right.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href','#map-world-main');
    right.setAttribute('x', String(base.w));
  }
  // Insert clones before overlay groups so routes/labels stay on top.
  const anchor = svg.querySelector('#map-routes') || main.nextSibling;
  if(left.parentNode !== svg) svg.insertBefore(left, anchor);
  if(right.parentNode !== svg) svg.insertBefore(right, anchor);
  svg.__wrapCloned = true;
}
function ensureOverlayGroups(svg){
  ensureWrapClones(svg);
  let routes = svg.querySelector('#map-routes');
  let overlays = svg.querySelector('#map-overlays');
  if(!routes){ routes = document.createElementNS(SVG_NS,'g'); routes.id='map-routes'; svg.appendChild(routes); }
  if(!overlays){ overlays = document.createElementNS(SVG_NS,'g'); overlays.id='map-overlays'; svg.appendChild(overlays); }
  svg.appendChild(routes); svg.appendChild(overlays);
}

function ensureCountryCoords(state){
  const svg = document.getElementById('world-svg');
  if(!svg) return;
  for(const c of state.countries){
    if(c.x && c.y) continue;
    const g = svg.querySelector('.country[data-country="' + c.id + '"]');
    if(!g) { c.x = 0; c.y = 0; continue; }
    try{
      // Use largest contour bbox so overseas islands don't pull the center off.
      const paths = Array.from(g.querySelectorAll('path'));
      let best = null, bestArea = -1;
      for(const p of paths){
        const b = p.getBBox();
        const area = b.width * b.height;
        if(area > bestArea){ bestArea = area; best = b; }
      }
      const b = best || g.getBBox();
      c.x = +(b.x + b.width/2).toFixed(2);
      c.y = +(b.y + b.height/2).toFixed(2);
    }catch(_){ c.x=0; c.y=0; }
  }
}

export function bindMap(handlers){
  const svg = document.getElementById('world-svg');
  if(!svg) return;
  ensureWrapClones(svg);
  if(!svg.dataset.countryBound){
    svg.addEventListener('click', (e)=>{
      if(Date.now() < (svg.__suppressClickUntil || 0)) return;
      const group = e.target.closest('.country[data-country]');
      if(!group) return;
      const id = group.dataset.country;
      if(id && handlers.onSelectCountry) handlers.onSelectCountry(id);
    });
    // Fallback for browsers that don't compose events through <use> shadow trees:
    // clicking a wrap-around clone selects the corresponding country too.
    svg.addEventListener('click', (e)=>{
      if(Date.now() < (svg.__suppressClickUntil || 0)) return;
      const tgt = e.target;
      if(!tgt || tgt.tagName !== 'use' || !tgt.correspondingElement) return;
      const orig = tgt.correspondingElement;
      const group = orig.closest ? orig.closest('.country[data-country]') : null;
      if(!group) return;
      const id = group.dataset.country;
      if(id && handlers.onSelectCountry) handlers.onSelectCountry(id);
    });
    svg.querySelectorAll('.country[data-country]').forEach(group=>{
      const id = group.dataset.country;
      if(!id) return;
      group.addEventListener('mouseenter', (e)=>{
        // On touch devices the unified .map-select-popover card is shown instead of the hover tooltip.
        if(e && e.pointerType === 'touch') return;
        if(isTouchDevice()) return;
        showCountryTooltip(id, e);
        if(handlers.onHoverCountry) handlers.onHoverCountry(id);
      });
      group.addEventListener('mousemove', moveCountryTooltip);
      group.addEventListener('mouseleave', ()=>{
        hideCountryTooltip();
        if(handlers.onHoverEnd) handlers.onHoverEnd(id);
      });
    });
    svg.dataset.countryBound = '1';
  }
  bindMapControls(svg);
  bindPanZoom(svg);
  if(!svg.dataset.resizeBound){
    svg.dataset.resizeBound = '1';
    // Re-fit viewBox proportions when the map container resizes (rotation, layout change).
    window.addEventListener('resize', ()=>{ applyViewBox(svg); });
    if(typeof ResizeObserver !== 'undefined'){
      const wrap = document.getElementById('map-wrap');
      if(wrap) new ResizeObserver(()=>{ applyViewBox(svg); }).observe(wrap);
    }
  }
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
  if(!svg.__vb) svg.__vb = { x: baseViewBox(svg).x, y: baseViewBox(svg).y, w: baseViewBox(svg).w, h: baseViewBox(svg).h };
  return svg.__vb;
}
function applyViewBox(svg){
  const v = currentViewBox(svg);
  // Keep viewBox proportions matched to the .map-wrap container so the map
  // always fills 100% of the window without empty bars (with preserveAspectRatio="slice" as fallback).
  const base = baseViewBox(svg);
  const cw = svg.clientWidth || (svg.parentNode && svg.parentNode.clientWidth) || 0;
  const ch = svg.clientHeight || (svg.parentNode && svg.parentNode.clientHeight) || 0;
  if(cw > 0 && ch > 0){
    const targetH = v.w * (ch / cw);
    if(targetH <= base.h) v.h = targetH;
    else { v.h = base.h; v.w = base.h * (cw / ch); }
    clampView(svg);
    v.y = Math.max(base.y, Math.min(base.y + base.h - v.h, v.y));
  }
  svg.setAttribute('viewBox', v.x + ' ' + v.y + ' ' + v.w + ' ' + v.h);
  scheduleStartPopoverPosition();
}
function zoomMap(svg, factor, cx, cy){
  const base = baseViewBox(svg);
  const v = currentViewBox(svg);
  const w0 = v.w, h0 = v.h;
  const w = Math.max(base.w / 8, Math.min(base.w, w0 * factor));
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
  // Seamless horizontal wrap-around: no hard X clamp, instead teleport the view
  // by whole world widths so panning from America to Asia through the Pacific is endless.
  if(base.w > 0){
    v.x = ((v.x % base.w) + base.w) % base.w;
  } else {
    v.x = base.x;
  }
  // Vertical (North/South) stays clamped.
  v.y = Math.max(base.y, Math.min(base.y + base.h - v.h, v.y));
}
function resetMapView(svg){
  const base = baseViewBox(svg);
  svg.__vb = { x: base.x, y: base.y, w: base.w, h: base.h };
  applyViewBox(svg);
  scheduleStartPopoverPosition();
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
  const pointers = new Map();
  let dragging = false, moved = false, lastX = 0, lastY = 0;
  let pinch = null;
  const TAP_SLOP = 8;

  function suppressClicks(ms = 350){
    svg.__suppressClickUntil = Date.now() + ms;
  }
  function pinchInfo(){
    const pts = Array.from(pointers.values());
    if(pts.length < 2) return null;
    const a = pts[0], b = pts[1];
    return {
      dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      cx: (a.x + b.x) / 2,
      cy: (a.y + b.y) / 2
    };
  }
  function endDrag(){
    if(!dragging) return;
    dragging = false;
    svg.classList.remove('dragging');
    if(moved) suppressClicks();
  }

  svg.addEventListener('wheel', (e)=>{
    if(e.target.closest('.map-controls')) return;
    e.preventDefault();
    const pt = clientToSvg(svg, e.clientX, e.clientY);
    zoomMap(svg, e.deltaY < 0 ? 1/1.2 : 1.2, pt.x, pt.y);
  }, { passive: false });

  svg.addEventListener('pointerdown', (e)=>{
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if(pointers.size === 1){
      dragging = true; moved = false; lastX = e.clientX; lastY = e.clientY;
    } else if(pointers.size === 2){
      dragging = false; moved = true;
      pinch = pinchInfo();
      svg.classList.add('dragging');
      suppressClicks();
    }
  });

  window.addEventListener('pointermove', (e)=>{
    if(!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if(pointers.size >= 2){
      const info = pinchInfo();
      if(!info) return;
      if(!pinch){ pinch = info; return; }
      const factor = pinch.dist / info.dist;
      const pt = clientToSvg(svg, info.cx, info.cy);
      zoomMap(svg, factor, pt.x, pt.y);
      pinch = info;
      moved = true;
      suppressClicks();
      if(e.cancelable) e.preventDefault();
      return;
    }
    if(!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    if(!moved && Math.hypot(dx, dy) > TAP_SLOP){
      moved = true;
      svg.classList.add('dragging');
    }
    if(!moved) return;
    const v = currentViewBox(svg);
    const r = svg.getBoundingClientRect();
    v.x -= dx * (v.w / Math.max(1, r.width));
    v.y -= dy * (v.h / Math.max(1, r.height));
    lastX = e.clientX; lastY = e.clientY;
    clampView(svg);
    applyViewBox(svg);
    if(e.cancelable) e.preventDefault();
  });

  const finishPointer = (e)=>{
    if(!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if(pointers.size < 2) pinch = null;
    if(pointers.size === 1){
      const p = Array.from(pointers.values())[0];
      dragging = true; lastX = p.x; lastY = p.y;
      return;
    }
    if(pointers.size === 0){
      endDrag();
      svg.classList.remove('dragging');
    }
  };
  window.addEventListener('pointerup', finishPointer);
  window.addEventListener('pointercancel', finishPointer);
}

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
  // Touch devices use the unified .map-select-popover card instead of the hover tooltip.
  if(isTouchDevice() || (e && e.pointerType === 'touch')) return;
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

function ensureStartPopover(){
  if(!startPopoverEl || !startPopoverEl.isConnected){
    const wrap = document.getElementById('map-wrap');
    if(!wrap) return null;
    startPopoverEl = document.createElement('div');
    startPopoverEl.className = 'map-select-popover hidden';
    startPopoverEl.innerHTML = '<div class="msp-title"></div>'
      + '<div class="msp-stats"></div>'
      + '<button type="button" class="btn btn-primary msp-choose"></button>';
    // Inside .map-wrap with position:absolute so the card scrolls together with the map.
    wrap.appendChild(startPopoverEl);
    window.addEventListener('resize', scheduleStartPopoverPosition);
  }
  return startPopoverEl;
}
export function hideStartPopover(){
  startPopoverCountryId = null;
  if(startPopoverEl) startPopoverEl.classList.add('hidden');
}
export function showStartPopover(countryId, handlers){
  const el = ensureStartPopover();
  if(!el) return;
  const countries = window.__startCountriesList || [];
  const c = countries.find(x=>x.id===countryId);
  if(!c){ hideStartPopover(); return; }
  startPopoverCountryId = countryId;
  const st = window.__gameState;
  const p = getProduct(window.__uiSelectedProduct || 'consumer');
  const supply = (st && st.marketSupply && st.marketSupply[c.id] && st.marketSupply[c.id][p.id]) || c.demand[p.id];
  const price = calcMarketPrice(c, p.id, supply);
  const demand = calcDemandUnits(c, p.id, price, st);
  const macroName = MACRO_REGIONS[c.macroRegion] ? MACRO_REGIONS[c.macroRegion].name : c.macroRegion;
  el.querySelector('.msp-title').textContent = c.name;
  // Unified card: short statistics + choose button (previously split between #map-tooltip and popover).
  el.querySelector('.msp-stats').innerHTML =
      '<div class="msp-stat"><span>Макрорегион</span><b>'+escapeHtml(macroName)+'</b></div>'
    + '<div class="msp-stat"><span>Выход к морю</span><b>'+(c.landlocked?'нет':'есть')+'</b></div>'
    + '<div class="msp-stat"><span>Налог/пошлина</span><b>'+(c.taxRate*100).toFixed(0)+'%/'+(c.tariffRate*100).toFixed(0)+'%</b></div>'
    + '<div class="msp-stat"><span>Труд</span><b>$'+c.labor+'</b></div>'
    + '<div class="msp-stat"><span>Спрос/цена</span><b>'+demand+' / $'+price.toFixed(0)+'</b></div>';
  const btn = el.querySelector('.msp-choose');
  btn.textContent = isTouchDevice() ? 'Выбрать эту страну' : 'Выбрать эту страну (Enter)';
  btn.onclick = ()=> { if(handlers && handlers.onChooseCountry) handlers.onChooseCountry(countryId); };
  el.classList.remove('hidden');
  positionStartPopover();
}
function scheduleStartPopoverPosition(){
  if(!startPopoverEl || startPopoverEl.classList.contains('hidden')) return;
  if(startPopoverRaf) return;
  startPopoverRaf = requestAnimationFrame(()=>{ startPopoverRaf = 0; positionStartPopover(); });
}
function positionStartPopover(){
  if(!startPopoverEl || startPopoverEl.classList.contains('hidden') || !startPopoverCountryId) return;
  const svg = document.getElementById('world-svg');
  const wrap = document.getElementById('map-wrap');
  if(!svg || !wrap) return;
  // On mobile the card is pinned to the bottom of the map container via CSS
  // (left/right/bottom), so no JS positioning is needed there.
  if(window.innerWidth <= 768){
    startPopoverEl.style.left = '';
    startPopoverEl.style.top = '';
    startPopoverEl.style.right = '';
    startPopoverEl.style.bottom = '';
    return;
  }
  const group = svg.querySelector('#map-world-main .country[data-country="' + startPopoverCountryId + '"]')
             || svg.querySelector('.country[data-country="' + startPopoverCountryId + '"]');
  if(!group){ hideStartPopover(); return; }
  let target = group, bestArea = -1;
  group.querySelectorAll('path').forEach(p=>{
    let b;
    try{ b = p.getBBox(); }catch(_){ return; }
    const area = b.width * b.height;
    if(area > bestArea){ bestArea = area; target = p; }
  });
  const wr = wrap.getBoundingClientRect();
  let r = target.getBoundingClientRect();
  if(!r || (r.width === 0 && r.height === 0)) r = group.getBoundingClientRect();
  if(!r || (r.width === 0 && r.height === 0)) r = wr;
  const w = startPopoverEl.offsetWidth || 240;
  const h = startPopoverEl.offsetHeight || 130;
  const pad = 8;
  // Coordinates relative to .map-wrap (popover is absolutely positioned inside it).
  let left = (r.left + r.width/2) - wr.left - w/2;
  let top = (r.bottom - wr.top) + 10;
  if(top + h > wr.height - pad) top = (r.top - wr.top) - h - 10;
  left = Math.max(pad, Math.min(wr.width - w - pad, left));
  top = Math.max(pad, Math.min(wr.height - h - pad, top));
  startPopoverEl.style.left = left + 'px';
  startPopoverEl.style.top = top + 'px';
  startPopoverEl.style.right = 'auto';
  startPopoverEl.style.bottom = 'auto';
  startPopoverEl.style.zIndex = '45';
}


export function setMapHint(text){ setText('map-hint', text); }

export function lockGameControls(locked){
  ['btn-next-turn','btn-credit','btn-ship','ship-from','ship-to','ship-product','ship-mode','ship-qty','ship-from-filter','ship-to-filter'].forEach(id=>{
    const el = document.getElementById(id); if(el) el.disabled = locked;
  });
  document.body.classList.toggle('game-locked', locked);
}

export function renderStartMap(previewId){
  const svg = document.getElementById('world-svg');
  if(!svg) return;
  ensureOverlayGroups(svg);
  svg.classList.add('start-mode');
  svg.querySelectorAll('.country[data-country]').forEach(group=>{
    group.classList.remove('home','margin-good','margin-mid','margin-bad','selected');
    group.classList.add('start-selectable');
    if(group.dataset.country === previewId) group.classList.add('selected');
  });
  const g = svg.querySelector('#map-overlays'); g.innerHTML='';
  const routes = svg.querySelector('#map-routes'); if(routes) routes.innerHTML='';
}

export function clearStartModeMap(){
  const svg = document.getElementById('world-svg');
  if(!svg) return;
  svg.classList.remove('start-mode');
  svg.querySelectorAll('.country[data-country]').forEach(group=>{
    group.classList.remove('selected','start-selectable','home','margin-good','margin-mid','margin-bad');
  });
  hideCountryTooltip();
  hideStartPopover();
}

export function resetSetupInspector(){
  setText('ins-country-name', '-');
  const box = document.getElementById('inspector');
  if(!box) return;
  box.innerHTML = '<div class="start-instruction">Шаг 1: выберите стартовую страну на карте для строительства первой фабрики.</div><div class="muted">Наведите курсор на страну, чтобы увидеть экономику. Колесо мыши — зум, перетаскивание — перемещение карты. Кликните по стране, затем выберите её в карточке под страной или нажмите Enter.</div>';
}
export function renderSetupInspector(countryId, handlers){
  const countries = (window.__startCountriesList || []);
  const c = countries.find(x=>x.id===countryId);
  const box = document.getElementById('inspector');
  if(!c){ resetSetupInspector(); return; }
  setText('ins-country-name', c.name);
  if(!box) return;
  const macroName = MACRO_REGIONS[c.macroRegion]?.name || c.macroRegion;
  let html = '<div class=\"start-instruction\">Шаг 1: выбрана <b>'+escapeHtml(c.name)+'</b>. Проверьте условия и подтвердите выбор.</div>';
  html += '<div class=\"ins-grid\">';
  html += '<div class=\"ins-item\"><div class=\"label\">Макрорегион</div><div class=\"val\">'+escapeHtml(macroName)+'</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Доступ к морю</div><div class=\"val\">'+(c.landlocked?'нет (сухопутная)':'да')+'</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Налог / пошлина</div><div class=\"val\">'+(c.taxRate*100).toFixed(0)+'% / '+(c.tariffRate*100).toFixed(0)+'%</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Труд / энергия / сырьё</div><div class=\"val\">$'+c.labor+' / $'+c.energy+' / $'+c.rawMat+'</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Инфраструктура</div><div class=\"val\" style=\"font-size:12px\">'+infraLabel(c.infra)+'</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Инфляция / FX-риск</div><div class=\"val\">'+(c.inflation*100).toFixed(1)+'% / '+(c.fxRisk*100).toFixed(1)+'%</div></div>';
  html += '</div>';
  html += '<div class=\"section-title\">Спрос и базовые цены</div>';
  html += '<table class=\"mini\"><thead><tr><th>Товар</th><th>Спрос</th><th>Базовая цена</th></tr></thead><tbody>';
  for(const p of PRODUCTS){
    html += '<tr><td>'+p.icon+' '+p.name+'</td><td>'+c.demand[p.id]+'</td><td>$'+c.basePrice[p.id]+'</td></tr>';
  }
  html += '</tbody></table>';
  html += '<button type="button" class="btn btn-primary btn-choose-region" id="btn-choose-country">Выбрать эту страну (Enter)</button>';
  box.innerHTML = html;
  const btn = document.getElementById('btn-choose-country');
  if(btn) btn.onclick = ()=> { if(handlers && handlers.onChooseCountry) handlers.onChooseCountry(c.id); };
}

export function openIndustryModal(countryId, handlers){
  const countries = (window.__startCountriesList || window.__gameState?.countries || []);
  const c = countries.find(x=>x.id===countryId);
  if(!c) return;
  const box = document.getElementById('start-industry-choices');
  if(!box) return;
  box.innerHTML = '';
  startModalIndustryId = null;
  setText('start-modal-title', 'Шаг 2: выберите специализацию компании в стране '+c.name);
  setText('start-country-context', 'Страна: '+c.name+'. Выберите, что будет производить ваша первая фабрика.');
  const startBtn = document.getElementById('btn-start-game');
  startBtn.disabled = true;
  for(const ind of INDUSTRIES){
    const el = document.createElement('div');
    el.className = 'choice';
    el.innerHTML = '<div class=\"name\">'+ind.icon+' '+ind.name+'</div><div class=\"meta\">'+ind.description+'<br>Стартовый капитал: $'+fmt(ind.startCash)+'<br>Стоимость первой фабрики: $'+fmt(ind.factoryCost)+'</div>';
    el.addEventListener('click', ()=>{
      box.querySelectorAll('.choice').forEach(x=>x.classList.remove('selected'));
      el.classList.add('selected');
      startModalIndustryId = ind.id;
      startBtn.disabled = false;
    });
    box.appendChild(el);
  }
  startBtn.onclick = ()=>{ if(!startModalIndustryId) return; handlers.onStartGame(countryId, startModalIndustryId); };
  document.getElementById('btn-back-to-map').onclick = ()=> handlers.onBackToMap();
  document.getElementById('start-modal').classList.remove('hidden');
}

function infraLabel(infra){
  const a=[]; if(infra.port) a.push('порт'); if(infra.rail) a.push('ж/д'); if(infra.road) a.push('авто'); if(infra.airport) a.push('аэропорт');
  return a.length? a.join(', ') : 'базовая';
}

export function setupMap(state, handlers){
  const svg = document.getElementById('world-svg');
  if(!svg) return;
  bindMap(handlers);
  clearStartModeMap();
  setMapHint('Кликните по стране для деталей. Колесо — зум, перетаскивание — перемещение.');
  ensureOverlayGroups(svg);
  ensureCountryCoords(state);
  refreshMap(state);
}
// --- Режим лиги: подсветка стартовых стран команд (team1..team6) ---
export function renderLeagueMapHighlights(league){
  const svg = document.getElementById('world-svg');
  if(!svg || !league) return;
  ensureOverlayGroups(svg);
  svg.classList.add('start-mode','league-mode');
  const byCountry = {};
  league.players.forEach((p,i)=>{ byCountry[p.state.homeCountryId] = i+1; });
  svg.querySelectorAll('.country[data-country]').forEach(group=>{
    group.classList.remove('home','margin-good','margin-mid','margin-bad','selected','start-selectable');
    for(let i=1;i<=6;i++) group.classList.remove('team'+i);
    const t = byCountry[group.dataset.country];
    if(t) group.classList.add('team'+t);
  });
  const g = svg.querySelector('#map-overlays'); if(g) g.innerHTML='';
  const routes = svg.querySelector('#map-routes'); if(routes) routes.innerHTML='';
}

// --- Режим лиги: карта активной команды (маржа + метки фабрик всех команд) ---
export function refreshLeagueMap(state, league){
  const svg = document.getElementById('world-svg');
  if(!svg || !state || !league) return;
  ensureOverlayGroups(svg);
  ensureCountryCoords(state);
  svg.classList.remove('start-mode','league-mode');
  const selected = state.selectedCountryId;
  const industry = INDUSTRIES.find(i=>i.id===state.industryId);
  const focusProduct = industry?.productFocus?.[0] || 'consumer';
  const homeId = state.homeCountryId || state.homeRegionId;
  const teamIdx = {};
  league.players.forEach((p,i)=>{ teamIdx[p.id] = i+1; });
  svg.querySelectorAll('.country[data-country]').forEach(group=>{
    const id = group.dataset.country;
    group.classList.toggle('selected', id === selected);
    group.classList.toggle('home', !!state.factories.find(f=>f.countryId===id));
    for(let i=1;i<=6;i++) group.classList.remove('team'+i);
    for(const pl of league.players){
      if(pl.state.factories.some(f=>f.countryId===id)){
        group.classList.add('team'+teamIdx[pl.id]);
        break; // первая команда-владелец фабрики задаёт цвет рамки
      }
    }
    const c = getCountry(state.countries, id);
    if(!c) return;
    let margin = -1;
    if(homeId){
      const modes = allowedTransports(homeId, id, state.countries);
      let best = null;
      for(const mode of modes){
        const est = estimateUnitProfit(state, homeId, id, focusProduct, mode, 20);
        if(est && (!best || est.netMargin > best.netMargin)) best = est;
      }
      margin = best ? best.netMargin : -1;
    }
    group.classList.remove('margin-good','margin-mid','margin-bad');
    if(margin > 0.20) group.classList.add('margin-good');
    else if(margin >= 0.05) group.classList.add('margin-mid');
    else group.classList.add('margin-bad');
  });
  drawOverlays(svg, state);
  drawRoutes(svg, state);
}

/* ---------------- Main map render ---------------- */
export function refreshMap(state){
  const svg = document.getElementById('world-svg');
  if(!svg || !state) return;
  ensureOverlayGroups(svg);
  ensureCountryCoords(state);
  const selected = state.selectedCountryId;
  const industry = INDUSTRIES.find(i=>i.id===state.industryId);
  const focusProduct = industry?.productFocus?.[0] || 'consumer';
  const homeId = state.homeCountryId || state.homeRegionId;
  svg.querySelectorAll('.country[data-country]').forEach(group=>{
    const id = group.dataset.country;
    group.classList.toggle('selected', id === selected);
    group.classList.toggle('home', !!state.factories.find(f=>f.countryId===id));
    const c = getCountry(state.countries, id);
    if(!c) return;
    // Real profitability of the industry's focus product from the home base,
    // using the most profitable available transport (includes logistics, tariffs, risk).
    let margin = -1;
    if(homeId){
      const modes = allowedTransports(homeId, id, state.countries);
      let best = null;
      for(const mode of modes){
        const est = estimateUnitProfit(state, homeId, id, focusProduct, mode, 20);
        if(est && (!best || est.netMargin > best.netMargin)) best = est;
      }
      margin = best ? best.netMargin : -1;
    }
    group.classList.remove('margin-good','margin-mid','margin-bad');
    if(margin > 0.20) group.classList.add('margin-good');
    else if(margin >= 0.05) group.classList.add('margin-mid');
    else group.classList.add('margin-bad');
  });
  drawOverlays(svg, state);
  drawRoutes(svg, state);
}

function drawOverlays(svg, state){
  const g = svg.querySelector('#map-overlays');
  g.innerHTML = '';
  const important = new Set();
  if(state.selectedCountryId) important.add(state.selectedCountryId);
  for(const f of state.factories) important.add(f.countryId);
  for(const sh of state.shipments){ important.add(sh.from); important.add(sh.to); }
  for(const ev of (state.activeEvents||[])){ if(ev.countryId) important.add(ev.countryId); }
  for(const id of important){
    const c = getCountry(state.countries, id);
    if(!c || !c.x || !c.y) continue;
    const hasFactory = !!state.factories.find(f=>f.countryId===id);
    const isSelected = state.selectedCountryId === id;
    const evCount = (state.activeEvents||[]).filter(ev=>ev.countryId===id || (ev.scope==='macroRegion' && ev.macroRegion===c.macroRegion)).length;
    const label = (hasFactory ? '🏭 ' : '') + c.name + (evCount? ' ⚡':'');
    const fontSize = isSelected ? 13 : 11;
    const approxW = label.length * (fontSize*0.58);
    const bg = svgEl('rect', {x:(c.x-approxW/2-4).toFixed(1), y:(c.y-13).toFixed(1), width:(approxW+8).toFixed(1), height:18, rx:4, class:'country-label-bg'});
    g.appendChild(bg);
    const t = svgEl('text', {x:c.x, y:c.y, class:'country-label' + (isSelected?' selected':''), 'text-anchor':'middle', 'font-size':fontSize});
    t.textContent = label;
    g.appendChild(t);
  }
}

function drawRoutes(svg, state){
  const g = svg.querySelector('#map-routes');
  g.innerHTML = '';
  for(const sh of state.shipments){
    const from = getCountry(state.countries, sh.from);
    const to = getCountry(state.countries, sh.to);
    if(!from || !to) continue;
    const path = svgEl('path', { d: routePath(from,to), class: 'ship-route ' + sh.mode });
    path.appendChild(svgEl('title', {})).textContent = from.name + ' → ' + to.name + ': ' + sh.units + ' ед. (' + (TRANSPORT[sh.mode]?.name||sh.mode) + '), ETA ' + sh.etaTurns;
    g.appendChild(path);
    const mid = routeMid(from,to);
    const dot = svgEl('circle', {cx:mid.x, cy:mid.y, r:4, class:'ship-dot'});
    dot.appendChild(svgEl('title', {})).textContent = sh.units + ' ед. · ETA ' + sh.etaTurns;
    g.appendChild(dot);
  }
}

function curveOffset(a,b){
  const dx=b.x-a.x, dy=b.y-a.y;
  const len=Math.max(1, Math.hypot(dx,dy));
  const k = Math.min(80, Math.max(18, len*0.12));
  return {ox: -dy/len*k, oy: dx/len*k};
}
function routePath(a,b){
  const c = curveOffset(a,b);
  const mx=(a.x+b.x)/2 + c.ox;
  const my=(a.y+b.y)/2 + c.oy;
  return 'M ' + a.x + ' ' + a.y + ' Q ' + mx + ' ' + my + ' ' + b.x + ' ' + b.y;
}
function routeMid(a,b){
  const c = curveOffset(a,b);
  return {x:(a.x+b.x)/2 + c.ox*0.55, y:(a.y+b.y)/2 + c.oy*0.55};
}
function svgEl(name, attrs){
  const el = document.createElementNS(SVG_NS, name);
  for(const [k,v] of Object.entries(attrs||{})) el.setAttribute(k, v);
  return el;
}

export function renderAll(state, handlers){
  window.__gameState = state;
  ensureCountryCoords(state);
  renderTop(state);
  renderInspector(state, handlers);
  renderShipControls(state);
  renderLog(state);
  renderShipments(state);
  renderPnL(state);
  refreshMap(state);
}

function renderTop(state){
  setText('kpi-cash', fmtMoney(state.cash));
  const lastNet = state.lastFinishedReport?.net ?? 0;
  const netEl = document.getElementById('kpi-net');
  netEl.textContent = (lastNet>=0?'+':'') + fmtMoney(lastNet);
  netEl.className = 'kpi-value ' + (lastNet>=0?'good':'bad');
  setText('kpi-worth', fmtMoney(netWorth(state)));
  setText('kpi-share', (globalMarketShare(state)*100).toFixed(2)+'%');
  setText('kpi-turn', labelFor(state.year,state.quarter));
}
function renderInspector(state, handlers){
  const c = getCountry(state.countries, state.selectedCountryId);
  const box = document.getElementById('inspector');
  if(!c){ box.innerHTML = '<div class=\"muted\">Выберите страну на карте.</div>'; setText('ins-country-name','-'); return; }
  setText('ins-country-name', c.name);
  const factory = state.factories.find(f=>f.countryId===c.id);
  const share = countryMarketShare(state, c.id);
  const storedTotal = Object.values(state.inventory[c.id]||{}).reduce((a,b)=>a+b,0);
  const buildCost = industryFactoryCost(state);
  const upgCost = factory ? calcFactoryUpgradeCostFor(factory.level, state) : 0;
  const macroName = MACRO_REGIONS[c.macroRegion]?.name || c.macroRegion;
  const eventsHere = (state.activeEvents||[]).filter(e=> e.scope==='global' || (e.scope==='macroRegion' && e.macroRegion===c.macroRegion) || e.countryId===c.id);
  let html = '<div class=\"ins-grid\">';
  html += '<div class=\"ins-item\"><div class=\"label\">Макрорегион</div><div class=\"val\">'+escapeHtml(macroName)+'</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Доступ к морю</div><div class=\"val\">'+(c.landlocked?'нет':(c.infra.port?'да (порт)':'побережье без порта'))+'</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Налог / пошлина</div><div class=\"val\">'+(c.taxRate*100).toFixed(1)+'% / '+(c.tariffRate*100).toFixed(1)+'%</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Инфляция / FX</div><div class=\"val\">'+(c.inflation*100).toFixed(1)+'% / '+(c.fxRisk*100).toFixed(1)+'%</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Труд / энергия / сырьё</div><div class=\"val\">$'+c.labor+' / $'+c.energy+' / $'+c.rawMat+'</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Склад / ваша доля</div><div class=\"val\">'+storedTotal+' ед. / '+(share*100).toFixed(2)+'%</div></div>';
  html += '</div><div class=\"muted small\" style=\"margin-top:6px\">Инфраструктура: '+escapeHtml(infraLabel(c.infra))+'</div>';

  html += '<div class=\"section-title\">Соседи (сухопутные)</div>';
  if(c.neighbors && c.neighbors.length){
    html += '<div class=\"neighbor-list\">' + c.neighbors.map(nid=>{
      const n = getCountry(state.countries,nid);
      return n ? '<button class=\"link-btn neighbor-link\" data-country=\"'+nid+'\">'+escapeHtml(n.name)+'</button>' : '';
    }).join('') + '</div>';
  } else {
    html += '<div class=\"muted small\">Сухопутных соседей нет.</div>';
  }

  if(eventsHere.length){
    html += '<div class=\"section-title\">Активные события</div><div class=\"muted small\">' + eventsHere.map(e=>'• '+escapeHtml(e.title)+' (ещё '+e.turnsLeft+' ход.)').join('<br>') + '</div>';
  }

  html += '<div class=\"section-title\">Фабрика и производство</div>';
  if(factory){
    const cap = calcProductionCapacity(factory.level, factory.wear);
    const used = state._turnProduced?.[c.id] || 0;
    html += '<div class=\"ins-grid\">';
    html += '<div class=\"ins-item\"><div class=\"label\">Уровень</div><div class=\"val\">'+factory.level+'</div></div>';
    html += '<div class=\"ins-item\"><div class=\"label\">Мощность</div><div class=\"val\">'+(cap-used)+'/'+cap+' ед./ход</div></div>';
    html += '<div class=\"ins-item\"><div class=\"label\">Износ</div><div class=\"val\">'+(factory.wear*100).toFixed(0)+'%</div></div>';
    html += '<div class=\"ins-item\"><div class=\"label\">Апгрейд</div><div class=\"val\">$'+fmt(upgCost)+'</div></div>';
    html += '</div>';
  } else {
    html += '<div class=\"muted small\">Фабрики нет. Постройка: $'+fmt(buildCost)+'.</div>';
  }

  html += '<div class=\"ins-actions\"><div class=\"row\">';
  html += '<button class=\"btn\" id=\"btn-build-factory\" '+((!c || !!factory || state.cash < buildCost)?'disabled':'')+'>Построить фабрику ($'+fmt(buildCost)+')</button>';
  html += '<button class=\"btn\" id=\"btn-upgrade-factory\" '+((!factory || state.cash < upgCost)?'disabled':'')+'>Улучшить фабрику</button></div>';

  if(factory){
    html += '<div class=\"ins-inline\"><label>Товар <select id=\"prod-product\">' + PRODUCTS.map(p=>'<option value=\"'+p.id+'\" '+((p.id===(window.__uiSelectedProduct||'consumer'))?'selected':'')+'>'+p.icon+' '+p.name+'</option>').join('') + '</select></label>';
    html += '<label>Объём (ед.) <input type=\"number\" id=\"prod-qty\" min=\"1\" value=\"20\" />'+qtyShortcuts('prod-qty')+'</label><button class=\"btn btn-primary\" id=\"btn-produce\">Произвести</button></div><div class=\"muted small\" id=\"prod-info\">-</div>';
  }
  html += '</div>';

  html += '<div class=\"section-title\">Рынок страны</div><table class=\"mini\"><thead><tr><th>Товар</th><th>Цена рынка</th><th>Спрос</th><th>На складе</th><th>Себест.*</th></tr></thead><tbody>';
  for(const p of PRODUCTS){
    const supply = state.marketSupply?.[c.id]?.[p.id] || c.demand[p.id];
    const price = calcMarketPrice(c, p.id, supply);
    const demand = calcDemandUnits(c, p.id, price, state);
    const inv = state.inventory[c.id]?.[p.id] || 0;
    const cogs = factory ? calcCOGS(c,p,factory.level,factory.wear,state) : calcCOGS(c,p,1,0,state);
    html += '<tr><td>'+p.icon+' '+p.name+'</td><td>$'+price.toFixed(0)+'</td><td>'+demand+'</td><td>'+inv+'</td><td>$'+cogs.toFixed(0)+'</td></tr>';
  }
  html += '</tbody></table><div class=\"muted small\" style=\"margin-top:6px\">*себестоимость при производстве в этой стране (уровень/износ учитываются).</div>';

  html += '<div class=\"section-title\">Быстрая продажа со склада (в этой стране)</div><div class=\"ins-inline\">';
  html += '<label>Товар <select id=\"sell-product\">' + PRODUCTS.map(p=>'<option value=\"'+p.id+'\" '+((p.id===(window.__uiSelectedProduct||'consumer'))?'selected':'')+'>'+p.icon+' '+p.name+'</option>').join('') + '</select></label>';
  html += '<label>Объём <input type=\"number\" id=\"sell-qty\" min=\"1\" value=\"10\" />'+qtyShortcuts('sell-qty')+'</label><button class=\"btn\" id=\"btn-sell\">Продать</button></div>';
  html += '<div class=\"muted small\" id=\"sell-info\">Продажа по текущей рыночной цене страны (с учётом спроса).</div>';

  const homeId = state.homeCountryId;
  if(homeId && homeId !== c.id){
    const homeC = getCountry(state.countries, homeId);
    html += '<div class=\"section-title\">Оценка доставки из базы ('+escapeHtml(homeC?.name||homeId)+')</div><table class=\"mini\"><thead><tr><th>Товар</th><th>Транспорт</th><th>Чист. приб./ед.</th><th>Вал. маржа</th><th>Net-маржа</th><th>ETA</th></tr></thead><tbody>';
    for(const p of PRODUCTS){
      const modes = allowedTransports(homeId, c.id, state.countries);
      const mode = modes.includes('sea') ? 'sea' : (modes.includes('rail') ? 'rail' : (modes.includes('truck') ? 'truck' : modes[0]));
      if(!mode){ html += '<tr><td>'+p.icon+' '+p.name+'</td><td colspan=\"5\" class=\"muted\">нет маршрута</td></tr>'; continue; }
      const est = estimateUnitProfit(state, homeId, c.id, p.id, mode, 20);
      if(!est) continue;
      const cls = est.profit>=0 ? 'pnl-pos' : 'pnl-neg';
      html += '<tr><td>'+p.icon+' '+p.name+'</td><td>'+TRANSPORT[mode].name+'</td><td class=\"'+cls+'\">'+(est.profit>=0?'+':'')+'$'+est.profit.toFixed(1)+'</td><td class=\"'+cls+'\">'+(est.grossMargin*100).toFixed(1)+'%</td><td class=\"'+cls+'\">'+(est.netMargin*100).toFixed(1)+'%</td><td>'+est.turns+' ход.</td></tr>';
    }
    html += '</tbody></table>';
  }
  box.innerHTML = html;

  const buildBtn = document.getElementById('btn-build-factory'); if(buildBtn) buildBtn.onclick = ()=> handlers.onBuildFactory();
  const upgBtn = document.getElementById('btn-upgrade-factory'); if(upgBtn) upgBtn.onclick = ()=> handlers.onUpgradeFactory();
  const prodBtn = document.getElementById('btn-produce'); if(prodBtn) prodBtn.onclick = ()=> handlers.onProduce({ countryId: c.id, productId: val('prod-product'), units: num('prod-qty') });
  const sellBtn = document.getElementById('btn-sell'); if(sellBtn) sellBtn.onclick = ()=> handlers.onSell({ countryId: c.id, productId: val('sell-product'), units: num('sell-qty') });
  ['prod-product','prod-qty'].forEach(id=>{
    const el=document.getElementById(id); if(!el) return;
    el.addEventListener('change', ()=>{ window.__uiSelectedProduct = val('prod-product'); refreshProdInfo(state, c.id); refreshMap(state); });
    el.addEventListener('input', ()=>refreshProdInfo(state, c.id));
  });
  const sellProd = document.getElementById('sell-product'); if(sellProd) sellProd.addEventListener('change', ()=>{ window.__uiSelectedProduct = val('sell-product'); refreshMap(state); });
  box.querySelectorAll('.neighbor-link[data-country]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const id = btn.getAttribute('data-country');
      if(id && handlers.onSelectCountry) handlers.onSelectCountry(id);
    });
  });
  refreshProdInfo(state, c.id);
}

function refreshProdInfo(state, countryId){
  const el = document.getElementById('prod-info');
  if(!el) return;
  const c = getCountry(state.countries, countryId);
  const productId = val('prod-product');
  const units = num('prod-qty');
  const p = getProduct(productId);
  const f = state.factories.find(x=>x.countryId===countryId);
  if(!c||!p||!f){ el.textContent='Нужна фабрика в выбранной стране.'; return; }
  const cap = calcProductionCapacity(f.level,f.wear);
  const used = state._turnProduced?.[countryId] || 0;
  const cogs = calcCOGS(c,p,f.level,f.wear,state);
  el.textContent = 'Себест.: $'+cogs.toFixed(1)+'/ед. • Итого: $'+fmt(cogs*units)+' • Свободная мощность: '+(cap-used)+'/'+cap+' ед.';
}
/* ---------------- Ship controls ---------------- */
function bindGlobalActions(handlers){
  document.getElementById('btn-next-turn').addEventListener('click', handlers.onEndTurn);
  document.getElementById('btn-ship').addEventListener('click', ()=>{
    handlers.onShip({ from: val('ship-from'), to: val('ship-to'), productId: val('ship-product'), mode: val('ship-mode'), units: num('ship-qty') });
  });
  document.getElementById('btn-credit').addEventListener('click', handlers.onOpenCredit);
  document.getElementById('btn-credit-close').addEventListener('click', ()=>document.getElementById('credit-modal').classList.add('hidden'));
  document.getElementById('btn-take-loan').addEventListener('click', handlers.onTakeLoan);
  document.getElementById('btn-repay-loan').addEventListener('click', handlers.onRepayLoan);
  document.getElementById('btn-event-close').addEventListener('click', ()=>document.getElementById('event-modal').classList.add('hidden'));
  ['ship-from','ship-to','ship-product','ship-mode','ship-qty','ship-from-filter','ship-to-filter'].forEach(id=>{
    const el = document.getElementById(id);
    if(!el) return;
    el.addEventListener('change', ()=> { if(id==='ship-from-filter'||id==='ship-to-filter') renderShipControls(window.__gameState, true); else refreshShipPreview(window.__gameState); });
    el.addEventListener('input', ()=> { if(id==='ship-from-filter'||id==='ship-to-filter') renderShipControls(window.__gameState, true); else refreshShipPreview(window.__gameState); });
  });
  if(!document.__qtyShortcutsBound){
    document.__qtyShortcutsBound = true;
    document.addEventListener('click', handleQtyShortcutClick);
  }
}

function qtyShortcuts(id){
  return '<div class="qty-shortcuts" data-for="'+id+'">'
    + '<button type="button" class="btn btn-small" data-add="10">+10</button>'
    + '<button type="button" class="btn btn-small" data-add="50">+50</button>'
    + '<button type="button" class="btn btn-small" data-max="1">Макс</button></div>';
}
function handleQtyShortcutClick(e){
  const btn = e.target.closest('.qty-shortcuts .btn');
  if(!btn) return;
  const wrap = btn.closest('.qty-shortcuts');
  const input = wrap ? document.getElementById(wrap.dataset.for) : null;
  if(!input) return;
  e.preventDefault();
  if(btn.dataset.add){
    input.value = Math.max(1, Math.floor((Number(input.value) || 0) + Number(btn.dataset.add)));
  } else if(btn.dataset.max){
    const max = maxQtyFor(wrap.dataset.for);
    if(max > 0) input.value = Math.max(1, Math.floor(max));
  }
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
function maxQtyFor(id){
  const st = window.__gameState;
  if(!st) return 0;
  if(id === 'prod-qty'){
    const f = st.factories.find(x=>x.countryId===st.selectedCountryId) || st.factories.find(x=>x.countryId===st.homeCountryId);
    if(!f) return 0;
    const cap = calcProductionCapacity(f.level, f.wear);
    const used = st._turnProduced?.[f.countryId] || 0;
    return Math.max(0, cap - used);
  }
  if(id === 'sell-qty'){
    const productId = val('sell-product');
    return st.inventory?.[st.selectedCountryId]?.[productId] || 0;
  }
  if(id === 'ship-qty'){
    const from = val('ship-from');
    const productId = val('ship-product');
    return st.inventory?.[from]?.[productId] || 0;
  }
  return 0;
}

export function renderShipControls(state, keepSelection=false){
  window.__gameState = state;
  if(!state) return;
  const fromFilter = (document.getElementById('ship-from-filter')?.value || '').trim().toLowerCase();
  const toFilter = (document.getElementById('ship-to-filter')?.value || '').trim().toLowerCase();
  const prevFrom = keepSelection ? val('ship-from') : null;
  const prevTo = keepSelection ? val('ship-to') : null;
  const prevProd = keepSelection ? val('ship-product') : null;
  const prevMode = keepSelection ? val('ship-mode') : null;
  const fromDefault = prevFrom || state.homeCountryId;
  const toDefault = prevTo || (state.selectedCountryId !== state.homeCountryId ? state.selectedCountryId : (state.countries.find(c=>c.id!==state.homeCountryId)?.id || state.homeCountryId));
  fillCountrySelect('ship-from', state.countries, fromFilter, fromDefault);
  fillCountrySelect('ship-to', state.countries, toFilter, toDefault);
  fillSelect('ship-product', PRODUCTS.map(p=>({value:p.id,label:p.icon+' '+p.name})), prevProd || window.__uiSelectedProduct || 'consumer');
  refreshShipModeOptions(state, prevMode);
  refreshShipPreview(state);
}

function fillCountrySelect(id, countries, filter, selectedValue){
  const el = document.getElementById(id);
  if(!el) return;
  const prev = selectedValue ?? el.value;
  const f = (filter||'').toLowerCase();
  const groups = {};
  for(const mr of MACRO_REGION_LIST){ groups[mr.id] = { label: mr.name, items: [] }; }
  for(const c of countries){
    if(f && !c.name.toLowerCase().includes(f) && !c.id.toLowerCase().includes(f)) continue;
    const g = groups[c.macroRegion] || (groups[c.macroRegion] = {label:c.macroRegion, items:[]});
    g.items.push(c);
  }
  let html = '';
  for(const mr of MACRO_REGION_LIST){
    const g = groups[mr.id];
    if(!g || !g.items.length) continue;
    html += '<optgroup label="'+escapeHtml(g.label)+'">';
    for(const c of g.items){ html += '<option value="'+c.id+'">'+escapeHtml(c.name)+'</option>'; }
    html += '</optgroup>';
  }
  if(!html) html = '<option value=\"\">Ничего не найдено</option>';
  el.innerHTML = html;
  if(Array.from(el.options).some(o=>o.value===prev)) el.value = prev;
}
/* eslint-disable no-unused-vars */
function _unusedFillSelect(){}
function fillSelect(id, options, selectedValue){
  const el = document.getElementById(id);
  if(!el) return;
  const prev = selectedValue ?? el.value;
  el.innerHTML = options.map(o=>'<option value="'+o.value+'">'+escapeHtml(o.label)+'</option>').join('');
  if(options.some(o=>String(o.value)===String(prev))) el.value = prev;
}

function refreshShipModeOptions(state, prevMode=null){
  if(!state) return;
  const from = val('ship-from');
  const to = val('ship-to');
  const modes = (from && to && from!==to) ? allowedTransports(from,to,state.countries) : [];
  const prev = prevMode || val('ship-mode');
  const opts = modes.length ? modes.map(m=>({value:m,label:TRANSPORT[m].icon+' '+TRANSPORT[m].name+' (вмест. '+TRANSPORT[m].capacity+')'})) : [{value:'',label:'Нет доступных маршрутов'}];
  fillSelect('ship-mode', opts, prev && modes.includes(prev) ? prev : (opts[0]?.value||''));
}

function refreshShipPreview(state){
  if(!state) return;
  refreshShipModeOptions(state);
  const from = val('ship-from'); const to = val('ship-to'); const productId = val('ship-product'); const mode = val('ship-mode');
  const units = num('ship-qty');
  const el = document.getElementById('ship-preview');
  if(!el) return;
  if(!from||!to||!productId||!(units>0)){ el.textContent='Выберите маршрут, товар и объём.'; return; }
  if(from===to){ el.textContent='Отгрузка внутри страны: используйте продажу со склада в инспекторе.'; return; }
  if(!mode){ el.textContent='Нет доступного транспорта для этого маршрута (проверьте порт/ЖД/сухопутную связь).'; return; }
  const est = estimateUnitProfit(state, from, to, productId, mode, units);
  if(!est){ el.textContent='Нет данных для оценки.'; return; }
  const totalProfit = est.profit * units;
  const cls = totalProfit>=0 ? 'pnl-pos' : 'pnl-neg';
  el.innerHTML = 'Цена рынка: $'+est.price.toFixed(0)+' • С учётом риска: $'+est.effectivePrice.toFixed(1)+' • Себест.: $'+est.cogs.toFixed(0)+' • Логистика: $'+est.logistics.toFixed(1)+' • Пошлина: $'+est.tariff.toFixed(1)+' • Налог: $'+est.tax.toFixed(1)+'<br><span class="'+cls+'">Валовая маржа: '+(est.grossMargin*100).toFixed(1)+'% • Чистая прибыль: '+(totalProfit>=0?'+':'')+'$'+fmt(totalProfit)+' ('+(est.netMargin*100).toFixed(1)+'% net, $'+est.profit.toFixed(1)+'/ед.) • ETA '+est.turns+' ход. • Риск потерь '+(est.risk*100).toFixed(1)+'%</span>';
}
/* ---------------- Logs / PnL / Modals ---------------- */
function renderLog(state){
  const box = document.getElementById('log-box');
  if(!state.log.length){ box.innerHTML = '<div class=\"muted\">Пока пусто.</div>'; return; }
  box.innerHTML = state.log.map(e=>'<div class=\"log-entry '+e.type+'\"><span class=\"t\">[T'+e.turn+']</span><span class=\"msg\">'+escapeHtml(e.text)+'</span></div>').join('');
}
function renderShipments(state){
  const box = document.getElementById('shipments-box');
  if(!state.shipments.length){ box.innerHTML = '<div class=\"muted\">Нет активных доставок.</div>'; return; }
  box.innerHTML = state.shipments.map(s=>{
    const from=getCountry(state.countries,s.from); const to=getCountry(state.countries,s.to); const p=getProduct(s.productId);
    return '<div class=\"log-entry info\"><span class=\"t\">ETA '+s.etaTurns+'</span><span class=\"msg\">'+p.icon+' '+p.name+': '+s.units+' ед. • '+escapeHtml(from?.name||s.from)+' → '+escapeHtml(to?.name||s.to)+' • '+TRANSPORT[s.mode].name+'</span></div>';
  }).join('');
}
function renderPnL(state){
  const box = document.getElementById('pnl-box');
  const r = state.lastFinishedReport;
  if(!r){ box.innerHTML = '<div class=\"muted\">Завершите ход, чтобы увидеть отчёт.</div>'; drawChart(state); return; }
  const pnl = { revenue:r.revenue, cogs:r.cogs, logistics:r.logistics, tariffs:r.tariffs, storage:r.storage, upkeep:r.upkeep, interest:r.interest||0, other:r.other||0, gross:r.revenue-r.cogs-r.logistics-r.tariffs, tax:r.tax||0 };
  pnl.operating = pnl.gross - pnl.storage - pnl.upkeep - pnl.interest - pnl.other;
  pnl.net = r.net;
  box.innerHTML = '<div class=\"pnl-row\"><span>Выручка</span><span class=\"pnl-pos\">+$'+fmt(pnl.revenue)+'</span></div>'
    + '<div class=\"pnl-row\"><span>Себестоимость проданных товаров</span><span class=\"pnl-neg\">-$'+fmt(pnl.cogs)+'</span></div>'
    + '<div class=\"pnl-row\"><span>Логистика (проданные)</span><span class=\"pnl-neg\">-$'+fmt(pnl.logistics)+'</span></div>'
    + '<div class=\"pnl-row\"><span>Пошлины (проданные)</span><span class=\"pnl-neg\">-$'+fmt(pnl.tariffs)+'</span></div>'
    + '<div class=\"pnl-row\"><span>Хранение</span><span class=\"pnl-neg\">-$'+fmt(pnl.storage)+'</span></div>'
    + '<div class=\"pnl-row\"><span>Содержание фабрик</span><span class=\"pnl-neg\">-$'+fmt(pnl.upkeep)+'</span></div>'
    + '<div class=\"pnl-row\"><span>Проценты по кредиту</span><span class=\"pnl-neg\">-$'+fmt(pnl.interest)+'</span></div>'
    + '<div class=\"pnl-row\"><span>Прочее (потери/события)</span><span class=\"pnl-neg\">-$'+fmt(pnl.other)+'</span></div>'
    + '<div class=\"pnl-row\"><span>Налог на прибыль</span><span class=\"pnl-neg\">-$'+fmt(pnl.tax)+'</span></div>'
    + '<div class=\"pnl-row total\"><span>Чистая прибыль</span><span class=\"'+(pnl.net>=0?'pnl-pos':'pnl-neg')+'\">'+(pnl.net>=0?'+':'')+'$'+fmt(pnl.net)+'</span></div>';
  drawChart(state);
}
let cashChart = null;
function drawChart(state){
  const canvas = document.getElementById('chart-cash');
  if(!canvas || typeof Chart === 'undefined') return;
  const labels = state.history.map(h=>h.label);
  const cash = state.history.map(h=>h.cash);
  const worth = state.history.map(h=>h.netWorth);
  const net = state.history.map(h=>h.net);
  if(cashChart) cashChart.destroy();
  cashChart = new Chart(canvas.getContext('2d'), {
    type:'line',
    data:{ labels, datasets:[
      {label:'Кэш', data:cash, borderColor:'#4da3ff', backgroundColor:'rgba(77,163,255,.1)', tension:.25, yAxisID:'y'},
      {label:'Капитализация', data:worth, borderColor:'#f5c86a', backgroundColor:'rgba(245,200,106,.08)', tension:.25, yAxisID:'y'},
      {label:'Чистая прибыль', data:net, type:'bar', backgroundColor:'rgba(78,203,113,.35)', borderColor:'#4ecb71', yAxisID:'y1'}
    ]},
    options:{ responsive:true, animation:false, interaction:{mode:'index',intersect:false},
      plugins:{legend:{labels:{color:'#c8d6e8', boxWidth:10}}},
      scales:{ x:{ticks:{color:'#9fb0c7'}, grid:{color:'#243044'}}, y:{ticks:{color:'#9fb0c7'}, grid:{color:'#243044'}}, y1:{position:'right', ticks:{color:'#8ea3bd'}, grid:{drawOnChartArea:false}} } }
  });
}

export function showToast(msg, type='info'){
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast ' + (type==='bad'?'bad':type==='good'?'good':'');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(()=>el.classList.add('hidden'), 2600);
}
export function showEventModal(ev){
  if(!ev) return;
  document.getElementById('event-title').textContent = ev.title;
  document.getElementById('event-text').textContent = ev.text;
  document.getElementById('event-effect').innerHTML = '<div class=\"pnl-row\"><span>Тип</span><span>'+escapeHtml(ev.kind)+'</span></div><div class=\"pnl-row\"><span>Масштаб</span><span>'+escapeHtml(ev.scope||'')+'</span></div><div class=\"pnl-row\"><span>Длительность</span><span>'+ev.turnsLeft+' ход(а)</span></div>';
  document.getElementById('event-modal').classList.remove('hidden');
}
export function showCreditModal(state){
  const m = document.getElementById('credit-modal');
  const info = document.getElementById('credit-info');
  const loan = state.loan;
  info.innerHTML = '<div class=\"pnl-row\"><span>Доступен кредит</span><span>$'+fmt(CREDIT.amount)+'</span></div><div class=\"pnl-row\"><span>Ставка</span><span>'+(CREDIT.interestPerTurn*100).toFixed(0)+'% за квартал</span></div><div class=\"pnl-row\"><span>Текущий долг</span><span class=\"'+(loan?'pnl-neg':'pnl-pos')+'\">'+(loan?'$'+fmt(loan.principal):'нет')+'</span></div><div class=\"pnl-row\"><span>Проценты за ход</span><span class=\"pnl-neg\">'+(loan?'-$'+fmt(loan.principal*loan.interestPerTurn):'')+'</span></div><div class=\"pnl-row\"><span>Кэш сейчас</span><span>'+fmtMoney(state.cash)+'</span></div>';
  document.getElementById('btn-take-loan').disabled = !!(loan && loan.principal>0);
  const canRepay = !!(loan && loan.principal>0 && state.cash >= loan.principal && (state.turn - loan.takenTurn) >= (loan.minTurns||0));
  document.getElementById('btn-repay-loan').disabled = !canRepay;
  m.classList.remove('hidden');
}
export function showGameOver(state){
  if(!state.gameOver) return;
  const m = document.getElementById('gameover-modal');
  m.classList.remove('hidden');
  document.getElementById('go-title').textContent = state.gameOver.type==='win' ? 'Победа!' : 'Банкротство';
  document.getElementById('go-reason').textContent = state.gameOver.reason;
  document.getElementById('go-stats').innerHTML = '<div class=\"pnl-row\"><span>Период</span><span>'+labelFor(state.year,state.quarter)+'</span></div><div class=\"pnl-row\"><span>Кэш</span><span>'+fmtMoney(state.cash)+'</span></div><div class=\"pnl-row\"><span>Капитализация</span><span>'+fmtMoney(netWorth(state))+'</span></div><div class=\"pnl-row\"><span>Доля рынка</span><span>'+(globalMarketShare(state)*100).toFixed(2)+'%</span></div>';
}
export function bindRestart(handler){ document.getElementById('btn-restart').onclick = handler; }

function val(id){ const el=document.getElementById(id); return el?el.value:''; }
function num(id){ const el=document.getElementById(id); return el?Number(el.value):0; }
function setText(id, t){ const el=document.getElementById(id); if(el) el.textContent=t; }
function escapeHtml(s){ return String(s).replace(/[&<>"']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m])); }
