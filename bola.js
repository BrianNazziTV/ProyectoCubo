/* ════════════════════════════════════════════
PROYECTO CUBO · bola.js  [modo BOLA · sin splash por toque]
Apoyada, cada toque (o mantener) invierte la gravedad y cae al otro
lado rodando. Mantener = rebota entre piso y techo. Sin anillos.
════════════════════════════════════════════ */
window.PC = window.PC || {};
PC.BallFeel = (function(){
'use strict';
const ROT_SPEED = 3.9, SNAP_SPEED = 18;
function air(P, dt, groundedStart, jp){
const C = PC.CONFIG;
const want = jp || P.jumpHeld;
if (want && groundedStart){
P.grav *= -1;
P.grounded = false;
P.vy = 0;
P.sqx = 0.85; P.sqy = 1.15;
PC.Audio.sfx.grav();
}
P.vy -= C.GRAVITY * P.grav * dt;
P.y += P.vy * dt;
}
function settle(P, dt){
if (!P.grounded) P.rot += dt * ROT_SPEED * (P.dir || 1) * P.grav;
else P.rot = PC.utils.approach(P.rot, PC.utils.snap90(P.rot), dt * SNAP_SPEED);
}
return { air: air, settle: settle };
})();