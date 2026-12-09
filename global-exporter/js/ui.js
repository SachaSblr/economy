import { PRODUCTS, TRANSPORT, FACTORY, INDUSTRIES, CREDIT, REGIONS } from './config.js';
import { getRegion, getProduct, calcCOGS, calcMarketPrice, calcDemandUnits, calcProductionCapacity, allowedTransports, estimateUnitProfit, regionMarketShare, globalMarketShare, netWorth } from './economy.js';
import { labelFor, fmt, fmtMoney, industryFactoryCost, calcFactoryUpgradeCostFor } from './state.js';

export function initUI(handlers){
  bindTabs();
  bindGlobalActions(handlers);
}

function bindTabs(){
  document.querySelectorAll('.tab').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      document.querySelectorAll('.tab').forEach(b=>b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c=>c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-'+btn.dataset.tab).classList.add('active');
    });
  });
}

export function bindMap(handlers){
  const svg = document.getElementById('world-svg');
  if(!svg || svg.dataset.bound) return;
  svg.querySelectorAll('.region[data-region]').forEach(group=>{
    const id = group.dataset.region;
    if(!id) return;
    group.addEventListener('click', ()=> handlers.onSelectRegion(id));
    group.addEventListener('mouseenter', ()=>{ if(handlers.onHoverRegion) handlers.onHoverRegion(id); });
    group.addEventListener('dblclick', (e)=>{ e.preventDefault(); if(handlers.onRegionDblClick) handlers.onRegionDblClick(id); });
  });
  svg.dataset.bound = '1';
}

export function setMapHint(text){
  setText('map-hint', text);
}

export function lockGameControls(locked){
  ['btn-next-turn','btn-credit','btn-ship','ship-from','ship-to','ship-product','ship-mode','ship-qty'].forEach(id=>{
    const el = document.getElementById(id);
    if(el) el.disabled = locked;
  });
  document.body.classList.toggle('game-locked', locked);
}

export function renderStartMap(previewId){
  const svg = document.getElementById('world-svg');
  if(!svg) return;
  ensureOverlayGroups(svg);
  svg.classList.add('start-mode');
  svg.querySelectorAll('.region[data-region]').forEach(group=>{
    group.style.removeProperty('fill');
    group.querySelectorAll('.land').forEach(path=>path.style.removeProperty('fill'));
    group.classList.remove('home','margin-good','margin-mid','margin-bad');
    group.classList.add('start-selectable');
    group.classList.toggle('selected', group.dataset.region === previewId);
  });
  const g = svg.querySelector('#map-overlays');
  g.innerHTML = '';
  for(const r of REGIONS){
    const t = svgEl('text', {x:r.labelX, y:r.labelY, class:'region-label', 'text-anchor':'middle'});
    t.textContent = r.name;
    g.appendChild(t);
  }
  const routes = svg.querySelector('#map-routes');
  if(routes) routes.innerHTML = '';
}

export function clearStartModeMap(){
  const svg = document.getElementById('world-svg');
  if(!svg) return;
  svg.classList.remove('start-mode');
  svg.querySelectorAll('.region[data-region]').forEach(group=>{
    group.classList.remove('selected','start-selectable','home','margin-good','margin-mid','margin-bad');
    group.style.removeProperty('fill');
    group.querySelectorAll('.land').forEach(path=>path.style.removeProperty('fill'));
  });
}

export function resetSetupInspector(){
  setText('ins-region-name', '—');
  const box = document.getElementById('inspector');
  if(!box) return;
  box.innerHTML = `<div class="start-instruction">Шаг 1: Выберите стартовый регион на карте для строительства первой фабрики.</div>
    <div class="muted">Наведите курсор на регион, чтобы увидеть его стартовые условия, затем нажмите «Выбрать этот регион» или дважды кликните по региону.</div>`;
}

export function renderSetupInspector(regionId, handlers){
  const r = REGIONS.find(x=>x.id===regionId);
  const box = document.getElementById('inspector');
  if(!r){ resetSetupInspector(); return; }
  setText('ins-region-name', r.name);
  if(!box) return;
  let html = `<div class="start-instruction">Шаг 1: Регион <b>${escapeHtml(r.name)}</b>. Ознакомьтесь с условиями и подтвердите выбор.</div>`;
  html += `<div class="ins-grid">
    <div class="ins-item"><div class="label">Налог на прибыль</div><div class="val">${(r.taxRate*100).toFixed(0)}%</div></div>
    <div class="ins-item"><div class="label">Импортная пошлина</div><div class="val">${(r.tariffRate*100).toFixed(0)}%</div></div>
    <div class="ins-item"><div class="label">Труд / Энергия</div><div class="val">$${r.labor} / $${r.energy}</div></div>
    <div class="ins-item"><div class="label">Сырьё</div><div class="val">$${r.rawMat}</div></div>
    <div class="ins-item"><div class="label">Инфраструктура</div><div class="val" style="font-size:13px">${infraLabel(r.infra)}</div></div>
    <div class="ins-item"><div class="label">FX-риск / Инфляция</div><div class="val">${(r.fxRisk*100).toFixed(1)}% / ${(r.inflation*100).toFixed(1)}%</div></div>
  </div>`;
  html += `<div class="section-title">Спрос на старте</div>`;
  html += `<table class="mini"><thead><tr><th>Товар</th><th>Базовый спрос</th><th>Базовая цена</th></tr></thead><tbody>`;
  for(const p of PRODUCTS){
    html += `<tr><td>${p.icon} ${p.name}</td><td>${r.demand[p.id]}</td><td>$${r.basePrice[p.id]}</td></tr>`;
  }
  html += `</tbody></table>`;
  html += `<button class="btn btn-primary btn-choose-region" id="btn-choose-region">Выбрать этот регион</button>
    <div class="muted small" style="margin-top:8px;text-align:center">или дважды кликните по региону на карте</div>`;
  box.innerHTML = html;
  const btn = document.getElementById('btn-choose-region');
  if(btn) btn.onclick = ()=> handlers.onChooseRegion(r.id);
}

export function openIndustryModal(regionId, handlers){
  const r = REGIONS.find(x=>x.id===regionId);
  if(!r) return;
  const box = document.getElementById('start-industry-choices');
  if(!box) return;
  box.innerHTML = '';
  let selectedIndustry = null;
  setText('start-modal-title', `Шаг 2: Выберите специализацию компании в регионе ${r.name}`);
  setText('start-region-context', `Регион: ${r.name}. Выберите, что будет производить первая фабрика.`);
  const startBtn = document.getElementById('btn-start-game');
  startBtn.disabled = true;

  for(const ind of INDUSTRIES){
    const el = document.createElement('div');
    el.className = 'choice';
    el.innerHTML = `<div class="name">${ind.icon} ${ind.name}</div>
      <div class="meta">${ind.description}<br>
      Стартовый капитал: $${fmt(ind.startCash)}<br>
      Стоимость первой фабрики: $${fmt(ind.factoryCost)}</div>`;
    el.addEventListener('click', ()=>{
      box.querySelectorAll('.choice').forEach(c=>c.classList.remove('selected'));
      el.classList.add('selected');
      selectedIndustry = ind.id;
      startBtn.disabled = false;
    });
    box.appendChild(el);
  }

  startBtn.onclick = ()=>{ if(!selectedIndustry) return; handlers.onStartGame(regionId, selectedIndustry); };
  document.getElementById('btn-back-to-map').onclick = ()=> handlers.onBackToMap();
  document.getElementById('start-modal').classList.remove('hidden');
}

function infraLabel(infra){
  const a=[]; if(infra.port) a.push('порт'); if(infra.rail) a.push('жд'); if(infra.road) a.push('авто'); if(infra.airport) a.push('аэропорт');
  return a.join(', ');
}

export function setupMap(state, handlers){
  const svg = document.getElementById('world-svg');
  if(!svg) return;
  bindMap(handlers);
  clearStartModeMap();
  setMapHint('Кликните на регион для информации');
  ensureOverlayGroups(svg);
  refreshMap(state);
}

function ensureOverlayGroups(svg){
  let routes = svg.querySelector('#map-routes');
  let overlays = svg.querySelector('#map-overlays');
  if(!routes){ routes = document.createElementNS('http://www.w3.org/2000/svg','g'); routes.id='map-routes'; svg.appendChild(routes); }
  if(!overlays){ overlays = document.createElementNS('http://www.w3.org/2000/svg','g'); overlays.id='map-overlays'; svg.appendChild(overlays); }
}

export function refreshMap(state){
  const svg = document.getElementById('world-svg');
  if(!svg || !state) return;
  ensureOverlayGroups(svg);
  const selected = state.selectedRegionId;

  svg.querySelectorAll('.region[data-region]').forEach(group=>{
    const id = group.dataset.region;
    group.classList.toggle('selected', id === selected);
    group.classList.toggle('home', !!state.factories.find(f=>f.regionId===id));
    const r = getRegion(state.regions, id);
    if(!r) return;
    const p = getProduct('consumer');
    const supply = state.marketSupply?.[id]?.[p.id] || r.demand[p.id];
    const price = calcMarketPrice(r, p.id, supply);
    const homeR = getRegion(state.regions, state.homeRegionId) || r;
    const cogs = calcCOGS(homeR, p, 1, 0, state);
    const margin = price>0 ? (price - cogs) / price : 0;
    group.classList.remove('margin-good','margin-mid','margin-bad');
    if(margin > 0.25) group.classList.add('margin-good');
    else if(margin > 0.05) group.classList.add('margin-mid');
    else group.classList.add('margin-bad');
    group.style.removeProperty('fill');
    group.querySelectorAll('.land').forEach(path=>path.style.removeProperty('fill'));
  });

  drawOverlays(svg, state);
  drawRoutes(svg, state);
}

function drawOverlays(svg, state){
  const g = svg.querySelector('#map-overlays');
  g.innerHTML = '';
  for(const r of state.regions){
    const t = svgEl('text', {x:r.labelX, y:r.labelY, class:'region-label', 'text-anchor':'middle'});
    t.textContent = r.name;
    g.appendChild(t);

    const share = regionMarketShare(state, r.id);
    const hasFactory = !!state.factories.find(f=>f.regionId===r.id);
    const sub = svgEl('text', {x:r.labelX, y:r.labelY+18, class:'region-sub', 'text-anchor':'middle'});
    sub.textContent = (hasFactory ? '🏭 фабрика · ' : '') + `доля ${(share*100).toFixed(0)}%`;
    g.appendChild(sub);

    if(hasFactory){
      const icon = svgEl('text', {x:r.labelX-58, y:r.labelY-8, class:'factory-icon'});
      icon.textContent = '🏭';
      g.appendChild(icon);
    }
  }
}

function drawRoutes(svg, state){
  const g = svg.querySelector('#map-routes');
  g.innerHTML = '';
  for(const sh of state.shipments){
    const from = getRegion(state.regions, sh.from);
    const to = getRegion(state.regions, sh.to);
    if(!from || !to) continue;
    const path = svgEl('path', { d: routePath(from,to), class: `ship-route ${sh.mode}` });
    path.appendChild(svgEl('title', {})).textContent = `${from.name} → ${to.name}: ${sh.units} юн. (${TRANSPORT[sh.mode]?.name||sh.mode}), ETA ${sh.etaTurns}`;
    g.appendChild(path);
    const mid = routeMid(from,to);
    const dot = svgEl('circle', {cx:mid.x, cy:mid.y, r:5, fill:'#ffd166', stroke:'#1a2230','stroke-width':1});
    dot.appendChild(svgEl('title', {})).textContent = `${sh.units} юн. · ETA ${sh.etaTurns}`;
    g.appendChild(dot);
  }
}

function curveOffset(a,b){
  const dx=b.x-a.x, dy=b.y-a.y;
  const len=Math.max(1, Math.hypot(dx,dy));
  return {ox: -dy/len*40, oy: dx/len*40};
}
function routePath(a,b){
  const c = curveOffset(a,b);
  const mx=(a.x+b.x)/2 + c.ox;
  const my=(a.y+b.y)/2 + c.oy;
  return `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`;
}
function routeMid(a,b){
  const c = curveOffset(a,b);
  return {x:(a.x+b.x)/2 + c.ox*0.5, y:(a.y+b.y)/2 + c.oy*0.5};
}
function svgEl(name, attrs){
  const el = document.createElementNS('http://www.w3.org/2000/svg', name);
  for(const [k,v] of Object.entries(attrs||{})) el.setAttribute(k, v);
  return el;
}

export function renderAll(state, handlers){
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
  setText('kpi-share', (globalMarketShare(state)*100).toFixed(1)+'%');
  setText('kpi-turn', labelFor(state.year,state.quarter));
}

function renderInspector(state, handlers){
  const r = getRegion(state.regions, state.selectedRegionId);
  const box = document.getElementById('inspector');
  if(!r){ box.innerHTML = '<div class="muted">Выберите регион на карте.</div>'; setText('ins-region-name','—'); return; }
  setText('ins-region-name', r.name);
  const factory = state.factories.find(f=>f.regionId===r.id);
  const share = regionMarketShare(state, r.id);
  const storedTotal = Object.values(state.inventory[r.id]||{}).reduce((a,b)=>a+b,0);
  const buildCost = industryFactoryCost(state);
  const upgCost = factory ? calcFactoryUpgradeCostFor(factory.level, state) : 0;
  const eventsHere = (state.activeEvents||[]).filter(e=>!e.regionId || e.regionId===r.id);

  let html = '';
  html += `<div class="ins-grid">
    <div class="ins-item"><div class="label">Налог на прибыль</div><div class="val">${(r.taxRate*100).toFixed(0)}%</div></div>
    <div class="ins-item"><div class="label">Пошлина (импорт)</div><div class="val">${(r.tariffRate*100).toFixed(0)}%</div></div>
    <div class="ins-item"><div class="label">Труд / Энергия / Сырьё</div><div class="val">$${r.labor} / $${r.energy} / $${r.rawMat}</div></div>
    <div class="ins-item"><div class="label">Инфляция / FX-риск</div><div class="val">${(r.inflation*100).toFixed(1)}% / ${(r.fxRisk*100).toFixed(1)}%</div></div>
    <div class="ins-item"><div class="label">Склад (занято)</div><div class="val">${storedTotal} юн.</div></div>
    <div class="ins-item"><div class="label">Ваша доля рынка (прош. ход)</div><div class="val">${(share*100).toFixed(1)}%</div></div>
  </div>`;

  if(eventsHere.length){
    html += `<div class="section-title">Активные события</div>`;
    html += `<div class="muted small">${eventsHere.map(e=>`• ${escapeHtml(e.title)} (ещё ${e.turnsLeft} ход.)`).join('<br>')}</div>`;
  }

  html += `<div class="section-title">Фабрика и производство</div>`;
  if(factory){
    const cap = calcProductionCapacity(factory.level, factory.wear);
    const used = state._turnProduced?.[r.id] || 0;
    html += `<div class="ins-grid">
      <div class="ins-item"><div class="label">Уровень</div><div class="val">${factory.level}</div></div>
      <div class="ins-item"><div class="label">Мощность</div><div class="val">${cap-used}/${cap} юн./ход</div></div>
      <div class="ins-item"><div class="label">Износ</div><div class="val">${(factory.wear*100).toFixed(0)}%</div></div>
      <div class="ins-item"><div class="label">Апгрейд</div><div class="val">$${fmt(upgCost)}</div></div>
    </div>`;
  } else {
    html += `<div class="muted small">Фабрики нет. Постройка: $${fmt(buildCost)}.</div>`;
  }

  html += `<div class="ins-actions">
    <div class="row">
      <button class="btn" id="btn-build-factory" ${(!r || !!factory || state.cash < buildCost)?'disabled':''}>Построить фабрику ($${fmt(buildCost)})</button>
      <button class="btn" id="btn-upgrade-factory" ${(!factory || state.cash < upgCost)?'disabled':''}>Улучшить фабрику</button>
    </div>`;

  if(factory){
    html += `<div class="ins-inline">
      <label>Товар
        <select id="prod-product">${PRODUCTS.map(p=>`<option value="${p.id}">${p.icon} ${p.name}</option>`).join('')}</select>
      </label>
      <label>Объём (юн.)
        <input type="number" id="prod-qty" min="1" value="20" />
      </label>
      <button class="btn btn-primary" id="btn-produce">Произвести</button>
    </div>
    <div class="muted small" id="prod-info">—</div>`;
  }
  html += `</div>`;

  html += `<div class="section-title">Склад и рынок региона</div>`;
  html += `<table class="mini"><thead><tr><th>Товар</th><th>Цена рынка</th><th>Спрос</th><th>На складе</th><th>Себест.*</th></tr></thead><tbody>`;
  for(const p of PRODUCTS){
    const supply = state.marketSupply?.[r.id]?.[p.id] || r.demand[p.id];
    const price = calcMarketPrice(r, p.id, supply);
    const demand = calcDemandUnits(r, p.id, price, state);
    const inv = state.inventory[r.id]?.[p.id] || 0;
    const cogs = factory ? calcCOGS(r,p,factory.level,factory.wear,state) : calcCOGS(r,p,1,0,state);
    html += `<tr><td>${p.icon} ${p.name}</td><td>$${price.toFixed(0)}</td><td>${demand}</td><td>${inv}</td><td>$${cogs.toFixed(0)}</td></tr>`;
  }
  html += `</tbody></table><div class="muted small" style="margin-top:6px">*себестоимость при производстве в этом регионе (уровень/износ учитываются).</div>`;

  // quick sell
  html += `<div class="section-title">Быстрая продажа со склада (в этом регионе)</div>
    <div class="ins-inline">
      <label>Товар <select id="sell-product">${PRODUCTS.map(p=>`<option value="${p.id}">${p.icon} ${p.name}</option>`).join('')}</select></label>
      <label>Объём <input type="number" id="sell-qty" min="1" value="10" /></label>
      <button class="btn" id="btn-sell">Продать</button>
    </div>
    <div class="muted small" id="sell-info">Продажа по текущей рыночной цене региона (с учётом спроса).</div>`;

  // estimate from home
  const homeId = state.homeRegionId;
  if(homeId && homeId !== r.id){
    html += `<div class="section-title">Прогноз доставки из дома (${getRegion(state.regions,homeId).name})</div>`;
    html += `<table class="mini"><thead><tr><th>Товар</th><th>Транспорт</th><th>Профит/юн.</th><th>Маржа</th><th>ETA</th></tr></thead><tbody>`;
    for(const p of PRODUCTS){
      const modes = allowedTransports(homeId, r.id, state.regions);
      const mode = modes.includes('sea') ? 'sea' : modes[0];
      if(!mode) continue;
      const est = estimateUnitProfit(state, homeId, r.id, p.id, mode, 20);
      if(!est) continue;
      const cls = est.profit>=0 ? 'pnl-pos' : 'pnl-neg';
      html += `<tr><td>${p.icon} ${p.name}</td><td>${TRANSPORT[mode].name}</td><td class="${cls}">${est.profit>=0?'+':''}$${est.profit.toFixed(1)}</td><td class="${cls}">${(est.margin*100).toFixed(1)}%</td><td>${est.turns} ход.</td></tr>`;
    }
    html += `</tbody></table>`;
  }

  box.innerHTML = html;

  // wire inspector actions
  const buildBtn = document.getElementById('btn-build-factory');
  if(buildBtn) buildBtn.onclick = ()=> handlers.onBuildFactory();
  const upgBtn = document.getElementById('btn-upgrade-factory');
  if(upgBtn) upgBtn.onclick = ()=> handlers.onUpgradeFactory();
  const prodBtn = document.getElementById('btn-produce');
  if(prodBtn) prodBtn.onclick = ()=> handlers.onProduce({ regionId: r.id, productId: val('prod-product'), units: num('prod-qty') });
  const sellBtn = document.getElementById('btn-sell');
  if(sellBtn) sellBtn.onclick = ()=> handlers.onSell({ regionId: r.id, productId: val('sell-product'), units: num('sell-qty') });

  ['prod-product','prod-qty'].forEach(id=>{
    const el=document.getElementById(id); if(!el) return;
    el.addEventListener('change', ()=>refreshProdInfo(state, r.id));
    el.addEventListener('input', ()=>refreshProdInfo(state, r.id));
  });
  refreshProdInfo(state, r.id);
}

function refreshProdInfo(state, regionId){
  const el = document.getElementById('prod-info');
  if(!el) return;
  const r = getRegion(state.regions, regionId);
  const productId = val('prod-product');
  const units = num('prod-qty');
  const p = getProduct(productId);
  const f = state.factories.find(x=>x.regionId===regionId);
  if(!r||!p||!f){ el.textContent='Нужна фабрика в выбранном регионе.'; return; }
  const cap = calcProductionCapacity(f.level,f.wear);
  const used = state._turnProduced?.[regionId] || 0;
  const cogs = calcCOGS(r,p,f.level,f.wear,state);
  const total = cogs*units;
  el.textContent = `Себест.: $${cogs.toFixed(1)}/юн. · Итого: $${fmt(total)} · Свободная мощность: ${cap-used}/${cap} юн.`;
}

function bindGlobalActions(handlers){
  document.getElementById('btn-next-turn').addEventListener('click', handlers.onEndTurn);
  document.getElementById('btn-ship').addEventListener('click', ()=>{
    handlers.onShip({
      from: val('ship-from'),
      to: val('ship-to'),
      productId: val('ship-product'),
      mode: val('ship-mode'),
      units: num('ship-qty'),
    });
  });
  document.getElementById('btn-credit').addEventListener('click', handlers.onOpenCredit);
  document.getElementById('btn-credit-close').addEventListener('click', ()=>document.getElementById('credit-modal').classList.add('hidden'));
  document.getElementById('btn-take-loan').addEventListener('click', handlers.onTakeLoan);
  document.getElementById('btn-repay-loan').addEventListener('click', handlers.onRepayLoan);
  document.getElementById('btn-event-close').addEventListener('click', ()=>document.getElementById('event-modal').classList.add('hidden'));

  ['ship-from','ship-to','ship-product','ship-mode','ship-qty'].forEach(id=>{
    const el = document.getElementById(id);
    el.addEventListener('change', ()=> refreshShipPreview(window.__gameState));
    el.addEventListener('input', ()=> refreshShipPreview(window.__gameState));
  });
}

export function renderShipControls(state){
  window.__gameState = state;
  fillSelect('ship-from', state.regions.map(r=>({value:r.id,label:r.name})), state.homeRegionId);
  const defaultTo = state.selectedRegionId !== state.homeRegionId ? state.selectedRegionId : state.regions.find(r=>r.id!==state.homeRegionId)?.id;
  fillSelect('ship-to', state.regions.map(r=>({value:r.id,label:r.name})), defaultTo);
  fillSelect('ship-product', PRODUCTS.map(p=>({value:p.id,label:`${p.icon} ${p.name}`})));
  refreshShipModeOptions(state);
  refreshShipPreview(state);
}

function refreshShipModeOptions(state){
  if(!state) return;
  const from = val('ship-from');
  const to = val('ship-to');
  const modes = (from && to && from!==to) ? allowedTransports(from,to,state.regions) : [];
  const prev = val('ship-mode');
  const opts = modes.length ? modes.map(m=>({value:m,label:`${TRANSPORT[m].icon} ${TRANSPORT[m].name} (вмест. ${TRANSPORT[m].capacity})`})) : [{value:'',label:'Нет доступных маршрутов'}];
  fillSelect('ship-mode', opts, prev && modes.includes(prev) ? prev : (opts[0]?.value||''));
}

function refreshShipPreview(state){
  if(!state) return;
  refreshShipModeOptions(state);
  const from = val('ship-from'); const to = val('ship-to'); const productId = val('ship-product'); const mode = val('ship-mode');
  const units = num('ship-qty');
  const el = document.getElementById('ship-preview');
  if(!from||!to||from===to||!mode||!productId||!(units>0)){ el.textContent='Выберите маршрут, товар и объём.'; return; }
  const est = estimateUnitProfit(state, from, to, productId, mode, units);
  if(!est){ el.textContent='Нет данных для оценки.'; return; }
  const totalProfit = est.profit * units;
  const cls = totalProfit>=0 ? 'pnl-pos' : 'pnl-neg';
  el.innerHTML = `Цена рынка: $${est.price.toFixed(0)} · Себест.: $${est.cogs.toFixed(0)} · Логистика: $${est.logistics.toFixed(1)} · Пошлина: $${est.tariff.toFixed(1)} · Налог: $${est.tax.toFixed(1)}<br>
  <span class="${cls}">Ожид. прибыль: ${totalProfit>=0?'+':''}$${fmt(totalProfit)} (${(est.margin*100).toFixed(1)}% маржа) · ETA ${est.turns} ход. · Риск потерь ${(est.risk*100).toFixed(1)}%</span>`;
}

function renderLog(state){
  const box = document.getElementById('log-box');
  if(!state.log.length){ box.innerHTML = '<div class="muted">Пока пусто.</div>'; return; }
  box.innerHTML = state.log.map(e=>`<div class="log-entry ${e.type}"><span class="t">[T${e.turn}]</span><span class="msg">${escapeHtml(e.text)}</span></div>`).join('');
}

function renderShipments(state){
  const box = document.getElementById('shipments-box');
  if(!state.shipments.length){ box.innerHTML = '<div class="muted">Нет активных поставок.</div>'; return; }
  box.innerHTML = state.shipments.map(s=>{
    const from=getRegion(state.regions,s.from); const to=getRegion(state.regions,s.to); const p=getProduct(s.productId);
    return `<div class="log-entry info"><span class="t">ETA ${s.etaTurns}</span><span class="msg">${p.icon} ${p.name}: ${s.units} юн. · ${from.name} → ${to.name} · ${TRANSPORT[s.mode].name}</span></div>`;
  }).join('');
}

function renderPnL(state){
  const box = document.getElementById('pnl-box');
  const r = state.lastFinishedReport;
  if(!r){ box.innerHTML = '<div class="muted">Завершите ход, чтобы увидеть отчёт.</div>'; drawChart(state); return; }
  const pnl = {
    revenue:r.revenue, cogs:r.cogs, logistics:r.logistics, tariffs:r.tariffs, storage:r.storage, upkeep:r.upkeep, interest:r.interest||0, other:r.other||0,
    gross:r.revenue-r.cogs-r.logistics-r.tariffs,
    tax:r.tax||0
  };
  pnl.operating = pnl.gross - pnl.storage - pnl.upkeep - pnl.interest - pnl.other;
  pnl.net = r.net;
  box.innerHTML = `
    <div class="pnl-row"><span>Выручка</span><span class="pnl-pos">+$${fmt(pnl.revenue)}</span></div>
    <div class="pnl-row"><span>Себестоимость (производство)</span><span class="pnl-neg">-$${fmt(pnl.cogs)}</span></div>
    <div class="pnl-row"><span>Логистика</span><span class="pnl-neg">-$${fmt(pnl.logistics)}</span></div>
    <div class="pnl-row"><span>Пошлины</span><span class="pnl-neg">-$${fmt(pnl.tariffs)}</span></div>
    <div class="pnl-row"><span>Хранение</span><span class="pnl-neg">-$${fmt(pnl.storage)}</span></div>
    <div class="pnl-row"><span>Содержание фабрик</span><span class="pnl-neg">-$${fmt(pnl.upkeep)}</span></div>
    <div class="pnl-row"><span>Проценты по кредиту</span><span class="pnl-neg">-$${fmt(pnl.interest)}</span></div>
    <div class="pnl-row"><span>Прочие (штрафы/события)</span><span class="pnl-neg">-$${fmt(pnl.other)}</span></div>
    <div class="pnl-row"><span>Налог на прибыль</span><span class="pnl-neg">-$${fmt(pnl.tax)}</span></div>
    <div class="pnl-row total"><span>Чистая прибыль</span><span class="${pnl.net>=0?'pnl-pos':'pnl-neg'}">${pnl.net>=0?'+':''}$${fmt(pnl.net)}</span></div>
  `;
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
    options:{
      responsive:true, animation:false, interaction:{mode:'index',intersect:false},
      plugins:{legend:{labels:{color:'#c8d6e8', boxWidth:10}}},
      scales:{
        x:{ticks:{color:'#9fb0c7'}, grid:{color:'#243044'}},
        y:{ticks:{color:'#9fb0c7'}, grid:{color:'#243044'}},
        y1:{position:'right', ticks:{color:'#8ea3bd'}, grid:{drawOnChartArea:false}}
      }
    }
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
  document.getElementById('event-effect').innerHTML = `<div class="pnl-row"><span>Тип</span><span>${escapeHtml(ev.kind)}</span></div>
    <div class="pnl-row"><span>Длительность</span><span>${ev.turnsLeft} ход(а)</span></div>
    <div class="pnl-row"><span>Масштаб</span><span>${ev.regionId ? 'Региональный' : 'Глобальный'}</span></div>`;
  document.getElementById('event-modal').classList.remove('hidden');
}

export function showCreditModal(state){
  const m = document.getElementById('credit-modal');
  const info = document.getElementById('credit-info');
  const loan = state.loan;
  info.innerHTML = `
    <div class="pnl-row"><span>Доступный кредит</span><span>$${fmt(CREDIT.amount)}</span></div>
    <div class="pnl-row"><span>Ставка</span><span>${(CREDIT.interestPerTurn*100).toFixed(0)}% за квартал</span></div>
    <div class="pnl-row"><span>Текущий долг</span><span class="${loan?'pnl-neg':'pnl-pos'}">${loan ? '$'+fmt(loan.principal) : 'нет'}</span></div>
    <div class="pnl-row"><span>Проценты за ход (если есть долг)</span><span class="pnl-neg">${loan ? '-$'+fmt(loan.principal*loan.interestPerTurn) : '$0'}</span></div>
    <div class="pnl-row"><span>Кэш сейчас</span><span>${fmtMoney(state.cash)}</span></div>
  `;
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
  const worth = netWorth(state);
  const share = globalMarketShare(state);
  document.getElementById('go-stats').innerHTML = `
    <div class="pnl-row"><span>Период</span><span>${labelFor(state.year,state.quarter)}</span></div>
    <div class="pnl-row"><span>Кэш</span><span>${fmtMoney(state.cash)}</span></div>
    <div class="pnl-row"><span>Капитализация</span><span>${fmtMoney(worth)}</span></div>
    <div class="pnl-row"><span>Доля рынка</span><span>${(share*100).toFixed(2)}%</span></div>
  `;
}

export function bindRestart(handler){
  document.getElementById('btn-restart').onclick = handler;
}

function fillSelect(id, options, selectedValue){
  const el = document.getElementById(id);
  if(!el) return;
  const prev = selectedValue ?? el.value;
  el.innerHTML = options.map(o=>`<option value="${o.value}">${escapeHtml(o.label)}</option>`).join('');
  if(options.some(o=>String(o.value)===String(prev))) el.value = prev;
}

function val(id){ const el=document.getElementById(id); return el?el.value:''; }
function num(id){ const el=document.getElementById(id); return el?Number(el.value):0; }
function setText(id, t){ const el=document.getElementById(id); if(el) el.textContent=t; }
function escapeHtml(s){ return String(s).replace(/[&<>"']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m])); }
