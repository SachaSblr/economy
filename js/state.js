import { GAME, PRODUCTS, COUNTRIES, TRANSPORT, FACTORY, WAREHOUSE, INDUSTRIES, CREDIT, MACRO_REGIONS } from './config.js';
import { getCountry, getProduct, calcCOGS, calcLogisticsCost, calcTariffCost, calcDeliveryTurns, calcDeliveryRisk, calcMarketPrice, calcDemandUnits, calcStorageCost, calcFactoryUpkeep, calcProductionCapacity, calcTurnPnL, globalMarketShare, netWorth, allowedTransports, inventoryUnitsValue } from './economy.js';
import { rollEvent } from './events.js';

function deepClone(obj){ return JSON.parse(JSON.stringify(obj)); }

function ensureCostTracking(state){
  if(state._costTrackingReady) return;
  if(!state.inventoryCost) state.inventoryCost = {};
  if(!state.inventoryCostParts) state.inventoryCostParts = {};
  for(const c of state.countries){
    if(!state.inventoryCost[c.id]) state.inventoryCost[c.id] = {};
    if(!state.inventoryCostParts[c.id]) state.inventoryCostParts[c.id] = {};
    for(const p of PRODUCTS){
      if(typeof state.inventoryCost[c.id][p.id] !== 'number') state.inventoryCost[c.id][p.id] = 0;
      if(!state.inventoryCostParts[c.id][p.id]) state.inventoryCostParts[c.id][p.id] = {cogs:0, logistics:0, tariff:0};
    }
  }
  state._costTrackingReady = true;
}

function unitCostPartsAt(state, regionId, productId){
  const parts = state.inventoryCostParts?.[regionId]?.[productId];
  return parts
    ? {cogs:parts.cogs||0, logistics:parts.logistics||0, tariff:parts.tariff||0}
    : {cogs:0, logistics:0, tariff:0};
}

// Adds units to a warehouse and blends their per-unit cost basis (weighted average).
function addInventory(state, countryId, productId, units, parts){
  if(!(units>0)) return;
  ensureCostTracking(state);
  const prevQty = state.inventory[countryId][productId] || 0;
  const cur = unitCostPartsAt(state, countryId, productId);
  const newQty = prevQty + units;
  const mix = (oldV, addV)=> newQty>0 ? (oldV*prevQty + addV*units)/newQty : addV;
  const next = {
    cogs: mix(cur.cogs, parts.cogs||0),
    logistics: mix(cur.logistics, parts.logistics||0),
    tariff: mix(cur.tariff, parts.tariff||0)
  };
  state.inventoryCostParts[countryId][productId] = next;
  state.inventoryCost[countryId][productId] = next.cogs + next.logistics + next.tariff;
  state.inventory[countryId][productId] = newQty;
}

// Removes units from a warehouse, returning the per-unit cost basis that was stored.
function consumeInventory(state, countryId, productId, units){
  ensureCostTracking(state);
  const prevQty = state.inventory[countryId][productId] || 0;
  const parts = unitCostPartsAt(state, countryId, productId);
  const newQty = Math.max(0, prevQty - units);
  state.inventory[countryId][productId] = newQty;
  if(newQty === 0){
    state.inventoryCostParts[countryId][productId] = {cogs:0, logistics:0, tariff:0};
    state.inventoryCost[countryId][productId] = 0;
  }
  return parts;
}

export function createInitialState(homeCountryId, industryId){
  const countries = deepClone(COUNTRIES);
  const industry = INDUSTRIES.find(i=>i.id===industryId) || INDUSTRIES[0];
  const startCash = industry.startCash;
  const state = {
    turn: 1, year: GAME.startYear, quarter: GAME.startQuarter,
    cash: startCash,
    homeCountryId,
    industryId: industry.id,
    countries,
    factories: [],
    inventory: {},
    inventoryCost: {},
    inventoryCostParts: {},
    shipments: [],
    competitors: createCompetitors(countries),
    marketSupply: {},
    lastTurnReport: emptyReport(),
    history: [],
    log: [],
    selectedCountryId: homeCountryId,
    gameOver: null,
    activeEvents: [],
    pendingEvent: null,
    loan: null, // {principal, interestPerTurn, takenTurn}
    insolventTurns: 0,
    _turnProduced: {},
  };
  for(const c of countries){
    state.inventory[c.id] = { raw:0, consumer:0, tech:0 };
    state.inventoryCost[c.id] = { raw:0, consumer:0, tech:0 };
    state.inventoryCostParts[c.id] = {
      raw:{cogs:0, logistics:0, tariff:0},
      consumer:{cogs:0, logistics:0, tariff:0},
      tech:{cogs:0, logistics:0, tariff:0}
    };
  }
  state._costTrackingReady = true;
  const factoryCost = industry.factoryCost;
  state.factories.push({ countryId: homeCountryId, level: 1, wear: 0 });
  state.cash -= factoryCost; // first factory bought
  recomputeMarketSupply(state);
  addLog(state, `Компания "${industry.name}" основана в стране ${getCountry(countries, homeCountryId).name}.`, 'good');
  addLog(state, `Стартовый капитал: $${fmt(startCash)}. Первая фабрика построена (-$${fmt(factoryCost)}).`, 'info');
  addLog(state, `Единица товара = 100 кг. Ход = квартал. Кликните по любой стране на карте для торговли.`, 'info');
  return state;
}

function createCompetitors(countries){
  const specs = [
    { id:'nova',  name:'NovaTrade',        focus:'all',  aggression:0.34 },
    { id:'orion', name:'Orion Logistics',  focus:'na_eu',aggression:0.28 },
    { id:'atlas', name:'Atlas Heavy',      focus:'raw',  aggression:0.26 },
    { id:'silk',  name:'SilkWay Corp',     focus:'as',   aggression:0.30 },
  ];
  return specs.map(s=>{
    const share = {};
    for(const c of countries){
      let base = 0.10;
      if(s.focus==='as' && c.macroRegion==='as') base = 0.22;
      if(s.focus==='na_eu' && (c.macroRegion==='na' || c.macroRegion==='eu')) base = 0.20;
      if(s.focus==='raw' && (c.macroRegion==='af' || c.macroRegion==='sa')) base = 0.20;
      if(s.focus==='all') base = 0.12;
      // bigger/richer markets attract more competitor presence
      const marketSize = (c.demand.raw + c.demand.consumer + c.demand.tech) / 600;
      const v = base * (0.75 + Math.min(0.7, marketSize*0.25));
      share[c.id] = +clamp(v + (hashFloat(s.id+c.id)-0.5)*0.04, 0.04, 0.32).toFixed(3);
    }
    return { id:s.id, name:s.name, aggression:s.aggression, focus:s.focus, share };
  });
}

function hashFloat(str){
  let h = 2166136261;
  for(let i=0;i<str.length;i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h>>>0) % 1000) / 1000;
}

export function emptyReport(){
  return { revenue:0,cogs:0,logistics:0,tariffs:0,storage:0,upkeep:0,interest:0,other:0,net:0,tax:0,
    salesByCountry:{}, playerSoldByCountry:{}, totalSoldByCountry:{}, details:[] };
}

export function addLog(state, text, type='info'){
  state.log.unshift({ turn: state.turn, text, type, ts: Date.now() });
  if(state.log.length>160) state.log.length=160;
}

export function industryFactoryCost(state){
  const ind = INDUSTRIES.find(i=>i.id===state.industryId) || INDUSTRIES[0];
  return ind.factoryCost;
}

export function buildFactory(state, countryId){
  if(state.gameOver) return {ok:false, msg:'Игра завершена.'};
  if(state.factories.find(f=>f.countryId===countryId)) return {ok:false, msg:'В этой стране уже есть фабрика.'};
  const cost = industryFactoryCost(state);
  if(state.cash < cost) return {ok:false, msg:'Недостаточно денег для строительства.'};
  state.cash -= cost;
  state.factories.push({countryId, level:1, wear:0});
  addLog(state, `Построена фабрика в стране ${getCountry(state.countries,countryId).name} (-$${fmt(cost)}).`, 'info');
  return {ok:true};
}

export function upgradeFactory(state, countryId){
  const f = state.factories.find(x=>x.countryId===countryId);
  if(!f) return {ok:false, msg:'Сначала постройте фабрику.'};
  const cost = calcFactoryUpgradeCostFor(f.level, state);
  if(state.cash < cost) return {ok:false, msg:'Недостаточно денег для улучшения.'};
  state.cash -= cost;
  f.level += 1;
  f.wear = Math.max(0, f.wear - 0.1);
  addLog(state, `Фабрика в ${getCountry(state.countries,countryId).name} улучшена до ур. ${f.level} (-$${fmt(cost)}).`, 'good');
  return {ok:true};
}

export function calcFactoryUpgradeCostFor(level, state){
  const base = industryFactoryCost(state);
  // base cost scaled for upgrades
  return Math.round(base * Math.pow(FACTORY.upgradeCostMult, level-1) * 0.7);
}

export function produce(state, countryId, productId, units){
  if(state.gameOver) return {ok:false, msg:'Игра завершена.'};
  units = Math.floor(Number(units));
  if(!(units>0)) return {ok:false, msg:'Укажите количество.'};
  const f = state.factories.find(x=>x.countryId===countryId);
  if(!f) return {ok:false, msg:'В стране нет фабрики.'};
  const cap = calcProductionCapacity(f.level, f.wear);
  const used = state._turnProduced?.[countryId] || 0;
  const avail = cap - used;
  if(units > avail) return {ok:false, msg:`Недостаточно мощности. Доступно: ${avail} ед.`};
  const country = getCountry(state.countries, countryId);
  const product = getProduct(productId);
  const cogsPerUnit = calcCOGS(country, product, f.level, f.wear, state);
  const cost = cogsPerUnit * units;
  if(state.cash < cost) return {ok:false, msg:`Недостаточно денег. Нужно $${fmt(cost)}.`};
  state.cash -= cost;
  addInventory(state, countryId, productId, units, {cogs:cogsPerUnit, logistics:0, tariff:0});
  state._turnProduced = state._turnProduced || {};
  state._turnProduced[countryId] = used + units;
  addLog(state, `Произведено ${units} ед. "${product.name}" в ${country.name} (себест. $${fmt(cogsPerUnit)}/ед, -$${fmt(cost)}).`, 'info');
  return {ok:true, cost, cogsPerUnit};
}

export function ship(state, {from,to,productId,units,mode}){
  if(state.gameOver) return {ok:false, msg:'Игра завершена.'};
  units = Math.floor(Number(units));
  if(!(units>0)) return {ok:false,msg:'Укажите объём.'};
  if(from===to) return {ok:false,msg:'Выберите другую страну назначения.'};
  const inv = state.inventory[from]?.[productId] || 0;
  if(units > inv) return {ok:false,msg:`На складе только ${inv} ед.`};
  const allowed = allowedTransports(from,to,state.countries);
  if(!allowed.includes(mode)) return {ok:false,msg:`Транспорт "${TRANSPORT[mode]?.name||mode}" недоступен на этом маршруте.`};
  const fromR = getCountry(state.countries, from);
  const toR = getCountry(state.countries, to);
  const product = getProduct(productId);
  const factory = state.factories.find(f=>f.countryId===from);
  // use the stored cost basis of the goods being shipped (production + any prior delivery/tariff)
  const stored = unitCostPartsAt(state, from, productId);
  const priorLogistics = stored.logistics;
  const priorTariff = stored.tariff;
  let sourcedCogs = stored.cogs;
  if(sourcedCogs + priorLogistics + priorTariff <= 0){
    sourcedCogs = calcCOGS(fromR, product, factory?.level||1, factory?.wear||0, state);
  }
  const sourceUnitValue = sourcedCogs + priorLogistics + priorTariff;
  const logistics = calcLogisticsCost(from,to,mode,units,state.countries,state);
  const tariff = calcTariffCost(fromR,toR,product,units,sourceUnitValue,state);
  const totalShipCost = logistics + tariff;
  if(state.cash < totalShipCost) return {ok:false,msg:`Недостаточно денег на доставку/пошлину ($${fmt(totalShipCost)}).`};
  state.cash -= totalShipCost;
  consumeInventory(state, from, productId, units);
  const eta = calcDeliveryTurns(from,to,mode,state.countries);
  const risk = calcDeliveryRisk(mode);
  const cogsPerUnit = sourcedCogs;
  const logisticsPerUnit = priorLogistics + logistics / units;
  const tariffPerUnit = priorTariff + tariff / units;
  const unitCost = cogsPerUnit + logisticsPerUnit + tariffPerUnit;
  const shipment = {
    id: 'sh'+Math.random().toString(36).slice(2,8), from,to,productId,units,mode,etaTurns:eta, risk,
    cogsPerUnit, logisticsPerUnit, tariffPerUnit, unitCost, createdTurn: state.turn
  };
  state.shipments.push(shipment);
  addLog(state, `Отправлено ${units} ед. "${product.name}" ${fromR.name} → ${toR.name} (${TRANSPORT[mode].name}, ETA ${eta} ход., -$${fmt(totalShipCost)}).`, 'info');
  return {ok:true, shipment, logistics, tariff, eta};
}

export function sellFromInventory(state, countryId, productId, units){
  units = Math.floor(Number(units));
  if(!(units>0)) return {ok:false,msg:'Укажите количество.'};
  const inv = state.inventory[countryId]?.[productId] || 0;
  if(units>inv) return {ok:false,msg:'Недостаточно товара на складе.'};
  const country = getCountry(state.countries, countryId);
  const product = getProduct(productId);
  const supply = state.marketSupply?.[countryId]?.[productId] || country.demand[productId];
  const price = calcMarketPrice(country, productId, supply);
  const demand = calcDemandUnits(country, productId, price, state);
  const canSell = Math.min(units, demand);
  if(canSell<=0) return {ok:false,msg:'Спрос сейчас нулевой по текущей цене.'};
  const revenue = canSell * price;
  // penalty from events
  let penalty = 0;
  for(const ev of (state.activeEvents||[])){
    if(ev.turnsLeft>0 && ev.effect?.type==='sellPenalty' && (ev.countryId===countryId || (ev.scope==='macroRegion' && ev.macroRegion===country.macroRegion))) penalty += ev.effect.amount * canSell;
  }
  const report = state.lastTurnReport;
  const unitParts = consumeInventory(state, countryId, productId, canSell);
  // Accrual accounting: recognise cost of goods sold only when goods are sold.
  report.cogs += unitParts.cogs * canSell;
  report.logistics += unitParts.logistics * canSell;
  report.tariffs += unitParts.tariff * canSell;
  state.cash += revenue - penalty;
  report.revenue += revenue;
  report.other += penalty;
  report.salesByCountry[countryId] = (report.salesByCountry[countryId]||0) + revenue;
  report.playerSoldByCountry[countryId] = (report.playerSoldByCountry[countryId]||0) + canSell;
  addLog(state, `Продано ${canSell} ед. "${product.name}" в ${country.name} по $${fmt(price)} (+$${fmt(revenue)}${penalty?`, штраф -$${fmt(penalty)}`:''}).`, 'good');
  return {ok:true, sold:canSell, price, revenue, penalty};
}

export function takeLoan(state){
  if(state.gameOver) return {ok:false,msg:'Игра завершена.'};
  if(state.cash < 0) return {ok:false,msg:'Кредит нельзя брать при отрицательном балансе.'};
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
    const shipParts = {
      cogs: sh.cogsPerUnit || 0,
      logistics: sh.logisticsPerUnit || 0,
      tariff: sh.tariffPerUnit || 0
    };
    if(delivered>0){ addInventory(state, sh.to, sh.productId, delivered, shipParts); }
    if(lost>0){
      const perUnit = (typeof sh.unitCost === 'number') ? sh.unitCost : (shipParts.cogs + shipParts.logistics + shipParts.tariff);
      report.other += lost * perUnit; // write off the cost basis of cargo lost in transit
    }
    const fromR = getCountry(state.countries, sh.from); const toR=getCountry(state.countries,sh.to);
    const prod = getProduct(sh.productId);
    if(lost>0) addLog(state, `Доставка ${fromR.name}→${toR.name} (${prod.name}): потеряно ${lost} из ${sh.units} ед.`, 'bad');
    else addLog(state, `Доставка прибыла: ${sh.units} ед. "${prod.name}" в ${toR.name}.`, 'good');
  }

  // 2. competitors
  const competitorSupply = {}; 
  for(const c of state.countries){ competitorSupply[c.id] = {raw:0,consumer:0,tech:0}; }
  for(const comp of state.competitors){
    for(const c of state.countries){
      const share = (comp.share[c.id] || 0.08);
      for(const p of PRODUCTS){
        const localSupply = (state.inventory[c.id][p.id]||0);
        const marketPrice = calcMarketPrice(c, p.id, Math.max(1, localSupply + c.demand[p.id]*share));
        const attract = marketPrice > c.basePrice[p.id] ? 1 + Math.min(0.15, (marketPrice/c.basePrice[p.id]-1)*comp.aggression) : 1 - Math.min(0.1, (1-marketPrice/c.basePrice[p.id])*comp.aggression*0.5);
        competitorSupply[c.id][p.id] += Math.max(0, Math.round(c.demand[p.id] * share * attract));
      }
    }
  }

  // 3. market clearing (only countries with player presence / supply considered to keep perf sane)
  for(const c of state.countries){
    for(const p of PRODUCTS){
      const playerUnits = state.inventory[c.id][p.id] || 0;
      const compUnits = competitorSupply[c.id][p.id] || 0;
      if(playerUnits<=0 && compUnits<=0) continue;
      const totalSupply = playerUnits + compUnits;
      const price = calcMarketPrice(c, p.id, totalSupply);
      const demand = calcDemandUnits(c, p.id, price, state);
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
        if(ev.turnsLeft>0 && ev.effect?.type==='sellPenalty' && (ev.countryId===c.id || (ev.scope==='macroRegion' && ev.macroRegion===c.macroRegion))) penalty += ev.effect.amount * playerSold;
      }
      const unitParts = consumeInventory(state, c.id, p.id, playerSold);
      // Accrual accounting: recognise cost of goods sold upon sale, not production/shipment.
      report.cogs += unitParts.cogs * playerSold;
      report.logistics += unitParts.logistics * playerSold;
      report.tariffs += unitParts.tariff * playerSold;
      state.cash += revenue - penalty;
      report.revenue += revenue;
      report.other += penalty;
      if(revenue>0 || playerSold>0 || totalSold>0){
        report.salesByCountry[c.id] = (report.salesByCountry[c.id]||0) + revenue;
        report.playerSoldByCountry[c.id] = (report.playerSoldByCountry[c.id]||0) + playerSold;
        report.totalSoldByCountry[c.id] = (report.totalSoldByCountry[c.id]||0) + totalSold;
      }

      if(playerUnits>0 || state.factories.some(f=>f.countryId===c.id)){
        const leftoverRatio = playerUnits>0 ? (playerUnits-playerSold)/playerUnits : 1;
        // Player selling well takes share from competitors; overstock/absence lets them grow.
        let shareDelta;
        if(playerUnits === 0) shareDelta = 0.01;
        else if(leftoverRatio < 0.25) shareDelta = -0.008;
        else shareDelta = 0.005;
        for(const comp of state.competitors){
          const cur = comp.share[c.id] || 0.1;
          comp.share[c.id] = clamp(cur + shareDelta, 0.03, 0.45);
        }
      }
    }
  }

  // 4. storage & upkeep & wear
  for(const c of state.countries){
    const inv = state.inventory[c.id];
    let stored=0;
    for(const p of PRODUCTS) stored += inv[p.id] || 0;
    if(stored<=0) continue;
    const sc = calcStorageCost(stored, c);
    report.storage += sc;
    state.cash -= sc;
    for(const p of PRODUCTS){
      const qty = inv[p.id] || 0;
      if(qty>0){
        const spoil = Math.floor(qty * p.spoilage);
        if(spoil>0){
          const unitParts = consumeInventory(state, c.id, p.id, spoil);
          report.other += spoil * (unitParts.cogs + unitParts.logistics + unitParts.tariff);
          addLog(state, `Порча на складе ${c.name}: -${spoil} ед. "${p.name}".`, 'bad');
        }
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
  for(const c of state.countries){
    for(const p of PRODUCTS){
      c.demand[p.id] = Math.max(10, Math.round(c.demand[p.id] * (1 + c.demandGrowth[p.id])));
      c.basePrice[p.id] = +(c.basePrice[p.id] * (1 + c.inflation*0.25)).toFixed(2);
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
  // compute full market supply lazily-like but simple; 219 countries * 3 products is cheap
  state.marketSupply = {};
  for(const c of state.countries){
    const inv = state.inventory[c.id] || {raw:0,consumer:0,tech:0};
    state.marketSupply[c.id] = {};
    for(const p of PRODUCTS){
      const playerUnits = inv[p.id] || 0;
      let comp = 0;
      for(const co of state.competitors) comp += Math.round(c.demand[p.id] * (co.share[c.id]||0.08));
      state.marketSupply[c.id][p.id] = playerUnits + comp;
    }
  }
}

export function checkGameOver(state){
  const worth = netWorth(state);
  const share = globalMarketShare(state);
  if(worth >= GAME.winNetWorth){
    state.gameOver = {type:'win', reason:`Капитализация достигла $${fmt(worth)} (цель $${fmt(GAME.winNetWorth)}).`};
  } else if(share >= GAME.winMarketShare && state.turn > 4){
    state.gameOver = {type:'win', reason:`Ваша мировая доля рынка ${(share*100).toFixed(1)}% (цель ${(GAME.winMarketShare*100)}%).`};
  } else {
    const obligations = nextTurnObligations(state);
    const liquid = state.cash + inventoryUnitsValue(state) * 0.7;
    const insolvent = state.cash < 0 || liquid < obligations;
    state.insolventTurns = insolvent ? (state.insolventTurns || 0) + 1 : 0;
    if(state.insolventTurns >= GAME.bankruptTurns){
      state.gameOver = {type:'lose', reason:`Банкротство: вы не можете покрыть обязательства ($${fmt(obligations)}) ${GAME.bankruptTurns} квартала подряд.`};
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
