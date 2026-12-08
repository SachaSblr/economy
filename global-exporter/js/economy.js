import { PRODUCTS, TRANSPORT, ROUTES, REGIONS, FACTORY, WAREHOUSE } from './config.js';
import { activeEventModifiers } from './events.js';

export function getRegion(regions, id){ return regions.find(r=>r.id===id); }
export function getProduct(id){ return PRODUCTS.find(p=>p.id===id); }

export function getRoute(from, to){
  if(from===to) return {from,to,distanceKm:0,landConnected:true,sea:false,local:true};
  return ROUTES.find(r => (r.from===from && r.to===to) || (r.from===to && r.to===from)) || null;
}

export function allowedTransports(fromId, toId, regions){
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

export function calcCOGS(region, product, factoryLevel=1, wear=0, state=null){
  const wearPenalty = 1 + Math.min(FACTORY.maxWearPenalty, wear) * 0.8;
  const scale = 1 - Math.min(0.12, (factoryLevel-1)*0.02);
  const ev = state ? activeEventModifiers(state, region.id, {phase:'cogs', productId:product.id}) : {rawCostMult:1};
  const mats = region.rawMat * (product.bulk) * 1.0 * ev.rawCostMult;
  const labor = region.labor * (0.6 + 0.4*product.bulk);
  const energy = region.energy * (0.7 + 0.3*product.bulk);
  const overhead = 18 * factoryLevel * 0.15;
  return +(((mats + labor + energy + overhead) * wearPenalty * scale).toFixed(2));
}

export function calcLogisticsCost(fromId, toId, mode, units, regions, state=null){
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

export function calcTariffCost(fromRegion, toRegion, product, units, cogsPerUnit, state=null){
  if(fromRegion.id === toRegion.id) return 0;
  const baseValue = cogsPerUnit * units;
  const ev = state ? activeEventModifiers(state, toRegion.id, {phase:'tariff', productId:product.id}) : {tariffMult:1};
  const rate = toRegion.tariffRate * product.tariffSensitivity * ev.tariffMult;
  return +(baseValue * rate).toFixed(2);
}

export function calcDeliveryTurns(fromId, toId, mode){
  if(fromId===toId) return 0;
  const route = getRoute(fromId,toId);
  if(!route) return Infinity;
  const t = TRANSPORT[mode];
  const distFactor = route.distanceKm / 6000;
  return Math.max(0, Math.round(t.speedTurns + distFactor * (t.speedTurns + 0.5)));
}

export function calcDeliveryRisk(mode){ return TRANSPORT[mode]?.risk ?? 0.05; }

export function calcMarketPrice(region, productId, supplyUnits){
  const p = getProduct(productId);
  const demand = region.demand[productId];
  const base = region.basePrice[productId];
  const supply = Math.max(1, supplyUnits);
  const ratio = demand / supply;
  const price = base * Math.pow(ratio, 1 / p.elasticity);
  return +clamp(price, base*0.45, base*2.2).toFixed(2);
}

export function calcDemandUnits(region, productId, price, state=null){
  const p = getProduct(productId);
  const baseDemand = region.demand[productId];
  const basePrice = region.basePrice[productId];
  const ev = state ? activeEventModifiers(state, region.id, {phase:'demand', productId}) : {demandMult:1};
  const rel = price / basePrice;
  const demand = baseDemand * Math.pow(1/rel, p.elasticity) * ev.demandMult;
  return Math.max(0, Math.round(demand));
}

export function calcStorageCost(units, region){ return +(units * region.storageCost).toFixed(2); }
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

export function estimateUnitProfit(state, fromRegionId, toRegionId, productId, mode, units=1){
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

export function regionMarketShare(state, regionId){
  const rep = (state.lastTurnReport && Object.keys(state.lastTurnReport.salesByRegion||{}).length>0) ? state.lastTurnReport : (state.lastFinishedReport || state.lastTurnReport || {});
  const soldByPlayer = rep.playerSoldByRegion?.[regionId] || 0;
  const total = rep.totalSoldByRegion?.[regionId] || 0;
  if(total<=0) return 0;
  return soldByPlayer/total;
}

export function globalMarketShare(state){
  const rep = (state.lastTurnReport && Object.keys(state.lastTurnReport.salesByRegion||{}).length>0) ? state.lastTurnReport : (state.lastFinishedReport || state.lastTurnReport || {});
  let p=0,t=0;
  for(const reg of state.regions){
    p += rep.playerSoldByRegion?.[reg.id] || 0;
    t += rep.totalSoldByRegion?.[reg.id] || 0;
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
