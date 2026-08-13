/* ════════════════════════════════════════════
PROYECTO CUBO · main.js  [resetTriggers restaura hidden + usos]
════════════════════════════════════════════ */
window.PC = window.PC || {};
PC.Game = (function(){
'use strict';
const C = PC.CONFIG, U = PC.utils;
let canvas, last = 0, acc = 0;
let fpsS = 60, perfAcc = 0, stepCount = 0, hzAcc = 0;
let victoryShown = false, booted = false;
function musicSrcFor(level, idx){
if (level && level.music) return encodeURI(C.MUSIC_DIR + level.music);
return encodeURI(C.MUSIC_DIR + 'Level ' + (idx + 1) + '.mp3');
}
function playtestStartT(){
const sp = PC.G.level && PC.G.level.spawn ? PC.G.level.spawn.x : -4;
return (sp > -3.5) ? Math.max(0, (sp + 4) / C.SPEED) : 0;
}
function showFatal(title, detail, stack){
let box = document.getElementById('pc-fatal'); if (box) box.remove();
box = document.createElement('div'); box.id = 'pc-fatal';
box.setAttribute('style','position:fixed;inset:0;z-index:99999;overflow:auto;background:rgba(8,0,2,.94);color:#ffd9d9;padding:32px 18px;font:14px/1.6 ui-monospace,Menlo,Consolas,monospace;');
const panel = document.createElement('div');
panel.setAttribute('style','max-width:780px;margin:0 auto;background:#1a0608;border:2px solid #ff4d5e;border-radius:14px;padding:24px 26px;box-shadow:0 20px 60px rgba(0,0,0,.6);');
const h = document.createElement('h1'); h.textContent = '⚠ PROYECTO CUBO — no pudo arrancar';
const sub = document.createElement('p'); sub.textContent = title;
const det = document.createElement('p'); det.textContent = detail;
const pre = document.createElement('pre'); pre.textContent = stack || '(sin stack)';
const btn = document.createElement('button'); btn.textContent = '↻ Reintentar carga';
btn.addEventListener('click', () => location.reload());
[h, sub, det, pre, btn].forEach(n => panel.appendChild(n));
box.appendChild(panel); document.body.appendChild(box);
}
function healthCheck(){
const checks = [
['config.js', () => PC.CONFIG && PC.SKINS && PC.utils],
['level.js', () => PC.parseLevel && PC.LEVELS && PC.LevelDSL],
['resources.js', () => PC.Res && PC.Res.drawOrb],
['audio.js', () => PC.Audio && PC.Audio.sfx],
['particles.js', () => PC.particles],
['state.js', () => PC.G && PC.Save && PC.Quality],
['input.js', () => PC.Input],
['player.js', () => PC.Player],
['render.js', () => PC.Render && PC.Render.resetTransform],
['ui.js', () => PC.UI && PC.UI.applyAdminVisibility],
];
for (const [file, ok] of checks){
let present = false; try { present = !!ok(); } catch (e) { present = false; }
if (!present){ showFatal('Modulo no disponible: ' + file, 'Reemplaza el archivo y recarga.', ''); return false; }
}
return true;
}
function selectLevel(idx){
const n = PC.LEVELS.length; idx = ((idx % n) + n) % n;
if (idx === PC.G.levelIndex) return;
PC.G.levelIndex = idx;
PC.G.level = PC.parseLevel(PC.LEVELS[idx]);
PC.Res.bakeLevel(PC.G.level);
PC.Audio.setBpm(PC.G.level.bpm);
PC.G.best = (PC.G.bests && PC.G.bests[idx] != null) ? PC.G.bests[idx] : 0;
PC.G.progress = 0;
PC.Player.reset();
if (PC.UI.onLevelChanged) PC.UI.onLevelChanged();
}
function nextLevel(){ selectLevel(PC.G.levelIndex + 1); }
function prevLevel(){ selectLevel(PC.G.levelIndex - 1); }
function hasNext(){ return PC.G.levelIndex < PC.LEVELS.length - 1; }
function startNext(){ if (hasNext()){ selectLevel(PC.G.levelIndex + 1); start(); } }
function boot(){
try {
if (!healthCheck()) return;
canvas = document.getElementById('game');
if (!canvas) throw new Error('No se encontro <canvas id="game">');
PC.Quality.init(); PC.Render.init(canvas);
PC.Account.init(); PC.Save.load();
PC.G.level = PC.parseLevel(PC.LEVELS[0]); PC.G.levelIndex = 0;
PC.G.best = (PC.G.bests && PC.G.bests[0] != null) ? PC.G.bests[0] : PC.G.best;
PC.G.fromEditor = false; PC.G.inlinePlay = false; PC.G.dbg = null;
PC.G._menuT = 0; PC.G._demo = null; PC.G._cast = null;
PC.Res.bakeLevel(PC.G.level); PC.Audio.setBpm(PC.G.level.bpm);
PC.Audio.Music.init(PC.G.levelIndex);
PC.Input.bind(canvas, onAction);
PC.UI.init();
if (window.PC.Editor && PC.Editor.init){ try { PC.Editor.init(); } catch (e) {} }
PC.Player.reset(); PC.UI.applyAdminVisibility(); PC.UI.showMenu();
PC.UI.bindSplash(function(){ PC.Audio.unlock(); const p = PC.Audio.Music.playMenu(); if (p && p.catch) p.catch(()=>{}); PC.Audio.sfx.click(); });
let autoOk = false;
const p = PC.Audio.Music.playMenu();
if (p && p.then){ p.then(() => { autoOk = true; PC.UI.hideSplash(); }).catch(() => { if (!autoOk) PC.UI.showSplash(); }); }
else PC.UI.showSplash();
setTimeout(() => { if (!autoOk) PC.UI.showSplash(); }, 350);
booted = true; requestAnimationFrame(loop);
} catch (e){ showFatal('Excepcion: ' + (e && e.message ? e.message : e), 'Bootstrap.', e && e.stack ? e.stack : String(e)); }
}
function loop(ts){
requestAnimationFrame(loop);
const t = ts / 1000; if (!last){ last = t; return; }
let dt = t - last; last = t; if (dt > 0.25) dt = 0.25;
update(dt); PC.Render.draw(t);
fpsS = U.lerp(fpsS, 1 / Math.max(dt, 1e-4), 0.06);
PC.Quality.sample(dt); perfAcc += dt;
if (perfAcc >= 0.5){ const hz = hzAcc > 0 ? Math.round(stepCount / hzAcc) : 0; PC.UI.setPerf(Math.round(fpsS), hz); PC.Render.syncQuality(); perfAcc = 0; stepCount = 0; hzAcc = 0; }
}
function update(dt){
const prevMode = PC.G.mode;
PC.G.shake = Math.max(0, PC.G.shake - dt * 2.2);
PC.G.flash = Math.max(0, PC.G.flash - dt * 2.5);
switch (PC.G.mode){
case 'playing': {
acc += dt * PC.G.slowmo; let n = 0;
while (acc >= C.SIM_DT && n < C.MAX_STEPS){ PC.Player.step(C.SIM_DT); acc -= C.SIM_DT; n++; }
if (n >= C.MAX_STEPS) acc = 0;
stepCount += n; hzAcc += dt;
PC.particles.update(dt * PC.G.slowmo);
PC.UI.setProgress(PC.G.progress);
break;
}
case 'dead': PC.G.deathTimer -= dt; PC.particles.update(dt * PC.G.slowmo); if (PC.G.deathTimer <= 0) restart(); break;
case 'complete': PC.G.winTimer += dt; PC.particles.update(dt); PC.UI.setProgress(1); if (PC.G.winTimer > 0.9 && !victoryShown){ victoryShown = true; PC.UI.showVictory(); } break;
default: PC.particles.update(dt);
}
if (prevMode !== 'dead' && PC.G.mode === 'dead') PC.Audio.Music.fadeOut(C.MUSIC_FADE_OUT);
if (prevMode !== 'complete' && PC.G.mode === 'complete') PC.Audio.Music.fadeOut(C.MUSIC_WIN_FADE);
}
function resetTriggers(){
const L = PC.G.level; if (!L) return;
const clear = a => { if (a) for (const o of a) o._used = false; };
clear(L.orbs); clear(L.pads); clear(L.speeds); clear(L.gravs);
const vis = a => { if (a) for (const o of a){
o._hidden = !!o.hidden;
if (o.t === 'trigger'){ o._left = (o.uses != null ? o.uses : 1); o._inside = false; }
} };
vis(L.blocks); vis(L.spikes); vis(L.saws); vis(L.portals); vis(L.coins);
vis(L.orbs); vis(L.pads); vis(L.speeds); vis(L.gravs); vis(L.triggers);
PC.Res.bakeLevel(L);
}
function start(){
PC.Audio.unlock(); PC.G.fromEditor = false; PC.G.inlinePlay = false; PC.G.dbg = null;
PC.Audio.Music.playForLevel(PC.G.levelIndex, musicSrcFor(PC.G.level, PC.G.levelIndex), true, 0);
PC.G.prevBest = PC.G.best; PC.G.mode = 'playing'; PC.G.attempts = 1; PC.G.totalAttempts++;
resetRun(); PC.UI.hideMenu(); PC.UI.showHUD(); PC.Save.persist();
}
function startPlaytest(){
PC.Audio.unlock(); PC.G.fromEditor = true; PC.G.inlinePlay = true;
PC.G.dbg = { runs: [[]], deaths: [], enabled: true };
const em = (window.PC.Editor && PC.Editor.getPlaytestMusic) ? PC.Editor.getPlaytestMusic() : null;
let src, fb; if (em && em.url){ src = em.url; fb = false; } else { src = musicSrcFor(PC.G.level, PC.G.levelIndex); fb = true; }
PC.Audio.Music.playForLevel(PC.G.levelIndex, src, fb, playtestStartT());
PC.G.prevBest = PC.G.best; PC.G.mode = 'playing'; PC.G.attempts = 1;
resetRun(); PC.UI.hideMenu();
}
function startPlaytestNormal(){
PC.Audio.unlock(); PC.G.fromEditor = true; PC.G.inlinePlay = false; PC.G.dbg = null;
const em = (window.PC.Editor && PC.Editor.getPlaytestMusic) ? PC.Editor.getPlaytestMusic() : null;
let src, fb; if (em && em.url){ src = em.url; fb = false; } else { src = musicSrcFor(PC.G.level, PC.G.levelIndex); fb = true; }
PC.Audio.Music.playForLevel(PC.G.levelIndex, src, fb, playtestStartT());
PC.G.prevBest = PC.G.best; PC.G.mode = 'playing'; PC.G.attempts = 1;
resetRun(); if (window.PC.Editor) PC.Editor.showOverlay(false); PC.UI.hideMenu(); PC.UI.showHUD();
}
function restart(){
if (PC.G.mode === 'menu') return;
if (PC.G.mode !== 'complete'){ PC.G.attempts++; if (!PC.G.fromEditor) PC.G.totalAttempts++; }
PC.G.mode = 'playing'; victoryShown = false;
let src, fb, st;
if (PC.G.fromEditor){ const em = (window.PC.Editor && PC.Editor.getPlaytestMusic) ? PC.Editor.getPlaytestMusic() : null; if (em && em.url){ src = em.url; fb = false; } else { src = musicSrcFor(PC.G.level, PC.G.levelIndex); fb = true; } st = playtestStartT(); }
else { src = musicSrcFor(PC.G.level, PC.G.levelIndex); fb = true; st = 0; }
PC.Audio.Music.playForLevel(PC.G.levelIndex, src, fb, st);
resetRun(); PC.UI.hidePause(); PC.UI.hideVictory(); PC.UI.hideMenu();
if (!PC.G.inlinePlay) PC.UI.showHUD();
if (!PC.G.fromEditor) PC.Save.persist();
}
function resetRun(){
PC.G.coinsRun = [false, false, false]; PC.G.jumps = 0; PC.G.runTime = 0;
PC.G.slowmo = 1; PC.G.shake = 0; PC.G.flash = 0; PC.G.deathTimer = 0; PC.G.winTimer = 0;
PC.particles.clear(); resetTriggers(); PC.Player.reset();
PC.UI.refreshCoins(); PC.UI.updateAttempts(); PC.UI.setProgress(0); acc = 0;
}
function toMenu(){
const prev = PC.G.mode;
if (prev === 'editor'){ if (window.PC.Editor) PC.Editor.closeToMenu(); return; }
if (PC.G.fromEditor && (prev === 'playing' || prev === 'paused' || prev === 'complete')){ if (window.PC.Editor) PC.Editor.returnFromPlaytest(); return; }
PC.G.mode = 'menu'; PC.G.fromEditor = false; PC.G.inlinePlay = false; PC.G.dbg = null;
PC.Audio.Music.playMenu(); PC.particles.clear(); PC.Player.reset();
PC.UI.hideHUD(); PC.UI.hidePause(); PC.UI.hideVictory(); PC.UI.showMenu();
}
function pause(){ if (PC.G.mode === 'playing'){ PC.G.mode = 'paused'; PC.Audio.Music.pause(); PC.UI.showPause(); } else if (PC.G.mode === 'paused') resume(); }
function resume(){ if (PC.G.mode === 'paused'){ PC.G.mode = 'playing'; PC.Audio.Music.resume(); PC.UI.hidePause(); } }
function onAction(action){
switch (action){
case 'restart': restart(); break;
case 'pause': pause(); break;
case 'mute': PC.Audio.toggleMute(); PC.UI.refreshMute(); break;
}
}
return { boot, start, startPlaytest, startPlaytestNormal, restart, toMenu, pause, resume, selectLevel, nextLevel, prevLevel, hasNext, startNext, get booted(){ return booted; } };
})();
window.addEventListener('DOMContentLoaded', () => PC.Game.boot());