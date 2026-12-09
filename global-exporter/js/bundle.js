"use strict";
(() => {

// ===== js/config.js =====
const GAME = {
  startYear: 2026,
  startQuarter: 1,
  startCash: 500000,
  unitKg: 100,
  winNetWorth: 10000000,
  winMarketShare: 0.5,
  bankruptTurns: 2,
};

const INDUSTRIES = [
  { id:'electronics', name:'Смартфоны / Электроника', icon:'📱', startCash: 500000, factoryCost: 140000, description:'Высокая маржа, волатильный спрос, чувствительность к пошлинам.',
    productFocus:['tech','consumer'], eventBias:'tech' },
  { id:'clothing', name:'Одежда / Текстиль', icon:'👕', startCash: 350000, factoryCost: 90000, description:'Быстрый оборот, ниже барьер входа, чувствительность к логистике и зарплатам.',
    productFocus:['consumer','raw'], eventBias:'clothing' },
  { id:'coffee', name:'Кофе / Продукты', icon:'☕', startCash: 300000, factoryCost: 80000, description:'Стабильный спрос, риск порчи, зависимость от сырья и пошлин.',
    productFocus:['raw','consumer'], eventBias:'food' },
];

const PRODUCTS = [
  { id: 'raw', name: 'Сырьё/ингредиенты', icon: '⛏️', basePrice: 120, volatility: 0.08, elasticity: 1.1, tariffSensitivity: 0.6, spoilage: 0.03, bulk: 1.2 },
  { id: 'consumer', name: 'Потреб. товары', icon: '📦', basePrice: 320, volatility: 0.12, elasticity: 1.5, tariffSensitivity: 1.0, spoilage: 0.015, bulk: 1.0 },
  { id: 'tech', name: 'Техника/премиум', icon: '💻', basePrice: 900, volatility: 0.22, elasticity: 1.9, tariffSensitivity: 1.3, spoilage: 0.004, bulk: 0.7 },
];

// capacity in units (100kg each), cost per unit per 1000km, speed turns, risk loss, infra needed
const TRANSPORT = {
  sea:   { id:'sea',   name:'Море',  icon:'🚢', capacity: 200, costPer1000km: 4,  speedTurns: 2, risk: 0.02,  needs:['port'] },
  rail:  { id:'rail',  name:'Ж/Д',   icon:'🚆', capacity: 120, costPer1000km: 6,  speedTurns: 1, risk: 0.008, needs:['rail'] },
  truck: { id:'truck', name:'Авто',  icon:'🚚', capacity: 40,  costPer1000km: 14, speedTurns: 1, risk: 0.015, needs:['road'] },
  air:   { id:'air',   name:'Авиа',  icon:'✈️', capacity: 20,  costPer1000km: 55, speedTurns: 0, risk: 0.005, needs:['airport'] },
};

const REGIONS = [
  { id:'eu', name:'Европа',        continent:'Европа',       x:1035, y:170, labelX:1035, labelY:150, color:'#4a90d9',
    demand:{raw:180,consumer:220,tech:160}, demandGrowth:{raw:0.01,consumer:0.015,tech:0.02},
    basePrice:{raw:130,consumer:350,tech:980}, taxRate:0.22, tariffRate:0.05,
    labor:55, energy:35, rawMat:40, inflation:0.02, fxRisk:0.01, storageCost:2.0, infra:{port:true,rail:true,road:true,airport:true}, stability:0.95 },
  { id:'as', name:'Азия',          continent:'Азия',         x:1433,y:289, labelX:1433,labelY:290, color:'#e6a23c',
    demand:{raw:260,consumer:300,tech:240}, demandGrowth:{raw:0.02,consumer:0.025,tech:0.03},
    basePrice:{raw:110,consumer:300,tech:860}, taxRate:0.18, tariffRate:0.07,
    labor:25, energy:30, rawMat:30, inflation:0.03, fxRisk:0.02, storageCost:1.4, infra:{port:true,rail:true,road:true,airport:true}, stability:0.9 },
  { id:'na', name:'Сев. Америка',  continent:'Сев. Америка', x:520, y:235, labelX:520, labelY:230, color:'#67c23a',
    demand:{raw:160,consumer:260,tech:210}, demandGrowth:{raw:0.008,consumer:0.012,tech:0.02},
    basePrice:{raw:125,consumer:340,tech:960}, taxRate:0.21, tariffRate:0.04,
    labor:60, energy:25, rawMat:38, inflation:0.02, fxRisk:0.005, storageCost:1.8, infra:{port:true,rail:true,road:true,airport:true}, stability:0.96 },
  { id:'sa', name:'Юж. Америка',   continent:'Юж. Америка',  x:658, y:639, labelX:658, labelY:639, color:'#50c878',
    demand:{raw:140,consumer:120,tech:70},  demandGrowth:{raw:0.015,consumer:0.02,tech:0.025},
    basePrice:{raw:115,consumer:310,tech:920}, taxRate:0.25, tariffRate:0.09,
    labor:22, energy:28, rawMat:25, inflation:0.05, fxRisk:0.05, storageCost:1.2, infra:{port:true,rail:true,road:true,airport:true}, stability:0.82 },
  { id:'af', name:'Африка',        continent:'Африка',       x:1090,y:490, labelX:1090,labelY:490, color:'#f39c12',
    demand:{raw:120,consumer:100,tech:50},  demandGrowth:{raw:0.02,consumer:0.03,tech:0.035},
    basePrice:{raw:135,consumer:360,tech:1050}, taxRate:0.28, tariffRate:0.11,
    labor:15, energy:32, rawMat:20, inflation:0.06, fxRisk:0.07, storageCost:1.1, infra:{port:true,rail:false,road:true,airport:true}, stability:0.75 },
  { id:'oc', name:'Океания',       continent:'Океания',      x:1716,y:655, labelX:1716,labelY:655, color:'#9b59b6',
    demand:{raw:70, consumer:90, tech:80},  demandGrowth:{raw:0.01,consumer:0.015,tech:0.02},
    basePrice:{raw:140,consumer:370,tech:1020}, taxRate:0.24, tariffRate:0.06,
    labor:58, energy:33, rawMat:45, inflation:0.02, fxRisk:0.015, storageCost:2.2, infra:{port:true,rail:true,road:true,airport:true}, stability:0.94 },
];

const ROUTES = [
  { from:'eu', to:'as', distanceKm: 6500, landConnected:true,  sea:true  },
  { from:'eu', to:'na', distanceKm: 6200, landConnected:false, sea:true  },
  { from:'eu', to:'sa', distanceKm: 9600, landConnected:false, sea:true  },
  { from:'eu', to:'af', distanceKm: 4200, landConnected:false, sea:true  },
  { from:'eu', to:'oc', distanceKm: 15000,landConnected:false, sea:true  },
  { from:'as', to:'na', distanceKm: 9800, landConnected:false, sea:true  },
  { from:'as', to:'sa', distanceKm: 17000,landConnected:false, sea:true  },
  { from:'as', to:'af', distanceKm: 8000, landConnected:false, sea:true  },
  { from:'as', to:'oc', distanceKm: 7000, landConnected:false, sea:true  },
  { from:'na', to:'sa', distanceKm: 7200, landConnected:true,  sea:true  },
  { from:'na', to:'af', distanceKm: 10500,landConnected:false, sea:true  },
  { from:'na', to:'oc', distanceKm: 12500,landConnected:false, sea:true  },
  { from:'sa', to:'af', distanceKm: 6800, landConnected:false, sea:true  },
  { from:'sa', to:'oc', distanceKm: 14000,landConnected:false, sea:true  },
  { from:'af', to:'oc', distanceKm: 11000,landConnected:false, sea:true  },
];

const FACTORY = {
  buildCost: 120000,
  baseCapacity: 80,
  upkeepPerLevel: 6000,
  upgradeCostMult: 1.6,
  wearPerTurn: 0.01,
  maxWearPenalty: 0.35,
};

const WAREHOUSE = {
  baseCapacity: 300,
  holdingCostPerUnit: 0.8,
};

const CREDIT = {
  amount: 200000,
  interestPerTurn: 0.10, // 10% per quarter
  minTurns: 2,
};

// ===== js/events.js =====
const EVENT_TEMPLATES = [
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

function rollEvent(state, rng=Math.random){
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

function activeEventModifiers(state, regionId, context){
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

// ===== js/economy.js =====

function getRegion(regions, id){ return regions.find(r=>r.id===id); }
function getProduct(id){ return PRODUCTS.find(p=>p.id===id); }

function getRoute(from, to){
  if(from===to) return {from,to,distanceKm:0,landConnected:true,sea:false,local:true};
  return ROUTES.find(r => (r.from===from && r.to===to) || (r.from===to && r.to===from)) || null;
}

function allowedTransports(fromId, toId, regions){
  if(fromId===toId){
    return ['truck','rail','air'].filter(m => hasInfra(regions, fromId, m));
  }
  const route = getRoute(fromId,toId);
  if(!route) return [];
  const modes = [];
  for(const [k] of Object.entries(TRANSPORT)){
    if(!hasInfra(regions, fromId, k) || !hasInfra(regions, toId, k)) continue;
    if(k === 'sea'){ if(route.sea) modes.push(k); }
    else if(k === 'rail' || k === 'truck'){ if(route.landConnected) modes.push(k); }
    else if(k === 'air'){ modes.push(k); }
  }
  return modes;
}

function hasInfra(regions, regionId, mode){
  const r = getRegion(regions, regionId);
  if(!r) return false;
  return TRANSPORT[mode].needs.every(n => r.infra[n]);
}

function calcCOGS(region, product, factoryLevel=1, wear=0, state=null){
  const wearPenalty = 1 + Math.min(FACTORY.maxWearPenalty, wear) * 0.8;
  const scale = 1 - Math.min(0.12, (factoryLevel-1)*0.02);
  const ev = state ? activeEventModifiers(state, region.id, {phase:'cogs', productId:product.id}) : {rawCostMult:1};
  const mats = region.rawMat * (product.bulk) * 1.0 * ev.rawCostMult;
  const labor = region.labor * (0.6 + 0.4*product.bulk);
  const energy = region.energy * (0.7 + 0.3*product.bulk);
  const overhead = 18 * factoryLevel * 0.15;
  return +(((mats + labor + energy + overhead) * wearPenalty * scale).toFixed(2));
}

function calcLogisticsCost(fromId, toId, mode, units, regions, state=null){
  if(units<=0) return 0;
  if(fromId===toId){
    const t = TRANSPORT[mode] || TRANSPORT.truck;
    return +(units * t.costPer1000km * 0.15).toFixed(2);
  }
  const route = getRoute(fromId,toId);
  if(!route) return Infinity;
  const t = TRANSPORT[mode];
  if(!t) return Infinity;
  const ev = state ? activeEventModifiers(state, toId, {phase:'logistics', mode, fromRegionId:fromId, toRegionId:toId}) : {logisticsMult:1};
  const distanceFactor = route.distanceKm / 1000;
  const trips = Math.ceil(units / t.capacity);
  const perTripBase = 120 * distanceFactor;
  const variable = units * t.costPer1000km * distanceFactor;
  return +(((perTripBase * trips) + variable) * ev.logisticsMult).toFixed(2);
}

function calcTariffCost(fromRegion, toRegion, product, units, cogsPerUnit, state=null){
  if(fromRegion.id === toRegion.id) return 0;
  const baseValue = cogsPerUnit * units;
  const ev = state ? activeEventModifiers(state, toRegion.id, {phase:'tariff', productId:product.id}) : {tariffMult:1};
  const rate = toRegion.tariffRate * product.tariffSensitivity * ev.tariffMult;
  return +(baseValue * rate).toFixed(2);
}

function calcDeliveryTurns(fromId, toId, mode){
  if(fromId===toId) return 0;
  const route = getRoute(fromId,toId);
  if(!route) return Infinity;
  const t = TRANSPORT[mode];
  const distFactor = route.distanceKm / 6000;
  return Math.max(0, Math.round(t.speedTurns + distFactor * (t.speedTurns + 0.5)));
}

function calcDeliveryRisk(mode){ return TRANSPORT[mode]?.risk ?? 0.05; }

function calcMarketPrice(region, productId, supplyUnits){
  const p = getProduct(productId);
  const demand = region.demand[productId];
  const base = region.basePrice[productId];
  const supply = Math.max(1, supplyUnits);
  const ratio = demand / supply;
  const price = base * Math.pow(ratio, 1 / p.elasticity);
  return +clamp(price, base*0.45, base*2.2).toFixed(2);
}

function calcDemandUnits(region, productId, price, state=null){
  const p = getProduct(productId);
  const baseDemand = region.demand[productId];
  const basePrice = region.basePrice[productId];
  const ev = state ? activeEventModifiers(state, region.id, {phase:'demand', productId}) : {demandMult:1};
  const rel = price / basePrice;
  const demand = baseDemand * Math.pow(1/rel, p.elasticity) * ev.demandMult;
  return Math.max(0, Math.round(demand));
}

function calcStorageCost(units, region){ return +(units * region.storageCost).toFixed(2); }
function calcFactoryUpkeep(level){ return FACTORY.upkeepPerLevel * level; }
function calcFactoryUpgradeCost(level){ return Math.round(FACTORY.buildCost * Math.pow(FACTORY.upgradeCostMult, level-1) * 0.7); }
function calcProductionCapacity(level, wear){ return Math.max(10, Math.floor(FACTORY.baseCapacity * level * (1 - Math.min(FACTORY.maxWearPenalty, wear)))); }
function clamp(v,min,max){ return Math.max(min, Math.min(max, v)); }

function calcTurnPnL(state){
  const r = state.lastTurnReport;
  const revenue = r.revenue;
  const cogs = r.cogs;
  const logistics = r.logistics;
  const tariffs = r.tariffs;
  const storage = r.storage;
  const upkeep = r.upkeep;
  const interest = r.interest || 0;
  const other = r.other || 0;
  const gross = revenue - cogs - logistics - tariffs;
  const operating = gross - storage - upkeep - interest - other;
  const tax = operating > 0 ? operating * avgTaxRate(state) : 0;
  const net = operating - tax;
  return { revenue, cogs, logistics, tariffs, storage, upkeep, interest, other, gross, operating, tax, net };
}

function avgTaxRate(state){
  let total=0, w=0;
  for(const reg of state.regions){
    const sales = state.lastTurnReport.salesByRegion?.[reg.id] || 0;
    if(sales>0){
      const ev = activeEventModifiers(state, reg.id, {phase:'tax'});
      total += reg.taxRate * ev.taxMult * sales;
      w += sales;
    }
  }
  if(w>0) return total/w;
  return state.regions.reduce((s,r)=>s + r.taxRate * activeEventModifiers(state,r.id,{phase:'tax'}).taxMult,0)/state.regions.length;
}

function estimateUnitProfit(state, fromRegionId, toRegionId, productId, mode, units=1){
  const from = getRegion(state.regions, fromRegionId);
  const to = getRegion(state.regions, toRegionId);
  const product = getProduct(productId);
  if(!from || !to || !product) return null;
  const factory = state.factories.find(f=>f.regionId===fromRegionId);
  const level = factory?.level || 1;
  const wear = factory?.wear || 0;
  const cogs = calcCOGS(from, product, level, wear, state);
  const logistics = calcLogisticsCost(fromRegionId, toRegionId, mode, units, state.regions, state) / units;
  const tariff = calcTariffCost(from, to, product, units, cogs, state) / units;
  const supply = (state.marketSupply?.[toRegionId]?.[productId] || to.demand[productId]);
  const price = calcMarketPrice(to, productId, supply + units);
  const taxRate = to.taxRate * activeEventModifiers(state,to.id,{phase:'tax'}).taxMult;
  const sellPenalty = activeEventModifiers(state,to.id,{phase:'sell',productId}).sellPenalty;
  const tax = Math.max(0, (price - cogs - logistics - tariff - sellPenalty)) * taxRate;
  const profit = price - cogs - logistics - tariff - tax - sellPenalty;
  const margin = price>0 ? (profit/price) : 0;
  const turns = calcDeliveryTurns(fromRegionId, toRegionId, mode);
  const risk = calcDeliveryRisk(mode);
  return { price:+price.toFixed(2), cogs:+cogs.toFixed(2), logistics:+logistics.toFixed(2), tariff:+tariff.toFixed(2), tax:+tax.toFixed(2), profit:+profit.toFixed(2), margin, turns, risk };
}

function regionMarketShare(state, regionId){
  const rep = (state.lastTurnReport && Object.keys(state.lastTurnReport.salesByRegion||{}).length>0) ? state.lastTurnReport : (state.lastFinishedReport || state.lastTurnReport || {});
  const soldByPlayer = rep.playerSoldByRegion?.[regionId] || 0;
  const total = rep.totalSoldByRegion?.[regionId] || 0;
  if(total<=0) return 0;
  return soldByPlayer/total;
}

function globalMarketShare(state){
  const rep = (state.lastTurnReport && Object.keys(state.lastTurnReport.salesByRegion||{}).length>0) ? state.lastTurnReport : (state.lastFinishedReport || state.lastTurnReport || {});
  let p=0,t=0;
  for(const reg of state.regions){
    p += rep.playerSoldByRegion?.[reg.id] || 0;
    t += rep.totalSoldByRegion?.[reg.id] || 0;
  }
  return t>0 ? p/t : 0;
}

function netWorth(state){
  const inventoryValue = inventoryUnitsValue(state);
  const baseFactoryCost = (state.industryId==='coffee') ? 80000 : (state.industryId==='clothing') ? 90000 : 140000;
  const factoryValue = state.factories.reduce((s,f)=> s + baseFactoryCost * 0.6 * f.level * (1-f.wear*0.5), 0);
  return state.cash + inventoryValue + factoryValue - (state.loan?.principal || 0);
}

function inventoryUnitsValue(state){
  let sum=0;
  for(const reg of state.regions){
    const inv = state.inventory[reg.id] || {};
    for(const p of PRODUCTS){
      const qty = inv[p.id] || 0;
      sum += qty * reg.basePrice[p.id] * 0.7;
    }
  }
  for(const sh of state.shipments){
    const to = getRegion(state.regions, sh.to);
    const p = getProduct(sh.productId);
    if(to && p) sum += sh.units * to.basePrice[p.id] * 0.7;
  }
  return sum;
}

// ===== js/state.js =====

function deepClone(obj){ return JSON.parse(JSON.stringify(obj)); }

function createInitialState(homeRegionId, industryId){
  const regions = deepClone(REGIONS);
  const industry = INDUSTRIES.find(i=>i.id===industryId) || INDUSTRIES[0];
  const startCash = industry.startCash;
  const state = {
    turn: 1, year: GAME.startYear, quarter: GAME.startQuarter,
    cash: startCash,
    homeRegionId,
    industryId: industry.id,
    regions,
    factories: [],
    inventory: {},
    shipments: [],
    competitors: createCompetitors(regions),
    marketSupply: {},
    lastTurnReport: emptyReport(),
    history: [],
    log: [],
    selectedRegionId: homeRegionId,
    gameOver: null,
    activeEvents: [],
    pendingEvent: null,
    loan: null, // {principal, interestPerTurn, takenTurn}
    insolventTurns: 0,
    _turnProduced: {},
  };
  for(const r of regions){
    state.inventory[r.id] = {};
    for(const p of PRODUCTS) state.inventory[r.id][p.id] = 0;
  }
  const factoryCost = industry.factoryCost;
  state.factories.push({ regionId: homeRegionId, level: 1, wear: 0 });
  state.cash -= factoryCost; // first factory bought
  recomputeMarketSupply(state);
  addLog(state, `Компания "${industry.name}" основана в регионе ${getRegion(regions, homeRegionId).name}.`, 'good');
  addLog(state, `Стартовый капитал: $${fmt(startCash)}. Первая фабрика построена (-$${fmt(factoryCost)}).`, 'info');
  addLog(state, `Единица товара = 100 кг. Ход = квартал.`, 'info');
  return state;
}

function createCompetitors(regions){
  return [
    { id:'nova', name:'NovaTrade', aggression:0.35, share:{ eu:0.25, as:0.20, na:0.30, sa:0.15, af:0.10, oc:0.20 } },
    { id:'orion', name:'Orion Logistics', aggression:0.25, share:{ eu:0.20, as:0.25, na:0.15, sa:0.20, af:0.15, oc:0.15 } },
  ];
}

function emptyReport(){
  return { revenue:0,cogs:0,logistics:0,tariffs:0,storage:0,upkeep:0,interest:0,other:0,net:0,tax:0,
    salesByRegion:{}, playerSoldByRegion:{}, totalSoldByRegion:{}, details:[] };
}

function addLog(state, text, type='info'){
  state.log.unshift({ turn: state.turn, text, type, ts: Date.now() });
  if(state.log.length>120) state.log.length=120;
}

function industryFactoryCost(state){
  const ind = INDUSTRIES.find(i=>i.id===state.industryId) || INDUSTRIES[0];
  return ind.factoryCost;
}

function buildFactory(state, regionId){
  if(state.gameOver) return {ok:false, msg:'Игра завершена.'};
  if(state.factories.find(f=>f.regionId===regionId)) return {ok:false, msg:'В этом регионе уже есть фабрика.'};
  const cost = industryFactoryCost(state);
  if(state.cash < cost) return {ok:false, msg:'Недостаточно денег для строительства.'};
  state.cash -= cost;
  state.factories.push({regionId, level:1, wear:0});
  addLog(state, `Построена фабрика в регионе ${getRegion(state.regions,regionId).name} (-$${fmt(cost)}).`, 'info');
  return {ok:true};
}

function upgradeFactory(state, regionId){
  const f = state.factories.find(x=>x.regionId===regionId);
  if(!f) return {ok:false, msg:'Сначала постройте фабрику.'};
  const cost = calcFactoryUpgradeCostFor(f.level, state);
  if(state.cash < cost) return {ok:false, msg:'Недостаточно денег для улучшения.'};
  state.cash -= cost;
  f.level += 1;
  f.wear = Math.max(0, f.wear - 0.1);
  addLog(state, `Фабрика в ${getRegion(state.regions,regionId).name} улучшена до ур. ${f.level} (-$${fmt(cost)}).`, 'good');
  return {ok:true};
}

function calcFactoryUpgradeCostFor(level, state){
  const base = industryFactoryCost(state);
  // base cost scaled for upgrades
  return Math.round(base * Math.pow(FACTORY.upgradeCostMult, level-1) * 0.7);
}

function produce(state, regionId, productId, units){
  if(state.gameOver) return {ok:false, msg:'Игра завершена.'};
  units = Math.floor(Number(units));
  if(!(units>0)) return {ok:false, msg:'Укажите количество.'};
  const f = state.factories.find(x=>x.regionId===regionId);
  if(!f) return {ok:false, msg:'В регионе нет фабрики.'};
  const cap = calcProductionCapacity(f.level, f.wear);
  const used = state._turnProduced?.[regionId] || 0;
  const avail = cap - used;
  if(units > avail) return {ok:false, msg:`Недостаточно мощности. Доступно: ${avail} юн.`};
  const region = getRegion(state.regions, regionId);
  const product = getProduct(productId);
  const cogsPerUnit = calcCOGS(region, product, f.level, f.wear, state);
  const cost = cogsPerUnit * units;
  if(state.cash < cost) return {ok:false, msg:`Недостаточно денег. Нужно $${fmt(cost)}.`};
  state.cash -= cost;
  state.inventory[regionId][productId] = (state.inventory[regionId][productId]||0) + units;
  state._turnProduced = state._turnProduced || {};
  state._turnProduced[regionId] = used + units;
  state.lastTurnReport.cogs += cost;
  addLog(state, `Произведено ${units} юн. "${product.name}" в ${region.name} (себест. $${fmt(cogsPerUnit)}/юн, -$${fmt(cost)}).`, 'info');
  return {ok:true, cost, cogsPerUnit};
}

function ship(state, {from,to,productId,units,mode}){
  if(state.gameOver) return {ok:false, msg:'Игра завершена.'};
  units = Math.floor(Number(units));
  if(!(units>0)) return {ok:false,msg:'Укажите объём.'};
  if(from===to) return {ok:false,msg:'Выберите другой регион назначения.'};
  const inv = state.inventory[from]?.[productId] || 0;
  if(units > inv) return {ok:false,msg:`На складе только ${inv} юн.`};
  const allowed = allowedTransports(from,to,state.regions);
  if(!allowed.includes(mode)) return {ok:false,msg:`Транспорт "${TRANSPORT[mode]?.name||mode}" недоступен на этом маршруте.`};
  const fromR = getRegion(state.regions, from);
  const toR = getRegion(state.regions, to);
  const product = getProduct(productId);
  const factory = state.factories.find(f=>f.regionId===from);
  const cogsPerUnit = calcCOGS(fromR, product, factory?.level||1, factory?.wear||0, state);
  const logistics = calcLogisticsCost(from,to,mode,units,state.regions,state);
  const tariff = calcTariffCost(fromR,toR,product,units,cogsPerUnit,state);
  const totalShipCost = logistics + tariff;
  if(state.cash < totalShipCost) return {ok:false,msg:`Недостаточно денег на доставку/пошлину ($${fmt(totalShipCost)}).`};
  state.cash -= totalShipCost;
  state.inventory[from][productId] = inv - units;
  const eta = calcDeliveryTurns(from,to,mode);
  const risk = calcDeliveryRisk(mode);
  const shipment = { id: 'sh'+Math.random().toString(36).slice(2,8), from,to,productId,units,mode,etaTurns:eta, risk, cogsPerUnit, createdTurn: state.turn };
  state.shipments.push(shipment);
  state.lastTurnReport.logistics += logistics;
  state.lastTurnReport.tariffs += tariff;
  addLog(state, `Отправка ${units} юн. "${product.name}" ${fromR.name} → ${toR.name} (${TRANSPORT[mode].name}, ETA ${eta} ход., -$${fmt(totalShipCost)}).`, 'info');
  return {ok:true, shipment, logistics, tariff, eta};
}

function sellFromInventory(state, regionId, productId, units){
  units = Math.floor(Number(units));
  if(!(units>0)) return {ok:false,msg:'Укажите количество.'};
  const inv = state.inventory[regionId]?.[productId] || 0;
  if(units>inv) return {ok:false,msg:'Недостаточно товара на складе.'};
  const region = getRegion(state.regions, regionId);
  const product = getProduct(productId);
  const supply = state.marketSupply?.[regionId]?.[productId] || region.demand[productId];
  const price = calcMarketPrice(region, productId, supply);
  const demand = calcDemandUnits(region, productId, price, state);
  const canSell = Math.min(units, demand);
  if(canSell<=0) return {ok:false,msg:'Спрос насыщен по текущей цене.'};
  const revenue = canSell * price;
  // penalty from events
  let penalty = 0;
  for(const ev of (state.activeEvents||[])){
    if(ev.turnsLeft>0 && ev.regionId===regionId && ev.effect?.type==='sellPenalty') penalty += ev.effect.amount * canSell;
  }
  state.inventory[regionId][productId] = inv - canSell;
  state.cash += revenue - penalty;
  state.lastTurnReport.revenue += revenue;
  state.lastTurnReport.other += penalty;
  state.lastTurnReport.salesByRegion[regionId] = (state.lastTurnReport.salesByRegion[regionId]||0) + revenue;
  state.lastTurnReport.playerSoldByRegion[regionId] = (state.lastTurnReport.playerSoldByRegion[regionId]||0) + canSell;
  addLog(state, `Продано ${canSell} юн. "${product.name}" в ${region.name} по $${fmt(price)} (+$${fmt(revenue)}${penalty?`, штраф -$${fmt(penalty)}`:''}).`, 'good');
  return {ok:true, sold:canSell, price, revenue, penalty};
}

function takeLoan(state){
  if(state.gameOver) return {ok:false,msg:'Игра завершена.'};
  if(state.cash < 0) return {ok:false,msg:'Нельзя взять новый кредит при отрицательном балансе.'};
  if(state.loan && state.loan.principal > 0) return {ok:false,msg:'Сначала погасите текущий кредит.'};
  state.loan = { principal: CREDIT.amount, interestPerTurn: CREDIT.interestPerTurn, takenTurn: state.turn, minTurns: CREDIT.minTurns };
  state.cash += CREDIT.amount;
  addLog(state, `Взят кредит $${fmt(CREDIT.amount)} под ${(CREDIT.interestPerTurn*100).toFixed(0)}% за квартал.`, 'info');
  return {ok:true};
}

function repayLoan(state){
  if(!state.loan || state.loan.principal<=0) return {ok:false,msg:'Активного кредита нет.'};
  if(state.turn - state.loan.takenTurn < state.loan.minTurns) return {ok:false,msg:`Кредит можно погасить не раньше чем через ${state.loan.minTurns} хода после получения.`};
  if(state.cash < state.loan.principal) return {ok:false,msg:'Недостаточно денег для полного погашения.'};
  state.cash -= state.loan.principal;
  addLog(state, `Кредит погашен (-$${fmt(state.loan.principal)}).`, 'good');
  state.loan = null;
  return {ok:true};
}

function endTurn(state){
  if(state.gameOver) return state;
  const report = state.lastTurnReport;

  // 1. advance shipments
  const arrived = [];
  for(const sh of state.shipments){ sh.etaTurns -= 1; if(sh.etaTurns <= 0) arrived.push(sh); }
  state.shipments = state.shipments.filter(s=>s.etaTurns > 0);
  for(const sh of arrived){
    let lost = 0;
    for(let i=0;i<sh.units;i++){ if(Math.random() < sh.risk) lost++; }
    const delivered = sh.units - lost;
    if(delivered>0){ state.inventory[sh.to][sh.productId] = (state.inventory[sh.to][sh.productId]||0) + delivered; }
    const fromR = getRegion(state.regions, sh.from); const toR=getRegion(state.regions,sh.to);
    const prod = getProduct(sh.productId);
    if(lost>0) addLog(state, `Поставка ${fromR.name}→${toR.name} (${prod.name}): потеряно ${lost} из ${sh.units} юн.`, 'bad');
    else addLog(state, `Поставка прибыла: ${sh.units} юн. "${prod.name}" в ${toR.name}.`, 'good');
  }

  // 2. competitors
  const competitorSupply = {}; 
  for(const r of state.regions){ competitorSupply[r.id] = {}; for(const p of PRODUCTS) competitorSupply[r.id][p.id]=0; }
  for(const comp of state.competitors){
    for(const r of state.regions){
      const share = (comp.share[r.id] || 0.1);
      for(const p of PRODUCTS){
        const localSupply = (state.inventory[r.id][p.id]||0);
        const marketPrice = calcMarketPrice(r, p.id, Math.max(1, localSupply + r.demand[p.id]*share));
        const attract = marketPrice > r.basePrice[p.id] ? 1 + Math.min(0.15, (marketPrice/r.basePrice[p.id]-1)*comp.aggression) : 1 - Math.min(0.1, (1-marketPrice/r.basePrice[p.id])*comp.aggression*0.5);
        competitorSupply[r.id][p.id] += Math.max(0, Math.round(r.demand[p.id] * share * attract));
      }
    }
  }

  // 3. market clearing
  for(const r of state.regions){
    for(const p of PRODUCTS){
      const playerUnits = state.inventory[r.id][p.id] || 0;
      const compUnits = competitorSupply[r.id][p.id] || 0;
      const totalSupply = playerUnits + compUnits;
      const price = calcMarketPrice(r, p.id, totalSupply);
      const demand = calcDemandUnits(r, p.id, price, state);
      const totalSold = Math.min(demand, totalSupply);
      let playerSold = 0;
      if(totalSupply>0){
        playerSold = Math.min(playerUnits, Math.round(totalSold * (playerUnits/totalSupply)));
        if(compUnits===0) playerSold = Math.min(playerUnits, demand);
      }
      const revenue = playerSold * price;
      // sell penalty
      let penalty = 0;
      for(const ev of (state.activeEvents||[])){
        if(ev.turnsLeft>0 && ev.regionId===r.id && ev.effect?.type==='sellPenalty') penalty += ev.effect.amount * playerSold;
      }
      state.inventory[r.id][p.id] = playerUnits - playerSold;
      state.cash += revenue - penalty;
      report.revenue += revenue;
      report.other += penalty;
      report.salesByRegion[r.id] = (report.salesByRegion[r.id]||0) + revenue;
      report.playerSoldByRegion[r.id] = (report.playerSoldByRegion[r.id]||0) + playerSold;
      report.totalSoldByRegion[r.id] = (report.totalSoldByRegion[r.id]||0) + totalSold;

      for(const comp of state.competitors){
        const cur = comp.share[r.id] || 0.1;
        const leftoverRatio = playerUnits>0 ? (playerUnits-playerSold)/playerUnits : 0;
        const target = cur + (playerUnits===0 ? 0.01 : (leftoverRatio>0.4 ? -0.01 : 0.005));
        comp.share[r.id] = clamp(target, 0.05, 0.45);
      }
    }
  }

  // 4. storage & upkeep & wear
  for(const r of state.regions){
    let stored=0;
    for(const p of PRODUCTS) stored += state.inventory[r.id][p.id] || 0;
    const sc = calcStorageCost(stored, r);
    report.storage += sc;
    state.cash -= sc;
    for(const p of PRODUCTS){
      const qty = state.inventory[r.id][p.id] || 0;
      if(qty>0){
        const spoil = Math.floor(qty * p.spoilage);
        if(spoil>0){ state.inventory[r.id][p.id] = qty - spoil; addLog(state, `Порча на складе ${r.name}: -${spoil} юн. "${p.name}".`, 'bad'); }
      }
    }
  }
  for(const f of state.factories){
    const upkeep = calcFactoryUpkeep(f.level);
    report.upkeep += upkeep;
    state.cash -= upkeep;
    f.wear = Math.min(0.6, f.wear + FACTORY.wearPerTurn);
  }

  // 5. loan interest
  if(state.loan && state.loan.principal>0){
    const interest = state.loan.principal * state.loan.interestPerTurn;
    report.interest += interest;
    state.cash -= interest;
    addLog(state, `Проценты по кредиту: -$${fmt(interest)}.`, 'bad');
  }

  // 6. growth drift
  for(const r of state.regions){
    for(const p of PRODUCTS){
      r.demand[p.id] = Math.max(10, Math.round(r.demand[p.id] * (1 + r.demandGrowth[p.id])));
      r.basePrice[p.id] = +(r.basePrice[p.id] * (1 + r.inflation*0.25)).toFixed(2);
    }
  }

  // 7. PnL finalize
  const pnl = calcTurnPnL(state);
  report.net = pnl.net; report.tax = pnl.tax; report.gross = pnl.gross; report.operating = pnl.operating;
  if(pnl.tax > 0) state.cash -= pnl.tax;

  // 8. events
  for(const ev of (state.activeEvents||[])) ev.turnsLeft -= 1;
  state.activeEvents = (state.activeEvents||[]).filter(ev=>ev.turnsLeft>0);
  const newEvent = rollEvent(state, Math.random);
  if(newEvent){
    state.activeEvents.push(newEvent);
    state.pendingEvent = newEvent;
    addLog(state, `Событие: ${newEvent.title} — ${newEvent.text}`, 'bad');
  } else {
    state.pendingEvent = null;
  }

  // 9. history / snapshot
  recomputeMarketSupply(state);
  state.lastFinishedReport = {...report};
  const share = globalMarketShare(state);
  state.history.push({ turn: state.turn, label: labelFor(state.year,state.quarter), net: pnl.net, cash: state.cash, netWorth: netWorth(state), share });
  addLog(state, `${labelFor(state.year,state.quarter)} завершён. Чистая прибыль: ${pnl.net>=0?'+':''}$${fmt(pnl.net)}.`, pnl.net>=0?'good':'bad');

  // 10. advance time
  state.turn += 1; state.quarter += 1; if(state.quarter>4){ state.quarter=1; state.year+=1; }
  state._turnProduced = {};

  checkGameOver(state);
  state.lastTurnReport = emptyReport();
  return state;
}

function recomputeMarketSupply(state){
  state.marketSupply = {};
  for(const r of state.regions){
    state.marketSupply[r.id] = {};
    for(const p of PRODUCTS){
      const playerUnits = state.inventory[r.id][p.id] || 0;
      let comp = 0;
      for(const c of state.competitors) comp += Math.round(r.demand[p.id] * (c.share[r.id]||0.1));
      state.marketSupply[r.id][p.id] = playerUnits + comp;
    }
  }
}

function checkGameOver(state){
  const worth = netWorth(state);
  const share = globalMarketShare(state);
  if(worth >= GAME.winNetWorth){
    state.gameOver = {type:'win', reason:`Капитализация достигла $${fmt(worth)} (цель $${fmt(GAME.winNetWorth)}).`};
  } else if(share >= GAME.winMarketShare && state.turn > 4){
    state.gameOver = {type:'win', reason:`Доля мирового рынка ${(share*100).toFixed(1)}% (цель ${(GAME.winMarketShare*100)}%).`};
  } else {
    const obligations = nextTurnObligations(state);
    const liquid = state.cash + inventoryUnitsValue(state) * 0.7;
    const insolvent = state.cash < 0 || liquid < obligations;
    state.insolventTurns = insolvent ? (state.insolventTurns || 0) + 1 : 0;
    if(state.insolventTurns >= GAME.bankruptTurns){
      state.gameOver = {type:'lose', reason:`Банкротство: не хватает средств на обязательства ($${fmt(obligations)}) ${GAME.bankruptTurns} квартала подряд.`};
    }
  }
}

function nextTurnObligations(state){
  const upkeep = state.factories.reduce((s,f)=>s + calcFactoryUpkeep(f.level), 0);
  const interest = (state.loan && state.loan.principal > 0) ? state.loan.principal * state.loan.interestPerTurn : 0;
  return upkeep + interest;
}

function labelFor(year, quarter){ return `Q${quarter} ${year}`; }
function fmt(n){
  const abs = Math.abs(n);
  const sign = n<0?'-':'';
  if(abs >= 1_000_000) return sign + (abs/1_000_000).toFixed(2)+'M';
  if(abs >= 1_000) return sign + (abs/1_000).toFixed(1)+'k';
  return sign + Math.round(abs).toString();
}
function fmtMoney(n){ return (n<0?'-':'') + '$' + fmt(Math.abs(n)); }
function clamp(v,min,max){ return Math.max(min, Math.min(max, v)); }

// ===== js/ui.js =====

function initUI(handlers){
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

function bindMap(handlers){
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

function setMapHint(text){
  setText('map-hint', text);
}

function lockGameControls(locked){
  ['btn-next-turn','btn-credit','btn-ship','ship-from','ship-to','ship-product','ship-mode','ship-qty'].forEach(id=>{
    const el = document.getElementById(id);
    if(el) el.disabled = locked;
  });
  document.body.classList.toggle('game-locked', locked);
}

function renderStartMap(previewId){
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

function clearStartModeMap(){
  const svg = document.getElementById('world-svg');
  if(!svg) return;
  svg.classList.remove('start-mode');
  svg.querySelectorAll('.region[data-region]').forEach(group=>{
    group.classList.remove('selected','start-selectable','home','margin-good','margin-mid','margin-bad');
    group.style.removeProperty('fill');
    group.querySelectorAll('.land').forEach(path=>path.style.removeProperty('fill'));
  });
}

function resetSetupInspector(){
  setText('ins-region-name', '—');
  const box = document.getElementById('inspector');
  if(!box) return;
  box.innerHTML = `<div class="start-instruction">Шаг 1: Выберите стартовый регион на карте для строительства первой фабрики.</div>
    <div class="muted">Наведите курсор на регион, чтобы увидеть его стартовые условия, затем нажмите «Выбрать этот регион» или дважды кликните по региону.</div>`;
}

function renderSetupInspector(regionId, handlers){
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

function openIndustryModal(regionId, handlers){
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

function setupMap(state, handlers){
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

function refreshMap(state){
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

function renderAll(state, handlers){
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

function renderShipControls(state){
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

function showToast(msg, type='info'){
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast ' + (type==='bad'?'bad':type==='good'?'good':'');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(()=>el.classList.add('hidden'), 2600);
}

function showEventModal(ev){
  if(!ev) return;
  document.getElementById('event-title').textContent = ev.title;
  document.getElementById('event-text').textContent = ev.text;
  document.getElementById('event-effect').innerHTML = `<div class="pnl-row"><span>Тип</span><span>${escapeHtml(ev.kind)}</span></div>
    <div class="pnl-row"><span>Длительность</span><span>${ev.turnsLeft} ход(а)</span></div>
    <div class="pnl-row"><span>Масштаб</span><span>${ev.regionId ? 'Региональный' : 'Глобальный'}</span></div>`;
  document.getElementById('event-modal').classList.remove('hidden');
}

function showCreditModal(state){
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

function showGameOver(state){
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

function bindRestart(handler){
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

// ===== js/main.js =====

let state = null;
const startMode = { active: true, regionId: null };

function startGame(homeRegionId, industryId){
  state = createInitialState(homeRegionId, industryId);
  window.__gameState = state;
  startMode.active = false;
  startMode.regionId = null;
  clearStartModeMap();
  lockGameControls(false);
  setupMap(state, handlers);
  renderAll(state, handlers);
}

const handlers = {
  onStart(homeRegionId, industryId){
    startGame(homeRegionId, industryId);
  },
  onStartGame(regionId, industryId){
    document.getElementById('start-modal').classList.add('hidden');
    startGame(regionId, industryId);
  },
  onChooseRegion(id){
    const regionId = id || startMode.regionId;
    if(!startMode.active || !regionId) return;
    startMode.regionId = regionId;
    openIndustryModal(regionId, handlers);
  },
  onBackToMap(){
    document.getElementById('start-modal').classList.add('hidden');
  },
  onSelectRegion(id){
    if(startMode.active){
      startMode.regionId = id;
      renderStartMap(id);
      renderSetupInspector(id, handlers);
      return;
    }
    if(!state) return;
    state.selectedRegionId = id;
    renderAll(state, handlers);
  },
  onHoverRegion(id){
    if(!startMode.active) return;
    startMode.regionId = id;
    renderStartMap(id);
    renderSetupInspector(id, handlers);
  },
  onRegionDblClick(id){
    if(!startMode.active) return;
    startMode.regionId = id;
    openIndustryModal(id, handlers);
  },
  onEndTurn(){
    if(!state || state.gameOver) return;
    endTurn(state);
    window.__gameState = state;
    renderAll(state, handlers);
    if(state.pendingEvent) showEventModal(state.pendingEvent);
    if(state.gameOver){
      showGameOver(state);
    } else {
      const n = state.lastFinishedReport?.net ?? 0;
      showToast(`Ход завершён. Чистая прибыль: ${n>=0?'+':''}$${Math.round(n).toLocaleString('ru-RU')}`, n>=0?'good':'bad');
    }
  },
  onProduce({regionId, productId, units}){
    if(!state) return;
    const r = produce(state, regionId, productId, units);
    if(!r.ok) showToast(r.msg, 'bad'); else showToast(`Произведено: ${units} юн.`, 'good');
    renderAll(state, handlers);
  },
  onShip({from,to,productId,mode,units}){
    if(!state) return;
    const r = ship(state,{from,to,productId,mode,units});
    if(!r.ok) showToast(r.msg,'bad'); else showToast(`Партия отправлена. ETA ${r.eta} ход.`, 'good');
    renderAll(state, handlers);
  },
  onBuildFactory(){
    if(!state) return;
    const r = buildFactory(state, state.selectedRegionId);
    if(!r.ok) showToast(r.msg,'bad'); else showToast('Фабрика построена.', 'good');
    renderAll(state, handlers);
  },
  onUpgradeFactory(){
    if(!state) return;
    const r = upgradeFactory(state, state.selectedRegionId);
    if(!r.ok) showToast(r.msg,'bad'); else showToast('Фабрика улучшена.', 'good');
    renderAll(state, handlers);
  },
  onSell({regionId, productId, units}){
    if(!state) return;
    if(!regionId){ showToast('Выберите регион.', 'bad'); return; }
    const r = sellFromInventory(state, regionId, productId, units);
    if(!r.ok) showToast(r.msg,'bad'); else showToast(`Продано ${r.sold} юн. по $${r.price.toFixed(0)} (+$${Math.round(r.revenue).toLocaleString('ru-RU')})`, 'good');
    renderAll(state, handlers);
  },
  onOpenCredit(){
    if(!state) return;
    showCreditModal(state);
  },
  onTakeLoan(){
    if(!state) return;
    const r = takeLoan(state);
    if(!r.ok) showToast(r.msg,'bad'); else { showToast('Кредит получен: $200 000', 'good'); showCreditModal(state); }
    renderAll(state, handlers);
  },
  onRepayLoan(){
    if(!state) return;
    const r = repayLoan(state);
    if(!r.ok) showToast(r.msg,'bad'); else { showToast('Кредит погашен.', 'good'); showCreditModal(state); }
    renderAll(state, handlers);
  }
};

function enterStartMode(){
  state = null;
  window.__gameState = null;
  startMode.active = true;
  startMode.regionId = null;
  document.getElementById('gameover-modal').classList.add('hidden');
  document.getElementById('start-modal').classList.add('hidden');
  lockGameControls(true);
  setMapHint('Шаг 1: Выберите стартовый регион на карте для строительства первой фабрики');
  renderStartMap(null);
  resetSetupInspector();
}

function init(){
  initUI(handlers);
  bindMap(handlers);
  enterStartMode();
  bindRestart(()=>{
    enterStartMode();
  });
}

init();

})();
