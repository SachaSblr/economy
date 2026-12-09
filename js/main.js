import { COUNTRIES } from './config.js';
import { createInitialState, buildFactory, upgradeFactory, produce, ship, sellFromInventory, endTurn, takeLoan, repayLoan } from './state.js';
import { initUI, setupMap, renderAll, showToast, showGameOver, bindRestart, bindMap, renderStartMap, clearStartModeMap, lockGameControls, resetSetupInspector, renderSetupInspector, openIndustryModal, setMapHint, showEventModal, showCreditModal } from './ui.js';

let state = null;
const startMode = { active: true, countryId: null };

function startGame(homeCountryId, industryId){
  state = createInitialState(homeCountryId, industryId);
  window.__gameState = state;
  startMode.active = false;
  startMode.countryId = null;
  clearStartModeMap();
  lockGameControls(false);
  setupMap(state, handlers);
  renderAll(state, handlers);
}

const handlers = {
  onStart(homeCountryId, industryId){
    startGame(homeCountryId, industryId);
  },
  onStartGame(countryId, industryId){
    document.getElementById('start-modal').classList.add('hidden');
    startGame(countryId, industryId);
  },
  onChooseCountry(id){
    const countryId = id || startMode.countryId;
    if(!startMode.active || !countryId) return;
    startMode.countryId = countryId;
    openIndustryModal(countryId, handlers);
  },
  onBackToMap(){
    document.getElementById('start-modal').classList.add('hidden');
  },
  onSelectCountry(id){
    if(startMode.active){
      startMode.countryId = id;
      renderStartMap(id);
      renderSetupInspector(id, handlers);
      return;
    }
    if(!state) return;
    state.selectedCountryId = id;
    renderAll(state, handlers);
  },
  onHoverCountry(id){
    if(!startMode.active) return;
    startMode.countryId = id;
    renderStartMap(id);
    renderSetupInspector(id, handlers);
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
      showToast('Ход завершён. Чистая прибыль: ' + (n>=0?'+':'') + '$' + Math.round(n).toLocaleString('ru-RU'), n>=0?'good':'bad');
    }
  },
  onProduce({countryId, productId, units}){
    if(!state) return;
    const r = produce(state, countryId, productId, units);
    if(!r.ok) showToast(r.msg, 'bad'); else showToast('Произведено: ' + units + ' ед.', 'good');
    renderAll(state, handlers);
  },
  onShip({from,to,productId,mode,units}){
    if(!state) return;
    const r = ship(state,{from,to,productId,mode,units});
    if(!r.ok) showToast(r.msg,'bad'); else showToast('Груз отправлен. ETA ' + r.eta + ' ход.', 'good');
    renderAll(state, handlers);
  },
  onBuildFactory(){
    if(!state) return;
    const r = buildFactory(state, state.selectedCountryId);
    if(!r.ok) showToast(r.msg,'bad'); else showToast('Фабрика построена.', 'good');
    renderAll(state, handlers);
  },
  onUpgradeFactory(){
    if(!state) return;
    const r = upgradeFactory(state, state.selectedCountryId);
    if(!r.ok) showToast(r.msg,'bad'); else showToast('Фабрика улучшена.', 'good');
    renderAll(state, handlers);
  },
  onSell({countryId, productId, units}){
    if(!state) return;
    if(!countryId){ showToast('Выберите страну.', 'bad'); return; }
    const r = sellFromInventory(state, countryId, productId, units);
    if(!r.ok) showToast(r.msg,'bad'); else showToast('Продано ' + r.sold + ' ед. по $' + r.price.toFixed(0) + ' (+$' + Math.round(r.revenue).toLocaleString('ru-RU') + ')', 'good');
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
  window.__startCountriesList = COUNTRIES;
  startMode.active = true;
  startMode.countryId = null;
  document.getElementById('gameover-modal').classList.add('hidden');
  document.getElementById('start-modal').classList.add('hidden');
  lockGameControls(true);
  setMapHint('Шаг 1: выберите стартовую страну на карте (колесо — зум, перетаскивание — движение карты)');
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
