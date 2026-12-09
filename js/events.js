export const EVENT_TEMPLATES = [
  { id:'port_strike', title:'Забастовка в портах', text:'Порты страны {place} перегружены. Морская доставка в/из страны: +{pct}% к стоимости на {dur} ход(а).',
    kind:'logistics', effect:{ type:'seaCostMult', mult:1.5, duration:2 }, weight:1.1, scope:'country' },
  { id:'fuel_spike', title:'Скачок цен на топливо', text:'Мировые издержки перевозок выросли. Стоимость всех перевозок +{pct}% на {dur} ход(а).',
    kind:'logistics', effect:{ type:'allLogisticsMult', mult:1.25, duration:2 }, weight:1.0, scope:'global' },
  { id:'tech_boom', title:'Бум спроса на технику', text:'Спрос на технику в {place} вырос на {pct}% на {dur} ход(а).',
    kind:'demand', effect:{ type:'demandMult', product:'tech', mult:1.35, duration:2 }, weight:0.9, scope:'country' },
  { id:'raw_shortage', title:'Дефицит сырья', text:'Сырьё дорожает в {place}: себестоимость сырья +{pct}% на {dur} ход(а).',
    kind:'supply', effect:{ type:'rawCostMult', mult:1.3, duration:2 }, weight:0.9, scope:'country' },
  { id:'tax_break', title:'Налоговые каникулы', text:'Власти ({place}) снизили налог на прибыль на {pct}% на {dur} ход(а).',
    kind:'policy', effect:{ type:'taxMult', mult:0.6, duration:2 }, weight:0.7, scope:'country' },
  { id:'tariff_hike', title:'Торговые пошлины', text:'{place}: импортные пошлины выросли на {pct}% на {dur} ход(а).',
    kind:'policy', effect:{ type:'tariffMult', mult:1.6, duration:3 }, weight:0.9, scope:'country' },
  { id:'quality_scandal', title:'Проверка качества', text:'Партии в {place} проверяются дольше: штраф/потери +$15 за проданную единицу на {dur} ход(а).',
    kind:'risk', effect:{ type:'sellPenalty', amount:15, duration:2 }, weight:0.6, scope:'country' },
  { id:'local_boom', title:'Рост потребления', text:'Потребительские товары в {place} продаются активнее (+{pct}%) на {dur} ход(а).',
    kind:'demand', effect:{ type:'demandMult', product:'consumer', mult:1.25, duration:2 }, weight:0.9, scope:'country' },

  // Macro-region events
  { id:'regional_logistics', title:'Логистический кризис', text:'Логистический кризис в регионе {place}: все перевозки внутри/в/из региона +{pct}% на {dur} ход(а).',
    kind:'logistics', effect:{ type:'allLogisticsMult', mult:1.35, duration:2 }, weight:0.7, scope:'macroRegion' },
  { id:'regional_boom', title:'Региональный бум потребления', text:'Бум потребления в регионе {place}: спрос на потребительские товары +{pct}% на {dur} ход(а).',
    kind:'demand', effect:{ type:'demandMult', product:'consumer', mult:1.2, duration:2 }, weight:0.7, scope:'macroRegion' },
  { id:'regional_tech', title:'Техно-рывок региона', text:'Инвестиции в технологии в регионе {place}: спрос на технику +{pct}% на {dur} ход(а).',
    kind:'demand', effect:{ type:'demandMult', product:'tech', mult:1.25, duration:2 }, weight:0.55, scope:'macroRegion' },
  { id:'regional_energy', title:'Энергетический кризис', text:'Энергетический кризис в регионе {place}: себестоимость производства +{pct}% на {dur} ход(а).',
    kind:'supply', effect:{ type:'rawCostMult', mult:1.2, duration:2 }, weight:0.6, scope:'macroRegion' },
];

export function rollEvent(state, rng=Math.random){
  // every 2-3 turns
  if(state.turn < 2) return null;
  if(state.turn % 3 !== 0 && rng() > 0.45) return null;
  if(rng() > 0.75) return null;
  const industry = state.industryId || 'electronics';
  const biased = EVENT_TEMPLATES.map(t=>{
    let w = t.weight;
    if(industry==='electronics' && (t.id==='tech_boom' || t.id==='tariff_hike' || t.id==='port_strike' || t.id==='regional_tech')) w *= 1.6;
    if(industry==='clothing' && (t.id==='port_strike' || t.id==='local_boom' || t.id==='fuel_spike' || t.id==='regional_boom')) w *= 1.6;
    if(industry==='coffee' && (t.id==='raw_shortage' || t.id==='quality_scandal' || t.id==='tax_break' || t.id==='regional_energy')) w *= 1.5;
    return {...t, weight:w};
  });
  const tpl = weightedPick(biased, rng);

  let countryId = null;
  let macroRegion = null;
  let place = 'мир';

  if(tpl.scope === 'country'){
    // prefer countries where player has presence, else any
    const interesting = (state.countries||[]).filter(c => (state.inventory?.[c.id] && Object.values(state.inventory[c.id]).some(v=>v>0)) || state.factories?.some(f=>f.countryId===c.id) || state.shipments?.some(s=>s.from===c.id||s.to===c.id));
    const pool = (interesting.length && rng() < 0.75) ? interesting : state.countries;
    const c = pool[Math.floor(rng()*pool.length)];
    countryId = c?.id || null;
    place = c?.name || 'мир';
  } else if(tpl.scope === 'macroRegion'){
    const macros = [
      {id:'eu', name:'Европе'}, {id:'as', name:'Азии'}, {id:'na', name:'Северной Америке'},
      {id:'sa', name:'Южной Америке'}, {id:'af', name:'Африке'}, {id:'oc', name:'Океании'}
    ];
    const m = macros[Math.floor(rng()*macros.length)];
    macroRegion = m.id;
    place = m.name;
  } else {
    place = 'мире';
  }

  const duration = tpl.effect.duration;
  const pct = Math.round(Math.abs((tpl.effect.mult ? (tpl.effect.mult-1)*100 : (tpl.effect.amount||0)))) ;
  const ev = {
    id: tpl.id + '_' + Math.random().toString(36).slice(2,7),
    title: tpl.title,
    text: tpl.text.replace('{place}', place).replace('{pct}', String(pct)).replace('{dur}', String(duration)),
    kind: tpl.kind,
    scope: tpl.scope,
    countryId,
    macroRegion,
    effect: { ...tpl.effect },
    turnsLeft: duration,
    startedTurn: state.turn,
  };
  return ev;
}

function weightedPick(arr, rng){
  const total = arr.reduce((s,a)=>s+a.weight,0);
  let r = rng()*total;
  for(const a of arr){ r -= a.weight; if(r<=0) return a; }
  return arr[arr.length-1];
}

export function activeEventModifiers(state, countryId, context){
  // context: {productId, mode, phase:'logistics'|'demand'|'cogs'|'tax'|'tariff'|'sell', fromCountryId, toCountryId}
  let mods = { logisticsMult:1, demandMult:1, rawCostMult:1, taxMult:1, tariffMult:1, sellPenalty:0 };
  const country = (state.countries||[]).find(c=>c.id===countryId);
  const macro = country?.macroRegion || null;
  for(const ev of (state.activeEvents||[])){
    if(ev.turnsLeft<=0) continue;
    const e = ev.effect;
    const matchesCountry = !ev.countryId || ev.countryId === countryId;
    const matchesMacro = !ev.macroRegion || (macro && ev.macroRegion === macro);
    const applies = ev.scope === 'global' ? true : (ev.scope === 'macroRegion' ? matchesMacro : matchesCountry);

    // logistics: allow if either endpoint or country matches for country-scoped events; macro/global apply broadly
    if(e.type==='allLogisticsMult' && context.phase==='logistics'){
      if(ev.scope==='global' || matchesMacro || (ev.countryId && (ev.countryId===countryId || ev.countryId===context.fromCountryId || ev.countryId===context.toCountryId))) mods.logisticsMult *= e.mult;
    }
    if(e.type==='seaCostMult' && context.phase==='logistics' && context.mode==='sea'){
      if(ev.scope==='global' || matchesMacro || (ev.countryId && (ev.countryId===countryId || ev.countryId===context.fromCountryId || ev.countryId===context.toCountryId))) mods.logisticsMult *= e.mult;
    }
    if(e.type==='demandMult' && context.phase==='demand' && e.product===context.productId && applies) mods.demandMult *= e.mult;
    if(e.type==='rawCostMult' && context.phase==='cogs' && applies) mods.rawCostMult *= e.mult;
    if(e.type==='taxMult' && context.phase==='tax' && applies) mods.taxMult *= e.mult;
    if(e.type==='tariffMult' && context.phase==='tariff' && applies) mods.tariffMult *= e.mult;
    if(e.type==='sellPenalty' && context.phase==='sell' && applies) mods.sellPenalty += e.amount;
  }
  return mods;
}
