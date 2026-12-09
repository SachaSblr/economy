export const GAME = {
  startYear: 2026,
  startQuarter: 1,
  startCash: 500000,
  unitKg: 100,
  winNetWorth: 10000000,
  winMarketShare: 0.5,
  bankruptTurns: 2,
};

export const INDUSTRIES = [
  { id:'electronics', name:'Смартфоны / Электроника', icon:'📱', startCash: 500000, factoryCost: 140000, description:'Высокая маржа, волатильный спрос, чувствительность к пошлинам.',
    productFocus:['tech','consumer'], eventBias:'tech' },
  { id:'clothing', name:'Одежда / Текстиль', icon:'👕', startCash: 350000, factoryCost: 90000, description:'Быстрый оборот, ниже барьер входа, чувствительность к логистике и зарплатам.',
    productFocus:['consumer','raw'], eventBias:'clothing' },
  { id:'coffee', name:'Кофе / Продукты', icon:'☕', startCash: 300000, factoryCost: 80000, description:'Стабильный спрос, риск порчи, зависимость от сырья и пошлин.',
    productFocus:['raw','consumer'], eventBias:'food' },
];

export const PRODUCTS = [
  { id: 'raw', name: 'Сырьё/ингредиенты', icon: '⛏️', basePrice: 120, volatility: 0.08, elasticity: 1.1, tariffSensitivity: 0.6, spoilage: 0.03, bulk: 1.2 },
  { id: 'consumer', name: 'Потреб. товары', icon: '📦', basePrice: 320, volatility: 0.12, elasticity: 1.5, tariffSensitivity: 1.0, spoilage: 0.015, bulk: 1.0 },
  { id: 'tech', name: 'Техника/премиум', icon: '💻', basePrice: 900, volatility: 0.22, elasticity: 1.9, tariffSensitivity: 1.3, spoilage: 0.004, bulk: 0.7 },
];

// capacity in units (100kg each), cost per unit per 1000km, speed turns, risk loss, infra needed
export const TRANSPORT = {
  sea:   { id:'sea',   name:'Море',  icon:'🚢', capacity: 200, costPer1000km: 4,  speedTurns: 2, risk: 0.02,  needs:['port'] },
  rail:  { id:'rail',  name:'Ж/Д',   icon:'🚆', capacity: 120, costPer1000km: 6,  speedTurns: 1, risk: 0.008, needs:['rail'] },
  truck: { id:'truck', name:'Авто',  icon:'🚚', capacity: 40,  costPer1000km: 14, speedTurns: 1, risk: 0.015, needs:['road'] },
  air:   { id:'air',   name:'Авиа',  icon:'✈️', capacity: 20,  costPer1000km: 55, speedTurns: 0, risk: 0.005, needs:['airport'] },
};

export const REGIONS = [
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

export const ROUTES = [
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

export const FACTORY = {
  buildCost: 120000,
  baseCapacity: 80,
  upkeepPerLevel: 6000,
  upgradeCostMult: 1.6,
  wearPerTurn: 0.01,
  maxWearPenalty: 0.35,
};

export const WAREHOUSE = {
  baseCapacity: 300,
  holdingCostPerUnit: 0.8,
};

export const CREDIT = {
  amount: 200000,
  interestPerTurn: 0.10, // 10% per quarter
  minTurns: 2,
};
