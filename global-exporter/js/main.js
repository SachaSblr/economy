import { createInitialState, buildFactory, upgradeFactory, produce, ship, sellFromInventory, endTurn, takeLoan, repayLoan } from './state.js';
import { initUI, setupMap, renderAll, showToast, showGameOver, bindRestart, bindMap, renderStartMap, clearStartModeMap, lockGameControls, resetSetupInspector, renderSetupInspector, openIndustryModal, setMapHint, showEventModal, showCreditModal } from './ui.js';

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
