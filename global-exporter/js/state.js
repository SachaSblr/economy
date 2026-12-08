import { GAME, PRODUCTS, REGIONS, TRANSPORT, FACTORY, WAREHOUSE, INDUSTRIES, CREDIT } from './config.js';
import { getRegion, getProduct, calcCOGS, calcLogisticsCost, calcTariffCost, calcDeliveryTurns, calcDeliveryRisk, calcMarketPrice, calcDemandUnits, calcStorageCost, calcFactoryUpkeep, calcProductionCapacity, calcTurnPnL, regionMarketShare, globalMarketShare, netWorth, allowedTransports, inventoryUnitsValue } from './economy.js';
import { rollEvent } from './events.js';

function deepClone(obj){ return JSON.parse(JSON.stringify(obj)); }

export function createInitialState(homeRegionId, industryId){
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

export function emptyReport(){
  return { revenue:0,cogs:0,logistics:0,tariffs:0,storage:0,upkeep:0,interest:0,other:0,net:0,tax:0,
    salesByRegion:{}, playerSoldByRegion:{}, totalSoldByRegion:{}, details:[] };
}

export function addLog(state, text, type='info'){
  state.log.unshift({ turn: state.turn, text, type, ts: Date.now() });
  if(state.log.length>120) state.log.length=120;
}

export function industryFactoryCost(state){
  const ind = INDUSTRIES.find(i=>i.id===state.industryId) || INDUSTRIES[0];
  return ind.factoryCost;
}

export function buildFactory(state, regionId){
  if(state.gameOver) return {ok:false, msg:'Игра завершена.'};
  if(state.factories.find(f=>f.regionId===regionId)) return {ok:false, msg:'В этом регионе уже есть фабрика.'};
  const cost = industryFactoryCost(state);
  if(state.cash < cost) return {ok:false, msg:'Недостаточно денег для строительства.'};
  state.cash -= cost;
  state.factories.push({regionId, level:1, wear:0});
  addLog(state, `Построена фабрика в регионе ${getRegion(state.regions,regionId).name} (-$${fmt(cost)}).`, 'info');
  return {ok:true};
}

export function upgradeFactory(state, regionId){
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

export function calcFactoryUpgradeCostFor(level, state){
  const base = industryFactoryCost(state);
  // base cost scaled for upgrades
  return Math.round(base * Math.pow(FACTORY.upgradeCostMult, level-1) * 0.7);
}

export function produce(state, regionId, productId, units){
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

export function ship(state, {from,to,productId,units,mode}){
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

export function sellFromInventory(state, regionId, productId, units){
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

export function takeLoan(state){
  if(state.gameOver) return {ok:false,msg:'Игра завершена.'};
  if(state.cash < 0) return {ok:false,msg:'Нельзя взять новый кредит при отрицательном балансе.'};
  if(state.loan && state.loan.principal > 0) return {ok:false,msg:'Сначала погасите текущий кредит.'};
  state.loan = { principal: CREDIT.amount, interestPerTurn: CREDIT.interestPerTurn, takenTurn: state.turn, minTurns: CREDIT.minTurns };
  state.cash += CREDIT.amount;
  addLog(state, `Взят кредит $${fmt(CREDIT.amount)} под ${(CREDIT.interestPerTurn*100).toFixed(0)}% за квартал.`, 'info');
  return {ok:true};
}

export function repayLoan(state){
  if(!state.loan || state.loan.principal<=0) return {ok:false,msg:'Активного кредита нет.'};
  if(state.turn - state.loan.takenTurn < state.loan.minTurns) return {ok:false,msg:`Кредит можно погасить не раньше чем через ${state.loan.minTurns} хода после получения.`};
  if(state.cash < state.loan.principal) return {ok:false,msg:'Недостаточно денег для полного погашения.'};
  state.cash -= state.loan.principal;
  addLog(state, `Кредит погашен (-$${fmt(state.loan.principal)}).`, 'good');
  state.loan = null;
  return {ok:true};
}

export function endTurn(state){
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

export function checkGameOver(state){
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

export function labelFor(year, quarter){ return `Q${quarter} ${year}`; }
export function fmt(n){
  const abs = Math.abs(n);
  const sign = n<0?'-':'';
  if(abs >= 1_000_000) return sign + (abs/1_000_000).toFixed(2)+'M';
  if(abs >= 1_000) return sign + (abs/1_000).toFixed(1)+'k';
  return sign + Math.round(abs).toString();
}
export function fmtMoney(n){ return (n<0?'-':'') + '$' + fmt(Math.abs(n)); }
export function clamp(v,min,max){ return Math.max(min, Math.min(max, v)); }
