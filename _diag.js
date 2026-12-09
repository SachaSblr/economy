const fs = require('fs');
const p = 'D:/economy/global-exporter/js/ui.js';
let s = fs.readFileSync(p, 'utf8');
console.log('CRLF', s.includes('\r\n'), 'import', s.indexOf("from './state.js';"));
console.log(JSON.stringify(s.slice(0,260)));
