import { PRODUCTS, TRANSPORT, COUNTRIES, FACTORY, WAREHOUSE } from './config.js';
import { activeEventModifiers } from './events.js';

export function getCountry(countries, id){ return countries.find(r=>r.id===id); }
export function getProduct(id){ return PRODUCTS.find(p=>p.id===id); }

const EURASIA_AFRICA = new Set(['eu','as','af']);
const AMERICAS = new Set(['na','sa']);

export function sameLandMass(a, b){
  if(!a || !b) return false;
  if(a.id === b.id) return true;
  return (EURASIA_AFRICA.has(a.macroRegion) && EURASIA_AFRICA.has(b.macroRegion))
      || (AMERICAS.has(a.macroRegion) && AMERICAS.has(b.macroRegion));
}

export function areNeighbors(aId, bId, countries){
  const a = getCountry(countries, aId);
  return !!a && a.neighbors.includes(bId);
}

export function getRoute(from, to, countries){
  if(from===to){
    const c = getCountry(countries, from);
    return {from,to,distanceKm:0,landConnected:true,sea:false,local:true,neighbor:false,fromCountry:c,toCountry:c};
  }
  const a = getCountry(countries, from);
  const b = getCountry(countries, to);
  if(!a || !b) return null;
  // The SVG world (2000x857) wraps around horizontally: use the shortest
  // circular distance along X so routes across the Pacific (e.g. USA — Japan/China) are correct.
  const WORLD_W = 2000;
  const dxAbs = Math.abs((a.x||0) - (b.x||0));
  const dx = Math.min(dxAbs, WORLD_W - dxAbs);
  const dy = (a.y||0) - (b.y||0);
  // SVG 2000x857 ~ world map. 1px ~ 20km (rough calibration).
  const distanceKm = Math.max(120, Math.round(Math.hypot(dx,dy) * 20));
  const neighbor = a.neighbors.includes(to);
  const landConnected = sameLandMass(a,b);
  const sea = !!(a.infra.port && b.infra.port && !a.landlocked && !b.landlocked);
  return {from,to,distanceKm,landConnected,sea,local:false,neighbor,fromCountry:a,toCountry:b};
}

export function allowedTransports(fromId, toId, countries){
  if(fromId===toId){
    return ['truck','rail','air'].filter(m => hasInfra(countries, fromId, m));
  }
  const route = getRoute(fromId,toId,countries);
  if(!route) return [];
  const modes = [];
  for(const [k] of Object.entries(TRANSPORT)){
    if(!hasInfra(countries, fromId, k) || !hasInfra(countries, toId, k)) continue;
    if(k === 'sea'){ if(route.sea) modes.push(k); }
    else if(k === 'rail' || k === 'truck'){ if(route.landConnected) modes.push(k); }
    else if(k === 'air'){ modes.push(k); }
  }
  return modes;
}

function hasInfra(countries, countryId, mode){
  const r = getCountry(countries, countryId);
  if(!r) return false;
  return TRANSPORT[mode].needs.every(n => r.infra[n]);
}

export function calcCOGS(country, product, factoryLevel=1, wear=0, state=null){
  const wearPenalty = 1 + Math.min(FACTORY.maxWearPenalty, wear) * 0.8;
  const scale = 1 - Math.min(0.12, (factoryLevel-1)*0.02);
  const ev = state ? activeEventModifiers(state, country.id, {phase:'cogs', productId:product.id}) : {rawCostMult:1};
  const mats = country.rawMat * (product.bulk) * 1.0 * ev.rawCostMult;
  const labor = country.labor * (0.6 + 0.4*product.bulk);
  const energy = country.energy * (0.7 + 0.3*product.bulk);
  const overhead = 18 * factoryLevel * 0.15;
  return +(((mats + labor + energy + overhead) * wearPenalty * scale).toFixed(2));
}

export function calcLogisticsCost(fromId, toId, mode, units, countries, state=null){
  if(units<=0) return 0;
  if(fromId===toId){
    const t = TRANSPORT[mode] || TRANSPORT.truck;
    return +(units * t.costPer1000km * 0.15).toFixed(2);
  }
  const route = getRoute(fromId,toId,countries);
  if(!route) return Infinity;
  const t = TRANSPORT[mode];
  if(!t) return Infinity;
  const ev = state ? activeEventModifiers(state, toId, {phase:'logistics', mode, fromCountryId:fromId, toCountryId:toId}) : {logisticsMult:1};
  const distanceFactor = route.distanceKm / 1000;
  const trips = Math.ceil(units / t.capacity);
  const perTripBase = 120 * distanceFactor;
  const variable = units * t.costPer1000km * distanceFactor;
  let cost = ((perTripBase * trips) + variable) * ev.logisticsMult;
  if(route.neighbor && (mode==='truck' || mode==='rail')) cost *= 0.72;
  return +(cost.toFixed(2));
}

export function calcTariffCost(fromCountry, toCountry, product, units, cogsPerUnit, state=null){
  if(fromCountry.id === toCountry.id) return 0;
  const baseValue = cogsPerUnit * units;
  const ev = state ? activeEventModifiers(state, toCountry.id, {phase:'tariff', productId:product.id}) : {tariffMult:1};
  let rate = toCountry.tariffRate * product.tariffSensitivity * ev.tariffMult;
  // light trade facilitation for same macro region
  if(fromCountry.macroRegion === toCountry.macroRegion) rate *= 0.7;
  // land neighbors get a small border-trade discount
  if(fromCountry.neighbors.includes(toCountry.id)) rate *= 0.85;
  return +(baseValue * rate).toFixed(2);
}

export function calcDeliveryTurns(fromId, toId, mode, countries){
  if(fromId===toId) return 0;
  const route = getRoute(fromId,toId,countries);
  if(!route) return Infinity;
  const t = TRANSPORT[mode];
  const distFactor = route.distanceKm / 6000;
  let turns = Math.max(0, Math.round(t.speedTurns + distFactor * (t.speedTurns + 0.5)));
  if(route.neighbor && (mode==='truck' || mode==='rail')) turns = Math.max(1, turns - 1);
  return turns;
}

export function calcDeliveryRisk(mode){ return TRANSPORT[mode]?.risk ?? 0.05; }

export function calcMarketPrice(country, productId, supplyUnits){
  const p = getProduct(productId);
  const demand = country.demand[productId];
  const base = country.basePrice[productId];
  const supply = Math.max(1, supplyUnits);
  const ratio = demand / supply;
  let price = base * Math.pow(ratio, 1 / p.elasticity);
  // общемировые события лиги: ценовые множители (например, топливный кризис)
  for(const ev of window.__globalEvents || []){
    if(ev.turnsLeft > 0 && ev.effect?.type === 'priceMult' && (!ev.product || ev.product === productId)) price *= ev.effect.mult;
  }
  return +clamp(price, base*0.45, base*2.2).toFixed(2);
}

export function calcDemandUnits(country, productId, price, state=null){
  const p = getProduct(productId);
  const baseDemand = country.demand[productId];
  const basePrice = country.basePrice[productId];
  const ev = state ? activeEventModifiers(state, country.id, {phase:'demand', productId}) : {demandMult:1};
  let demandMult = ev.demandMult || 1;
  // общемировые события лиги: множители спроса
  for(const ge of window.__globalEvents || []){
    if(ge.turnsLeft > 0 && ge.effect?.type === 'demandMult' && (!ge.effect.product || ge.effect.product === productId)) demandMult *= ge.effect.mult;
  }
  const rel = price / basePrice;
  const demand = baseDemand * Math.pow(1/rel, p.elasticity) * demandMult;
  return Math.max(0, Math.round(demand));
}

export function calcStorageCost(units, country){ return +(units * country.storageCost).toFixed(2); }
export function calcFactoryUpkeep(level){ return FACTORY.upkeepPerLevel * level; }
export function calcFactoryUpgradeCost(level){ return Math.round(FACTORY.buildCost * Math.pow(FACTORY.upgradeCostMult, level-1) * 0.7); }
export function calcProductionCapacity(level, wear){ return Math.max(10, Math.floor(FACTORY.baseCapacity * level * (1 - Math.min(FACTORY.maxWearPenalty, wear)))); }
export function clamp(v,min,max){ return Math.max(min, Math.min(max, v)); }

export function calcTurnPnL(state){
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

export function avgTaxRate(state){
  let total=0, w=0;
  for(const reg of state.countries){
    const sales = state.lastTurnReport.salesByCountry?.[reg.id] || 0;
    if(sales>0){
      const ev = activeEventModifiers(state, reg.id, {phase:'tax'});
      total += reg.taxRate * ev.taxMult * sales;
      w += sales;
    }
  }
  if(w>0) return total/w;
  // fallback: average over countries with factories or home
  const relevant = state.factories.length ? state.factories.map(f=>getCountry(state.countries,f.countryId)).filter(Boolean) : [getCountry(state.countries,state.homeCountryId)].filter(Boolean);
  const base = relevant.length ? relevant : state.countries.slice(0,10);
  return base.reduce((s,r)=>s + r.taxRate * activeEventModifiers(state,r.id,{phase:'tax'}).taxMult,0)/base.length;
}

export function estimateUnitProfit(state, fromCountryId, toCountryId, productId, mode, units=1){
  const from = getCountry(state.countries, fromCountryId);
  const to = getCountry(state.countries, toCountryId);
  const product = getProduct(productId);
  if(!from || !to || !product) return null;
  const factory = state.factories.find(f=>f.countryId===fromCountryId);
  const level = factory?.level || 1;
  const wear = factory?.wear || 0;
  const cogs = calcCOGS(from, product, level, wear, state);
  const logistics = calcLogisticsCost(fromCountryId, toCountryId, mode, units, state.countries, state) / units;
  const tariff = calcTariffCost(from, to, product, units, cogs, state) / units;
  const supply = (state.marketSupply?.[toCountryId]?.[productId] || to.demand[productId]);
  const price = calcMarketPrice(to, productId, supply + units);
  const risk = fromCountryId === toCountryId ? 0 : calcDeliveryRisk(mode);
  // expected revenue per shipped unit accounts for cargo lost in transit
  const effectivePrice = price * (1 - risk);
  const taxRate = to.taxRate * activeEventModifiers(state,to.id,{phase:'tax'}).taxMult;
  const sellPenalty = activeEventModifiers(state,to.id,{phase:'sell',productId}).sellPenalty;
  // gross margin: deal profitability before taxes and penalties, net of expected loss
  const grossMargin = effectivePrice > 0 ? (effectivePrice - cogs - logistics - tariff) / effectivePrice : 0;
  const tax = Math.max(0, (effectivePrice - cogs - logistics - tariff - sellPenalty)) * taxRate;
  const profit = effectivePrice - cogs - logistics - tariff - tax - sellPenalty;
  const netMargin = effectivePrice > 0 ? (profit / effectivePrice) : 0;
  const turns = calcDeliveryTurns(fromCountryId, toCountryId, mode, state.countries);
  return {
    price:+price.toFixed(2),
    effectivePrice:+effectivePrice.toFixed(2),
    cogs:+cogs.toFixed(2),
    logistics:+logistics.toFixed(2),
    tariff:+tariff.toFixed(2),
    sellPenalty:+sellPenalty.toFixed(2),
    tax:+tax.toFixed(2),
    profit:+profit.toFixed(2),
    grossMargin,
    netMargin,
    margin:netMargin,
    turns,
    risk
  };
}

export function countryMarketShare(state, countryId){
  const rep = (state.lastTurnReport && Object.keys(state.lastTurnReport.salesByCountry||{}).length>0) ? state.lastTurnReport : (state.lastFinishedReport || state.lastTurnReport || {});
  const soldByPlayer = rep.playerSoldByCountry?.[countryId] || 0;
  const total = rep.totalSoldByCountry?.[countryId] || 0;
  if(total<=0) return 0;
  return soldByPlayer/total;
}

export function globalMarketShare(state){
  const rep = (state.lastTurnReport && Object.keys(state.lastTurnReport.salesByCountry||{}).length>0) ? state.lastTurnReport : (state.lastFinishedReport || state.lastTurnReport || {});
  let p=0,t=0;
  for(const c of state.countries){
    p += rep.playerSoldByCountry?.[c.id] || 0;
    t += rep.totalSoldByCountry?.[c.id] || 0;
  }
  return t>0 ? p/t : 0;
}

export function netWorth(state){
  const inventoryValue = inventoryUnitsValue(state);
  const baseFactoryCost = (state.industryId==='coffee') ? 80000 : (state.industryId==='clothing') ? 90000 : 140000;
  const factoryValue = state.factories.reduce((s,f)=> s + baseFactoryCost * 0.6 * f.level * (1-f.wear*0.5), 0);
  return state.cash + inventoryValue + factoryValue - (state.loan?.principal || 0);
}

export function inventoryUnitsValue(state){
  let sum=0;
  for(const c of state.countries){
    const inv = state.inventory[c.id];
    if(!inv) continue;
    for(const p of PRODUCTS){
      const qty = inv[p.id] || 0;
      if(!qty) continue;
      const parts = state.inventoryCostParts?.[c.id]?.[p.id];
      const unitCost = parts
        ? (parts.cogs || 0) + (parts.logistics || 0) + (parts.tariff || 0)
        : (state.inventoryCost?.[c.id]?.[p.id] || 0);
      sum += qty * unitCost;
    }
  }
  for(const sh of state.shipments){
    const unitCost = (typeof sh.unitCost === 'number')
      ? sh.unitCost
      : (sh.cogsPerUnit || 0) + (sh.logisticsPerUnit || 0) + (sh.tariffPerUnit || 0);
    sum += (sh.units || 0) * unitCost;
  }
  return sum;
}
