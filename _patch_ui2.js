const fs = require('fs');
const p = 'D:/economy/global-exporter/js/ui.js';
let s = fs.readFileSync(p, 'utf8');

const importRe = /import \{ labelFor, fmt, fmtMoney, industryFactoryCost, calcFactoryUpgradeCostFor \} from '\.\/state\.js';\r?\n/;
const initBlock = "import { labelFor, fmt, fmtMoney, industryFactoryCost, calcFactoryUpgradeCostFor } from './state.js';\n"
 + "const SVG_NS = 'http://www.w3.org/2000/svg';\n\n"
 + "export function initUI(handlers){\n  bindTabs();\n  bindGlobalActions(handlers);\n}\n\n"
 + "function bindTabs(){\n  document.querySelectorAll('.tab').forEach(btn=>{\n    btn.addEventListener('click', ()=>{\n      document.querySelectorAll('.tab').forEach(b=>b.classList.remove('active'));\n      document.querySelectorAll('.tab-content').forEach(c=>c.classList.remove('active'));\n      btn.classList.add('active');\n      const target = document.getElementById('tab-'+btn.dataset.tab);\n      if(target) target.classList.add('active');\n    });\n  });\n}\n";
if(!importRe.test(s)) { console.log('import regex not found'); process.exit(1); }
s = s.replace(importRe, initBlock);

const mapMarker = "export function setMapHint(text){ setText('map-hint', text); }";
if(!s.includes(mapMarker)) { console.log('map marker not found'); process.exit(1); }
const mapBlock = fs.readFileSync('D:/economy/_mapblock.txt','utf8');
s = s.replace(mapMarker, mapBlock + "\nexport function setMapHint(text){ setText('map-hint', text); }");
fs.writeFileSync(p, s, 'utf8');
console.log('patched ui.js', s.length);
