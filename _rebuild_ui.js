const fs = require('fs');
const p = 'D:/economy/global-exporter/js/ui.js';
const cur = fs.readFileSync(p, 'utf8').split(/\r?\n/);
const prefix = cur.slice(0, 53).join('\n');
let block = fs.readFileSync('D:/economy/_mapblock.txt', 'utf8').replace(/^\uFEFF/, '').trimEnd();
const tail = cur.slice(208, 760).join('\n');
const out = prefix + '\n' + block + '\n\nexport function setMapHint(text){ setText(\'map-hint\', text); }\n\n' + tail + '\n';
fs.writeFileSync(p, out, 'utf8');
console.log('rebuilt lines', out.split('\n').length, 'bytes', Buffer.byteLength(out));
