/* ════════════════════════════════════════════
PROYECTO CUBO · portales.js  [FIX: wave entra a 0.0, no flota]
· Al transformar a FLECHA ya NO se sube 0.5 (antes quedaba flotando);
  entra apoyado en el piso (0.0) y desliza normal.
· Catálogo único con ball + flip incluidos.
════════════════════════════════════════════ */
window.PC = window.PC || {};
PC.Portals = (function(){
'use strict';
const TAU = Math.PI * 2;
const TYPES = {
cube:    { color:'#35e0ff', label:'P.CUBO',   kind:'mode' },
ship:    { color:'#ff9f1c', label:'P.NAVE',   kind:'mode' },
wave:    { color:'#ff3ef5', label:'P.FLECHA', kind:'mode' },
ball:    { color:'#2eff7b', label:'P.BOLA',   kind:'mode' },
ufo:     { color:'#b6ff3f', label:'P.UFO',    kind:'mode' },
spider:  { color:'#ff7a1a', label:'P.ARAÑA',  kind:'mode' },
flip:    { color:'#c44dff', label:'FLIP',     kind:'flip' },
reverse: { color:'#c44dff', label:'REVERSA',  kind:'dir', to:-1 },
forward: { color:'#ffd23f', label:'AVANCE',   kind:'dir', to: 1 },
};
function type(mode){ return TYPES[mode] || null; }
function color(mode){ const t = TYPES[mode]; return t ? t.color : '#35e0ff'; }
function isMode(mode){ const t = TYPES[mode]; return !!(t && t.kind === 'mode'); }
function apply(pt, P){
const t = TYPES[pt.mode];
if (!t || !P) return false;
if (t.kind === 'mode'){
if (P.mode === pt.mode) return false;
P.mode = pt.mode;
P.vy = 0; P.tilt = 0; P.rot = 0;
if (pt.mode === 'wave') P.y = Math.max(P.y, 0);   // ✔ 0.0, sin flotar
P.trail.length = 0;
return 'mode';
}
if (t.kind === 'flip'){
if (pt._used) return false;
pt._used = true;
P.dir *= -1;
P.trail.length = 0;
return 'dir';
}
if (t.kind === 'dir'){
if (pt._used || P.dir === t.to) return false;
pt._used = true;
P.dir = t.to;
P.trail.length = 0;
return 'dir';
}
return false;
}
function hexA(hex, a){
const n = parseInt(hex.slice(1), 16);
return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${a})`;
}
function rr(g, x, y, w, h, r){
g.beginPath();
g.moveTo(x + r, y);
g.arcTo(x + w, y, x + w, y + h, r);
g.arcTo(x + w, y + h, x, y + h, r);
g.arcTo(x, y + h, x, y, r);
g.arcTo(x, y, x + w, y, r);
g.closePath();
}
function paintIcon(g, mode){
const t = TYPES[mode];
if (!t) return;
const c = t.color;
g.strokeStyle = c; g.lineWidth = 2.5; g.fillStyle = hexA(c, 0.2);
rr(g, 14, 6, 12, 28, 6); g.fill(); g.stroke();
g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 2; g.lineJoin = 'round';
if (t.kind === 'dir'){
const d = t.to;
g.beginPath();
g.moveTo(21 - d*3, 14); g.lineTo(21 + d*4, 20); g.lineTo(21 - d*3, 26);
g.moveTo(21 - d*8, 14); g.lineTo(21 - d*1, 20); g.lineTo(21 - d*8, 26);
g.stroke();
} else if (mode === 'flip'){
g.lineWidth = 2.5;
g.beginPath(); g.arc(20, 20, 7, 0.6, Math.PI - 0.6); g.stroke();
g.beginPath(); g.arc(20, 20, 7, Math.PI + 0.6, TAU - 0.6); g.stroke();
g.fillStyle = c;
g.beginPath(); g.moveTo(26.4, 22.0); g.lineTo(29.6, 18.6); g.lineTo(24.6, 17.4); g.closePath(); g.fill();
g.beginPath(); g.moveTo(13.6, 18.0); g.lineTo(10.4, 21.4); g.lineTo(15.4, 22.6); g.closePath(); g.fill();
} else if (mode === 'wave'){
g.beginPath(); g.moveTo(27,20); g.lineTo(13,14); g.lineTo(17,20); g.lineTo(13,26); g.closePath(); g.fill();
} else if (mode === 'ball'){
g.beginPath(); g.arc(20,20,7,0,TAU); g.fill();
g.strokeStyle = '#13233f'; g.lineWidth = 1.5;
g.beginPath(); g.moveTo(13,20); g.lineTo(27,20); g.stroke();
g.beginPath(); g.arc(20,20,7,0,TAU); g.stroke();
} else if (mode === 'ufo'){
g.beginPath(); g.ellipse(20,22,8,4,0,0,TAU); g.fill();
g.beginPath(); g.arc(20,19,4,Math.PI,0); g.fill();
} else if (mode === 'spider'){
g.beginPath(); g.arc(20,20,5,0,TAU); g.fill();
g.beginPath();
for (let i = 0; i < 3; i++){
const a = -0.7 + i * 0.7;
g.moveTo(20 + Math.cos(a)*4, 20 + Math.sin(a)*4); g.lineTo(20 + Math.cos(a)*9, 20 + Math.sin(a)*9 - 2);
g.moveTo(20 - Math.cos(a)*4, 20 + Math.sin(a)*4); g.lineTo(20 - Math.cos(a)*9, 20 + Math.sin(a)*9 - 2);
}
g.stroke();
} else if (mode === 'ship'){
g.beginPath(); g.moveTo(14,16); g.lineTo(10,12); g.lineTo(16,17); g.closePath(); g.fill();
g.beginPath(); g.moveTo(14,24); g.lineTo(10,28); g.lineTo(16,23); g.closePath(); g.fill();
rr(g, 15, 14, 12, 12, 3); g.fill();
} else {
g.fillRect(15, 15, 10, 10);
}
}
return { TYPES, type, color, isMode, apply, paintIcon };
})();