export const EVENT_TEMPLATES = [
  { id:'port_strike', title:'Забастовка в портах', text:'Порты региона {region} перегружены. Морская доставка в/из региона: +{pct}% к стоимости на {dur} ход(а).',
    kind:'logistics', effect:{ type:'seaCostMult', mult:1.5, duration:2 }, weight:1.1, scope:'region' },
  { id:'fuel_spike', title:'Скачок цен на топливо', text:'Топливо подорожало глобально. Стоимость всех перевозок +{pct}% на {dur} ход(а).',
    kind:'logistics', effect:{ type:'allLogisticsMult', mult:1.25, duration:2 }, weight:1.0, scope:'global' },
  { id:'tech_boom', title:'Бум спроса на технику', text:'Спрос на технику в регионе {region} вырос на {pct}% на {dur} ход(а).',
    kind:'demand', effect:{ type:'demandMult', product:'tech', mult:1.35, duration:2 }, weight:0.9, scope:'region' },
  { id:'raw_shortage', title:'Дефицит сырья', text:'Сырьё дорожает в регионе {region}: себестоимость сырья +{pct}% на {dur} ход(а).',
    kind:'supply', effect:{ type:'rawCostMult', mult:1.3, duration:2 }, weight:0.9, scope:'region' },
  { id:'tax_break', title:'Налоговые каникулы', text:'Регион {region} снижает налог на прибыль на {pct}% на {dur} ход(а).',
    kind:'policy', effect:{ type:'taxMult', mult:0.6, duration:2 }, weight:0.7, scope:'region' },
  { id:'tariff_hike', title:'Торговые пошлины', text:'Регион {region} повысил импортные пошлины на {pct}% на {dur} ход(а).',
    kind:'policy', effect:{ type:'tariffMult', mult:1.6, duration:3 }, weight:0.9, scope:'region' },
  { id:'quality_scandal', title:'Проверка качества', text:'Партии в регионе {region} проверяются строже: потери/штрафы +$15 за проданный юнит на {dur} ход(а).',
    kind:'risk', effect:{ type:'sellPenalty', amount:15, duration:2 }, weight:0.6, scope:'region' },
  { id:'local_boom', title:'Рост потребления', text:'Потребительские товары в регионе {region} пользуются спросом (+{pct}%) на {dur} ход(а).',
    kind:'demand', effect:{ type:'demandMult', product:'consumer', mult:1.25, duration:2 }, weight:0.9, scope:'region' },
];

export function rollEvent(state, rng=Math.random){
  // every 2-3 turns
  if(state.turn < 2) return null;
  if(state.turn % 3 !== 0 && rng() > 0.45) return null;
  if(rng() > 0.75) return null;
  const industry = state.industryId || 'electronics';
  const biased = EVENT_TEMPLATES.map(t=>{
    let w = t.weight;
    if(industry==='electronics' && (t.id==='tech_boom' || t.id==='tariff_hike' || t.id==='port_strike')) w *= 1.6;
    if(industry==='clothing' && (t.id==='port_strike' || t.id==='local_boom' || t.id==='fuel_spike')) w *= 1.6;
    if(industry==='coffee' && (t.id==='raw_shortage' || t.id==='quality_scandal' || t.id==='tax_break')) w *= 1.5;
    return {...t, weight:w};
  });
  const tpl = weightedPick(biased, rng);
  const region = tpl.scope === 'region' ? state.regions[Math.floor(rng()*state.regions.length)] : null;
  const duration = tpl.effect.duration;
  const pct = Math.round(Math.abs((tpl.effect.mult ? (tpl.effect.mult-1)*100 : (tpl.effect.amount||0)))) ;
  const ev = {
    id: tpl.id + '_' + Math.random().toString(36).slice(2,7),
    title: tpl.title,
    text: tpl.text.replace('{region}', region?.name || '???').replace('{pct}', String(pct)).replace('{dur}', String(duration)),
    kind: tpl.kind,
    regionId: region?.id || null,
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

export function activeEventModifiers(state, regionId, context){
  // context: {productId, mode, phase:'logistics'|'demand'|'cogs'|'tax'|'tariff'|'sell'}
  let mods = { logisticsMult:1, demandMult:1, rawCostMult:1, taxMult:1, tariffMult:1, sellPenalty:0 };
  for(const ev of (state.activeEvents||[])){
    if(ev.turnsLeft<=0) continue;
    if(ev.regionId && ev.regionId !== regionId && !(ev.effect.type==='allLogisticsMult')) continue;
    const e = ev.effect;
    if(e.type==='allLogisticsMult' && context.phase==='logistics') mods.logisticsMult *= e.mult;
    if(e.type==='seaCostMult' && context.phase==='logistics' && context.mode==='sea' && (!ev.regionId || ev.regionId===regionId || ev.regionId===context.fromRegionId || ev.regionId===context.toRegionId)) mods.logisticsMult *= e.mult;
    if(e.type==='demandMult' && context.phase==='demand' && e.product===context.productId && ev.regionId===regionId) mods.demandMult *= e.mult;
    if(e.type==='rawCostMult' && context.phase==='cogs' && ev.regionId===regionId) mods.rawCostMult *= e.mult;
    if(e.type==='taxMult' && context.phase==='tax' && ev.regionId===regionId) mods.taxMult *= e.mult;
    if(e.type==='tariffMult' && context.phase==='tariff' && ev.regionId===regionId) mods.tariffMult *= e.mult;
    if(e.type==='sellPenalty' && context.phase==='sell' && ev.regionId===regionId) mods.sellPenalty += e.amount;
  }
  return mods;
}
