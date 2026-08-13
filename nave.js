/* ════════════════════════════════════════════
PROYECTO CUBO · nave.js  [feel de la NAVE del clon "gd truco"]
Conversion FIEL de la nave que se sentia en U:
· alla: vy += ±0.55 (px/frame @60Hz), tope ±9, tilt = vy*0.04 INSTANTANEO.
· aca (bloques, y-arriba): aceleracion SIMETRICA ~36 bloques/s², sin
  easing artificial. Tarda ~0.26s en llegar al tope => trayectoria en U.
· tilt instantaneo y proporcional a vy: el morro va PEGADO a la curva.
Perillas: ACC_UP/ACC_DOWN (suavidad), MAX_UP/MAX_DOWN (pendiente),
TILT_K/TILT_MAX (expresividad del morro).
════════════════════════════════════════════ */
window.PC = window.PC || {};
PC.ShipFeel = (function(){
'use strict';
const ACC_UP   = 36;
const ACC_DOWN = 36;
const MAX_UP   = 9.5;
const MAX_DOWN = 11.0;
const TILT_K   = 0.045;
const TILT_MAX = 0.45;
function air(P, dt){
  const C = PC.CONFIG, U = PC.utils;
  const S = C.PLAYER_SIZE;
  const G = P.grav;
  let vyS = P.vy * G;
  vyS += (PC.Input.held ? ACC_UP : -ACC_DOWN) * dt;
  if (vyS >  MAX_UP)        vyS =  MAX_UP;
  else if (vyS < -MAX_DOWN) vyS = -MAX_DOWN;
  P.vy = vyS * G;
  P.y += P.vy * dt;
  P.tilt = U.clamp(-P.vy * TILT_K, -TILT_MAX, TILT_MAX);
  if (PC.Input.held && (P._trailTick & 2) === 0){
    PC.particles.spawn({
      x: (P.x + 0.10) * C.BLOCK, y: -(P.y + S*0.42) * C.BLOCK,
      vx: U.rand(-220, -120), vy: U.rand(-22, 22),
      life: U.rand(0.18, 0.32), size: U.rand(2.5, 5), color: '#ffffff', type: 'circle',
    });
  }
}
return { air: air };
})();