/* ════════════════════════════════════════════
PROYECTO CUBO · flecha.js  [feel WAVE · estela SOLO la del motor]
FIX: se eliminaron las particulas 'streak' propias. La flecha ahora
deja UNICA estela: la del sistema del juego (P.trail -> drawTrail),
que es la cinta que sigue bien al icono. Fisica identica: zigzag 45°,
morro instantaneo apuntando al vuelo.
════════════════════════════════════════════ */
window.PC = window.PC || {};
PC.WaveFeel = (function(){
'use strict';
const TILT_K = 0.06;
const TILT_MAX = 0.6;
function air(P, dt){
  const U = PC.utils;
  const sp = P.vx;
  const vv = PC.Input.held ? sp : -sp;   // vel. vertical (y-arriba)
  P.y += vv * dt;                         // 45° reales
  P.rot = U.clamp(-vv * TILT_K, -TILT_MAX, TILT_MAX);
  P.tilt = P.rot;
}
return { air: air };
})();