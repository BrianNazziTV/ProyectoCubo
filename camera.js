/* ════════════════════════════════════════════
PROYECTO CUBO · camera.js — fuente única de cámara + rutas locales
· A PRUEBA DE ORDEN: lee CONFIG/utils al momento de usarlos.
· RUTAS: mp3 al lado del index.html → MUSIC_DIR = ''.
· CÁMARA: clamp estilo GD (quieta al inicio, cubo entra desde
  CAM_ENTRY bloques, follow al llegar a ~1/3 de pantalla).
════════════════════════════════════════════ */
window.PC = window.PC || {};
PC.Camera = (function(){
'use strict';
/* ── RUTAS LOCALES ('' = al lado del index · 'music/' = subcarpeta) ── */
const MUSIC_DIR = '';
function applyMusicDir(){ if (window.PC.CONFIG) PC.CONFIG.MUSIC_DIR = MUSIC_DIR; }
applyMusicDir();
document.addEventListener('DOMContentLoaded', applyMusicDir);

function C(){ return window.PC.CONFIG; }
function U(){ return window.PC.utils; }
function S(){ return C().PLAYER_SIZE; }
function screenW(){ return (window.PC.Render && PC.Render.W) ? PC.Render.W : 800; }
function screenH(){ return (window.PC.Render && PC.Render.H) ? PC.Render.H : 600; }
function camXFrac(){ const v = C().CAM_X_FRAC; return v != null ? v : 0.35; }
function camEntry(){ const v = C().CAM_ENTRY; return v != null ? v : 2; }
function camMargin(){ const v = C().CAM_MARGIN; return v != null ? v : 4; }
function camSpeed(){ const v = C().CAM_SPEED; return v != null ? v : 90; }
function camSpeedShip(){ const v = C().CAM_SPEED_SHIP; return v != null ? v : 120; }

function camMinX(){
  const lvl = window.PC.G && PC.G.level;
  const sp = (lvl && lvl.spawn) ? lvl.spawn.x : -4;
  return sp + S()/2 + camEntry();
}
function followX(P){
  const frac = (P.dir === -1) ? (1 - camXFrac()) : camXFrac();
  return P.x + S()/2 - (screenW() * frac) / C().BLOCK;
}
function clampedX(P){ return Math.max(followX(P), camMinX()); }
function updateX(P){ PC.G.camX = clampedX(P); }
function reset(P){
  PC.G.camX = clampedX(P);
  PC.G.camY = 0;
}
function updateY(P, dt){
  const c = C();
  let tgt;
  if (P.mode === 'ship'){
    const RH = screenH();
    const gY = RH * ((c.GAME_GROUND_FRAC != null) ? c.GAME_GROUND_FRAC : 0.78);
    const Z  = (c.GAME_ZOOM != null) ? c.GAME_ZOOM : 1;
    const SF = (c.SHIP_SCREEN_FRAC != null) ? c.SHIP_SCREEN_FRAC : 0.5;
    tgt = (RH * SF - gY) / c.BLOCK + Z * (P.y + S()/2);
  } else {
    const m = camMargin();
    if (P.y >  m) tgt = P.y - m;
    else if (P.y < -m) tgt = P.y + m;
    else tgt = 0;
  }
  const spd = (P.mode === 'ship') ? camSpeedShip() : camSpeed();
  PC.G.camY = U().approach(PC.G.camY, tgt, dt * spd);
}
function inlineOriginX(P, ppb, frac){
  const follow  = (P.x + S()/2) * ppb - screenW() * (frac != null ? frac : 0.28);
  const minLeft = camMinX() * ppb;
  return -Math.max(follow, minLeft);
}
return { MUSIC_DIR, camMinX, followX, clampedX, updateX, updateY, reset, inlineOriginX };
})();