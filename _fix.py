$path='D:\economy\global-exporter\js\ui.js'
$t = Get-Content -Raw $path
$old = "function escapeHtml(s){ return String(s).replace(/[&<>\""']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','\"\"':'&quot;',\"'\":'&#39;' }[m])); }"
# safer direct replacement by tail
$needle = "function escapeHtml(s){"
$idx = $t.LastIndexOf($needle)
if($idx -lt 0){ throw "not found" }
$newTail = @"
function escapeHtml(s){ return String(s).replace(/[&<>""']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','""':'&quot;',""'"":'&#39;' }[m])); }
"@
$t2 = $t.Substring(0,$idx) + $newTail
Set-Content -Encoding UTF8 $path $t2
'ok'
