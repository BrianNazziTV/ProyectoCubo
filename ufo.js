/* ════════════════════════════════════════════
PROYECTO CUBO · ufo.js  [feel UFO mejorado · lógica tipo GD]
· cada TOQUE (flanco) resetea vy a un impulso fijo; sostener NO suma.
· gravedad propia más flotante que el cubo.
· aleteo ~1.4 bloques de alto: con 2-3 toques sostenés altura,
  con ~4 toques/s subís limpio. Menos spam, más control.
· SIN anillos de partículas por click (feedback limpio: solo sonido).
Aterriza en bloques y muere en paredes (lo aplica player.js).
════════════════════════════════════════════ */
window.PC = window.PC || {};
PC.UfoFeel = (function(){
'use strict';
const FLAP_V   = 13.6;   // impulso por aleteo (antes 11.5)
const GRAV     = 66;     // gravedad flotante (antes 78)
const MAX_RISE = 16;     // tope de subida (antes 14)
const MAX_FALL = 17;
const TILT_K   = 0.045;
const TILT_MAX = 0.5;
const TILT_RATE= 14;
function air(P, dt, jp){
const U = PC.utils;
const G = P.grav;
if (jp){
P.vy = FLAP_V * G;
PC.Audio.sfx.jump();
}
P.vy -= GRAV * G * dt;
P.vy = U.clamp(P.vy, -MAX_FALL, MAX_RISE);
P.y += P.vy * dt;
const target = U.clamp(-P.vy * TILT_K, -TILT_MAX, TILT_MAX);
P.tilt += (target - P.tilt) * (1 - Math.exp(-TILT_RATE * dt));
}
return { air: air };
})();