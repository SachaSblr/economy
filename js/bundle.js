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
  { id:'electronics', name:'Электроника / комплектующие', icon:'🔌', startCash: 500000, factoryCost: 140000, description:'Высокая маржа, чувствительность к пошлинам, логистике и технологиям.', productFocus:['tech','consumer'], eventBias:'tech' },
  { id:'clothing', name:'Одежда / текстиль', icon:'👕', startCash: 350000, factoryCost: 90000, description:'Быстрый спрос, ниже вход, чувствительность к логистике и трендам.', productFocus:['consumer','raw'], eventBias:'clothing' },
  { id:'coffee', name:'Кофе / продукты', icon:'☕', startCash: 300000, factoryCost: 80000, description:'Стабильный сбыт, но ниже маржа, зависимость от сырья и пошлин.', productFocus:['raw','consumer'], eventBias:'food' },
];

const PRODUCTS = [
  { id: 'raw', name: 'Сырьё/полуфабрикаты', icon:'📦', basePrice: 120, volatility: 0.08, elasticity: 1.1, tariffSensitivity: 0.6, spoilage: 0.03, bulk: 1.2 },
  { id: 'consumer', name: 'Потреб. товары', icon:'🛍️', basePrice: 320, volatility: 0.12, elasticity: 1.5, tariffSensitivity: 1.0, spoilage: 0.015, bulk: 1.0 },
  { id: 'tech', name: 'Техника/премиум', icon:'💻', basePrice: 900, volatility: 0.22, elasticity: 1.9, tariffSensitivity: 1.3, spoilage: 0.004, bulk: 0.7 },
];

// capacity in units (100kg each), cost per unit per 1000km, speed turns, risk loss, infra needed
const TRANSPORT = {
  sea:   { id:'sea',   name:'Море',  icon:'🚢', capacity: 200, costPer1000km: 4,  speedTurns: 2, risk: 0.02,  needs:['port'] },
  rail:  { id:'rail',  name:'Ж/Д',   icon:'🚆', capacity: 120, costPer1000km: 6,  speedTurns: 1, risk: 0.008, needs:['rail'] },
  truck: { id:'truck', name:'Авто',  icon:'🚚', capacity: 40,  costPer1000km: 14, speedTurns: 1, risk: 0.015, needs:['road'] },
  air:   { id:'air',   name:'Авиа',  icon:'✈️', capacity: 20,  costPer1000km: 55, speedTurns: 0, risk: 0.005, needs:['airport'] },
};

const MACRO_REGIONS = {
  eu: { id:'eu', name:'Европа' },
  as: { id:'as', name:'Азия' },
  na: { id:'na', name:'Северная Америка' },
  sa: { id:'sa', name:'Южная Америка' },
  af: { id:'af', name:'Африка' },
  oc: { id:'oc', name:'Океания' },
};

const MACRO_REGION_LIST = Object.values(MACRO_REGIONS);

const COUNTRIES = [
  {id:'at',name:'Австрия',macroRegion:'eu',x:0,y:0,neighbors:["de","cz","sk","hu","si","it","ch"],landlocked:true,infra:{port:false,rail:true,road:true,airport:true},demand:{raw:270,consumer:314,tech:216},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:179,consumer:468,tech:1372},taxRate:0.24,tariffRate:0.04,labor:68,energy:38,rawMat:45,inflation:0.02,fxRisk:0.01,storageCost:1.8,stability:0.95},
  {id:'al',name:'Албания',macroRegion:'eu',x:0,y:0,neighbors:["me","xk","mk","gr"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:90,consumer:116,tech:72},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:120,consumer:313,tech:902},taxRate:0.25,tariffRate:0.04,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'by',name:'Беларусь',macroRegion:'eu',x:0,y:0,neighbors:["ru","ua","pl","lt","lv"],landlocked:true,infra:{port:false,rail:true,road:true,airport:true},demand:{raw:95,consumer:105,tech:76},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:120,consumer:313,tech:902},taxRate:0.25,tariffRate:0.04,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'be',name:'Бельгия',macroRegion:'eu',x:0,y:0,neighbors:["fr","de","lu","nl"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:284,consumer:314,tech:228},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:179,consumer:468,tech:1372},taxRate:0.24,tariffRate:0.04,labor:68,energy:38,rawMat:45,inflation:0.02,fxRisk:0.01,storageCost:1.8,stability:0.95},
  {id:'bg',name:'Болгария',macroRegion:'eu',x:0,y:0,neighbors:["ro","rs","mk","gr","tr"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:170,consumer:208,tech:137},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:992},taxRate:0.1,tariffRate:0.04,labor:20,energy:28,rawMat:26,inflation:0.04,fxRisk:0.02,storageCost:1.8,stability:0.8},
  {id:'ba',name:'Босния и Герцеговина',macroRegion:'eu',x:0,y:0,neighbors:["hr","rs","me"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:95,consumer:110,tech:76},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:120,consumer:313,tech:902},taxRate:0.25,tariffRate:0.04,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'gb',name:'Великобритания',macroRegion:'eu',x:0,y:0,neighbors:["ie"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:140,consumer:240,tech:200},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:179,consumer:468,tech:1372},taxRate:0.25,tariffRate:0.04,labor:60,energy:36,rawMat:40,inflation:0.025,fxRisk:0.02,storageCost:1.8,stability:0.93},
  {id:'hu',name:'Венгрия',macroRegion:'eu',x:0,y:0,neighbors:["at","sk","ua","ro","rs","hr","si"],landlocked:true,infra:{port:false,rail:true,road:true,airport:true},demand:{raw:178,consumer:198,tech:137},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:992},taxRate:0.09,tariffRate:0.04,labor:26,energy:30,rawMat:30,inflation:0.06,fxRisk:0.03,storageCost:1.8,stability:0.82},
  {id:'de',name:'Германия',macroRegion:'eu',x:0,y:0,neighbors:["dk","pl","cz","at","ch","fr","lu","nl","be"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:170,consumer:260,tech:240},demandGrowth:{raw:0.012,consumer:0.015,tech:0.022},basePrice:{raw:179,consumer:468,tech:1372},taxRate:0.3,tariffRate:0.04,labor:62,energy:40,rawMat:42,inflation:0.02,fxRisk:0.01,storageCost:1.8,stability:0.95},
  {id:'gr',name:'Греция',macroRegion:'eu',x:0,y:0,neighbors:["al","mk","bg","tr"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:170,consumer:218,tech:130},demandGrowth:{raw:0.018,consumer:0.015,tech:0.028},basePrice:{raw:132,consumer:344,tech:992},taxRate:0.24,tariffRate:0.04,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:1.8,stability:0.88},
  {id:'dk',name:'Дания',macroRegion:'eu',x:0,y:0,neighbors:["de"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:243,consumer:330,tech:252},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:179,consumer:468,tech:1372},taxRate:0.24,tariffRate:0.04,labor:68,energy:38,rawMat:45,inflation:0.02,fxRisk:0.01,storageCost:1.8,stability:0.95},
  {id:'ie',name:'Ирландия',macroRegion:'eu',x:0,y:0,neighbors:["gb"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:243,consumer:314,tech:240},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:179,consumer:468,tech:1372},taxRate:0.125,tariffRate:0.04,labor:58,energy:34,rawMat:40,inflation:0.02,fxRisk:0.01,storageCost:1.8,stability:0.94},
  {id:'is',name:'Исландия',macroRegion:'eu',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:243,consumer:297,tech:240},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:179,consumer:468,tech:1372},taxRate:0.24,tariffRate:0.04,labor:68,energy:38,rawMat:45,inflation:0.02,fxRisk:0.01,storageCost:1.8,stability:0.95},
  {id:'es',name:'Испания',macroRegion:'eu',x:0,y:0,neighbors:["pt","fr","ma"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:154,consumer:178,tech:158},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:992},taxRate:0.25,tariffRate:0.04,labor:42,energy:32,rawMat:36,inflation:0.025,fxRisk:0.01,storageCost:1.8,stability:0.9},
  {id:'it',name:'Италия',macroRegion:'eu',x:0,y:0,neighbors:["fr","ch","at","si"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:243,consumer:314,tech:240},demandGrowth:{raw:0.012,consumer:0.015,tech:0.022},basePrice:{raw:179,consumer:468,tech:1372},taxRate:0.28,tariffRate:0.04,labor:48,energy:36,rawMat:38,inflation:0.02,fxRisk:0.01,storageCost:1.8,stability:0.88},
  {id:'xk',name:'Косово',macroRegion:'eu',x:0,y:0,neighbors:["al","mk","rs","me"],landlocked:true,infra:{port:false,rail:false,road:true,airport:true},demand:{raw:45,consumer:61,tech:37},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:811},taxRate:0.27,tariffRate:0.04,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'lv',name:'Латвия',macroRegion:'eu',x:0,y:0,neighbors:["ee","ru","by","lt"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:170,consumer:208,tech:122},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:992},taxRate:0.24,tariffRate:0.04,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:1.8,stability:0.88},
  {id:'lt',name:'Литва',macroRegion:'eu',x:0,y:0,neighbors:["lv","by","pl","ru"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:170,consumer:188,tech:122},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:992},taxRate:0.24,tariffRate:0.04,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:1.8,stability:0.88},
  {id:'lu',name:'Люксембург',macroRegion:'eu',x:0,y:0,neighbors:["be","fr","de"],landlocked:true,infra:{port:false,rail:true,road:true,airport:true},demand:{raw:284,consumer:330,tech:204},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:179,consumer:468,tech:1372},taxRate:0.24,tariffRate:0.04,labor:68,energy:38,rawMat:45,inflation:0.02,fxRisk:0.01,storageCost:1.8,stability:0.95},
  {id:'mt',name:'Мальта',macroRegion:'eu',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:178,consumer:188,tech:130},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:992},taxRate:0.24,tariffRate:0.04,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:1.8,stability:0.88},
  {id:'md',name:'Молдова',macroRegion:'eu',x:0,y:0,neighbors:["ro","ua"],landlocked:true,infra:{port:false,rail:false,road:true,airport:true},demand:{raw:54,consumer:54,tech:40},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:811},taxRate:0.27,tariffRate:0.04,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'nl',name:'Нидерланды',macroRegion:'eu',x:0,y:0,neighbors:["be","de"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:243,consumer:347,tech:228},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:179,consumer:468,tech:1372},taxRate:0.26,tariffRate:0.04,labor:58,energy:34,rawMat:40,inflation:0.02,fxRisk:0.01,storageCost:1.8,stability:0.95},
  {id:'no',name:'Норвегия',macroRegion:'eu',x:0,y:0,neighbors:["se","fi","ru"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:243,consumer:314,tech:228},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:165,consumer:440,tech:1250},taxRate:0.22,tariffRate:0.04,labor:75,energy:18,rawMat:30,inflation:0.02,fxRisk:0.01,storageCost:1.8,stability:0.97},
  {id:'pl',name:'Польша',macroRegion:'eu',x:0,y:0,neighbors:["de","cz","sk","ua","by","lt","ru"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:162,consumer:208,tech:151},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:992},taxRate:0.19,tariffRate:0.04,labor:30,energy:30,rawMat:32,inflation:0.04,fxRisk:0.02,storageCost:1.8,stability:0.86},
  {id:'pt',name:'Португалия',macroRegion:'eu',x:0,y:0,neighbors:["es"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:162,consumer:188,tech:151},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:992},taxRate:0.24,tariffRate:0.04,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:1.8,stability:0.88},
  {id:'ro',name:'Румыния',macroRegion:'eu',x:0,y:0,neighbors:["ua","md","bg","rs","hu"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:178,consumer:188,tech:122},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:992},taxRate:0.16,tariffRate:0.04,labor:24,energy:28,rawMat:28,inflation:0.06,fxRisk:0.02,storageCost:1.8,stability:0.82},
  {id:'mk',name:'Северная Македония',macroRegion:'eu',x:0,y:0,neighbors:["al","rs","bg","gr","xk"],landlocked:true,infra:{port:false,rail:false,road:true,airport:true},demand:{raw:99,consumer:110,tech:72},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:120,consumer:313,tech:902},taxRate:0.25,tariffRate:0.04,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'rs',name:'Сербия',macroRegion:'eu',x:0,y:0,neighbors:["hu","ro","bg","mk","xk","me","ba","hr"],landlocked:true,infra:{port:false,rail:true,road:true,airport:true},demand:{raw:99,consumer:99,tech:68},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:120,consumer:313,tech:902},taxRate:0.25,tariffRate:0.04,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'sk',name:'Словакия',macroRegion:'eu',x:0,y:0,neighbors:["cz","pl","ua","hu","at"],landlocked:true,infra:{port:false,rail:true,road:true,airport:true},demand:{raw:146,consumer:198,tech:130},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:992},taxRate:0.24,tariffRate:0.04,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:1.8,stability:0.88},
  {id:'si',name:'Словения',macroRegion:'eu',x:0,y:0,neighbors:["at","hu","hr","it"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:146,consumer:178,tech:130},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:992},taxRate:0.24,tariffRate:0.04,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:1.8,stability:0.88},
  {id:'ua',name:'Украина',macroRegion:'eu',x:0,y:0,neighbors:["by","ru","pl","sk","hu","ro","md"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:90,consumer:110,tech:80},demandGrowth:{raw:0.022,consumer:0.015,tech:0.032},basePrice:{raw:120,consumer:313,tech:902},taxRate:0.18,tariffRate:0.08,labor:18,energy:22,rawMat:20,inflation:0.12,fxRisk:0.12,storageCost:1.3,stability:0.55},
  {id:'fo',name:'Фарерские острова',macroRegion:'eu',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:811},taxRate:0.27,tariffRate:0.04,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'fi',name:'Финляндия',macroRegion:'eu',x:0,y:0,neighbors:["ru","se","no"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:270,consumer:297,tech:204},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:179,consumer:468,tech:1372},taxRate:0.24,tariffRate:0.04,labor:68,energy:38,rawMat:45,inflation:0.02,fxRisk:0.01,storageCost:1.8,stability:0.95},
  {id:'fr',name:'Франция',macroRegion:'eu',x:0,y:0,neighbors:["be","lu","de","ch","it","es"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:140,consumer:230,tech:190},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:179,consumer:468,tech:1372},taxRate:0.25,tariffRate:0.04,labor:58,energy:34,rawMat:40,inflation:0.02,fxRisk:0.01,storageCost:1.8,stability:0.92},
  {id:'hr',name:'Хорватия',macroRegion:'eu',x:0,y:0,neighbors:["si","hu","rs","ba","me"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:178,consumer:218,tech:137},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:992},taxRate:0.24,tariffRate:0.04,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:1.8,stability:0.88},
  {id:'me',name:'Черногория',macroRegion:'eu',x:0,y:0,neighbors:["hr","ba","rs","xk","al"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:99,consumer:105,tech:72},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:120,consumer:313,tech:902},taxRate:0.25,tariffRate:0.04,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'cz',name:'Чехия',macroRegion:'eu',x:0,y:0,neighbors:["de","pl","sk","at"],landlocked:true,infra:{port:false,rail:true,road:true,airport:true},demand:{raw:178,consumer:198,tech:144},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:992},taxRate:0.21,tariffRate:0.04,labor:32,energy:30,rawMat:32,inflation:0.03,fxRisk:0.015,storageCost:1.8,stability:0.88},
  {id:'ch',name:'Швейцария',macroRegion:'eu',x:0,y:0,neighbors:["de","at","it","fr"],landlocked:true,infra:{port:false,rail:true,road:true,airport:true},demand:{raw:297,consumer:363,tech:240},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:165,consumer:440,tech:1250},taxRate:0.15,tariffRate:0.02,labor:82,energy:38,rawMat:48,inflation:0.01,fxRisk:0.005,storageCost:1.8,stability:0.98},
  {id:'se',name:'Швеция',macroRegion:'eu',x:0,y:0,neighbors:["no","fi"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:243,consumer:314,tech:216},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:179,consumer:468,tech:1372},taxRate:0.21,tariffRate:0.04,labor:62,energy:28,rawMat:38,inflation:0.02,fxRisk:0.01,storageCost:1.8,stability:0.96},
  {id:'ee',name:'Эстония',macroRegion:'eu',x:0,y:0,neighbors:["ru","lv"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:154,consumer:188,tech:158},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:992},taxRate:0.24,tariffRate:0.04,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:1.8,stability:0.88},
  {id:'az',name:'Азербайджан',macroRegion:'as',x:0,y:0,neighbors:["ru","ge","am","ir","tr"],landlocked:true,infra:{port:false,rail:true,road:true,airport:true},demand:{raw:100,consumer:110,tech:81},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:810},taxRate:0.25,tariffRate:0.1,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'am',name:'Армения',macroRegion:'as',x:0,y:0,neighbors:["ge","az","ir","tr"],landlocked:true,infra:{port:false,rail:true,road:true,airport:true},demand:{raw:100,consumer:121,tech:81},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:810},taxRate:0.25,tariffRate:0.1,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'af',name:'Афганистан',macroRegion:'as',x:0,y:0,neighbors:["ir","tm","uz","tj","cn","pk"],landlocked:true,infra:{port:false,rail:false,road:true,airport:true},demand:{raw:30,consumer:33,tech:24},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:74,consumer:192,tech:563},taxRate:0.3,tariffRate:0.1,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'bd',name:'Бангладеш',macroRegion:'as',x:0,y:0,neighbors:["in","mm"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:126,consumer:119,tech:103},demandGrowth:{raw:0.035,consumer:0.04,tech:0.045},basePrice:{raw:105,consumer:260,tech:820},taxRate:0.27,tariffRate:0.14,labor:8,energy:24,rawMat:18,inflation:0.08,fxRisk:0.07,storageCost:1.3,stability:0.65},
  {id:'bh',name:'Бахрейн',macroRegion:'as',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:189,consumer:218,tech:154},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:116,consumer:304,tech:891},taxRate:0.24,tariffRate:0.06,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:1.8,stability:0.88},
  {id:'bn',name:'Бруней',macroRegion:'as',x:0,y:0,neighbors:["my"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:189,consumer:178,tech:154},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:116,consumer:304,tech:891},taxRate:0.24,tariffRate:0.06,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:1.8,stability:0.88},
  {id:'bt',name:'Бутан',macroRegion:'as',x:0,y:0,neighbors:["cn","in"],landlocked:true,infra:{port:false,rail:false,road:true,airport:false},demand:{raw:105,consumer:105,tech:86},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:810},taxRate:0.25,tariffRate:0.1,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'vn',name:'Вьетнам',macroRegion:'as',x:0,y:0,neighbors:["cn","la","kh"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:137,consumer:129,tech:123},demandGrowth:{raw:0.035,consumer:0.04,tech:0.045},basePrice:{raw:106,consumer:276,tech:810},taxRate:0.2,tariffRate:0.08,labor:12,energy:24,rawMat:22,inflation:0.04,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'ge',name:'Грузия',macroRegion:'as',x:0,y:0,neighbors:["ru","tr","am","az"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:105,consumer:105,tech:81},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:810},taxRate:0.25,tariffRate:0.1,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'il',name:'Израиль',macroRegion:'as',x:0,y:0,neighbors:["lb","sy","jo","eg","ps"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:270,consumer:347,tech:270},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:158,consumer:413,tech:1232},taxRate:0.23,tariffRate:0.05,labor:55,energy:34,rawMat:40,inflation:0.03,fxRisk:0.02,storageCost:1.8,stability:0.82},
  {id:'in',name:'Индия',macroRegion:'as',x:0,y:0,neighbors:["pk","cn","np","bt","bd","mm"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:260,consumer:340,tech:220},demandGrowth:{raw:0.035,consumer:0.04,tech:0.045},basePrice:{raw:116,consumer:304,tech:891},taxRate:0.28,tariffRate:0.12,labor:14,energy:26,rawMat:24,inflation:0.05,fxRisk:0.04,storageCost:1.8,stability:0.8},
  {id:'id',name:'Индонезия',macroRegion:'as',x:0,y:0,neighbors:["my","pg","tl"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:160,consumer:200,tech:120},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:116,consumer:304,tech:891},taxRate:0.22,tariffRate:0.08,labor:14,energy:24,rawMat:24,inflation:0.04,fxRisk:0.04,storageCost:1.8,stability:0.78},
  {id:'jo',name:'Иордания',macroRegion:'as',x:0,y:0,neighbors:["sy","iq","sa","ps","il"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:95,consumer:105,tech:95},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:810},taxRate:0.25,tariffRate:0.1,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'iq',name:'Ирак',macroRegion:'as',x:0,y:0,neighbors:["tr","ir","kw","sa","jo","sy"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:90,consumer:116,tech:90},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:810},taxRate:0.15,tariffRate:0.1,labor:20,energy:8,rawMat:14,inflation:0.1,fxRisk:0.1,storageCost:1.3,stability:0.55},
  {id:'ir',name:'Иран',macroRegion:'as',x:0,y:0,neighbors:["iq","tr","am","az","tm","af","pk"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:90,consumer:121,tech:90},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:810},taxRate:0.25,tariffRate:0.15,labor:18,energy:8,rawMat:14,inflation:0.35,fxRisk:0.2,storageCost:1.3,stability:0.6},
  {id:'ye',name:'Йемен',macroRegion:'as',x:0,y:0,neighbors:["sa","om"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:29,consumer:31,tech:24},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:74,consumer:192,tech:563},taxRate:0.3,tariffRate:0.1,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'kz',name:'Казахстан',macroRegion:'as',x:0,y:0,neighbors:["ru","cn","kg","uz","tm"],landlocked:true,infra:{port:false,rail:true,road:true,airport:true},demand:{raw:100,consumer:110,tech:99},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:810},taxRate:0.2,tariffRate:0.08,labor:20,energy:14,rawMat:16,inflation:0.1,fxRisk:0.1,storageCost:1.3,stability:0.7},
  {id:'kh',name:'Камбоджа',macroRegion:'as',x:0,y:0,neighbors:["th","la","vn"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:55,consumer:67,tech:54},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:95,consumer:248,tech:729},taxRate:0.27,tariffRate:0.1,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'qa',name:'Катар',macroRegion:'as',x:0,y:0,neighbors:["sa"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:315,consumer:330,tech:297},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:155,consumer:420,tech:1150},taxRate:0.1,tariffRate:0.04,labor:55,energy:8,rawMat:22,inflation:0.02,fxRisk:0.01,storageCost:1.8,stability:0.9},
  {id:'cy',name:'Кипр',macroRegion:'as',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:198,consumer:188,tech:162},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:116,consumer:304,tech:891},taxRate:0.24,tariffRate:0.06,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:1.8,stability:0.88},
  {id:'kg',name:'Киргизия',macroRegion:'as',x:0,y:0,neighbors:["kz","uz","tj","cn"],landlocked:true,infra:{port:false,rail:false,road:true,airport:true},demand:{raw:55,consumer:64,tech:54},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:95,consumer:248,tech:729},taxRate:0.27,tariffRate:0.1,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'cn',name:'Китай',macroRegion:'as',x:0,y:0,neighbors:["kp","ru","mn","kz","kg","tj","af","pk","in","np","bt","mm","la","vn"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:380,consumer:480,tech:450},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:158,consumer:413,tech:1232},taxRate:0.25,tariffRate:0.07,labor:28,energy:28,rawMat:30,inflation:0.02,fxRisk:0.02,storageCost:1.8,stability:0.88},
  {id:'kp',name:'КНДР',macroRegion:'as',x:0,y:0,neighbors:["cn","ru","kr"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:100,consumer:110,tech:99},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:810},taxRate:0.25,tariffRate:0.1,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'kw',name:'Кувейт',macroRegion:'as',x:0,y:0,neighbors:["iq","sa"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:300,consumer:363,tech:297},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:144,consumer:375,tech:1100},taxRate:0.15,tariffRate:0.04,labor:48,energy:8,rawMat:20,inflation:0.03,fxRisk:0.01,storageCost:1.8,stability:0.86},
  {id:'la',name:'Лаос',macroRegion:'as',x:0,y:0,neighbors:["cn","mm","th","kh","vn"],landlocked:true,infra:{port:false,rail:false,road:true,airport:true},demand:{raw:58,consumer:61,tech:42},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:95,consumer:248,tech:729},taxRate:0.27,tariffRate:0.1,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'lb',name:'Ливан',macroRegion:'as',x:0,y:0,neighbors:["sy","il"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:105,consumer:116,tech:77},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:810},taxRate:0.25,tariffRate:0.1,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'my',name:'Малайзия',macroRegion:'as',x:0,y:0,neighbors:["th","id","bn"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:198,consumer:188,tech:146},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:116,consumer:304,tech:891},taxRate:0.24,tariffRate:0.06,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:1.8,stability:0.88},
  {id:'mv',name:'Мальдивы',macroRegion:'as',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:110,consumer:116,tech:81},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:810},taxRate:0.25,tariffRate:0.1,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'mn',name:'Монголия',macroRegion:'as',x:0,y:0,neighbors:["ru","cn"],landlocked:true,infra:{port:false,rail:true,road:true,airport:true},demand:{raw:110,consumer:99,tech:81},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:810},taxRate:0.25,tariffRate:0.1,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'mm',name:'Мьянма',macroRegion:'as',x:0,y:0,neighbors:["bd","in","cn","la","th"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:61,consumer:67,tech:45},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:95,consumer:248,tech:729},taxRate:0.27,tariffRate:0.1,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'np',name:'Непал',macroRegion:'as',x:0,y:0,neighbors:["cn","in"],landlocked:true,infra:{port:false,rail:false,road:true,airport:true},demand:{raw:50,consumer:61,tech:47},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:95,consumer:248,tech:729},taxRate:0.27,tariffRate:0.1,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'ae',name:'ОАЭ',macroRegion:'as',x:0,y:0,neighbors:["om","sa","qa"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:300,consumer:314,tech:243},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:150,consumer:420,tech:1150},taxRate:0.09,tariffRate:0.04,labor:45,energy:12,rawMat:28,inflation:0.02,fxRisk:0.01,storageCost:1.8,stability:0.92},
  {id:'om',name:'Оман',macroRegion:'as',x:0,y:0,neighbors:["ae","sa","ye"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:171,consumer:218,tech:162},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:116,consumer:304,tech:891},taxRate:0.24,tariffRate:0.06,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:1.8,stability:0.88},
  {id:'pk',name:'Пакистан',macroRegion:'as',x:0,y:0,neighbors:["ir","af","cn","in"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:120,consumer:132,tech:113},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:105,consumer:260,tech:820},taxRate:0.29,tariffRate:0.14,labor:10,energy:22,rawMat:18,inflation:0.15,fxRisk:0.12,storageCost:1.3,stability:0.6},
  {id:'ps',name:'Палестина',macroRegion:'as',x:0,y:0,neighbors:["il","jo","eg"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:55,consumer:54,tech:52},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:95,consumer:248,tech:729},taxRate:0.27,tariffRate:0.1,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'ru',name:'Россия',macroRegion:'as',x:0,y:0,neighbors:["no","fi","ee","lv","lt","pl","by","ua","ge","az","kz","cn","mn","kp"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:180,consumer:170,tech:130},demandGrowth:{raw:0.018,consumer:0.015,tech:0.028},basePrice:{raw:116,consumer:304,tech:891},taxRate:0.2,tariffRate:0.08,labor:25,energy:15,rawMat:18,inflation:0.07,fxRisk:0.08,storageCost:1.8,stability:0.72},
  {id:'sa',name:'Саудовская Аравия',macroRegion:'as',x:0,y:0,neighbors:["jo","iq","kw","qa","ae","om","ye"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:162,consumer:198,tech:146},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:116,consumer:304,tech:891},taxRate:0.2,tariffRate:0.06,labor:35,energy:10,rawMat:18,inflation:0.025,fxRisk:0.02,storageCost:1.8,stability:0.82},
  {id:'sy',name:'Сирия',macroRegion:'as',x:0,y:0,neighbors:["tr","iq","jo","il","lb"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:50,consumer:57,tech:45},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:95,consumer:248,tech:729},taxRate:0.27,tariffRate:0.1,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'tj',name:'Таджикистан',macroRegion:'as',x:0,y:0,neighbors:["uz","kg","cn","af"],landlocked:true,infra:{port:false,rail:false,road:true,airport:true},demand:{raw:52,consumer:57,tech:47},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:95,consumer:248,tech:729},taxRate:0.27,tariffRate:0.1,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'th',name:'Таиланд',macroRegion:'as',x:0,y:0,neighbors:["mm","la","kh","my"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:171,consumer:218,tech:154},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:116,consumer:304,tech:891},taxRate:0.2,tariffRate:0.08,labor:18,energy:28,rawMat:26,inflation:0.02,fxRisk:0.03,storageCost:1.8,stability:0.8},
  {id:'tw',name:'Тайвань',macroRegion:'as',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:95,consumer:121,tech:86},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:810},taxRate:0.25,tariffRate:0.1,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'tl',name:'Тимор-Лешти',macroRegion:'as',x:0,y:0,neighbors:["id"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:95,consumer:116,tech:86},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:810},taxRate:0.25,tariffRate:0.1,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'tm',name:'Туркменистан',macroRegion:'as',x:0,y:0,neighbors:["kz","uz","af","ir"],landlocked:true,infra:{port:false,rail:true,road:true,airport:true},demand:{raw:95,consumer:121,tech:86},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:810},taxRate:0.25,tariffRate:0.1,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'tr',name:'Турция',macroRegion:'as',x:0,y:0,neighbors:["gr","bg","ge","am","az","ir","iq","sy"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:143,consumer:182,tech:128},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:116,consumer:304,tech:891},taxRate:0.25,tariffRate:0.1,labor:24,energy:30,rawMat:28,inflation:0.25,fxRisk:0.12,storageCost:1.8,stability:0.7},
  {id:'uz',name:'Узбекистан',macroRegion:'as',x:0,y:0,neighbors:["kz","kg","tj","af","tm"],landlocked:true,infra:{port:false,rail:true,road:true,airport:true},demand:{raw:55,consumer:61,tech:50},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:95,consumer:248,tech:729},taxRate:0.15,tariffRate:0.1,labor:10,energy:16,rawMat:16,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.68},
  {id:'ph',name:'Филиппины',macroRegion:'as',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:120,consumer:145,tech:113},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:106,consumer:276,tech:810},taxRate:0.25,tariffRate:0.09,labor:14,energy:28,rawMat:24,inflation:0.05,fxRisk:0.05,storageCost:1.3,stability:0.74},
  {id:'lk',name:'Шри-Ланка',macroRegion:'as',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:105,consumer:110,tech:77},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:810},taxRate:0.25,tariffRate:0.1,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'kr',name:'Южная Корея',macroRegion:'as',x:0,y:0,neighbors:["kp"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:130,consumer:180,tech:220},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:158,consumer:413,tech:1232},taxRate:0.25,tariffRate:0.05,labor:52,energy:34,rawMat:38,inflation:0.02,fxRisk:0.015,storageCost:1.8,stability:0.92},
  {id:'jp',name:'Япония',macroRegion:'as',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:180,consumer:260,tech:300},demandGrowth:{raw:0.012,consumer:0.015,tech:0.022},basePrice:{raw:158,consumer:390,tech:1100},taxRate:0.3,tariffRate:0.04,labor:65,energy:38,rawMat:42,inflation:0.015,fxRisk:0.015,storageCost:1.8,stability:0.95},
  {id:'vi',name:'Американские Виргинские острова',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'ai',name:'Ангилья',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'aw',name:'Аруба',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:10,consumer:11,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'bs',name:'Багамы',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:24,consumer:31,tech:24},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:972},taxRate:0.24,tariffRate:0.05,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:2.4,stability:0.88},
  {id:'bb',name:'Барбадос',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:24,consumer:36,tech:24},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:972},taxRate:0.24,tariffRate:0.05,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:2.4,stability:0.88},
  {id:'bz',name:'Белиз',macroRegion:'na',x:0,y:0,neighbors:["mx","gt"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:84,consumer:120,tech:95},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:120,consumer:313,tech:883},taxRate:0.25,tariffRate:0.05,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'bm',name:'Бермуды',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:10,consumer:11,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'vg',name:'Британские Виргинские острова',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:11,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'ht',name:'Гаити',macroRegion:'na',x:0,y:0,neighbors:["do"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:26,consumer:34,tech:29},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:83,consumer:218,tech:614},taxRate:0.3,tariffRate:0.05,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'gp',name:'Гваделупа',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'gt',name:'Гватемала',macroRegion:'na',x:0,y:0,neighbors:["mx","bz","hn","sv"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:84,consumer:114,tech:90},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:120,consumer:313,tech:883},taxRate:0.25,tariffRate:0.05,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'hn',name:'Гондурас',macroRegion:'na',x:0,y:0,neighbors:["gt","sv","ni"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:48,consumer:59,tech:52},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'gd',name:'Гренада',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'gl',name:'Гренландия',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:11,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'dm',name:'Доминика',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:11,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'do',name:'Доминиканская Республика',macroRegion:'na',x:0,y:0,neighbors:["ht"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:72,consumer:114,tech:105},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:120,consumer:313,tech:883},taxRate:0.25,tariffRate:0.05,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'ky',name:'Каймановы острова',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'ca',name:'Канада',macroRegion:'na',x:0,y:0,neighbors:["us"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:264,consumer:360,tech:300},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:179,consumer:468,tech:1344},taxRate:0.26,tariffRate:0.03,labor:60,energy:20,rawMat:28,inflation:0.025,fxRisk:0.01,storageCost:1.8,stability:0.96},
  {id:'bq',name:'Карибские Нидерланды',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:10,consumer:11,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'cr',name:'Коста-Рика',macroRegion:'na',x:0,y:0,neighbors:["ni","pa"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:158,consumer:238,tech:180},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:972},taxRate:0.24,tariffRate:0.05,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:1.8,stability:0.88},
  {id:'cu',name:'Куба',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:88,consumer:120,tech:100},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:120,consumer:313,tech:883},taxRate:0.25,tariffRate:0.05,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'cw',name:'Кюрасао',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:10,consumer:11,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'mq',name:'Мартиника',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:10,consumer:11,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'mx',name:'Мексика',macroRegion:'na',x:0,y:0,neighbors:["us","gt","bz"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:140,consumer:180,tech:120},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:972},taxRate:0.3,tariffRate:0.08,labor:18,energy:24,rawMat:26,inflation:0.045,fxRisk:0.05,storageCost:1.8,stability:0.78},
  {id:'ms',name:'Монтсеррат',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:false},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'ni',name:'Никарагуа',macroRegion:'na',x:0,y:0,neighbors:["hn","cr"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:40,consumer:59,tech:52},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'pa',name:'Панама',macroRegion:'na',x:0,y:0,neighbors:["cr","co"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:144,consumer:216,tech:189},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:972},taxRate:0.24,tariffRate:0.05,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:1.8,stability:0.88},
  {id:'pr',name:'Пуэрто-Рико',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:10,consumer:11,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'sv',name:'Сальвадор',macroRegion:'na',x:0,y:0,neighbors:["gt","hn"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:72,consumer:126,tech:90},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:120,consumer:313,tech:883},taxRate:0.25,tariffRate:0.05,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'bl',name:'Сен-Бартелеми',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:10,consumer:11,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'mf',name:'Сен-Мартен',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'vc',name:'Сент-Винсент и Гренадины',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:11,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'kn',name:'Сент-Китс и Невис',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'lc',name:'Сент-Люсия',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:11,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'sx',name:'Синт-Мартен',macroRegion:'na',x:0,y:0,neighbors:["mf"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'us',name:'США',macroRegion:'na',x:0,y:0,neighbors:["ca","mx"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:320,consumer:520,tech:420},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:179,consumer:360,tech:980},taxRate:0.21,tariffRate:0.03,labor:72,energy:22,rawMat:35,inflation:0.025,fxRisk:0.005,storageCost:1.8,stability:0.96},
  {id:'tc',name:'Тёркс и Кайкос',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:10,consumer:11,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'tt',name:'Тринидад и Тобаго',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:22,consumer:32,tech:24},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:132,consumer:344,tech:972},taxRate:0.24,tariffRate:0.05,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:2.4,stability:0.88},
  {id:'jm',name:'Ямайка',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:76,consumer:132,tech:105},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:120,consumer:313,tech:883},taxRate:0.25,tariffRate:0.05,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'ag',name:'Antigua and Barbuda',macroRegion:'na',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:10,consumer:11,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:108,consumer:282,tech:795},taxRate:0.27,tariffRate:0.05,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'ar',name:'Аргентина',macroRegion:'sa',x:0,y:0,neighbors:["cl","bo","py","br","uy"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:80,consumer:77,tech:36},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:109,consumer:285,tech:874},taxRate:0.35,tariffRate:0.12,labor:24,energy:22,rawMat:22,inflation:0.8,fxRisk:0.25,storageCost:1.3,stability:0.6},
  {id:'bo',name:'Боливия',macroRegion:'sa',x:0,y:0,neighbors:["pe","br","py","ar","cl"],landlocked:true,infra:{port:false,rail:false,road:true,airport:true},demand:{raw:46,consumer:37,tech:21},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:95,consumer:248,tech:762},taxRate:0.27,tariffRate:0.11,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'br',name:'Бразилия',macroRegion:'sa',x:0,y:0,neighbors:["fr","sr","gy","ve","co","pe","bo","py","ar","uy"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:170,consumer:200,tech:120},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:116,consumer:304,tech:931},taxRate:0.34,tariffRate:0.14,labor:22,energy:24,rawMat:22,inflation:0.05,fxRisk:0.06,storageCost:1.8,stability:0.76},
  {id:'ve',name:'Венесуэла',macroRegion:'sa',x:0,y:0,neighbors:["co","br","gy"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:84,consumer:67,tech:42},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:846},taxRate:0.25,tariffRate:0.11,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'gy',name:'Гайана',macroRegion:'sa',x:0,y:0,neighbors:["ve","br","sr"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:84,consumer:67,tech:36},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:846},taxRate:0.25,tariffRate:0.11,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'co',name:'Колумбия',macroRegion:'sa',x:0,y:0,neighbors:["pa","ve","br","pe","ec"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:88,consumer:67,tech:40},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:846},taxRate:0.35,tariffRate:0.1,labor:18,energy:22,rawMat:22,inflation:0.06,fxRisk:0.06,storageCost:1.3,stability:0.72},
  {id:'py',name:'Парагвай',macroRegion:'sa',x:0,y:0,neighbors:["bo","br","ar"],landlocked:true,infra:{port:false,rail:false,road:true,airport:true},demand:{raw:80,consumer:67,tech:42},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:846},taxRate:0.25,tariffRate:0.11,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'pe',name:'Перу',macroRegion:'sa',x:0,y:0,neighbors:["ec","co","br","bo","cl"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:80,consumer:67,tech:42},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:846},taxRate:0.29,tariffRate:0.09,labor:18,energy:22,rawMat:20,inflation:0.04,fxRisk:0.05,storageCost:1.3,stability:0.72},
  {id:'sr',name:'Суринам',macroRegion:'sa',x:0,y:0,neighbors:["gy","br","gf"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:72,consumer:77,tech:36},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:846},taxRate:0.25,tariffRate:0.11,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'uy',name:'Уругвай',macroRegion:'sa',x:0,y:0,neighbors:["br","ar"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:144,consumer:120,tech:72},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:116,consumer:304,tech:931},taxRate:0.24,tariffRate:0.11,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:1.8,stability:0.88},
  {id:'fk',name:'Фолклендские острова',macroRegion:'sa',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:95,consumer:248,tech:762},taxRate:0.27,tariffRate:0.11,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'gf',name:'Французская Гвиана',macroRegion:'sa',x:0,y:0,neighbors:["sr","br"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:84,consumer:70,tech:36},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:846},taxRate:0.25,tariffRate:0.11,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'cl',name:'Чили',macroRegion:'sa',x:0,y:0,neighbors:["pe","bo","ar"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:158,consumer:132,tech:72},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:116,consumer:304,tech:931},taxRate:0.27,tariffRate:0.06,labor:30,energy:26,rawMat:20,inflation:0.04,fxRisk:0.04,storageCost:1.8,stability:0.84},
  {id:'ec',name:'Эквадор',macroRegion:'sa',x:0,y:0,neighbors:["co","pe"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:76,consumer:77,tech:44},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:106,consumer:276,tech:846},taxRate:0.25,tariffRate:0.11,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'dz',name:'Алжир',macroRegion:'af',x:0,y:0,neighbors:["ma","eh","mr","ml","ne","ly","tn"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:63,consumer:60,tech:32},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:115,consumer:304,tech:920},taxRate:0.25,tariffRate:0.13,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'ao',name:'Ангола',macroRegion:'af',x:0,y:0,neighbors:["cg","cd","zm","na"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:70,consumer:57,tech:27},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:115,consumer:304,tech:920},taxRate:0.25,tariffRate:0.13,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'bj',name:'Бенин',macroRegion:'af',x:0,y:0,neighbors:["tg","bf","ne","ng"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:22,consumer:17,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'bw',name:'Ботсвана',macroRegion:'af',x:0,y:0,neighbors:["na","za","zw","zm"],landlocked:true,infra:{port:false,rail:true,road:true,airport:true},demand:{raw:74,consumer:66,tech:29},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:115,consumer:304,tech:920},taxRate:0.25,tariffRate:0.13,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'bf',name:'Буркина-Фасо',macroRegion:'af',x:0,y:0,neighbors:["ml","ne","bj","tg","gh","ci"],landlocked:true,infra:{port:false,rail:false,road:true,airport:true},demand:{raw:22,consumer:18,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'bi',name:'Бурунди',macroRegion:'af',x:0,y:0,neighbors:["rw","tz","cd"],landlocked:true,infra:{port:false,rail:false,road:true,airport:false},demand:{raw:22,consumer:16,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'ga',name:'Габон',macroRegion:'af',x:0,y:0,neighbors:["gq","cm","cg"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:74,consumer:60,tech:27},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:115,consumer:304,tech:920},taxRate:0.25,tariffRate:0.13,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'gm',name:'Гамбия',macroRegion:'af',x:0,y:0,neighbors:["sn"],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:22,consumer:20,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'gh',name:'Гана',macroRegion:'af',x:0,y:0,neighbors:["ci","bf","tg"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:40,consumer:36,tech:15},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'gn',name:'Гвинея',macroRegion:'af',x:0,y:0,neighbors:["gw","sn","ml","ci","lr","sl"],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:22,consumer:16,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'gw',name:'Гвинея-Бисау',macroRegion:'af',x:0,y:0,neighbors:["sn","gn"],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:22,consumer:20,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'dj',name:'Джибути',macroRegion:'af',x:0,y:0,neighbors:["er","et","so"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:35,consumer:31,tech:17},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'cd',name:'ДР Конго',macroRegion:'af',x:0,y:0,neighbors:["cg","cf","ss","ug","rw","bi","tz","zm","ao"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:23,consumer:16,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'eg',name:'Египет',macroRegion:'af',x:0,y:0,neighbors:["ly","sd","il","ps"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:86,consumer:82,tech:43},demandGrowth:{raw:0.022,consumer:0.03,tech:0.035},basePrice:{raw:115,consumer:304,tech:920},taxRate:0.22,tariffRate:0.14,labor:14,energy:18,rawMat:20,inflation:0.2,fxRisk:0.12,storageCost:1.3,stability:0.65},
  {id:'zm',name:'Замбия',macroRegion:'af',x:0,y:0,neighbors:["cd","tz","mw","mz","zw","bw","na","ao"],landlocked:true,infra:{port:false,rail:false,road:true,airport:true},demand:{raw:39,consumer:36,tech:16},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'eh',name:'Западная Сахара',macroRegion:'af',x:0,y:0,neighbors:["ma","mr","dz"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:37,consumer:36,tech:18},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'zw',name:'Зимбабве',macroRegion:'af',x:0,y:0,neighbors:["za","bw","zm","mz"],landlocked:true,infra:{port:false,rail:false,road:true,airport:true},demand:{raw:21,consumer:20,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'cv',name:'Кабо-Верде',macroRegion:'af',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'cm',name:'Камерун',macroRegion:'af',x:0,y:0,neighbors:["ng","td","cf","cg","ga","gq"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:42,consumer:36,tech:17},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'ic',name:'Канарские острова',macroRegion:'af',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'ke',name:'Кения',macroRegion:'af',x:0,y:0,neighbors:["ss","et","so","tz","ug"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:39,consumer:31,tech:18},demandGrowth:{raw:0.035,consumer:0.04,tech:0.045},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.3,tariffRate:0.12,labor:10,energy:24,rawMat:18,inflation:0.07,fxRisk:0.08,storageCost:1,stability:0.68},
  {id:'km',name:'Коморы',macroRegion:'af',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:false},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'ci',name:'Кот-д’Ивуар',macroRegion:'af',x:0,y:0,neighbors:["lr","gn","ml","bf","gh"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:42,consumer:30,tech:17},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'ls',name:'Лесото',macroRegion:'af',x:0,y:0,neighbors:["za"],landlocked:true,infra:{port:false,rail:false,road:true,airport:false},demand:{raw:40,consumer:30,tech:14},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'lr',name:'Либерия',macroRegion:'af',x:0,y:0,neighbors:["sl","gn","ci"],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:22,consumer:20,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'ly',name:'Ливия',macroRegion:'af',x:0,y:0,neighbors:["tn","dz","ne","td","sd","eg"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:74,consumer:57,tech:26},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:115,consumer:304,tech:920},taxRate:0.25,tariffRate:0.13,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'mu',name:'Маврикий',macroRegion:'af',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:22,consumer:17,tech:8},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:127,consumer:334,tech:1012},taxRate:0.24,tariffRate:0.13,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:2.4,stability:0.88},
  {id:'mr',name:'Мавритания',macroRegion:'af',x:0,y:0,neighbors:["eh","dz","ml","sn"],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:42,consumer:36,tech:15},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'mg',name:'Мадагаскар',macroRegion:'af',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:23,consumer:19,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'yt',name:'Майотта',macroRegion:'af',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'mw',name:'Малави',macroRegion:'af',x:0,y:0,neighbors:["tz","mz","zm"],landlocked:true,infra:{port:false,rail:false,road:true,airport:true},demand:{raw:23,consumer:20,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'ml',name:'Мали',macroRegion:'af',x:0,y:0,neighbors:["dz","ne","bf","ci","gn","sn","mr"],landlocked:true,infra:{port:false,rail:false,road:true,airport:true},demand:{raw:23,consumer:19,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'ma',name:'Марокко',macroRegion:'af',x:0,y:0,neighbors:["dz","eh","es"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:77,consumer:60,tech:27},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:115,consumer:304,tech:920},taxRate:0.25,tariffRate:0.13,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'mz',name:'Мозамбик',macroRegion:'af',x:0,y:0,neighbors:["tz","mw","zm","zw","za","sz"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:23,consumer:18,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:105,consumer:260,tech:820},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'na',name:'Намибия',macroRegion:'af',x:0,y:0,neighbors:["ao","zm","bw","za"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:63,consumer:60,tech:29},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:115,consumer:304,tech:920},taxRate:0.25,tariffRate:0.13,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'ne',name:'Нигер',macroRegion:'af',x:0,y:0,neighbors:["ly","td","ng","bj","bf","ml","dz"],landlocked:true,infra:{port:false,rail:false,road:true,airport:true},demand:{raw:19,consumer:17,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'ng',name:'Нигерия',macroRegion:'af',x:0,y:0,neighbors:["bj","ne","td","cm"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:88,consumer:88,tech:40},demandGrowth:{raw:0.035,consumer:0.04,tech:0.045},basePrice:{raw:105,consumer:260,tech:820},taxRate:0.3,tariffRate:0.12,labor:12,energy:18,rawMat:16,inflation:0.18,fxRisk:0.15,storageCost:1.3,stability:0.6},
  {id:'cg',name:'Республика Конго',macroRegion:'af',x:0,y:0,neighbors:["ga","cm","cf","cd","ao"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:42,consumer:35,tech:17},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'re',name:'Реюньон',macroRegion:'af',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'rw',name:'Руанда',macroRegion:'af',x:0,y:0,neighbors:["ug","tz","bi","cd"],landlocked:true,infra:{port:false,rail:false,road:true,airport:true},demand:{raw:42,consumer:36,tech:14},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'st',name:'Сан-Томе и Принсипи',macroRegion:'af',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'sc',name:'Сейшелы',macroRegion:'af',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'sn',name:'Сенегал',macroRegion:'af',x:0,y:0,neighbors:["mr","ml","gn","gw","gm"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:35,consumer:30,tech:15},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'so',name:'Сомали',macroRegion:'af',x:0,y:0,neighbors:["dj","et","ke"],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:19,consumer:17,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'sd',name:'Судан',macroRegion:'af',x:0,y:0,neighbors:["eg","ly","td","cf","ss","et","er"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:35,consumer:30,tech:15},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'sl',name:'Сьерра-Леоне',macroRegion:'af',x:0,y:0,neighbors:["gn","lr"],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:19,consumer:19,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'tz',name:'Танзания',macroRegion:'af',x:0,y:0,neighbors:["ke","ug","rw","bi","cd","zm","mw","mz"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:37,consumer:33,tech:16},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'tg',name:'Того',macroRegion:'af',x:0,y:0,neighbors:["gh","bf","bj"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:20,consumer:19,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'tn',name:'Тунис',macroRegion:'af',x:0,y:0,neighbors:["dz","ly"],landlocked:false,infra:{port:true,rail:false,road:true,airport:true},demand:{raw:37,consumer:30,tech:16},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'ug',name:'Уганда',macroRegion:'af',x:0,y:0,neighbors:["ss","ke","tz","rw","cd"],landlocked:true,infra:{port:false,rail:false,road:true,airport:true},demand:{raw:39,consumer:35,tech:17},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:104,consumer:273,tech:828},taxRate:0.27,tariffRate:0.13,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'cf',name:'ЦАР',macroRegion:'af',x:0,y:0,neighbors:["td","sd","ss","cd","cg","cm"],landlocked:true,infra:{port:false,rail:false,road:false,airport:true},demand:{raw:23,consumer:18,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'td',name:'Чад',macroRegion:'af',x:0,y:0,neighbors:["ly","sd","cf","cm","ng","ne"],landlocked:true,infra:{port:false,rail:false,road:false,airport:true},demand:{raw:20,consumer:16,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'gq',name:'Экваториальная Гвинея',macroRegion:'af',x:0,y:0,neighbors:["cm","ga"],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:74,consumer:63,tech:27},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:115,consumer:304,tech:920},taxRate:0.25,tariffRate:0.13,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'er',name:'Эритрея',macroRegion:'af',x:0,y:0,neighbors:["sd","et","dj"],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:20,consumer:20,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'sz',name:'Эсватини',macroRegion:'af',x:0,y:0,neighbors:["za","mz"],landlocked:true,infra:{port:false,rail:false,road:true,airport:true},demand:{raw:63,consumer:60,tech:27},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:115,consumer:304,tech:920},taxRate:0.25,tariffRate:0.13,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:1.3,stability:0.78},
  {id:'et',name:'Эфиопия',macroRegion:'af',x:0,y:0,neighbors:["er","dj","so","ke","ss","sd"],landlocked:true,infra:{port:false,rail:true,road:true,airport:true},demand:{raw:37,consumer:31,tech:18},demandGrowth:{raw:0.035,consumer:0.04,tech:0.045},basePrice:{raw:105,consumer:260,tech:820},taxRate:0.3,tariffRate:0.15,labor:8,energy:20,rawMat:14,inflation:0.2,fxRisk:0.15,storageCost:1,stability:0.6},
  {id:'za',name:'ЮАР',macroRegion:'af',x:0,y:0,neighbors:["na","bw","zw","mz","sz","ls"],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:70,consumer:60,tech:29},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:115,consumer:304,tech:920},taxRate:0.27,tariffRate:0.1,labor:20,energy:26,rawMat:22,inflation:0.06,fxRisk:0.08,storageCost:1.3,stability:0.7},
  {id:'ss',name:'Южный Судан',macroRegion:'af',x:0,y:0,neighbors:["sd","et","ke","ug","cd","cf"],landlocked:true,infra:{port:false,rail:false,road:false,airport:true},demand:{raw:19,consumer:16,tech:10},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:80,consumer:211,tech:640},taxRate:0.3,tariffRate:0.13,labor:12,energy:22,rawMat:18,inflation:0.1,fxRisk:0.1,storageCost:1,stability:0.58},
  {id:'au',name:'Австралия',macroRegion:'oc',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:180,consumer:210,tech:149},demandGrowth:{raw:0.012,consumer:0.017,tech:0.022},basePrice:{raw:186,consumer:495,tech:1400},taxRate:0.3,tariffRate:0.04,labor:62,energy:26,rawMat:26,inflation:0.025,fxRisk:0.015,storageCost:1.8,stability:0.95},
  {id:'as',name:'Американское Самоа',macroRegion:'oc',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:112,consumer:298,tech:828},taxRate:0.27,tariffRate:0.06,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'vu',name:'Вануату',macroRegion:'oc',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:112,consumer:298,tech:828},taxRate:0.27,tariffRate:0.06,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'gu',name:'Гуам',macroRegion:'oc',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:112,consumer:298,tech:828},taxRate:0.27,tariffRate:0.06,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'mh',name:'Маршалловы острова',macroRegion:'oc',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:112,consumer:298,tech:828},taxRate:0.27,tariffRate:0.06,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'fm',name:'Микронезия',macroRegion:'oc',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:112,consumer:298,tech:828},taxRate:0.27,tariffRate:0.06,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'nr',name:'Науру',macroRegion:'oc',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:false},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:112,consumer:298,tech:828},taxRate:0.27,tariffRate:0.06,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'nz',name:'Новая Зеландия',macroRegion:'oc',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:true,road:true,airport:true},demand:{raw:97,consumer:126,tech:94},demandGrowth:{raw:0.018,consumer:0.023,tech:0.028},basePrice:{raw:137,consumer:364,tech:1012},taxRate:0.24,tariffRate:0.06,labor:45,energy:32,rawMat:38,inflation:0.03,fxRisk:0.02,storageCost:1.8,stability:0.88},
  {id:'nc',name:'Новая Каледония',macroRegion:'oc',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:112,consumer:298,tech:828},taxRate:0.27,tariffRate:0.06,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'pw',name:'Палау',macroRegion:'oc',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:112,consumer:298,tech:828},taxRate:0.27,tariffRate:0.06,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'pg',name:'Папуа — Новая Гвинея',macroRegion:'oc',x:0,y:0,neighbors:["id"],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:33,consumer:40,tech:32},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:112,consumer:298,tech:828},taxRate:0.27,tariffRate:0.06,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:1,stability:0.68},
  {id:'ws',name:'Самоа',macroRegion:'oc',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:false},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:112,consumer:298,tech:828},taxRate:0.27,tariffRate:0.06,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'mp',name:'Северные Марианские острова',macroRegion:'oc',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:112,consumer:298,tech:828},taxRate:0.27,tariffRate:0.06,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'sb',name:'Соломоновы Острова',macroRegion:'oc',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:112,consumer:298,tech:828},taxRate:0.27,tariffRate:0.06,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'to',name:'Тонга',macroRegion:'oc',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:false},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:112,consumer:298,tech:828},taxRate:0.27,tariffRate:0.06,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'tv',name:'Тувалу',macroRegion:'oc',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:false},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:112,consumer:298,tech:828},taxRate:0.27,tariffRate:0.06,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
  {id:'fj',name:'Фиджи',macroRegion:'oc',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.022,consumer:0.027,tech:0.032},basePrice:{raw:124,consumer:331,tech:920},taxRate:0.25,tariffRate:0.06,labor:28,energy:28,rawMat:28,inflation:0.05,fxRisk:0.04,storageCost:2.4,stability:0.78},
  {id:'pf',name:'Французская Полинезия',macroRegion:'oc',x:0,y:0,neighbors:[],landlocked:false,infra:{port:true,rail:false,road:false,airport:true},demand:{raw:10,consumer:10,tech:8},demandGrowth:{raw:0.03,consumer:0.035,tech:0.04},basePrice:{raw:112,consumer:298,tech:828},taxRate:0.27,tariffRate:0.06,labor:18,energy:24,rawMat:22,inflation:0.08,fxRisk:0.07,storageCost:2.4,stability:0.68},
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
  { id:'port_strike', title:'Забастовка в портах', text:'Порты страны {place} перегружены. Морская доставка в/из страны: +{pct}% к стоимости на {dur} ход(а).',
    kind:'logistics', effect:{ type:'seaCostMult', mult:1.5, duration:2 }, weight:1.1, scope:'country' },
  { id:'fuel_spike', title:'Скачок цен на топливо', text:'Мировые издержки перевозок выросли. Стоимость всех перевозок +{pct}% на {dur} ход(а).',
    kind:'logistics', effect:{ type:'allLogisticsMult', mult:1.25, duration:2 }, weight:1.0, scope:'global' },
  { id:'tech_boom', title:'Бум спроса на технику', text:'Спрос на технику в {place} вырос на {pct}% на {dur} ход(а).',
    kind:'demand', effect:{ type:'demandMult', product:'tech', mult:1.35, duration:2 }, weight:0.9, scope:'country' },
  { id:'raw_shortage', title:'Дефицит сырья', text:'Сырьё дорожает в {place}: себестоимость сырья +{pct}% на {dur} ход(а).',
    kind:'supply', effect:{ type:'rawCostMult', mult:1.3, duration:2 }, weight:0.9, scope:'country' },
  { id:'tax_break', title:'Налоговые каникулы', text:'Власти ({place}) снизили налог на прибыль на {pct}% на {dur} ход(а).',
    kind:'policy', effect:{ type:'taxMult', mult:0.6, duration:2 }, weight:0.7, scope:'country' },
  { id:'tariff_hike', title:'Торговые пошлины', text:'{place}: импортные пошлины выросли на {pct}% на {dur} ход(а).',
    kind:'policy', effect:{ type:'tariffMult', mult:1.6, duration:3 }, weight:0.9, scope:'country' },
  { id:'quality_scandal', title:'Проверка качества', text:'Партии в {place} проверяются дольше: штраф/потери +$15 за проданную единицу на {dur} ход(а).',
    kind:'risk', effect:{ type:'sellPenalty', amount:15, duration:2 }, weight:0.6, scope:'country' },
  { id:'local_boom', title:'Рост потребления', text:'Потребительские товары в {place} продаются активнее (+{pct}%) на {dur} ход(а).',
    kind:'demand', effect:{ type:'demandMult', product:'consumer', mult:1.25, duration:2 }, weight:0.9, scope:'country' },

  // Macro-region events
  { id:'regional_logistics', title:'Логистический кризис', text:'Логистический кризис в регионе {place}: все перевозки внутри/в/из региона +{pct}% на {dur} ход(а).',
    kind:'logistics', effect:{ type:'allLogisticsMult', mult:1.35, duration:2 }, weight:0.7, scope:'macroRegion' },
  { id:'regional_boom', title:'Региональный бум потребления', text:'Бум потребления в регионе {place}: спрос на потребительские товары +{pct}% на {dur} ход(а).',
    kind:'demand', effect:{ type:'demandMult', product:'consumer', mult:1.2, duration:2 }, weight:0.7, scope:'macroRegion' },
  { id:'regional_tech', title:'Техно-рывок региона', text:'Инвестиции в технологии в регионе {place}: спрос на технику +{pct}% на {dur} ход(а).',
    kind:'demand', effect:{ type:'demandMult', product:'tech', mult:1.25, duration:2 }, weight:0.55, scope:'macroRegion' },
  { id:'regional_energy', title:'Энергетический кризис', text:'Энергетический кризис в регионе {place}: себестоимость производства +{pct}% на {dur} ход(а).',
    kind:'supply', effect:{ type:'rawCostMult', mult:1.2, duration:2 }, weight:0.6, scope:'macroRegion' },
];

function rollEvent(state, rng=Math.random){
  // every 2-3 turns
  if(state.turn < 2) return null;
  if(state.turn % 3 !== 0 && rng() > 0.45) return null;
  if(rng() > 0.75) return null;
  const industry = state.industryId || 'electronics';
  const biased = EVENT_TEMPLATES.map(t=>{
    let w = t.weight;
    if(industry==='electronics' && (t.id==='tech_boom' || t.id==='tariff_hike' || t.id==='port_strike' || t.id==='regional_tech')) w *= 1.6;
    if(industry==='clothing' && (t.id==='port_strike' || t.id==='local_boom' || t.id==='fuel_spike' || t.id==='regional_boom')) w *= 1.6;
    if(industry==='coffee' && (t.id==='raw_shortage' || t.id==='quality_scandal' || t.id==='tax_break' || t.id==='regional_energy')) w *= 1.5;
    return {...t, weight:w};
  });
  const tpl = weightedPick(biased, rng);

  let countryId = null;
  let macroRegion = null;
  let place = 'мир';

  if(tpl.scope === 'country'){
    // prefer countries where player has presence, else any
    const interesting = (state.countries||[]).filter(c => (state.inventory?.[c.id] && Object.values(state.inventory[c.id]).some(v=>v>0)) || state.factories?.some(f=>f.countryId===c.id) || state.shipments?.some(s=>s.from===c.id||s.to===c.id));
    const pool = (interesting.length && rng() < 0.75) ? interesting : state.countries;
    const c = pool[Math.floor(rng()*pool.length)];
    countryId = c?.id || null;
    place = c?.name || 'мир';
  } else if(tpl.scope === 'macroRegion'){
    const macros = [
      {id:'eu', name:'Европе'}, {id:'as', name:'Азии'}, {id:'na', name:'Северной Америке'},
      {id:'sa', name:'Южной Америке'}, {id:'af', name:'Африке'}, {id:'oc', name:'Океании'}
    ];
    const m = macros[Math.floor(rng()*macros.length)];
    macroRegion = m.id;
    place = m.name;
  } else {
    place = 'мире';
  }

  const duration = tpl.effect.duration;
  const pct = Math.round(Math.abs((tpl.effect.mult ? (tpl.effect.mult-1)*100 : (tpl.effect.amount||0)))) ;
  const ev = {
    id: tpl.id + '_' + Math.random().toString(36).slice(2,7),
    title: tpl.title,
    text: tpl.text.replace('{place}', place).replace('{pct}', String(pct)).replace('{dur}', String(duration)),
    kind: tpl.kind,
    scope: tpl.scope,
    countryId,
    macroRegion,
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

function activeEventModifiers(state, countryId, context){
  // context: {productId, mode, phase:'logistics'|'demand'|'cogs'|'tax'|'tariff'|'sell', fromCountryId, toCountryId}
  let mods = { logisticsMult:1, demandMult:1, rawCostMult:1, taxMult:1, tariffMult:1, sellPenalty:0 };
  const country = (state.countries||[]).find(c=>c.id===countryId);
  const macro = country?.macroRegion || null;
  for(const ev of (state.activeEvents||[])){
    if(ev.turnsLeft<=0) continue;
    const e = ev.effect;
    const matchesCountry = !ev.countryId || ev.countryId === countryId;
    const matchesMacro = !ev.macroRegion || (macro && ev.macroRegion === macro);
    const applies = ev.scope === 'global' ? true : (ev.scope === 'macroRegion' ? matchesMacro : matchesCountry);

    // logistics: allow if either endpoint or country matches for country-scoped events; macro/global apply broadly
    if(e.type==='allLogisticsMult' && context.phase==='logistics'){
      if(ev.scope==='global' || matchesMacro || (ev.countryId && (ev.countryId===countryId || ev.countryId===context.fromCountryId || ev.countryId===context.toCountryId))) mods.logisticsMult *= e.mult;
    }
    if(e.type==='seaCostMult' && context.phase==='logistics' && context.mode==='sea'){
      if(ev.scope==='global' || matchesMacro || (ev.countryId && (ev.countryId===countryId || ev.countryId===context.fromCountryId || ev.countryId===context.toCountryId))) mods.logisticsMult *= e.mult;
    }
    if(e.type==='demandMult' && context.phase==='demand' && e.product===context.productId && applies) mods.demandMult *= e.mult;
    if(e.type==='rawCostMult' && context.phase==='cogs' && applies) mods.rawCostMult *= e.mult;
    if(e.type==='taxMult' && context.phase==='tax' && applies) mods.taxMult *= e.mult;
    if(e.type==='tariffMult' && context.phase==='tariff' && applies) mods.tariffMult *= e.mult;
    if(e.type==='sellPenalty' && context.phase==='sell' && applies) mods.sellPenalty += e.amount;
  }
  return mods;
}

// ===== js/economy.js =====

function getCountry(countries, id){ return countries.find(r=>r.id===id); }
function getProduct(id){ return PRODUCTS.find(p=>p.id===id); }

const EURASIA_AFRICA = new Set(['eu','as','af']);
const AMERICAS = new Set(['na','sa']);

function sameLandMass(a, b){
  if(!a || !b) return false;
  if(a.id === b.id) return true;
  return (EURASIA_AFRICA.has(a.macroRegion) && EURASIA_AFRICA.has(b.macroRegion))
      || (AMERICAS.has(a.macroRegion) && AMERICAS.has(b.macroRegion));
}

function areNeighbors(aId, bId, countries){
  const a = getCountry(countries, aId);
  return !!a && a.neighbors.includes(bId);
}

function getRoute(from, to, countries){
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

function allowedTransports(fromId, toId, countries){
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

function calcCOGS(country, product, factoryLevel=1, wear=0, state=null){
  const wearPenalty = 1 + Math.min(FACTORY.maxWearPenalty, wear) * 0.8;
  const scale = 1 - Math.min(0.12, (factoryLevel-1)*0.02);
  const ev = state ? activeEventModifiers(state, country.id, {phase:'cogs', productId:product.id}) : {rawCostMult:1};
  const mats = country.rawMat * (product.bulk) * 1.0 * ev.rawCostMult;
  const labor = country.labor * (0.6 + 0.4*product.bulk);
  const energy = country.energy * (0.7 + 0.3*product.bulk);
  const overhead = 18 * factoryLevel * 0.15;
  return +(((mats + labor + energy + overhead) * wearPenalty * scale).toFixed(2));
}

function calcLogisticsCost(fromId, toId, mode, units, countries, state=null){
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

function calcTariffCost(fromCountry, toCountry, product, units, cogsPerUnit, state=null){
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

function calcDeliveryTurns(fromId, toId, mode, countries){
  if(fromId===toId) return 0;
  const route = getRoute(fromId,toId,countries);
  if(!route) return Infinity;
  const t = TRANSPORT[mode];
  const distFactor = route.distanceKm / 6000;
  let turns = Math.max(0, Math.round(t.speedTurns + distFactor * (t.speedTurns + 0.5)));
  if(route.neighbor && (mode==='truck' || mode==='rail')) turns = Math.max(1, turns - 1);
  return turns;
}

function calcDeliveryRisk(mode){ return TRANSPORT[mode]?.risk ?? 0.05; }

function calcMarketPrice(country, productId, supplyUnits){
  const p = getProduct(productId);
  const demand = country.demand[productId];
  const base = country.basePrice[productId];
  const supply = Math.max(1, supplyUnits);
  const ratio = demand / supply;
  const price = base * Math.pow(ratio, 1 / p.elasticity);
  return +clamp(price, base*0.45, base*2.2).toFixed(2);
}

function calcDemandUnits(country, productId, price, state=null){
  const p = getProduct(productId);
  const baseDemand = country.demand[productId];
  const basePrice = country.basePrice[productId];
  const ev = state ? activeEventModifiers(state, country.id, {phase:'demand', productId}) : {demandMult:1};
  const rel = price / basePrice;
  const demand = baseDemand * Math.pow(1/rel, p.elasticity) * ev.demandMult;
  return Math.max(0, Math.round(demand));
}

function calcStorageCost(units, country){ return +(units * country.storageCost).toFixed(2); }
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

function estimateUnitProfit(state, fromCountryId, toCountryId, productId, mode, units=1){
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

function countryMarketShare(state, countryId){
  const rep = (state.lastTurnReport && Object.keys(state.lastTurnReport.salesByCountry||{}).length>0) ? state.lastTurnReport : (state.lastFinishedReport || state.lastTurnReport || {});
  const soldByPlayer = rep.playerSoldByCountry?.[countryId] || 0;
  const total = rep.totalSoldByCountry?.[countryId] || 0;
  if(total<=0) return 0;
  return soldByPlayer/total;
}

function globalMarketShare(state){
  const rep = (state.lastTurnReport && Object.keys(state.lastTurnReport.salesByCountry||{}).length>0) ? state.lastTurnReport : (state.lastFinishedReport || state.lastTurnReport || {});
  let p=0,t=0;
  for(const c of state.countries){
    p += rep.playerSoldByCountry?.[c.id] || 0;
    t += rep.totalSoldByCountry?.[c.id] || 0;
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

// ===== js/state.js =====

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

function createInitialState(homeCountryId, industryId){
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

function emptyReport(){
  return { revenue:0,cogs:0,logistics:0,tariffs:0,storage:0,upkeep:0,interest:0,other:0,net:0,tax:0,
    salesByCountry:{}, playerSoldByCountry:{}, totalSoldByCountry:{}, details:[] };
}

function addLog(state, text, type='info'){
  state.log.unshift({ turn: state.turn, text, type, ts: Date.now() });
  if(state.log.length>160) state.log.length=160;
}

function industryFactoryCost(state){
  const ind = INDUSTRIES.find(i=>i.id===state.industryId) || INDUSTRIES[0];
  return ind.factoryCost;
}

function buildFactory(state, countryId){
  if(state.gameOver) return {ok:false, msg:'Игра завершена.'};
  if(state.factories.find(f=>f.countryId===countryId)) return {ok:false, msg:'В этой стране уже есть фабрика.'};
  const cost = industryFactoryCost(state);
  if(state.cash < cost) return {ok:false, msg:'Недостаточно денег для строительства.'};
  state.cash -= cost;
  state.factories.push({countryId, level:1, wear:0});
  addLog(state, `Построена фабрика в стране ${getCountry(state.countries,countryId).name} (-$${fmt(cost)}).`, 'info');
  return {ok:true};
}

function upgradeFactory(state, countryId){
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

function calcFactoryUpgradeCostFor(level, state){
  const base = industryFactoryCost(state);
  // base cost scaled for upgrades
  return Math.round(base * Math.pow(FACTORY.upgradeCostMult, level-1) * 0.7);
}

function produce(state, countryId, productId, units){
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

function ship(state, {from,to,productId,units,mode}){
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

function sellFromInventory(state, countryId, productId, units){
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

function takeLoan(state){
  if(state.gameOver) return {ok:false,msg:'Игра завершена.'};
  if(state.cash < 0) return {ok:false,msg:'Кредит нельзя брать при отрицательном балансе.'};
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

function checkGameOver(state){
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
const SVG_NS = 'http://www.w3.org/2000/svg';

let startPopoverEl = null;
let startPopoverCountryId = null;
let startPopoverRaf = 0;
let startModalIndustryId = null;

function getSelectedIndustryId(){ return startModalIndustryId; }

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
      const target = document.getElementById('tab-'+btn.dataset.tab);
      if(target) target.classList.add('active');
    });
  });
}
/* ---------------- Overlay / drawing ---------------- */
function isTouchDevice(){
  try{ if(window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return true; }catch(_){}
  return 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
}
function ensureWrapClones(svg){
  if(svg.__wrapCloned) return;
  const main = svg.querySelector('#map-world-main');
  if(!main){ svg.__wrapCloned = true; return; }
  const base = baseViewBox(svg);
  let left = svg.querySelector('#map-wrap-left'), right = svg.querySelector('#map-wrap-right');
  if(!left){
    left = document.createElementNS(SVG_NS,'use');
    left.id = 'map-wrap-left';
    left.setAttribute('href', '#map-world-main');
    left.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href','#map-world-main');
    left.setAttribute('x', String(-base.w));
  }
  if(!right){
    right = document.createElementNS(SVG_NS,'use');
    right.id = 'map-wrap-right';
    right.setAttribute('href', '#map-world-main');
    right.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href','#map-world-main');
    right.setAttribute('x', String(base.w));
  }
  // Insert clones before overlay groups so routes/labels stay on top.
  const anchor = svg.querySelector('#map-routes') || main.nextSibling;
  if(left.parentNode !== svg) svg.insertBefore(left, anchor);
  if(right.parentNode !== svg) svg.insertBefore(right, anchor);
  svg.__wrapCloned = true;
}
function ensureOverlayGroups(svg){
  ensureWrapClones(svg);
  let routes = svg.querySelector('#map-routes');
  let overlays = svg.querySelector('#map-overlays');
  if(!routes){ routes = document.createElementNS(SVG_NS,'g'); routes.id='map-routes'; svg.appendChild(routes); }
  if(!overlays){ overlays = document.createElementNS(SVG_NS,'g'); overlays.id='map-overlays'; svg.appendChild(overlays); }
  svg.appendChild(routes); svg.appendChild(overlays);
}

function ensureCountryCoords(state){
  const svg = document.getElementById('world-svg');
  if(!svg) return;
  for(const c of state.countries){
    if(c.x && c.y) continue;
    const g = svg.querySelector('.country[data-country="' + c.id + '"]');
    if(!g) { c.x = 0; c.y = 0; continue; }
    try{
      // Use largest contour bbox so overseas islands don't pull the center off.
      const paths = Array.from(g.querySelectorAll('path'));
      let best = null, bestArea = -1;
      for(const p of paths){
        const b = p.getBBox();
        const area = b.width * b.height;
        if(area > bestArea){ bestArea = area; best = b; }
      }
      const b = best || g.getBBox();
      c.x = +(b.x + b.width/2).toFixed(2);
      c.y = +(b.y + b.height/2).toFixed(2);
    }catch(_){ c.x=0; c.y=0; }
  }
}

function bindMap(handlers){
  const svg = document.getElementById('world-svg');
  if(!svg) return;
  ensureWrapClones(svg);
  if(!svg.dataset.countryBound){
    svg.addEventListener('click', (e)=>{
      if(Date.now() < (svg.__suppressClickUntil || 0)) return;
      const group = e.target.closest('.country[data-country]');
      if(!group) return;
      const id = group.dataset.country;
      if(id && handlers.onSelectCountry) handlers.onSelectCountry(id);
    });
    // Fallback for browsers that don't compose events through <use> shadow trees:
    // clicking a wrap-around clone selects the corresponding country too.
    svg.addEventListener('click', (e)=>{
      if(Date.now() < (svg.__suppressClickUntil || 0)) return;
      const tgt = e.target;
      if(!tgt || tgt.tagName !== 'use' || !tgt.correspondingElement) return;
      const orig = tgt.correspondingElement;
      const group = orig.closest ? orig.closest('.country[data-country]') : null;
      if(!group) return;
      const id = group.dataset.country;
      if(id && handlers.onSelectCountry) handlers.onSelectCountry(id);
    });
    svg.querySelectorAll('.country[data-country]').forEach(group=>{
      const id = group.dataset.country;
      if(!id) return;
      group.addEventListener('mouseenter', (e)=>{
        // On touch devices the unified .map-select-popover card is shown instead of the hover tooltip.
        if(e && e.pointerType === 'touch') return;
        if(isTouchDevice()) return;
        showCountryTooltip(id, e);
        if(handlers.onHoverCountry) handlers.onHoverCountry(id);
      });
      group.addEventListener('mousemove', moveCountryTooltip);
      group.addEventListener('mouseleave', ()=>{
        hideCountryTooltip();
        if(handlers.onHoverEnd) handlers.onHoverEnd(id);
      });
    });
    svg.dataset.countryBound = '1';
  }
  bindMapControls(svg);
  bindPanZoom(svg);
  if(!svg.dataset.resizeBound){
    svg.dataset.resizeBound = '1';
    // Re-fit viewBox proportions when the map container resizes (rotation, layout change).
    window.addEventListener('resize', ()=>{ applyViewBox(svg); });
    if(typeof ResizeObserver !== 'undefined'){
      const wrap = document.getElementById('map-wrap');
      if(wrap) new ResizeObserver(()=>{ applyViewBox(svg); }).observe(wrap);
    }
  }
}

function bindMapControls(svg){
  if(svg.dataset.zoomBound) return;
  svg.dataset.zoomBound = '1';
  const zoomIn = document.getElementById('btn-zoom-in');
  const zoomOut = document.getElementById('btn-zoom-out');
  const reset = document.getElementById('btn-zoom-reset');
  if(zoomIn) zoomIn.addEventListener('click', ()=> zoomMap(svg, 1/1.25));
  if(zoomOut) zoomOut.addEventListener('click', ()=> zoomMap(svg, 1.25));
  if(reset) reset.addEventListener('click', ()=> resetMapView(svg));
}

function baseViewBox(svg){
  if(!svg.__baseVB){
    const vb = svg.viewBox && svg.viewBox.baseVal;
    svg.__baseVB = { x: 0, y: 0, w: (vb && vb.width) || 2000, h: (vb && vb.height) || 857 };
  }
  return svg.__baseVB;
}
function currentViewBox(svg){
  if(!svg.__vb) svg.__vb = { x: baseViewBox(svg).x, y: baseViewBox(svg).y, w: baseViewBox(svg).w, h: baseViewBox(svg).h };
  return svg.__vb;
}
function applyViewBox(svg){
  const v = currentViewBox(svg);
  // Keep viewBox proportions matched to the .map-wrap container so the map
  // always fills 100% of the window without empty bars (with preserveAspectRatio="slice" as fallback).
  const base = baseViewBox(svg);
  const cw = svg.clientWidth || (svg.parentNode && svg.parentNode.clientWidth) || 0;
  const ch = svg.clientHeight || (svg.parentNode && svg.parentNode.clientHeight) || 0;
  if(cw > 0 && ch > 0){
    const targetH = v.w * (ch / cw);
    if(targetH <= base.h) v.h = targetH;
    else { v.h = base.h; v.w = base.h * (cw / ch); }
    clampView(svg);
    v.y = Math.max(base.y, Math.min(base.y + base.h - v.h, v.y));
  }
  svg.setAttribute('viewBox', v.x + ' ' + v.y + ' ' + v.w + ' ' + v.h);
  scheduleStartPopoverPosition();
}
function zoomMap(svg, factor, cx, cy){
  const base = baseViewBox(svg);
  const v = currentViewBox(svg);
  const w0 = v.w, h0 = v.h;
  const w = Math.max(base.w / 8, Math.min(base.w, w0 * factor));
  const h = w * (base.h / base.w);
  const px = (cx === undefined) ? v.x + w0/2 : cx;
  const py = (cy === undefined) ? v.y + h0/2 : cy;
  const rx = (px - v.x) / w0;
  const ry = (py - v.y) / h0;
  v.x = px - rx * w;
  v.y = py - ry * h;
  v.w = w;
  v.h = h;
  clampView(svg);
  applyViewBox(svg);
}
function clampView(svg){
  const base = baseViewBox(svg);
  const v = currentViewBox(svg);
  // Seamless horizontal wrap-around: no hard X clamp, instead teleport the view
  // by whole world widths so panning from America to Asia through the Pacific is endless.
  if(base.w > 0){
    v.x = ((v.x % base.w) + base.w) % base.w;
  } else {
    v.x = base.x;
  }
  // Vertical (North/South) stays clamped.
  v.y = Math.max(base.y, Math.min(base.y + base.h - v.h, v.y));
}
function resetMapView(svg){
  const base = baseViewBox(svg);
  svg.__vb = { x: base.x, y: base.y, w: base.w, h: base.h };
  applyViewBox(svg);
  scheduleStartPopoverPosition();
}
function clientToSvg(svg, clientX, clientY){
  const v = currentViewBox(svg);
  const r = svg.getBoundingClientRect();
  return {
    x: v.x + ((clientX - r.left) / Math.max(1, r.width)) * v.w,
    y: v.y + ((clientY - r.top) / Math.max(1, r.height)) * v.h
  };
}
function bindPanZoom(svg){
  if(svg.dataset.panBound) return;
  svg.dataset.panBound = '1';
  const pointers = new Map();
  let dragging = false, moved = false, lastX = 0, lastY = 0;
  let pinch = null;
  const TAP_SLOP = 8;

  function suppressClicks(ms = 350){
    svg.__suppressClickUntil = Date.now() + ms;
  }
  function pinchInfo(){
    const pts = Array.from(pointers.values());
    if(pts.length < 2) return null;
    const a = pts[0], b = pts[1];
    return {
      dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      cx: (a.x + b.x) / 2,
      cy: (a.y + b.y) / 2
    };
  }
  function endDrag(){
    if(!dragging) return;
    dragging = false;
    svg.classList.remove('dragging');
    if(moved) suppressClicks();
  }

  svg.addEventListener('wheel', (e)=>{
    if(e.target.closest('.map-controls')) return;
    e.preventDefault();
    const pt = clientToSvg(svg, e.clientX, e.clientY);
    zoomMap(svg, e.deltaY < 0 ? 1/1.2 : 1.2, pt.x, pt.y);
  }, { passive: false });

  svg.addEventListener('pointerdown', (e)=>{
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if(pointers.size === 1){
      dragging = true; moved = false; lastX = e.clientX; lastY = e.clientY;
    } else if(pointers.size === 2){
      dragging = false; moved = true;
      pinch = pinchInfo();
      svg.classList.add('dragging');
      suppressClicks();
    }
  });

  window.addEventListener('pointermove', (e)=>{
    if(!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if(pointers.size >= 2){
      const info = pinchInfo();
      if(!info) return;
      if(!pinch){ pinch = info; return; }
      const factor = pinch.dist / info.dist;
      const pt = clientToSvg(svg, info.cx, info.cy);
      zoomMap(svg, factor, pt.x, pt.y);
      pinch = info;
      moved = true;
      suppressClicks();
      if(e.cancelable) e.preventDefault();
      return;
    }
    if(!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    if(!moved && Math.hypot(dx, dy) > TAP_SLOP){
      moved = true;
      svg.classList.add('dragging');
    }
    if(!moved) return;
    const v = currentViewBox(svg);
    const r = svg.getBoundingClientRect();
    v.x -= dx * (v.w / Math.max(1, r.width));
    v.y -= dy * (v.h / Math.max(1, r.height));
    lastX = e.clientX; lastY = e.clientY;
    clampView(svg);
    applyViewBox(svg);
    if(e.cancelable) e.preventDefault();
  });

  const finishPointer = (e)=>{
    if(!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if(pointers.size < 2) pinch = null;
    if(pointers.size === 1){
      const p = Array.from(pointers.values())[0];
      dragging = true; lastX = p.x; lastY = p.y;
      return;
    }
    if(pointers.size === 0){
      endDrag();
      svg.classList.remove('dragging');
    }
  };
  window.addEventListener('pointerup', finishPointer);
  window.addEventListener('pointercancel', finishPointer);
}

function ensureTooltip(){
  let el = document.getElementById('map-tooltip');
  if(!el){
    el = document.createElement('div');
    el.id = 'map-tooltip';
    el.className = 'map-tooltip hidden';
    document.body.appendChild(el);
  }
  return el;
}
function showCountryTooltip(countryId, e){
  // Touch devices use the unified .map-select-popover card instead of the hover tooltip.
  if(isTouchDevice() || (e && e.pointerType === 'touch')) return;
  const st = window.__gameState;
  const tt = ensureTooltip();
  const countries = (st && st.countries) || window.__startCountriesList || [];
  const c = getCountry(countries, countryId);
  if(!c){ hideCountryTooltip(); return; }
  const p = getProduct(window.__uiSelectedProduct || 'consumer');
  const supply = (st && st.marketSupply && st.marketSupply[c.id] && st.marketSupply[c.id][p.id]) || c.demand[p.id];
  const price = calcMarketPrice(c, p.id, supply);
  const demand = calcDemandUnits(c, p.id, price, st);
  const hasFactory = !!(st && st.factories && st.factories.some(f=>f.countryId===c.id));
  const inv = (st && st.inventory && st.inventory[c.id] && st.inventory[c.id][p.id]) || 0;
  const share = st ? countryMarketShare(st, c.id) : 0;
  const macroName = MACRO_REGIONS[c.macroRegion] ? MACRO_REGIONS[c.macroRegion].name : c.macroRegion;
  const evs = ((st && st.activeEvents) || []).filter(ev=> ev.countryId===c.id || (ev.scope==='macroRegion' && ev.macroRegion===c.macroRegion) || ev.scope==='global');
  tt.innerHTML = '<div class="tt-title">'+escapeHtml(c.name)+'</div>'
    + '<div class="tt-row"><span>'+escapeHtml(macroName)+'</span><span>'+(c.landlocked?'без выхода к морю':'есть выход к морю')+'</span></div>'
    + '<div class="tt-row"><span>'+p.icon+' '+escapeHtml(p.name)+'</span><span>цена $'+price.toFixed(0)+'</span></div>'
    + '<div class="tt-row"><span>Спрос / склад</span><span>'+demand+' / '+inv+' ед.</span></div>'
    + '<div class="tt-row"><span>Налог / пошлина</span><span>'+(c.taxRate*100).toFixed(0)+'% / '+(c.tariffRate*100).toFixed(0)+'%</span></div>'
    + '<div class="tt-row"><span>Ваша доля</span><span>'+(share*100).toFixed(1)+'%</span></div>'
    + (hasFactory?'<div class="tt-badge good">Фабрика</div>':'')
    + (evs.length?'<div class="tt-badge bad">Активное событие</div>':'');
  tt.classList.remove('hidden');
  moveCountryTooltip(e);
}
function moveCountryTooltip(e){
  const tt = document.getElementById('map-tooltip');
  if(!tt || tt.classList.contains('hidden') || !e) return;
  const pad = 14;
  let x = e.clientX + pad, y = e.clientY + pad;
  const rect = tt.getBoundingClientRect();
  const w = rect.width || 260, h = rect.height || 120;
  if(x + w > window.innerWidth - 8) x = e.clientX - w - pad;
  if(y + h > window.innerHeight - 8) y = e.clientY - h - pad;
  tt.style.left = Math.max(8,x) + 'px';
  tt.style.top = Math.max(8,y) + 'px';
}
function hideCountryTooltip(){ const tt=document.getElementById('map-tooltip'); if(tt) tt.classList.add('hidden'); }

function ensureStartPopover(){
  if(!startPopoverEl || !startPopoverEl.isConnected){
    const wrap = document.getElementById('map-wrap');
    if(!wrap) return null;
    startPopoverEl = document.createElement('div');
    startPopoverEl.className = 'map-select-popover hidden';
    startPopoverEl.innerHTML = '<div class="msp-title"></div>'
      + '<div class="msp-stats"></div>'
      + '<button type="button" class="btn btn-primary msp-choose"></button>';
    // Inside .map-wrap with position:absolute so the card scrolls together with the map.
    wrap.appendChild(startPopoverEl);
    window.addEventListener('resize', scheduleStartPopoverPosition);
  }
  return startPopoverEl;
}
function hideStartPopover(){
  startPopoverCountryId = null;
  if(startPopoverEl) startPopoverEl.classList.add('hidden');
}
function showStartPopover(countryId, handlers){
  const el = ensureStartPopover();
  if(!el) return;
  const countries = window.__startCountriesList || [];
  const c = countries.find(x=>x.id===countryId);
  if(!c){ hideStartPopover(); return; }
  startPopoverCountryId = countryId;
  const st = window.__gameState;
  const p = getProduct(window.__uiSelectedProduct || 'consumer');
  const supply = (st && st.marketSupply && st.marketSupply[c.id] && st.marketSupply[c.id][p.id]) || c.demand[p.id];
  const price = calcMarketPrice(c, p.id, supply);
  const demand = calcDemandUnits(c, p.id, price, st);
  const macroName = MACRO_REGIONS[c.macroRegion] ? MACRO_REGIONS[c.macroRegion].name : c.macroRegion;
  el.querySelector('.msp-title').textContent = c.name;
  // Unified card: short statistics + choose button (previously split between #map-tooltip and popover).
  el.querySelector('.msp-stats').innerHTML =
      '<div class="msp-stat"><span>Макрорегион</span><b>'+escapeHtml(macroName)+'</b></div>'
    + '<div class="msp-stat"><span>Выход к морю</span><b>'+(c.landlocked?'нет':'есть')+'</b></div>'
    + '<div class="msp-stat"><span>Налог/пошлина</span><b>'+(c.taxRate*100).toFixed(0)+'%/'+(c.tariffRate*100).toFixed(0)+'%</b></div>'
    + '<div class="msp-stat"><span>Труд</span><b>$'+c.labor+'</b></div>'
    + '<div class="msp-stat"><span>Спрос/цена</span><b>'+demand+' / $'+price.toFixed(0)+'</b></div>';
  const btn = el.querySelector('.msp-choose');
  btn.textContent = isTouchDevice() ? 'Выбрать эту страну' : 'Выбрать эту страну (Enter)';
  btn.onclick = ()=> { if(handlers && handlers.onChooseCountry) handlers.onChooseCountry(countryId); };
  el.classList.remove('hidden');
  positionStartPopover();
}
function scheduleStartPopoverPosition(){
  if(!startPopoverEl || startPopoverEl.classList.contains('hidden')) return;
  if(startPopoverRaf) return;
  startPopoverRaf = requestAnimationFrame(()=>{ startPopoverRaf = 0; positionStartPopover(); });
}
function positionStartPopover(){
  if(!startPopoverEl || startPopoverEl.classList.contains('hidden') || !startPopoverCountryId) return;
  const svg = document.getElementById('world-svg');
  const wrap = document.getElementById('map-wrap');
  if(!svg || !wrap) return;
  // On mobile the card is pinned to the bottom of the map container via CSS
  // (left/right/bottom), so no JS positioning is needed there.
  if(window.innerWidth <= 768){
    startPopoverEl.style.left = '';
    startPopoverEl.style.top = '';
    startPopoverEl.style.right = '';
    startPopoverEl.style.bottom = '';
    return;
  }
  const group = svg.querySelector('#map-world-main .country[data-country="' + startPopoverCountryId + '"]')
             || svg.querySelector('.country[data-country="' + startPopoverCountryId + '"]');
  if(!group){ hideStartPopover(); return; }
  let target = group, bestArea = -1;
  group.querySelectorAll('path').forEach(p=>{
    let b;
    try{ b = p.getBBox(); }catch(_){ return; }
    const area = b.width * b.height;
    if(area > bestArea){ bestArea = area; target = p; }
  });
  const wr = wrap.getBoundingClientRect();
  let r = target.getBoundingClientRect();
  if(!r || (r.width === 0 && r.height === 0)) r = group.getBoundingClientRect();
  if(!r || (r.width === 0 && r.height === 0)) r = wr;
  const w = startPopoverEl.offsetWidth || 240;
  const h = startPopoverEl.offsetHeight || 130;
  const pad = 8;
  // Coordinates relative to .map-wrap (popover is absolutely positioned inside it).
  let left = (r.left + r.width/2) - wr.left - w/2;
  let top = (r.bottom - wr.top) + 10;
  if(top + h > wr.height - pad) top = (r.top - wr.top) - h - 10;
  left = Math.max(pad, Math.min(wr.width - w - pad, left));
  top = Math.max(pad, Math.min(wr.height - h - pad, top));
  startPopoverEl.style.left = left + 'px';
  startPopoverEl.style.top = top + 'px';
  startPopoverEl.style.right = 'auto';
  startPopoverEl.style.bottom = 'auto';
  startPopoverEl.style.zIndex = '45';
}


function setMapHint(text){ setText('map-hint', text); }

function lockGameControls(locked){
  ['btn-next-turn','btn-credit','btn-ship','ship-from','ship-to','ship-product','ship-mode','ship-qty','ship-from-filter','ship-to-filter'].forEach(id=>{
    const el = document.getElementById(id); if(el) el.disabled = locked;
  });
  document.body.classList.toggle('game-locked', locked);
}

function renderStartMap(previewId){
  const svg = document.getElementById('world-svg');
  if(!svg) return;
  ensureOverlayGroups(svg);
  svg.classList.add('start-mode');
  svg.querySelectorAll('.country[data-country]').forEach(group=>{
    group.classList.remove('home','margin-good','margin-mid','margin-bad','selected');
    group.classList.add('start-selectable');
    if(group.dataset.country === previewId) group.classList.add('selected');
  });
  const g = svg.querySelector('#map-overlays'); g.innerHTML='';
  const routes = svg.querySelector('#map-routes'); if(routes) routes.innerHTML='';
}

function clearStartModeMap(){
  const svg = document.getElementById('world-svg');
  if(!svg) return;
  svg.classList.remove('start-mode');
  svg.querySelectorAll('.country[data-country]').forEach(group=>{
    group.classList.remove('selected','start-selectable','home','margin-good','margin-mid','margin-bad');
  });
  hideCountryTooltip();
  hideStartPopover();
}

function resetSetupInspector(){
  setText('ins-country-name', '-');
  const box = document.getElementById('inspector');
  if(!box) return;
  box.innerHTML = '<div class="start-instruction">Шаг 1: выберите стартовую страну на карте для строительства первой фабрики.</div><div class="muted">Наведите курсор на страну, чтобы увидеть экономику. Колесо мыши — зум, перетаскивание — перемещение карты. Кликните по стране, затем выберите её в карточке под страной или нажмите Enter.</div>';
}
function renderSetupInspector(countryId, handlers){
  const countries = (window.__startCountriesList || []);
  const c = countries.find(x=>x.id===countryId);
  const box = document.getElementById('inspector');
  if(!c){ resetSetupInspector(); return; }
  setText('ins-country-name', c.name);
  if(!box) return;
  const macroName = MACRO_REGIONS[c.macroRegion]?.name || c.macroRegion;
  let html = '<div class=\"start-instruction\">Шаг 1: выбрана <b>'+escapeHtml(c.name)+'</b>. Проверьте условия и подтвердите выбор.</div>';
  html += '<div class=\"ins-grid\">';
  html += '<div class=\"ins-item\"><div class=\"label\">Макрорегион</div><div class=\"val\">'+escapeHtml(macroName)+'</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Доступ к морю</div><div class=\"val\">'+(c.landlocked?'нет (сухопутная)':'да')+'</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Налог / пошлина</div><div class=\"val\">'+(c.taxRate*100).toFixed(0)+'% / '+(c.tariffRate*100).toFixed(0)+'%</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Труд / энергия / сырьё</div><div class=\"val\">$'+c.labor+' / $'+c.energy+' / $'+c.rawMat+'</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Инфраструктура</div><div class=\"val\" style=\"font-size:12px\">'+infraLabel(c.infra)+'</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Инфляция / FX-риск</div><div class=\"val\">'+(c.inflation*100).toFixed(1)+'% / '+(c.fxRisk*100).toFixed(1)+'%</div></div>';
  html += '</div>';
  html += '<div class=\"section-title\">Спрос и базовые цены</div>';
  html += '<table class=\"mini\"><thead><tr><th>Товар</th><th>Спрос</th><th>Базовая цена</th></tr></thead><tbody>';
  for(const p of PRODUCTS){
    html += '<tr><td>'+p.icon+' '+p.name+'</td><td>'+c.demand[p.id]+'</td><td>$'+c.basePrice[p.id]+'</td></tr>';
  }
  html += '</tbody></table>';
  html += '<button type="button" class="btn btn-primary btn-choose-region" id="btn-choose-country">Выбрать эту страну (Enter)</button>';
  box.innerHTML = html;
  const btn = document.getElementById('btn-choose-country');
  if(btn) btn.onclick = ()=> { if(handlers && handlers.onChooseCountry) handlers.onChooseCountry(c.id); };
}

function openIndustryModal(countryId, handlers){
  const countries = (window.__startCountriesList || window.__gameState?.countries || []);
  const c = countries.find(x=>x.id===countryId);
  if(!c) return;
  const box = document.getElementById('start-industry-choices');
  if(!box) return;
  box.innerHTML = '';
  startModalIndustryId = null;
  setText('start-modal-title', 'Шаг 2: выберите специализацию компании в стране '+c.name);
  setText('start-country-context', 'Страна: '+c.name+'. Выберите, что будет производить ваша первая фабрика.');
  const startBtn = document.getElementById('btn-start-game');
  startBtn.disabled = true;
  for(const ind of INDUSTRIES){
    const el = document.createElement('div');
    el.className = 'choice';
    el.innerHTML = '<div class=\"name\">'+ind.icon+' '+ind.name+'</div><div class=\"meta\">'+ind.description+'<br>Стартовый капитал: $'+fmt(ind.startCash)+'<br>Стоимость первой фабрики: $'+fmt(ind.factoryCost)+'</div>';
    el.addEventListener('click', ()=>{
      box.querySelectorAll('.choice').forEach(x=>x.classList.remove('selected'));
      el.classList.add('selected');
      startModalIndustryId = ind.id;
      startBtn.disabled = false;
    });
    box.appendChild(el);
  }
  startBtn.onclick = ()=>{ if(!startModalIndustryId) return; handlers.onStartGame(countryId, startModalIndustryId); };
  document.getElementById('btn-back-to-map').onclick = ()=> handlers.onBackToMap();
  document.getElementById('start-modal').classList.remove('hidden');
}

function infraLabel(infra){
  const a=[]; if(infra.port) a.push('порт'); if(infra.rail) a.push('ж/д'); if(infra.road) a.push('авто'); if(infra.airport) a.push('аэропорт');
  return a.length? a.join(', ') : 'базовая';
}

function setupMap(state, handlers){
  const svg = document.getElementById('world-svg');
  if(!svg) return;
  bindMap(handlers);
  clearStartModeMap();
  setMapHint('Кликните по стране для деталей. Колесо — зум, перетаскивание — перемещение.');
  ensureOverlayGroups(svg);
  ensureCountryCoords(state);
  refreshMap(state);
}
/* ---------------- Main map render ---------------- */
function refreshMap(state){
  const svg = document.getElementById('world-svg');
  if(!svg || !state) return;
  ensureOverlayGroups(svg);
  ensureCountryCoords(state);
  const selected = state.selectedCountryId;
  const industry = INDUSTRIES.find(i=>i.id===state.industryId);
  const focusProduct = industry?.productFocus?.[0] || 'consumer';
  const homeId = state.homeCountryId || state.homeRegionId;
  svg.querySelectorAll('.country[data-country]').forEach(group=>{
    const id = group.dataset.country;
    group.classList.toggle('selected', id === selected);
    group.classList.toggle('home', !!state.factories.find(f=>f.countryId===id));
    const c = getCountry(state.countries, id);
    if(!c) return;
    // Real profitability of the industry's focus product from the home base,
    // using the most profitable available transport (includes logistics, tariffs, risk).
    let margin = -1;
    if(homeId){
      const modes = allowedTransports(homeId, id, state.countries);
      let best = null;
      for(const mode of modes){
        const est = estimateUnitProfit(state, homeId, id, focusProduct, mode, 20);
        if(est && (!best || est.netMargin > best.netMargin)) best = est;
      }
      margin = best ? best.netMargin : -1;
    }
    group.classList.remove('margin-good','margin-mid','margin-bad');
    if(margin > 0.20) group.classList.add('margin-good');
    else if(margin >= 0.05) group.classList.add('margin-mid');
    else group.classList.add('margin-bad');
  });
  drawOverlays(svg, state);
  drawRoutes(svg, state);
}

function drawOverlays(svg, state){
  const g = svg.querySelector('#map-overlays');
  g.innerHTML = '';
  const important = new Set();
  if(state.selectedCountryId) important.add(state.selectedCountryId);
  for(const f of state.factories) important.add(f.countryId);
  for(const sh of state.shipments){ important.add(sh.from); important.add(sh.to); }
  for(const ev of (state.activeEvents||[])){ if(ev.countryId) important.add(ev.countryId); }
  for(const id of important){
    const c = getCountry(state.countries, id);
    if(!c || !c.x || !c.y) continue;
    const hasFactory = !!state.factories.find(f=>f.countryId===id);
    const isSelected = state.selectedCountryId === id;
    const evCount = (state.activeEvents||[]).filter(ev=>ev.countryId===id || (ev.scope==='macroRegion' && ev.macroRegion===c.macroRegion)).length;
    const label = (hasFactory ? '🏭 ' : '') + c.name + (evCount? ' ⚡':'');
    const fontSize = isSelected ? 13 : 11;
    const approxW = label.length * (fontSize*0.58);
    const bg = svgEl('rect', {x:(c.x-approxW/2-4).toFixed(1), y:(c.y-13).toFixed(1), width:(approxW+8).toFixed(1), height:18, rx:4, class:'country-label-bg'});
    g.appendChild(bg);
    const t = svgEl('text', {x:c.x, y:c.y, class:'country-label' + (isSelected?' selected':''), 'text-anchor':'middle', 'font-size':fontSize});
    t.textContent = label;
    g.appendChild(t);
  }
}

function drawRoutes(svg, state){
  const g = svg.querySelector('#map-routes');
  g.innerHTML = '';
  for(const sh of state.shipments){
    const from = getCountry(state.countries, sh.from);
    const to = getCountry(state.countries, sh.to);
    if(!from || !to) continue;
    const path = svgEl('path', { d: routePath(from,to), class: 'ship-route ' + sh.mode });
    path.appendChild(svgEl('title', {})).textContent = from.name + ' → ' + to.name + ': ' + sh.units + ' ед. (' + (TRANSPORT[sh.mode]?.name||sh.mode) + '), ETA ' + sh.etaTurns;
    g.appendChild(path);
    const mid = routeMid(from,to);
    const dot = svgEl('circle', {cx:mid.x, cy:mid.y, r:4, class:'ship-dot'});
    dot.appendChild(svgEl('title', {})).textContent = sh.units + ' ед. · ETA ' + sh.etaTurns;
    g.appendChild(dot);
  }
}

function curveOffset(a,b){
  const dx=b.x-a.x, dy=b.y-a.y;
  const len=Math.max(1, Math.hypot(dx,dy));
  const k = Math.min(80, Math.max(18, len*0.12));
  return {ox: -dy/len*k, oy: dx/len*k};
}
function routePath(a,b){
  const c = curveOffset(a,b);
  const mx=(a.x+b.x)/2 + c.ox;
  const my=(a.y+b.y)/2 + c.oy;
  return 'M ' + a.x + ' ' + a.y + ' Q ' + mx + ' ' + my + ' ' + b.x + ' ' + b.y;
}
function routeMid(a,b){
  const c = curveOffset(a,b);
  return {x:(a.x+b.x)/2 + c.ox*0.55, y:(a.y+b.y)/2 + c.oy*0.55};
}
function svgEl(name, attrs){
  const el = document.createElementNS(SVG_NS, name);
  for(const [k,v] of Object.entries(attrs||{})) el.setAttribute(k, v);
  return el;
}

function renderAll(state, handlers){
  window.__gameState = state;
  ensureCountryCoords(state);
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
  setText('kpi-share', (globalMarketShare(state)*100).toFixed(2)+'%');
  setText('kpi-turn', labelFor(state.year,state.quarter));
}
function renderInspector(state, handlers){
  const c = getCountry(state.countries, state.selectedCountryId);
  const box = document.getElementById('inspector');
  if(!c){ box.innerHTML = '<div class=\"muted\">Выберите страну на карте.</div>'; setText('ins-country-name','-'); return; }
  setText('ins-country-name', c.name);
  const factory = state.factories.find(f=>f.countryId===c.id);
  const share = countryMarketShare(state, c.id);
  const storedTotal = Object.values(state.inventory[c.id]||{}).reduce((a,b)=>a+b,0);
  const buildCost = industryFactoryCost(state);
  const upgCost = factory ? calcFactoryUpgradeCostFor(factory.level, state) : 0;
  const macroName = MACRO_REGIONS[c.macroRegion]?.name || c.macroRegion;
  const eventsHere = (state.activeEvents||[]).filter(e=> e.scope==='global' || (e.scope==='macroRegion' && e.macroRegion===c.macroRegion) || e.countryId===c.id);
  let html = '<div class=\"ins-grid\">';
  html += '<div class=\"ins-item\"><div class=\"label\">Макрорегион</div><div class=\"val\">'+escapeHtml(macroName)+'</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Доступ к морю</div><div class=\"val\">'+(c.landlocked?'нет':(c.infra.port?'да (порт)':'побережье без порта'))+'</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Налог / пошлина</div><div class=\"val\">'+(c.taxRate*100).toFixed(1)+'% / '+(c.tariffRate*100).toFixed(1)+'%</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Инфляция / FX</div><div class=\"val\">'+(c.inflation*100).toFixed(1)+'% / '+(c.fxRisk*100).toFixed(1)+'%</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Труд / энергия / сырьё</div><div class=\"val\">$'+c.labor+' / $'+c.energy+' / $'+c.rawMat+'</div></div>';
  html += '<div class=\"ins-item\"><div class=\"label\">Склад / ваша доля</div><div class=\"val\">'+storedTotal+' ед. / '+(share*100).toFixed(2)+'%</div></div>';
  html += '</div><div class=\"muted small\" style=\"margin-top:6px\">Инфраструктура: '+escapeHtml(infraLabel(c.infra))+'</div>';

  html += '<div class=\"section-title\">Соседи (сухопутные)</div>';
  if(c.neighbors && c.neighbors.length){
    html += '<div class=\"neighbor-list\">' + c.neighbors.map(nid=>{
      const n = getCountry(state.countries,nid);
      return n ? '<button class=\"link-btn neighbor-link\" data-country=\"'+nid+'\">'+escapeHtml(n.name)+'</button>' : '';
    }).join('') + '</div>';
  } else {
    html += '<div class=\"muted small\">Сухопутных соседей нет.</div>';
  }

  if(eventsHere.length){
    html += '<div class=\"section-title\">Активные события</div><div class=\"muted small\">' + eventsHere.map(e=>'• '+escapeHtml(e.title)+' (ещё '+e.turnsLeft+' ход.)').join('<br>') + '</div>';
  }

  html += '<div class=\"section-title\">Фабрика и производство</div>';
  if(factory){
    const cap = calcProductionCapacity(factory.level, factory.wear);
    const used = state._turnProduced?.[c.id] || 0;
    html += '<div class=\"ins-grid\">';
    html += '<div class=\"ins-item\"><div class=\"label\">Уровень</div><div class=\"val\">'+factory.level+'</div></div>';
    html += '<div class=\"ins-item\"><div class=\"label\">Мощность</div><div class=\"val\">'+(cap-used)+'/'+cap+' ед./ход</div></div>';
    html += '<div class=\"ins-item\"><div class=\"label\">Износ</div><div class=\"val\">'+(factory.wear*100).toFixed(0)+'%</div></div>';
    html += '<div class=\"ins-item\"><div class=\"label\">Апгрейд</div><div class=\"val\">$'+fmt(upgCost)+'</div></div>';
    html += '</div>';
  } else {
    html += '<div class=\"muted small\">Фабрики нет. Постройка: $'+fmt(buildCost)+'.</div>';
  }

  html += '<div class=\"ins-actions\"><div class=\"row\">';
  html += '<button class=\"btn\" id=\"btn-build-factory\" '+((!c || !!factory || state.cash < buildCost)?'disabled':'')+'>Построить фабрику ($'+fmt(buildCost)+')</button>';
  html += '<button class=\"btn\" id=\"btn-upgrade-factory\" '+((!factory || state.cash < upgCost)?'disabled':'')+'>Улучшить фабрику</button></div>';

  if(factory){
    html += '<div class=\"ins-inline\"><label>Товар <select id=\"prod-product\">' + PRODUCTS.map(p=>'<option value=\"'+p.id+'\" '+((p.id===(window.__uiSelectedProduct||'consumer'))?'selected':'')+'>'+p.icon+' '+p.name+'</option>').join('') + '</select></label>';
    html += '<label>Объём (ед.) <input type=\"number\" id=\"prod-qty\" min=\"1\" value=\"20\" />'+qtyShortcuts('prod-qty')+'</label><button class=\"btn btn-primary\" id=\"btn-produce\">Произвести</button></div><div class=\"muted small\" id=\"prod-info\">-</div>';
  }
  html += '</div>';

  html += '<div class=\"section-title\">Рынок страны</div><table class=\"mini\"><thead><tr><th>Товар</th><th>Цена рынка</th><th>Спрос</th><th>На складе</th><th>Себест.*</th></tr></thead><tbody>';
  for(const p of PRODUCTS){
    const supply = state.marketSupply?.[c.id]?.[p.id] || c.demand[p.id];
    const price = calcMarketPrice(c, p.id, supply);
    const demand = calcDemandUnits(c, p.id, price, state);
    const inv = state.inventory[c.id]?.[p.id] || 0;
    const cogs = factory ? calcCOGS(c,p,factory.level,factory.wear,state) : calcCOGS(c,p,1,0,state);
    html += '<tr><td>'+p.icon+' '+p.name+'</td><td>$'+price.toFixed(0)+'</td><td>'+demand+'</td><td>'+inv+'</td><td>$'+cogs.toFixed(0)+'</td></tr>';
  }
  html += '</tbody></table><div class=\"muted small\" style=\"margin-top:6px\">*себестоимость при производстве в этой стране (уровень/износ учитываются).</div>';

  html += '<div class=\"section-title\">Быстрая продажа со склада (в этой стране)</div><div class=\"ins-inline\">';
  html += '<label>Товар <select id=\"sell-product\">' + PRODUCTS.map(p=>'<option value=\"'+p.id+'\" '+((p.id===(window.__uiSelectedProduct||'consumer'))?'selected':'')+'>'+p.icon+' '+p.name+'</option>').join('') + '</select></label>';
  html += '<label>Объём <input type=\"number\" id=\"sell-qty\" min=\"1\" value=\"10\" />'+qtyShortcuts('sell-qty')+'</label><button class=\"btn\" id=\"btn-sell\">Продать</button></div>';
  html += '<div class=\"muted small\" id=\"sell-info\">Продажа по текущей рыночной цене страны (с учётом спроса).</div>';

  const homeId = state.homeCountryId;
  if(homeId && homeId !== c.id){
    const homeC = getCountry(state.countries, homeId);
    html += '<div class=\"section-title\">Оценка доставки из базы ('+escapeHtml(homeC?.name||homeId)+')</div><table class=\"mini\"><thead><tr><th>Товар</th><th>Транспорт</th><th>Чист. приб./ед.</th><th>Вал. маржа</th><th>Net-маржа</th><th>ETA</th></tr></thead><tbody>';
    for(const p of PRODUCTS){
      const modes = allowedTransports(homeId, c.id, state.countries);
      const mode = modes.includes('sea') ? 'sea' : (modes.includes('rail') ? 'rail' : (modes.includes('truck') ? 'truck' : modes[0]));
      if(!mode){ html += '<tr><td>'+p.icon+' '+p.name+'</td><td colspan=\"5\" class=\"muted\">нет маршрута</td></tr>'; continue; }
      const est = estimateUnitProfit(state, homeId, c.id, p.id, mode, 20);
      if(!est) continue;
      const cls = est.profit>=0 ? 'pnl-pos' : 'pnl-neg';
      html += '<tr><td>'+p.icon+' '+p.name+'</td><td>'+TRANSPORT[mode].name+'</td><td class=\"'+cls+'\">'+(est.profit>=0?'+':'')+'$'+est.profit.toFixed(1)+'</td><td class=\"'+cls+'\">'+(est.grossMargin*100).toFixed(1)+'%</td><td class=\"'+cls+'\">'+(est.netMargin*100).toFixed(1)+'%</td><td>'+est.turns+' ход.</td></tr>';
    }
    html += '</tbody></table>';
  }
  box.innerHTML = html;

  const buildBtn = document.getElementById('btn-build-factory'); if(buildBtn) buildBtn.onclick = ()=> handlers.onBuildFactory();
  const upgBtn = document.getElementById('btn-upgrade-factory'); if(upgBtn) upgBtn.onclick = ()=> handlers.onUpgradeFactory();
  const prodBtn = document.getElementById('btn-produce'); if(prodBtn) prodBtn.onclick = ()=> handlers.onProduce({ countryId: c.id, productId: val('prod-product'), units: num('prod-qty') });
  const sellBtn = document.getElementById('btn-sell'); if(sellBtn) sellBtn.onclick = ()=> handlers.onSell({ countryId: c.id, productId: val('sell-product'), units: num('sell-qty') });
  ['prod-product','prod-qty'].forEach(id=>{
    const el=document.getElementById(id); if(!el) return;
    el.addEventListener('change', ()=>{ window.__uiSelectedProduct = val('prod-product'); refreshProdInfo(state, c.id); refreshMap(state); });
    el.addEventListener('input', ()=>refreshProdInfo(state, c.id));
  });
  const sellProd = document.getElementById('sell-product'); if(sellProd) sellProd.addEventListener('change', ()=>{ window.__uiSelectedProduct = val('sell-product'); refreshMap(state); });
  box.querySelectorAll('.neighbor-link[data-country]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const id = btn.getAttribute('data-country');
      if(id && handlers.onSelectCountry) handlers.onSelectCountry(id);
    });
  });
  refreshProdInfo(state, c.id);
}

function refreshProdInfo(state, countryId){
  const el = document.getElementById('prod-info');
  if(!el) return;
  const c = getCountry(state.countries, countryId);
  const productId = val('prod-product');
  const units = num('prod-qty');
  const p = getProduct(productId);
  const f = state.factories.find(x=>x.countryId===countryId);
  if(!c||!p||!f){ el.textContent='Нужна фабрика в выбранной стране.'; return; }
  const cap = calcProductionCapacity(f.level,f.wear);
  const used = state._turnProduced?.[countryId] || 0;
  const cogs = calcCOGS(c,p,f.level,f.wear,state);
  el.textContent = 'Себест.: $'+cogs.toFixed(1)+'/ед. • Итого: $'+fmt(cogs*units)+' • Свободная мощность: '+(cap-used)+'/'+cap+' ед.';
}
/* ---------------- Ship controls ---------------- */
function bindGlobalActions(handlers){
  document.getElementById('btn-next-turn').addEventListener('click', handlers.onEndTurn);
  document.getElementById('btn-ship').addEventListener('click', ()=>{
    handlers.onShip({ from: val('ship-from'), to: val('ship-to'), productId: val('ship-product'), mode: val('ship-mode'), units: num('ship-qty') });
  });
  document.getElementById('btn-credit').addEventListener('click', handlers.onOpenCredit);
  document.getElementById('btn-credit-close').addEventListener('click', ()=>document.getElementById('credit-modal').classList.add('hidden'));
  document.getElementById('btn-take-loan').addEventListener('click', handlers.onTakeLoan);
  document.getElementById('btn-repay-loan').addEventListener('click', handlers.onRepayLoan);
  document.getElementById('btn-event-close').addEventListener('click', ()=>document.getElementById('event-modal').classList.add('hidden'));
  ['ship-from','ship-to','ship-product','ship-mode','ship-qty','ship-from-filter','ship-to-filter'].forEach(id=>{
    const el = document.getElementById(id);
    if(!el) return;
    el.addEventListener('change', ()=> { if(id==='ship-from-filter'||id==='ship-to-filter') renderShipControls(window.__gameState, true); else refreshShipPreview(window.__gameState); });
    el.addEventListener('input', ()=> { if(id==='ship-from-filter'||id==='ship-to-filter') renderShipControls(window.__gameState, true); else refreshShipPreview(window.__gameState); });
  });
  if(!document.__qtyShortcutsBound){
    document.__qtyShortcutsBound = true;
    document.addEventListener('click', handleQtyShortcutClick);
  }
}

function qtyShortcuts(id){
  return '<div class="qty-shortcuts" data-for="'+id+'">'
    + '<button type="button" class="btn btn-small" data-add="10">+10</button>'
    + '<button type="button" class="btn btn-small" data-add="50">+50</button>'
    + '<button type="button" class="btn btn-small" data-max="1">Макс</button></div>';
}
function handleQtyShortcutClick(e){
  const btn = e.target.closest('.qty-shortcuts .btn');
  if(!btn) return;
  const wrap = btn.closest('.qty-shortcuts');
  const input = wrap ? document.getElementById(wrap.dataset.for) : null;
  if(!input) return;
  e.preventDefault();
  if(btn.dataset.add){
    input.value = Math.max(1, Math.floor((Number(input.value) || 0) + Number(btn.dataset.add)));
  } else if(btn.dataset.max){
    const max = maxQtyFor(wrap.dataset.for);
    if(max > 0) input.value = Math.max(1, Math.floor(max));
  }
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
function maxQtyFor(id){
  const st = window.__gameState;
  if(!st) return 0;
  if(id === 'prod-qty'){
    const f = st.factories.find(x=>x.countryId===st.selectedCountryId) || st.factories.find(x=>x.countryId===st.homeCountryId);
    if(!f) return 0;
    const cap = calcProductionCapacity(f.level, f.wear);
    const used = st._turnProduced?.[f.countryId] || 0;
    return Math.max(0, cap - used);
  }
  if(id === 'sell-qty'){
    const productId = val('sell-product');
    return st.inventory?.[st.selectedCountryId]?.[productId] || 0;
  }
  if(id === 'ship-qty'){
    const from = val('ship-from');
    const productId = val('ship-product');
    return st.inventory?.[from]?.[productId] || 0;
  }
  return 0;
}

function renderShipControls(state, keepSelection=false){
  window.__gameState = state;
  if(!state) return;
  const fromFilter = (document.getElementById('ship-from-filter')?.value || '').trim().toLowerCase();
  const toFilter = (document.getElementById('ship-to-filter')?.value || '').trim().toLowerCase();
  const prevFrom = keepSelection ? val('ship-from') : null;
  const prevTo = keepSelection ? val('ship-to') : null;
  const prevProd = keepSelection ? val('ship-product') : null;
  const prevMode = keepSelection ? val('ship-mode') : null;
  const fromDefault = prevFrom || state.homeCountryId;
  const toDefault = prevTo || (state.selectedCountryId !== state.homeCountryId ? state.selectedCountryId : (state.countries.find(c=>c.id!==state.homeCountryId)?.id || state.homeCountryId));
  fillCountrySelect('ship-from', state.countries, fromFilter, fromDefault);
  fillCountrySelect('ship-to', state.countries, toFilter, toDefault);
  fillSelect('ship-product', PRODUCTS.map(p=>({value:p.id,label:p.icon+' '+p.name})), prevProd || window.__uiSelectedProduct || 'consumer');
  refreshShipModeOptions(state, prevMode);
  refreshShipPreview(state);
}

function fillCountrySelect(id, countries, filter, selectedValue){
  const el = document.getElementById(id);
  if(!el) return;
  const prev = selectedValue ?? el.value;
  const f = (filter||'').toLowerCase();
  const groups = {};
  for(const mr of MACRO_REGION_LIST){ groups[mr.id] = { label: mr.name, items: [] }; }
  for(const c of countries){
    if(f && !c.name.toLowerCase().includes(f) && !c.id.toLowerCase().includes(f)) continue;
    const g = groups[c.macroRegion] || (groups[c.macroRegion] = {label:c.macroRegion, items:[]});
    g.items.push(c);
  }
  let html = '';
  for(const mr of MACRO_REGION_LIST){
    const g = groups[mr.id];
    if(!g || !g.items.length) continue;
    html += '<optgroup label="'+escapeHtml(g.label)+'">';
    for(const c of g.items){ html += '<option value="'+c.id+'">'+escapeHtml(c.name)+'</option>'; }
    html += '</optgroup>';
  }
  if(!html) html = '<option value=\"\">Ничего не найдено</option>';
  el.innerHTML = html;
  if(Array.from(el.options).some(o=>o.value===prev)) el.value = prev;
}
/* eslint-disable no-unused-vars */
function _unusedFillSelect(){}
function fillSelect(id, options, selectedValue){
  const el = document.getElementById(id);
  if(!el) return;
  const prev = selectedValue ?? el.value;
  el.innerHTML = options.map(o=>'<option value="'+o.value+'">'+escapeHtml(o.label)+'</option>').join('');
  if(options.some(o=>String(o.value)===String(prev))) el.value = prev;
}

function refreshShipModeOptions(state, prevMode=null){
  if(!state) return;
  const from = val('ship-from');
  const to = val('ship-to');
  const modes = (from && to && from!==to) ? allowedTransports(from,to,state.countries) : [];
  const prev = prevMode || val('ship-mode');
  const opts = modes.length ? modes.map(m=>({value:m,label:TRANSPORT[m].icon+' '+TRANSPORT[m].name+' (вмест. '+TRANSPORT[m].capacity+')'})) : [{value:'',label:'Нет доступных маршрутов'}];
  fillSelect('ship-mode', opts, prev && modes.includes(prev) ? prev : (opts[0]?.value||''));
}

function refreshShipPreview(state){
  if(!state) return;
  refreshShipModeOptions(state);
  const from = val('ship-from'); const to = val('ship-to'); const productId = val('ship-product'); const mode = val('ship-mode');
  const units = num('ship-qty');
  const el = document.getElementById('ship-preview');
  if(!el) return;
  if(!from||!to||!productId||!(units>0)){ el.textContent='Выберите маршрут, товар и объём.'; return; }
  if(from===to){ el.textContent='Отгрузка внутри страны: используйте продажу со склада в инспекторе.'; return; }
  if(!mode){ el.textContent='Нет доступного транспорта для этого маршрута (проверьте порт/ЖД/сухопутную связь).'; return; }
  const est = estimateUnitProfit(state, from, to, productId, mode, units);
  if(!est){ el.textContent='Нет данных для оценки.'; return; }
  const totalProfit = est.profit * units;
  const cls = totalProfit>=0 ? 'pnl-pos' : 'pnl-neg';
  el.innerHTML = 'Цена рынка: $'+est.price.toFixed(0)+' • С учётом риска: $'+est.effectivePrice.toFixed(1)+' • Себест.: $'+est.cogs.toFixed(0)+' • Логистика: $'+est.logistics.toFixed(1)+' • Пошлина: $'+est.tariff.toFixed(1)+' • Налог: $'+est.tax.toFixed(1)+'<br><span class="'+cls+'">Валовая маржа: '+(est.grossMargin*100).toFixed(1)+'% • Чистая прибыль: '+(totalProfit>=0?'+':'')+'$'+fmt(totalProfit)+' ('+(est.netMargin*100).toFixed(1)+'% net, $'+est.profit.toFixed(1)+'/ед.) • ETA '+est.turns+' ход. • Риск потерь '+(est.risk*100).toFixed(1)+'%</span>';
}
/* ---------------- Logs / PnL / Modals ---------------- */
function renderLog(state){
  const box = document.getElementById('log-box');
  if(!state.log.length){ box.innerHTML = '<div class=\"muted\">Пока пусто.</div>'; return; }
  box.innerHTML = state.log.map(e=>'<div class=\"log-entry '+e.type+'\"><span class=\"t\">[T'+e.turn+']</span><span class=\"msg\">'+escapeHtml(e.text)+'</span></div>').join('');
}
function renderShipments(state){
  const box = document.getElementById('shipments-box');
  if(!state.shipments.length){ box.innerHTML = '<div class=\"muted\">Нет активных доставок.</div>'; return; }
  box.innerHTML = state.shipments.map(s=>{
    const from=getCountry(state.countries,s.from); const to=getCountry(state.countries,s.to); const p=getProduct(s.productId);
    return '<div class=\"log-entry info\"><span class=\"t\">ETA '+s.etaTurns+'</span><span class=\"msg\">'+p.icon+' '+p.name+': '+s.units+' ед. • '+escapeHtml(from?.name||s.from)+' → '+escapeHtml(to?.name||s.to)+' • '+TRANSPORT[s.mode].name+'</span></div>';
  }).join('');
}
function renderPnL(state){
  const box = document.getElementById('pnl-box');
  const r = state.lastFinishedReport;
  if(!r){ box.innerHTML = '<div class=\"muted\">Завершите ход, чтобы увидеть отчёт.</div>'; drawChart(state); return; }
  const pnl = { revenue:r.revenue, cogs:r.cogs, logistics:r.logistics, tariffs:r.tariffs, storage:r.storage, upkeep:r.upkeep, interest:r.interest||0, other:r.other||0, gross:r.revenue-r.cogs-r.logistics-r.tariffs, tax:r.tax||0 };
  pnl.operating = pnl.gross - pnl.storage - pnl.upkeep - pnl.interest - pnl.other;
  pnl.net = r.net;
  box.innerHTML = '<div class=\"pnl-row\"><span>Выручка</span><span class=\"pnl-pos\">+$'+fmt(pnl.revenue)+'</span></div>'
    + '<div class=\"pnl-row\"><span>Себестоимость проданных товаров</span><span class=\"pnl-neg\">-$'+fmt(pnl.cogs)+'</span></div>'
    + '<div class=\"pnl-row\"><span>Логистика (проданные)</span><span class=\"pnl-neg\">-$'+fmt(pnl.logistics)+'</span></div>'
    + '<div class=\"pnl-row\"><span>Пошлины (проданные)</span><span class=\"pnl-neg\">-$'+fmt(pnl.tariffs)+'</span></div>'
    + '<div class=\"pnl-row\"><span>Хранение</span><span class=\"pnl-neg\">-$'+fmt(pnl.storage)+'</span></div>'
    + '<div class=\"pnl-row\"><span>Содержание фабрик</span><span class=\"pnl-neg\">-$'+fmt(pnl.upkeep)+'</span></div>'
    + '<div class=\"pnl-row\"><span>Проценты по кредиту</span><span class=\"pnl-neg\">-$'+fmt(pnl.interest)+'</span></div>'
    + '<div class=\"pnl-row\"><span>Прочее (потери/события)</span><span class=\"pnl-neg\">-$'+fmt(pnl.other)+'</span></div>'
    + '<div class=\"pnl-row\"><span>Налог на прибыль</span><span class=\"pnl-neg\">-$'+fmt(pnl.tax)+'</span></div>'
    + '<div class=\"pnl-row total\"><span>Чистая прибыль</span><span class=\"'+(pnl.net>=0?'pnl-pos':'pnl-neg')+'\">'+(pnl.net>=0?'+':'')+'$'+fmt(pnl.net)+'</span></div>';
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
    options:{ responsive:true, animation:false, interaction:{mode:'index',intersect:false},
      plugins:{legend:{labels:{color:'#c8d6e8', boxWidth:10}}},
      scales:{ x:{ticks:{color:'#9fb0c7'}, grid:{color:'#243044'}}, y:{ticks:{color:'#9fb0c7'}, grid:{color:'#243044'}}, y1:{position:'right', ticks:{color:'#8ea3bd'}, grid:{drawOnChartArea:false}} } }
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
  document.getElementById('event-effect').innerHTML = '<div class=\"pnl-row\"><span>Тип</span><span>'+escapeHtml(ev.kind)+'</span></div><div class=\"pnl-row\"><span>Масштаб</span><span>'+escapeHtml(ev.scope||'')+'</span></div><div class=\"pnl-row\"><span>Длительность</span><span>'+ev.turnsLeft+' ход(а)</span></div>';
  document.getElementById('event-modal').classList.remove('hidden');
}
function showCreditModal(state){
  const m = document.getElementById('credit-modal');
  const info = document.getElementById('credit-info');
  const loan = state.loan;
  info.innerHTML = '<div class=\"pnl-row\"><span>Доступен кредит</span><span>$'+fmt(CREDIT.amount)+'</span></div><div class=\"pnl-row\"><span>Ставка</span><span>'+(CREDIT.interestPerTurn*100).toFixed(0)+'% за квартал</span></div><div class=\"pnl-row\"><span>Текущий долг</span><span class=\"'+(loan?'pnl-neg':'pnl-pos')+'\">'+(loan?'$'+fmt(loan.principal):'нет')+'</span></div><div class=\"pnl-row\"><span>Проценты за ход</span><span class=\"pnl-neg\">'+(loan?'-$'+fmt(loan.principal*loan.interestPerTurn):'')+'</span></div><div class=\"pnl-row\"><span>Кэш сейчас</span><span>'+fmtMoney(state.cash)+'</span></div>';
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
  document.getElementById('go-stats').innerHTML = '<div class=\"pnl-row\"><span>Период</span><span>'+labelFor(state.year,state.quarter)+'</span></div><div class=\"pnl-row\"><span>Кэш</span><span>'+fmtMoney(state.cash)+'</span></div><div class=\"pnl-row\"><span>Капитализация</span><span>'+fmtMoney(netWorth(state))+'</span></div><div class=\"pnl-row\"><span>Доля рынка</span><span>'+(globalMarketShare(state)*100).toFixed(2)+'%</span></div>';
}
function bindRestart(handler){ document.getElementById('btn-restart').onclick = handler; }

function val(id){ const el=document.getElementById(id); return el?el.value:''; }
function num(id){ const el=document.getElementById(id); return el?Number(el.value):0; }
function setText(id, t){ const el=document.getElementById(id); if(el) el.textContent=t; }
function escapeHtml(s){ return String(s).replace(/[&<>"']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m])); }

// ===== js/main.js =====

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

})();
