/* ════════════════════════════════════════════
PROYECTO CUBO · araña.js  [feel de la ARAÑA del clon]
Gravedad como el cubo, pero el TOQUE no salta: TELETRANSPORTA al
jugador a la superficie contraria (piso <-> techo) e invierte la
gravedad, con raycast a la superficie mas cercana del nivel.
Si no hay superficie (cielo abierto), solo invierte y cae.
FIX: sin anillos de partículas por click (feedback limpio).
════════════════════════════════════════════ */
window.PC = window.PC || {};
PC.SpiderFeel = (function(){
'use strict';
function teleport(P){
const C = PC.CONFIG, S = C.PLAYER_SIZE;
const lvl = PC.G.level;
P.grav *= -1;
P.vy = 0;
if (P.grav === 1){
let best = 0;
for (const b of lvl.blocks){
if (P.x + S > b.x && P.x < b.x + (b.w || 1)){
const top = b.y + (b.h || 1);
if (top <= P.y + S + 0.001 && top > best) best = top;
}
}
P.y = best;
} else {
let best = Infinity;
for (const b of lvl.blocks){
if (P.x + S > b.x && P.x < b.x + (b.w || 1)){
if (b.y >= P.y - 0.001 && b.y < best) best = b.y;
}
}
if (best !== Infinity) P.y = best - S;
}
P.grounded = true;
PC.Audio.sfx.grav();
PC.G.shake = Math.max(PC.G.shake, 0.35);
}
function air(P, dt, jp){
const C = PC.CONFIG, U = PC.utils;
P.vy -= C.GRAVITY * P.grav * dt;
P.vy = U.clamp(P.vy, -22, 22);
P.y += P.vy * dt;
if (jp) teleport(P);
P.rot = 0;
}
return { air: air };
})();