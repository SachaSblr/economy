const fs=require('fs');
let s=fs.readFileSync('D:/economy/global-exporter/js/ui.js','utf8');
const old = `function showCountryTooltip(countryId, e){
  const st = window.__gameState;
  const tt = ensureTooltip();
  if(!st){ tt.classList.add('hidden'); return; }
  const c = getCountry(st.countries, countryId);
  if(!c){ tt.classList.add('hidden'); return; }
  const p = getProduct(window.__uiSelectedProduct || 'consumer');
  const supply = st.marketSupply?.[c.id]?.[p.id] || c.demand[p.id];
  const price = calcMarketPrice(c, p.id, supply);
  const demand = calcDemandUnits(c, p.id, price, st);
  const hasFactory = st.factories.some(f=>f.countryId===c.id);
  const inv = (st.inventory[c.id]?.[p.id]||0);
  const share = countryMarketShare(st, c.id);
  const macroName = MACRO_REGIONS[c.macroRegion]?.name || c.macroRegion;
  const ev = (st.activeEvents||[]).filter(ev=>ev.countryId===c.id || (ev.scope==='macroRegion' && ev.macroRegion===c.macroRegion) || ev.scope==='global');
  tt.innerHTML = \`<div class="tt-title">\${escapeHtml(c.name)}</div>
    <div class="tt-row"><span>\${escapeHtml(macroName)}</span><span>\${c.landlocked?'без выхода к морю':'есть выход к морю'}</span></div>
    <div class="tt-row"><span>\${p.icon} \${escapeHtml(p.name)}</span><span>цена $\${price.toFixed(0)}</span></div>
    <div class="tt-row"><span>Спрос / склад</span><span>\${demand} / \${inv} ед.</span></div>
    <div class="tt-row"><span>Налог / пошлина</span><span>\${(c.taxRate*100).toFixed(0)}% / \${(c.tariffRate*100).toFixed(0)}%</span></div>
    <div class="tt-row"><span>Ваша доля</span><span>\${(share*100).toFixed(1)}%</span></div>
    \${hasFactory?'<div class="tt-badge good">🏭 Ваша фабрика</div>':''}
    \${ev.length?'<div class="tt-badge bad">⚡ Активное событие</div>':''}\`;
  tt.classList.remove('hidden');
  moveCountryTooltip(e);
}`;
const neu = `function showCountryTooltip(countryId, e){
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
}`;
if(!s.includes(old)){ console.log('NOT FOUND'); process.exit(1); }
fs.writeFileSync('D:/economy/global-exporter/js/ui.js', s.replace(old, neu), 'utf8');
console.log('ok');
