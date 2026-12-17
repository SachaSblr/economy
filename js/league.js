// ================= MULTIPLAYER LEAGUE (классовый режим) =================
// Лига = несколько независимых экономических state'ов игроков + общий мировой рынок.
// Каждый ход сначала пересобирается глобальное предложение (все склады всех игроков),
// затем endTurn(state) каждого игрока считает продажи по пропорциональной модели
// (как в Civ VI / Victoria 3: цена зависит от суммарного предложения, объём продаж —
// от доли товара игрока в этом предложении). Боты в v1 отсутствуют.

import { PRODUCTS, INDUSTRIES } from './config.js';
import { createInitialState, produce, ship, sellFromInventory, buildFactory, upgradeFactory, takeLoan, repayLoan, emptyReport, addLog, fmt } from './state.js';
import { getCountry, calcMarketPrice, calcDemandUnits, netWorth, inventoryUnitsValue, getRoute, estimateUnitProfit } from './economy.js';
import { rollEvent, activeEventModifiers } from './events.js';

// Реэкспорты для слоя лиги (используются league-ui.js)
export { getRoute, estimateUnitProfit };

export const LEAGUE_DEFAULTS = { turnSeconds: 180, maxRounds: 10 };

let _playerSeq = 0;

export function createLeague(settings){
  const s = Object.assign({}, LEAGUE_DEFAULTS, settings || {});
  return {
    mode: 'league',
    phase: 'setup',            // setup | playing | finished
    round: 0,                  // завершённых ходов
    turnSeconds: s.turnSeconds,
    maxRounds: s.maxRounds,
    teacherMode: !!s.teacherMode,
    players: [],               // [{ id, name, color, isTeacher, state }]
    readyIds: [],              // игроки, нажавшие «Готов» в фазе планирования
    globalEvents: [],          // события общего рынка (видны всем)
    marketSnapshot: null,      // [{ countryId, productId, price, demand, supply, byPlayer:{} }]
    log: [],                   // общий журнал лиги
    history: [],               // снапшот таблицы лидеров по ходам
    winnerId: null,
    _lastMarketByPlayer: {},
  };
}

export function addLeagueLog(league, text, type='info'){
  league.log.unshift({ round: league.round, text, type });
  if(league.log.length > 200) league.log.length = 200;
}

export function addPlayerToLeague(league, { name, color, countryId, industryId, isTeacher=false }){
  if(league.phase !== 'setup') return { ok:false, msg:'Лига уже началась.' };
  const taken = new Set(league.players.map(p=>p.state.homeCountryId));
  if(taken.has(countryId)) return { ok:false, msg:'Эта страна уже выбрана другой командой.' };
  _playerSeq += 1;
  const pid = 'p' + _playerSeq;
  const state = createInitialState(countryId, industryId);
  state.playerId = pid;
  state.competitors = [];        // боты в мультиплеере не участвуют
  recomputeCompetitorShares(state);
  league.players.push({
    id: pid,
    name: name || ('Команда ' + league.players.length + 1),
    color: color || playerColor(league.players.length),
    isTeacher: !!isTeacher,
    state
  });
  addLeagueLog(league, `Команда «${name}» выбрала страну и вступила в лигу.`, 'good');
  return { ok:true, player: league.players[league.players.length-1] };
}

export function removePlayerFromLeague(league, playerId){
  if(league.phase !== 'setup') return { ok:false, msg:'Нельзя удалить команду после старта.' };
  const i = league.players.findIndex(p=>p.id===playerId);
  if(i < 0) return { ok:false, msg:'Команда не найдена.' };
  const [pl] = league.players.splice(i,1);
  addLeagueLog(league, `Команда «${pl.name}» покинула лигу.`, 'bad');
  return { ok:true };
}

function playerColor(i){
  const palette = ['#4da3ff','#f5c86a','#4ecb71','#ff7a9c','#b78cff','#ffb26b'];
  return palette[i % palette.length];
}

export function startLeague(league){
  if(league.phase !== 'setup') return { ok:false, msg:'Лига уже идёт.' };
  if(league.players.length < 2) return { ok:false, msg:'Для лиги нужно минимум 2 команды.' };
  league.phase = 'playing';
  league.readyIds = [];
  league.activePlayerId = league.players[0].id; // hot-seat: первая команда ходит первой
  startTurnTimer(league);
  syncGlobalEvents(league);
  addLeagueLog(league, `Лига началась: ${league.players.length} команды, ход — ${Math.round(league.turnSeconds/60)} мин, раундов — ${league.maxRounds}.`, 'good');
  return { ok:true };
}

export function markReady(league, playerId){
  if(league.phase !== 'playing') return { ok:false };
  if(!league.readyIds.includes(playerId)) league.readyIds.push(playerId);
  return { ok:true, allReady: league.readyIds.length >= league.players.length };
}

export function allReady(league){
  return league.phase === 'playing' && league.players.length > 0 && league.readyIds.length >= league.players.length;
}

// --- Таймер хода: 3 минуты; досрочное разрешение когда все нажали «Готов» ---
export function remainingSeconds(league){
  if(!league.turnDeadline) return league.turnSeconds;
  return Math.max(0, Math.ceil((league.turnDeadline - Date.now()) / 1000));
}

export function formatTurnTime(secs){
  const m = Math.floor(secs / 60), s = secs % 60;
  return m + ':' + String(s).padStart(2, '0');
}

export function startTurnTimer(league){
  league.turnDeadline = Date.now() + league.turnSeconds * 1000;
  league.readyIds = [];
}

export function forceEndTurn(league){
  // учитель может завершить ход в любой момент
  return resolveLeagueTurn(league);
}

export function extendTurn(league, extraSeconds = 30){
  if(league.turnDeadline) league.turnDeadline += extraSeconds * 1000;
  addLeagueLog(league, `Учитель добавил ${extraSeconds} сек к ходу.`, 'info');
}

// --- Действия текущей команды (hot-seat): работают только для activePlayerId ---
export function leagueProduce(league, { countryId, productId, units }){
  const pl = getActivePlayer(league);
  if(!pl) return { ok:false, msg:'Нет активной команды.' };
  return produce(pl.state, countryId, productId, units);
}

export function leagueShip(league, args){
  const pl = getActivePlayer(league);
  if(!pl) return { ok:false, msg:'Нет активной команды.' };
  return ship(pl.state, args);
}

export function leagueSell(league, { countryId, productId, units }){
  const pl = getActivePlayer(league);
  if(!pl) return { ok:false, msg:'Нет активной команды.' };
  return sellFromInventory(pl.state, countryId, productId, units);
}

export function leagueBuildFactory(league, countryId){
  const pl = getActivePlayer(league);
  if(!pl) return { ok:false, msg:'Нет активной команды.' };
  return buildFactory(pl.state, countryId || pl.state.selectedCountryId);
}

export function leagueUpgradeFactory(league, countryId){
  const pl = getActivePlayer(league);
  if(!pl) return { ok:false, msg:'Нет активной команды.' };
  return upgradeFactory(pl.state, countryId || pl.state.selectedCountryId);
}

export function leagueTakeLoan(league){
  const pl = getActivePlayer(league);
  if(!pl) return { ok:false, msg:'Нет активной команды.' };
  return takeLoan(pl.state);
}

export function leagueRepayLoan(league){
  const pl = getActivePlayer(league);
  if(!pl) return { ok:false, msg:'Нет активной команды.' };
  return repayLoan(pl.state);
}

export function getActivePlayer(league){
  if(!league || !league.players.length) return null;
  return league.players.find(p=>p.id===league.activePlayerId) || league.players[0];
}

export function advanceActivePlayer(league){
  const alive = league.players.filter(p=>!isPlayerDone(p));
  if(!alive.length) return null;
  const idx = alive.findIndex(p=>p.id===league.activePlayerId);
  const next = alive[(idx + 1) % alive.length];
  league.activePlayerId = next.id;
  return next;
}

export function isPlayerDone(player){
  const st = player.state;
  return !!st.eliminated || !!(st.gameOver && st.gameOver.type === 'lose');
}

export function syncGlobalEvents(league){
  // economy.js читает активные общемировые события через window.__globalEvents
  window.__globalEvents = (league && league.phase === 'playing') ? (league.globalEvents || []) : [];
}

// --- Глобальный рынок: суммарное предложение всех команд ---
export function rebuildGlobalSupply(league){
  const gs = {};
  for(const c of league.players[0].state.countries){ gs[c.id] = { raw:0, consumer:0, tech:0 }; }
  for(const pl of league.players){
    const st = pl.state;
    for(const cid in st.inventory){
      if(!gs[cid]) continue;
      for(const p of PRODUCTS){ gs[cid][p.id] += st.inventory[cid][p.id] || 0; }
    }
  }
  league.globalSupply = gs;
  return gs;
}

// Обновляет marketShare каждого игрока с учётом складов соперников,
// чтобы цены в UI между ходами были честными (общий рынок).
export function syncMarketViews(league){
  rebuildGlobalSupply(league);
  for(const pl of league.players){
    const st = pl.state;
    for(const c of st.countries){
      st.marketSupply[c.id] = st.marketSupply[c.id] || {};
      for(const p of PRODUCTS){
        const mine = st.inventory[c.id][p.id] || 0;
        const others = Math.max(0, (league.globalSupply[c.id][p.id] || 0) - mine);
        // чужие склады + базовая "тень" рынка (компетитивная ёмкость спроса)
        const shadow = Math.round(c.demand[p.id] * 0.10);
        st.marketSupply[c.id][p.id] = mine + others + shadow;
      }
    }
  }
}

// Модель общего рынка (Civ VI): цена определяется суммарным предложением всех команд,
// доля продаж распределяется пропорционально вкладам в предложение.
function computeMarketRound(league){
  const round = {};
  for(const c of league.players[0].state.countries){
    const perProduct = {};
    for(const p of PRODUCTS){
      let totalSupply = 0;
      const contrib = {};
      for(const pl of league.players){
        const q = pl.state.inventory[c.id]?.[p.id] || 0;
        if(q > 0){ contrib[pl.id] = q; totalSupply += q; }
      }
      if(totalSupply <= 0) continue;
      const price = calcMarketPrice(c, p.id, totalSupply);
      const demand = calcDemandUnits(c, p.id, price, null);
      const totalSold = Math.min(demand, totalSupply);
      if(totalSold <= 0) continue;
      const soldBy = {};
      for(const pid in contrib){
        soldBy[pid] = Math.floor(totalSold * contrib[pid] / totalSupply);
      }
      // остаток округления — команде с наибольшей долей
      let rem = totalSold - Object.values(soldBy).reduce((a,b)=>a+b,0);
      if(rem > 0){
        const best = Object.keys(contrib).sort((a,b)=>contrib[b]-contrib[a])[0];
        soldBy[best] = (soldBy[best]||0) + rem;
        rem = 0;
      }
      for(const pid in soldBy){ soldBy[pid] = Math.min(soldBy[pid], contrib[pid]); }
      perProduct[p.id] = { price, demand, totalSupply, totalSold, soldBy };
    }
    if(Object.keys(perProduct).length) round[c.id] = perProduct;
  }
  return round;
}

function applyMarketRound(league, round){
  for(const pl of league.players){
    const st = pl.state;
    const rep = st.lastTurnReport;
    for(const cid in round){
      for(const pid in round[cid]){
        const cell = round[cid][pid];
        const units = cell.soldBy[pl.id] || 0;
        if(units <= 0) continue;
        const inv = st.inventory[cid]?.[pid] || 0;
        const sell = Math.min(units, inv);
        if(sell <= 0) continue;
        const country = getCountry(st.countries, cid);
        const revenue = sell * cell.price;
        let penalty = 0;
        for(const ev of (st.activeEvents||[])){
          if(ev.turnsLeft>0 && ev.effect?.type==='sellPenalty' && (ev.countryId===cid || (ev.scope==='macroRegion' && ev.macroRegion===country.macroRegion))) penalty += ev.effect.amount * sell;
        }
        const parts = consumeForReport(st, cid, pid, sell);
        rep.cogs += parts.cogs * sell;
        rep.logistics += parts.logistics * sell;
        rep.tariffs += parts.tariff * sell;
        st.cash += revenue - penalty;
        rep.revenue += revenue;
        rep.other += penalty;
        rep.salesByCountry[cid] = (rep.salesByCountry[cid]||0) + revenue;
        rep.playerSoldByCountry[cid] = (rep.playerSoldByCountry[cid]||0) + sell;
        rep.totalSoldByCountry[cid] = (rep.totalSoldByCountry[cid]||0) + cell.totalSold;
        addLog(st, `Рынок: продано ${sell} ед. "${pid==='raw'?'сырья':pid==='consumer'?'потребтоваров':'техники'}" в ${country.name} по $${fmt(cell.price)} (+$${fmt(revenue)}).`, 'good');
      }
    }
  }
}

// Забирает единицы со склада игрока, возвращая их cost basis (без импорта внутренних хелперов state.js).
function consumeForReport(state, countryId, productId, units){
  const qtyBefore = state.inventory[countryId]?.[productId] || 0;
  const parts = state.inventoryCostParts?.[countryId]?.[productId] || {cogs:0, logistics:0, tariff:0};
  const next = Math.max(0, qtyBefore - units);
  state.inventory[countryId][productId] = next;
  if(next === 0){
    state.inventoryCostParts[countryId][productId] = {cogs:0, logistics:0, tariff:0};
    state.inventoryCost[countryId][productId] = 0;
  }
  return { cogs: parts.cogs||0, logistics: parts.logistics||0, tariff: parts.tariff||0 };
}

function snapshotMarket(league, round){
  const snap = [];
  for(const cid in round){
    for(const pid in round[cid]){
      const cell = round[cid][pid];
      const byPlayer = {};
      for(const pl of league.players){
        byPlayer[pl.id] = cell.soldBy[pl.id] || 0;
      }
      const c = getCountry(league.players[0].state.countries, cid);
      snap.push({ countryId: cid, countryName: c?.name || cid, productId: pid,
        price: cell.price, demand: cell.demand, supply: cell.totalSupply, sold: cell.totalSold, byPlayer });
    }
  }
  league.marketSnapshot = snap.slice(0, 200);
  league._lastMarketByPlayer = {};
  for(const row of snap) league._lastMarketByPlayer[row.countryId + ':' + row.productId] = row.byPlayer;
}

function resetReports(league){
  for(const pl of league.players){
    pl.state.lastTurnReport = emptyReport();
    pl.state._turnProduced = {};
  }
}

export function resolveLeagueTurn(league){
  if(league.phase !== 'playing') return { ok:false, msg:'Лига не в фазе игры.' };
  // Страховка: если кто-то не нажал «Готов», раунд всё равно разрешается по факту (по таймеру).
  const reportsPrepared = true;
  void reportsPrepared;

  // Фаза A: общий рынок — конкуренция команд за спрос.
  syncMarketViews(league);
  const round = computeMarketRound(league);
  applyMarketRound(league, round);
  snapshotMarket(league, round);

  // Фаза B: индивидуальная экономика каждой команды (доставки, хранение, износ, кредит, налоги).
  const results = [];
  for(const pl of league.players){
    const st = pl.state;
    const before = st.turn;
    resolvePlayerTurn(st, league, pl);
    results.push({ playerId: pl.id, net: st.lastFinishedReport?.net ?? 0, worth: netWorth(st), advanced: st.turn > before });
    if(st.gameOver && !st.eliminated){
      st.eliminated = true;
      addLeagueLog(league, `Команда «${pl.name}» обанкротилась (${st.gameOver.reason})`, 'bad');
    }
  }

  // Фаза C: общие мировые события.
  rollGlobalEvent(league);

  league.round += 1;
  league.readyIds = [];
  startTurnTimer(league);   // новый ход — новый 3-минутный таймер
  syncGlobalEvents(league); // цены между ходами учитывают актуальные мировые события

  // Фаза D: таблица лидеров + проверка конца игры.
  updateStandings(league);
  const alive = league.players.filter(p=>!p.state.eliminated && !p.state.gameOver);
  if(league.round >= league.maxRounds || alive.length <= 1 && league.players.length > 1){
    finishLeague(league);
    syncGlobalEvents(league);
  }
  return { ok:true, results };
}

// Индивидуальная часть хода: без глобальных продаж (они уже сделаны в фазе A).
function resolvePlayerTurn(state, league, player){
  if(state.gameOver) return;
  const report = state.lastTurnReport;

  // 1. грузы прибывают / теряются
  const arrived = [];
  for(const sh of state.shipments){ sh.etaTurns -= 1; if(sh.etaTurns <= 0) arrived.push(sh); }
  state.shipments = state.shipments.filter(s=>s.etaTurns > 0);
  for(const sh of arrived){
    let lost = 0;
    for(let i=0;i<sh.units;i++){ if(Math.random() < sh.risk) lost++; }
    const delivered = sh.units - lost;
    const shipParts = { cogs: sh.cogsPerUnit||0, logistics: sh.logisticsPerUnit||0, tariff: sh.tariffPerUnit||0 };
    if(delivered>0) addToInventoryBlended(state, sh.to, sh.productId, delivered, shipParts);
    if(lost>0){
      const perUnit = (typeof sh.unitCost === 'number') ? sh.unitCost : (shipParts.cogs + shipParts.logistics + shipParts.tariff);
      report.other += lost * perUnit;
      addLog(state, `Доставка потеряна: -${lost} из ${sh.units} ед.`, 'bad');
    } else {
      addLog(state, `Доставка прибыла: ${sh.units} ед. в пункт назначения.`, 'good');
    }
  }

  // 2. хранение, порча
  for(const c of state.countries){
    const inv = state.inventory[c.id];
    let stored = 0;
    for(const p of PRODUCTS) stored += inv[p.id] || 0;
    if(stored <= 0) continue;
    const sc = stored * (c.storageCost || 0.5);
    report.storage += sc;
    state.cash -= sc;
    for(const p of PRODUCTS){
      const qty = inv[p.id] || 0;
      if(qty > 0){
        const spoil = Math.floor(qty * p.spoilage);
        if(spoil > 0){
          const parts = consumeForReport(state, c.id, p.id, spoil);
          report.other += spoil * (parts.cogs + parts.logistics + parts.tariff);
          addLog(state, `Порча на складе ${c.name}: -${spoil} ед. "${p.name}".`, 'bad');
        }
      }
    }
  }

  // 3. содержание фабрик + износ
  for(const f of state.factories){
    const upkeep = 15000 * f.level;
    report.upkeep += upkeep;
    state.cash -= upkeep;
    f.wear = Math.min(0.6, f.wear + 0.03);
  }

  // 4. проценты по кредиту
  if(state.loan && state.loan.principal > 0){
    const interest = state.loan.principal * state.loan.interestPerTurn;
    report.interest += interest;
    state.cash -= interest;
    addLog(state, `Проценты по кредиту: -$${fmt(interest)}.`, 'bad');
  }

  // 5. рост спроса / инфляция
  for(const c of state.countries){
    for(const p of PRODUCTS){
      c.demand[p.id] = Math.max(10, Math.round(c.demand[p.id] * (1 + c.demandGrowth[p.id])));
      c.basePrice[p.id] = +(c.basePrice[p.id] * (1 + c.inflation*0.25)).toFixed(2);
    }
  }

  // 6. PnL + налог
  const pnl = calcPlayerPnL(state);
  report.net = pnl.net; report.tax = pnl.tax; report.gross = pnl.gross; report.operating = pnl.operating;
  if(pnl.tax > 0) state.cash -= pnl.tax;

  // 7. личные события
  for(const ev of (state.activeEvents||[])) ev.turnsLeft -= 1;
  state.activeEvents = (state.activeEvents||[]).filter(ev=>ev.turnsLeft>0);
  const newEvent = rollEvent(state, Math.random);
  state.pendingEvent = newEvent || null;
  if(newEvent){
    state.activeEvents.push(newEvent);
    addLog(state, `Событие: ${newEvent.title} — ${newEvent.text}`, 'bad');
  }

  // 8. история
  state.lastFinishedReport = {...report};
  state.history.push({ turn: state.turn, label: 'R' + league.round, net: pnl.net, cash: state.cash, netWorth: netWorth(state) });
  state.turn += 1; state.quarter += 1; if(state.quarter > 4){ state.quarter = 1; state.year += 1; }
  state._turnProduced = {};

  // 9. банкротство
  const liquid = state.cash + inventoryUnitsValue(state) * 0.7;
  const obligations = state.factories.reduce((s,f)=>s + 15000*f.level, 0) + ((state.loan?.principal||0) * (state.loan?.interestPerTurn||0));
  const insolvent = state.cash < 0 || liquid < obligations;
  state.insolventTurns = insolvent ? (state.insolventTurns||0)+1 : 0;
  if(state.insolventTurns >= 2){
    state.gameOver = { type:'lose', reason:'Банкротство: обязательства не покрыты 2 квартала подряд.' };
  }

  state.lastTurnReport = emptyReport();
  void league; void player;
}

function calcPlayerPnL(state){
  const r = state.lastTurnReport;
  const gross = r.revenue - r.cogs - r.logistics - r.tariffs;
  const operating = gross - r.storage - r.upkeep - (r.interest||0) - (r.other||0);
  let taxRate = 0.25, w = 0, tot = 0;
  for(const reg of state.countries){
    const sales = r.salesByCountry?.[reg.id] || 0;
    if(sales > 0){
      const ev = activeEventModifiers(state, reg.id, {phase:'tax'});
      tot += reg.taxRate * ev.taxMult * sales; w += sales;
    }
  }
  taxRate = w > 0 ? tot/w : 0.25;
  const tax = operating > 0 ? operating * taxRate : 0;
  return { gross, operating, tax, net: operating - tax };
}

function addToInventoryBlended(state, countryId, productId, units, parts){
  if(!(units>0)) return;
  const prevQty = state.inventory[countryId][productId] || 0;
  const cur = state.inventoryCostParts[countryId][productId] || {cogs:0,logistics:0,tariff:0};
  const newQty = prevQty + units;
  const mix = (oldV, addV)=> newQty>0 ? (oldV*prevQty + addV*units)/newQty : addV;
  const next = { cogs: mix(cur.cogs||0, parts.cogs||0), logistics: mix(cur.logistics||0, parts.logistics||0), tariff: mix(cur.tariff||0, parts.tariff||0) };
  state.inventoryCostParts[countryId][productId] = next;
  state.inventoryCost[countryId][productId] = next.cogs + next.logistics + next.tariff;
  state.inventory[countryId][productId] = newQty;
}

function rollGlobalEvent(league){
  if(league.round < 1) return;
  if(Math.random() > 0.55) return;
  const templates = [
    { title:'Мировой топливный кризис', text:'Топоро дорожает во всём мире: логистика +20% на 2 хода.', effect:{ type:'allLogisticsMult', mult:1.2 }, turnsLeft:2 },
    { title:'Глобальный потребительский бум', text:'Мировой спрос на потребительские товары +15% на 2 хода.', effect:{ type:'demandMult', product:'consumer', mult:1.15 }, turnsLeft:2 },
    { title:'Технологическая волна', text:'Спрос на технику в мире +15% на 2 хода.', effect:{ type:'demandMult', product:'tech', mult:1.15 }, turnsLeft:2 },
    { title:'Ужесточение мировых пошлин', text:'Импортные пошлины в мире +25% на 2 хода.', effect:{ type:'tariffMult', mult:1.25 }, turnsLeft:2 },
    { title:'Стабилизация валют', text:'Мировые издержки снижаются: все перевозки −10% на 2 хода.', effect:{ type:'allLogisticsMult', mult:0.9 }, turnsLeft:2 },
  ];
  const t = templates[Math.floor(Math.random()*templates.length)];
  const ev = { id:'ge'+Date.now().toString(36), title:t.title, text:t.text, effect:t.effect, turnsLeft:t.turnsLeft, scope:'global', startedRound: league.round };
  league.globalEvents.push(ev);
  addLeagueLog(league, `Общемировое событие: ${ev.title}`, 'info');
  // транслируем событие во все личные состояния (эффекты применяются через activeEventModifiers)
  for(const pl of league.players){
    pl.state.activeEvents = pl.state.activeEvents || [];
    pl.state.activeEvents.push({...ev});
  }
}

function tickActiveEvents(league){
  for(const pl of league.players){
    for(const ev of (pl.state.activeEvents||[])){
      if(ev.id && String(ev.id).startsWith('ge')) ev.turnsLeft -= 0; // уже тикают в resolvePlayerTurn
    }
  }
  for(const ev of league.globalEvents) ev.turnsLeft -= 1;
  league.globalEvents = league.globalEvents.filter(ev=>ev.turnsLeft>0);
}

export function updateStandings(league){
  const rows = league.players.map(pl=>{
    const st = pl.state;
    const lastNet = st.lastFinishedReport?.net ?? 0;
    return {
      playerId: pl.id,
      name: pl.name,
      color: pl.color,
      isTeacher: pl.isTeacher,
      eliminated: !!st.eliminated || (st.gameOver && st.gameOver.type==='lose'),
      homeCountry: getCountry(st.countries, st.homeCountryId)?.name || st.homeCountryId,
      cash: st.cash,
      worth: netWorth(st),
      lastNet,
      factories: st.factories.length,
      avgFactoryLevel: st.factories.length ? +(st.factories.reduce((s,f)=>s+f.level,0)/st.factories.length).toFixed(1) : 0,
      inventoryValue: inventoryUnitsValue(st),
      shipments: st.shipments.length,
      debt: st.loan?.principal || 0,
      insolventTurns: st.insolventTurns || 0,
    };
  }).sort((a,b)=> b.worth - a.worth);
  rows.forEach((r,i)=> r.place = i+1);
  league.standings = rows;
  league.history.push({ round: league.round, rows: rows.map(r=>({ playerId:r.playerId, worth:r.worth, net:r.lastNet })) });
  return rows;
}

function finishLeague(league){
  league.phase = 'finished';
  updateStandings(league);
  const winner = league.standings.find(r=>!r.eliminated) || league.standings[0];
  league.winnerId = winner ? winner.playerId : null;
  addLeagueLog(league, winner ? `Игра завершена. Победитель: «${winner.name}» (капитализация $${fmt(winner.worth)}).` : 'Игра завершена без победителя.', 'good');
}

// Полный цикл тестовой партии без UI (для проверки баланса).
export function simulateLeague(nPlayers=3, rounds=6){
  const countries = JSON.parse(JSON.stringify(window.__startCountriesList || []));
  if(countries.length < nPlayers) throw new Error('No countries list for simulation');
  const picks = ['us','cn','de','in','br','jp','gb','ng'].filter(id=>countries.some(c=>c.id===id)).slice(0,nPlayers);
  const industries = INDUSTRIES.map(i=>i.id);
  const league = createLeague({ turnSeconds: 180, maxRounds: rounds });
  picks.forEach((cid,i)=>{
    addPlayerToLeague(league, { name:'Team'+(i+1), countryId: cid, industryId: industries[i%3] });
  });
  startLeague(league);
  for(let r=0;r<rounds;r++){
    for(const pl of league.players){
      const st = pl.state;
      // простая стратегия: производить потребительские товары на стартовой фабрике
      const f = st.factories[0];
      if(f) produce(st, f.countryId, 'consumer', 20);
    }
    resolveLeagueTurn(league);
    tickActiveEvents(league);
  }
  return league;
}

// Совместимость: пересчёт теневой доли рынка после отключения ботов.
function recomputeCompetitorShares(state){
  for(const c of state.countries){
    state.marketSupply[c.id] = state.marketSupply[c.id] || {};
    for(const p of PRODUCTS){
      state.marketSupply[c.id][p.id] = (state.inventory[c.id]?.[p.id] || 0) + Math.round(c.demand[p.id]*0.10);
    }
  }
  void getCountry;
}
