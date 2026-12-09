import { COUNTRIES } from './config.js';
import { createInitialState, buildFactory, upgradeFactory, produce, ship, sellFromInventory, endTurn, takeLoan, repayLoan } from './state.js';
import { initUI, setupMap, renderAll, showToast, showGameOver, bindRestart, bindMap, renderStartMap, clearStartModeMap, lockGameControls, resetSetupInspector, renderSetupInspector, openIndustryModal, setMapHint, showEventModal, showCreditModal, showStartPopover, hideStartPopover, getSelectedIndustryId } from './ui.js';

let state = null;
const startMode = { active: true, countryId: null, hoverId: null };

function startGame(homeCountryId, industryId){
  state = createInitialState(homeCountryId, industryId);
  window.__gameState = state;
  startMode.active = false;
  startMode.countryId = null;
  startMode.hoverId = null;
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
    if(startMode.active && startMode.countryId) showStartPopover(startMode.countryId, handlers);
  },
  onSelectCountry(id){
    if(startMode.active){
      startMode.countryId = id;
      startMode.hoverId = null;
      renderStartMap(id);
      renderSetupInspector(id, handlers);
      showStartPopover(id, handlers);
      return;
    }
    if(!state) return;
    state.selectedCountryId = id;
    renderAll(state, handlers);
    if(window.matchMedia && window.matchMedia('(max-width: 768px)').matches){
      requestAnimationFrame(()=>{
        const panel = document.querySelector('.inspector-panel');
        if(panel) panel.scrollIntoView({ behavior:'smooth', block:'start' });
      });
    }
  },
  onHoverCountry(id){
    if(!startMode.active || startMode.countryId) return;
    startMode.hoverId = id;
    renderStartMap(id);
  },
  onHoverEnd(id){
    if(!startMode.active || startMode.countryId) return;
    if(id && startMode.hoverId && startMode.hoverId !== id) return;
    startMode.hoverId = null;
    renderStartMap(null);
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
  startMode.hoverId = null;
  document.getElementById('gameover-modal').classList.add('hidden');
  document.getElementById('start-modal').classList.add('hidden');
  hideStartPopover();
  lockGameControls(true);
  setMapHint('Шаг 1: выберите стартовую страну на карте (колесо — зум, перетаскивание — движение карты)');
  renderStartMap(null);
  resetSetupInspector();
}

function modalVisible(id){
  const el = document.getElementById(id);
  return !!(el && !el.classList.contains('hidden'));
}

function handleGlobalKeydown(e){
  if(e.key !== 'Enter' && e.key !== 'Escape') return;
  if(modalVisible('event-modal')){
    e.preventDefault();
    document.getElementById('event-modal').classList.add('hidden');
    return;
  }
  if(modalVisible('credit-modal')){
    e.preventDefault();
    document.getElementById('credit-modal').classList.add('hidden');
    return;
  }
  if(e.key !== 'Enter') return;
  if(modalVisible('gameover-modal')) return;
  if(modalVisible('start-modal')){
    const industryId = getSelectedIndustryId();
    if(industryId && startMode.countryId){
      e.preventDefault();
      handlers.onStartGame(startMode.countryId, industryId);
    }
    return;
  }
  if(startMode.active && startMode.countryId){
    e.preventDefault();
    handlers.onChooseCountry(startMode.countryId);
  }
}

function init(){
  initUI(handlers);
  bindMap(handlers);
  document.addEventListener('keydown', handleGlobalKeydown);
  enterStartMode();
  bindRestart(()=>{
    enterStartMode();
  });
}

init();
