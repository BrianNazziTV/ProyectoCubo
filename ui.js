/* ════════════════════════════════════════════
PROYECTO CUBO · ui.js  [PASO 2 · tab BOLA en el taller]
· TAB_DEFS agrega BOLA: preview animado con R.drawBall y sus 4 skins
  (PC.G.skinBall, persistido).
· Mantiene: 6 tabs dinámicas, splash con cubo aleatorio en canvas,
  victoria SIN boton siguiente, monedas de menu, selector de nivel,
  cuentas y volumen.
════════════════════════════════════════════ */
window.PC = window.PC || {};
PC.UI = (function(){
'use strict';
const R = PC.Res;
const $ = id => document.getElementById(id);
let el = {};
let prevRAF = null;
let splashCb = null, splashBound = false;
let elAcctFab = null, elAcctModal = null, elToast = null;
let tabBtns = {};
const TAB_DEFS = [
{ id:'cube',   label:'CUBO'  },
{ id:'ship',   label:'NAVE'  },
{ id:'wave',   label:'FLECHA'},
{ id:'ball',   label:'BOLA'  },
{ id:'ufo',    label:'UFO'   },
{ id:'spider', label:'ARAÑA' },
];
/* ── splash: cubo jugable aleatorio ── */
let splashCv = null, splashRAF = null, splashSkin = null;
function initSplashCube(){
const old = document.querySelector('.splash-cube');
if (!old) return;
if (old.tagName === 'CANVAS'){ splashCv = old; return; }
const cv = document.createElement('canvas');
cv.className = 'splash-cube';
cv.width = 220; cv.height = 220;
cv.style.width = 'clamp(96px, 14vw, 150px)';
cv.style.height = 'auto';
old.replaceWith(cv);
splashCv = cv;
}
function startSplashCube(){
if (!splashCv) initSplashCube();
if (!splashCv) return;
const arr = PC.SKINS.cube;
splashSkin = arr[(Math.random() * arr.length) | 0];
if (splashRAF == null) splashRAF = requestAnimationFrame(splashTick);
}
function stopSplashCube(){
if (splashRAF != null){ cancelAnimationFrame(splashRAF); splashRAF = null; }
}
function splashTick(t){
splashRAF = requestAnimationFrame(splashTick);
if (!splashCv || !splashSkin) return;
const g = splashCv.getContext('2d');
const time = t / 1000;
g.clearRect(0, 0, 220, 220);
g.save();
g.translate(110, 110);
const gs = 200;
g.globalAlpha = 0.55;
g.drawImage(R.getGlow(splashSkin.glow, 256), -gs/2, -gs/2, gs, gs);
g.globalAlpha = 1;
R.drawCube(g, splashSkin, 104, Math.sin(time * 1.5) * 0.12, 1, 1);
g.restore();
}
function init(){
el = {
hud: $('hud'), fill: $('progress-fill'), ptext: $('progress-text'),
coins: $('coins-hud'), attemptsHud: $('attempts-hud'), perf: $('perf-hud'),
hudMute: $('hud-mute'),
menu: $('menu'),
badge: $('badge-level'),
lcName: $('lc-name'), lcBest: $('lc-best'), lcFill: $('lc-fill'),
lcAttempts: $('lc-attempts'),
prev: $('skin-prev'), next: $('skin-next'),
preview: $('skin-preview'), skinName: $('skin-name'),
btnPlay: $('btn-play'), btnEditor: $('btn-editor'),
volToggle: $('vol-toggle'), volPop: $('vol-pop'),
volMusic: $('vol-music'), volSfx: $('vol-sfx'),
volMusicVal: $('vol-music-val'), volSfxVal: $('vol-sfx-val'),
volMute: $('vol-mute'),
pause: $('pause'), btnResume: $('btn-resume'), btnRestart: $('btn-restart'), btnMenu: $('btn-menu'),
pvolMusic: $('pvol-music'), pvolSfx: $('pvol-sfx'),
pvolMusicVal: $('pvol-music-val'), pvolSfxVal: $('pvol-sfx-val'),
pvolMute: $('pvol-mute'),
victory: $('victory'), newRecord: $('new-record'),
stAttempts: $('st-attempts'), stCoins: $('st-coins'), stJumps: $('st-jumps'), stTime: $('st-time'),
btnAgain: $('btn-again'), btnMenu2: $('btn-menu2'),
splash: $('splash'),
};
el.btnPlay.addEventListener('click', e => { e.currentTarget.blur(); PC.Audio.unlock(); PC.Game.start(); });
el.btnResume.addEventListener('click', e => { e.currentTarget.blur(); PC.Game.resume(); });
el.btnRestart.addEventListener('click', e => { e.currentTarget.blur(); PC.Game.restart(); });
el.btnMenu.addEventListener('click', e => { e.currentTarget.blur(); PC.Game.toMenu(); });
el.btnAgain.addEventListener('click', e => { e.currentTarget.blur(); PC.Game.restart(); });
el.btnMenu2.addEventListener('click', e => { e.currentTarget.blur(); PC.Game.toMenu(); });
el.prev.addEventListener('click', () => cycle(-1));
el.next.addEventListener('click', () => cycle(1));
if (el.volToggle) el.volToggle.addEventListener('click', e => { e.stopPropagation(); el.volPop.classList.toggle('hidden'); syncVolUI(); });
document.addEventListener('pointerdown', e => {
if (el.volPop && !el.volPop.classList.contains('hidden') &&
!el.volPop.contains(e.target) && e.target !== el.volToggle){
el.volPop.classList.add('hidden');
}
});
wireSlider(el.volMusic, el.volMusicVal, 'music', false);
wireSlider(el.volSfx, el.volSfxVal, 'sfx', true);
if (el.volMute) el.volMute.addEventListener('click', () => { PC.Audio.toggleMute(); refreshMute(); });
wireSlider(el.pvolMusic, el.pvolMusicVal, 'music', false);
wireSlider(el.pvolSfx, el.pvolSfxVal, 'sfx', true);
if (el.pvolMute) el.pvolMute.addEventListener('click', () => { PC.Audio.toggleMute(); refreshMute(); });
if (el.hudMute) el.hudMute.addEventListener('click', () => { PC.Audio.toggleMute(); refreshMute(); });
buildAccountUI();
buildLevelNav();
buildTabs();
setTab(PC.G.tab, true);
syncVolUI();
refreshMute();
syncMenu();
applyAdminVisibility();
startSplashCube();
}
/* ── tabs del taller (6 vehículos) ── */
function buildTabs(){
const old = document.getElementById('tab-cube');
const wrap = old ? old.parentNode : document.querySelector('.tabs');
if (!wrap) return;
wrap.innerHTML = '';
wrap.style.flexWrap = 'wrap';
wrap.style.gap = '6px';
tabBtns = {};
for (const t of TAB_DEFS){
const b = document.createElement('button');
b.className = 'tab'; b.type = 'button'; b.textContent = t.label;
b.addEventListener('click', () => setTab(t.id));
wrap.appendChild(b);
tabBtns[t.id] = b;
}
}
function skinIdx(){
switch (PC.G.tab){
case 'ship':   return PC.G.skinShip || 0;
case 'wave':   return PC.G.skinWave || 0;
case 'ball':   return PC.G.skinBall || 0;
case 'ufo':    return PC.G.skinUfo || 0;
case 'spider': return PC.G.skinSpider || 0;
default:       return PC.G.skinCube || 0;
}
}
function setSkinIdx(v){
switch (PC.G.tab){
case 'ship':   PC.G.skinShip = v; break;
case 'wave':   PC.G.skinWave = v; break;
case 'ball':   PC.G.skinBall = v; break;
case 'ufo':    PC.G.skinUfo = v; break;
case 'spider': PC.G.skinSpider = v; break;
default:       PC.G.skinCube = v; break;
}
}
function skinOf(mode){
const SK = PC.SKINS;
if (mode === 'ship')   return SK.ship[PC.G.skinShip || 0] || SK.ship[0];
if (mode === 'wave' && SK.wave)     return SK.wave[PC.G.skinWave || 0] || SK.wave[0];
if (mode === 'ball' && SK.ball)     return SK.ball[PC.G.skinBall || 0] || SK.ball[0];
if (mode === 'ufo' && SK.ufo)       return SK.ufo[PC.G.skinUfo || 0] || SK.ufo[0];
if (mode === 'spider' && SK.spider) return SK.spider[PC.G.skinSpider || 0] || SK.spider[0];
return SK.cube[PC.G.skinCube || 0] || SK.cube[0];
}
/* ── selector de nivel ── */
function buildLevelNav(){
const head = document.querySelector('.lc-head');
if (!head || head.querySelector('.lc-nav')) return;
const wrap = document.createElement('div');
wrap.className = 'lc-nav';
wrap.style.display = 'flex'; wrap.style.gap = '6px'; wrap.style.alignItems = 'center';
const prev = document.createElement('button'); prev.className = 'skin-arrow'; prev.type = 'button'; prev.textContent = '◀';
const next = document.createElement('button'); next.className = 'skin-arrow'; next.type = 'button'; next.textContent = '▶';
prev.addEventListener('click', () => { if (PC.Game.prevLevel) PC.Game.prevLevel(); });
next.addEventListener('click', () => { if (PC.Game.nextLevel) PC.Game.nextLevel(); });
wrap.appendChild(prev); wrap.appendChild(next);
head.appendChild(wrap);
}
/* ── volumen ── */
function paintFill(input){ if (input) input.style.setProperty('--fill', input.value + '%'); }
function wireSlider(input, valEl, kind, sfxFeedback){
if (!input) return;
paintFill(input);
input.addEventListener('input', () => {
const v = (+input.value) / 100;
if (valEl) valEl.textContent = input.value;
paintFill(input);
if (kind === 'music') PC.Audio.Music.setMusicVol(v);
else { PC.Audio.Music.setSfxVol(v); if (sfxFeedback) PC.Audio.sfx.click(); }
syncVolUI(input);
});
}
function syncVolUI(except){
const m = Math.round(PC.Audio.Music.getMusicVol() * 100);
const s = Math.round(PC.Audio.Music.getSfxVol() * 100);
if (el.volMusic && except !== el.volMusic){ el.volMusic.value = m; if (el.volMusicVal) el.volMusicVal.textContent = m; paintFill(el.volMusic); }
if (el.volSfx && except !== el.volSfx){ el.volSfx.value = s; if (el.volSfxVal) el.volSfxVal.textContent = s; paintFill(el.volSfx); }
if (el.pvolMusic && except !== el.pvolMusic){ el.pvolMusic.value = m; if (el.pvolMusicVal) el.pvolMusicVal.textContent = m; paintFill(el.pvolMusic); }
if (el.pvolSfx && except !== el.pvolSfx){ el.pvolSfx.value = s; if (el.pvolSfxVal) el.pvolSfxVal.textContent = s; paintFill(el.pvolSfx); }
}
function refreshMute(){
const muted = PC.Audio.isMuted();
const set = (b, on) => { if (!b) return; b.classList.toggle('on', on); b.classList.toggle('muted', on); };
set(el.volMute, muted); set(el.pvolMute, muted);
if (el.hudMute){ el.hudMute.classList.toggle('muted', muted); el.hudMute.textContent = muted ? '🔇' : '🔊'; }
if (el.volToggle) el.volToggle.classList.toggle('muted', muted);
}
/* ── taller ── */
function setTab(tab, silent){
PC.G.tab = tab;
for (const id in tabBtns) tabBtns[id].classList.toggle('active', id === tab);
updateSkinName();
if (!silent) PC.Audio.sfx.click();
}
function cycle(d){
const arr = PC.SKINS[PC.G.tab] || PC.SKINS.cube;
setSkinIdx((skinIdx() + d + arr.length) % arr.length);
updateSkinName();
PC.Audio.sfx.click();
PC.Save.persist();
}
function updateSkinName(){
const arr = PC.SKINS[PC.G.tab] || PC.SKINS.cube;
if (el.skinName) el.skinName.textContent = arr[skinIdx()].name;
}
function startPreview(){
if (prevRAF) return;
const g = el.preview.getContext('2d');
const tick = t => { prevRAF = requestAnimationFrame(tick); drawPreview(g, t / 1000); };
prevRAF = requestAnimationFrame(tick);
}
function stopPreview(){ if (prevRAF){ cancelAnimationFrame(prevRAF); prevRAF = null; } }
function drawSkin(g, mode, skin, s, wob){
if (mode === 'cube')         R.drawCube(g, skin, s, wob, 1, 1);
else if (mode === 'ship')    R.drawShip(g, skin, s, wob);
else if (mode === 'wave')    R.drawWave(g, skin, s, wob);
else if (mode === 'ball')    R.drawBall(g, skin, s, wob);
else if (mode === 'ufo')     R.drawUfo(g, skin, s, wob);
else if (mode === 'spider')  R.drawSpider(g, skin, s, 0);
else                         R.drawCube(g, skin, s, wob, 1, 1);
}
function drawPreview(g, time){
const cv = el.preview;
g.clearRect(0, 0, cv.width, cv.height);
const mode = PC.G.tab;
const skin = skinOf(mode);
g.save();
g.translate(cv.width/2, cv.height/2 + Math.sin(time * 2.5) * 5);
const gs = 110;
g.globalAlpha = 0.6;
g.drawImage(R.getGlow(skin.glow, 256), -gs/2, -gs/2, gs, gs);
g.globalAlpha = 1;
drawSkin(g, mode, skin, 62, Math.sin(time * 1.5) * 0.15);
g.restore();
}
/* ── HUD / pantallas ── */
function setProgress(p){
el.fill.style.width = (p * 100).toFixed(1) + '%';
el.ptext.textContent = Math.floor(p * 100) + '%';
}
function updateAttempts(){ el.attemptsHud.textContent = 'Intento ' + PC.G.attempts; }
function refreshCoins(){
if (el.coins){
const dots = el.coins.querySelectorAll('i');
for (let i = 0; i < dots.length; i++) dots[i].classList.toggle('got', !!PC.G.coinsRun[i]);
}
refreshMenuCoins();
}
function refreshMenuCoins(){
const box = document.getElementById('lc-coins');
if (!box) return;
const idx = PC.G.levelIndex || 0;
const best = (PC.G.coinsBest && PC.G.coinsBest[idx]) || PC.G.coinsRun;
const dots = box.querySelectorAll('i');
let n = 0;
for (let i = 0; i < dots.length; i++){ const got = !!best[i]; dots[i].classList.toggle('got', got); if (got) n++; }
const b = box.querySelector('b');
if (b) b.textContent = n + '/3 monedas';
}
function setPerf(fps, hz){ el.perf.textContent = fps + 'FPS · ' + hz + ' Hz'; }
function syncMenu(){
const idx = PC.G.levelIndex || 0;
const best = (PC.G.bests && PC.G.bests[idx] != null) ? PC.G.bests[idx] : PC.G.best;
if (el.badge) el.badge.textContent = 'NIVEL ' + (idx + 1) + ' · ' + ((PC.G.level && PC.G.level.name) || 'VOLTAJE') + ' · NORMAL';
if (el.lcBest) el.lcBest.textContent = '🏆 ' + best + '%';
if (el.lcFill) el.lcFill.style.width = best + '%';
if (el.lcAttempts) el.lcAttempts.textContent = '🔁 ' + PC.G.totalAttempts + ' intentos';
if (el.lcName && PC.G.level) el.lcName.textContent = PC.G.level.name || 'VOLTAJE';
refreshMenuCoins();
updateSkinName();
refreshAcctFab();
}
function onLevelChanged(){ syncMenu(); }
function showMenu(){
el.menu.classList.remove('hidden');
syncMenu(); startPreview(); applyAdminVisibility();
if (elAcctModal) elAcctModal.classList.add('hidden');
}
function hideMenu(){ el.menu.classList.add('hidden'); stopPreview(); if (el.volPop) el.volPop.classList.add('hidden'); }
function showHUD(){ el.hud.classList.remove('hidden'); }
function hideHUD(){ el.hud.classList.add('hidden'); }
function showPause(){ el.pause.classList.remove('hidden'); syncVolUI(); refreshMute(); }
function hidePause(){ el.pause.classList.add('hidden'); }
function showVictory(){
const idx = PC.G.levelIndex || 0;
PC.G.bests = PC.G.bests || {}; PC.G.coinsBest = PC.G.coinsBest || {};
PC.G.bests[idx] = 100;
const prev = PC.G.coinsBest[idx] || [false,false,false];
PC.G.coinsBest[idx] = [prev[0]||PC.G.coinsRun[0], prev[1]||PC.G.coinsRun[1], prev[2]||PC.G.coinsRun[2]];
PC.Save.persist();
el.stAttempts.textContent = PC.G.attempts;
el.stCoins.textContent = PC.G.coinsRun.filter(Boolean).length + '/3';
el.stJumps.textContent = PC.G.jumps;
el.stTime.textContent = PC.G.runTime.toFixed(1) + 's';
el.newRecord.classList.toggle('hidden', !(PC.G.best > (PC.G.prevBest || 0)));
el.victory.classList.remove('hidden');
}
function hideVictory(){ el.victory.classList.add('hidden'); }
/* ── splash ── */
function bindSplash(cb){
splashCb = cb;
if (splashBound || !el.splash) return;
splashBound = true;
const fire = (e) => {
if (el.splash.classList.contains('hidden')) return;
if (e && e.type === 'keydown' && e.code !== 'Space' && e.code !== 'Enter') return;
if (e) e.preventDefault();
hideSplash();
if (splashCb) splashCb();
};
el.splash.addEventListener('pointerdown', fire);
el.splash.addEventListener('touchstart', fire, { passive:false });
window.addEventListener('keydown', fire);
}
function showSplash(){ if (el.splash) el.splash.classList.remove('hidden'); startSplashCube(); }
function hideSplash(){ if (el.splash) el.splash.classList.add('hidden'); stopSplashCube(); }
/* ── cuentas ── */
function buildAccountUI(){
elAcctFab = document.createElement('button');
elAcctFab.type = 'button';
elAcctFab.className = 'acct-fab';
elAcctFab.title = 'Cuenta';
elAcctFab.innerHTML = '<span class="af-ico">👤</span><span class="af-name">INVITADO</span><span class="af-dot"></span>';
elAcctFab.addEventListener('click', e => { e.stopPropagation(); openAcctModal(); });
if (el.menu) el.menu.appendChild(elAcctFab);
elAcctModal = document.createElement('div');
elAcctModal.className = 'acct-modal hidden';
elAcctModal.innerHTML =
'<div class="acct-back"></div>' +
'<div class="acct-panel">' +
'<button class="acct-x" type="button">✕</button>' +
'<div class="acct-body"></div>' +
'</div>';
document.body.appendChild(elAcctModal);
elAcctModal.querySelector('.acct-back').addEventListener('click', closeAcctModal);
elAcctModal.querySelector('.acct-x').addEventListener('click', closeAcctModal);
elToast = document.createElement('div');
elToast.className = 'pc-toast';
document.body.appendChild(elToast);
refreshAcctFab();
}
function refreshAcctFab(){
if (!elAcctFab) return;
const user = PC.Account.current();
const admin = PC.Account.isAdmin();
const nameEl = elAcctFab.querySelector('.af-name');
if (user){
nameEl.textContent = PC.Account.display();
elAcctFab.classList.add('on');
elAcctFab.classList.toggle('admin', admin);
elAcctFab.title = 'Sesion: ' + user + (admin ? ' (admin)' : '');
} else {
nameEl.textContent = 'INVITADO';
elAcctFab.classList.remove('on', 'admin');
elAcctFab.title = 'Iniciar sesion';
}
}
function openAcctModal(){ if (!elAcctModal) return; renderAcctBody(); elAcctModal.classList.remove('hidden'); }
function closeAcctModal(){ if (elAcctModal) elAcctModal.classList.add('hidden'); }
function renderAcctBody(){
const body = elAcctModal.querySelector('.acct-body');
const user = PC.Account.current();
if (!user){
body.innerHTML =
'<h3 class="acct-h">INICIAR SESIÓN</h3>' +
'<p class="acct-sub">Entrá con tu cuenta para guardar tu configuración y progreso. Sin cuenta jugás como invitado.</p>' +
'<div class="acct-field"><label>USUARIO</label><input id="acct-user" type="text" autocomplete="username" spellcheck="false"></div>' +
'<div class="acct-field"><label>CONTRASEÑA</label><input id="acct-pass" type="password" autocomplete="current-password"></div>' +
'<div class="acct-err" id="acct-err"></div>' +
'<button class="btn acct-go" id="acct-login" type="button">ENTRAR</button>' +
'<p class="acct-note">Tus datos quedan guardados solo en este dispositivo.</p>';
const u = body.querySelector('#acct-user');
const p = body.querySelector('#acct-pass');
const go = () => {
const res = PC.Account.login(u.value.trim(), p.value);
if (!res.ok){ body.querySelector('#acct-err').textContent = res.err; return; }
PC.Audio.sfx.portal();
refreshAcctFab(); syncMenu(); applyAdminVisibility();
closeAcctModal(); pulseFab();
toast('Bienvenido, ' + PC.Account.display(), PC.Account.isAdmin() ? 'gold' : '');
if (PC.Account.isAdmin()) setTimeout(() => toast('🛠 Editor habilitado', 'gold'), 650);
};
body.querySelector('#acct-login').addEventListener('click', go);
p.addEventListener('keydown', e => { if (e.code === 'Enter'){ e.preventDefault(); go(); } });
u.addEventListener('keydown', e => { if (e.code === 'Enter'){ e.preventDefault(); p.focus(); } });
setTimeout(() => u.focus(), 30);
} else {
const admin = PC.Account.isAdmin();
const initial = (PC.Account.display() || '?').charAt(0).toUpperCase();
body.innerHTML =
'<h3 class="acct-h">MI CUENTA</h3>' +
'<div class="acct-me">' +
'<div class="acct-ava' + (admin ? ' admin' : '') + '">' + initial + '</div>' +
'<div><div class="am-name">' + esc(PC.Account.display()) + '</div>' +
'<div class="am-role ' + (admin ? 'admin' : 'user') + '">' + (admin ? '★ ADMINISTRADOR' : 'JUGADOR') + '</div></div>' +
'</div>' +
'<p class="acct-sub">' + (admin
? 'Tenés acceso al editor de niveles. Tu configuración y progreso se guardan en esta cuenta.'
: 'Tu configuración y progreso se guardan en esta cuenta.') + '</p>' +
'<button class="btn acct-go" id="acct-logout" type="button" style="background:linear-gradient(180deg,#2c5aa0,#1a3a6b);color:var(--ink);border-color:#0e2240;box-shadow:0 5px 0 #0e2240">CERRAR SESIÓN</button>' +
'<p class="acct-note">Al cerrar sesión volvés a jugar como invitado.</p>';
body.querySelector('#acct-logout').addEventListener('click', () => {
PC.Account.logout();
PC.Audio.sfx.click();
refreshAcctFab(); syncMenu(); syncVolUI(); applyAdminVisibility();
closeAcctModal();
toast('Sesión cerrada', '');
});
}
}
function pulseFab(){
if (!elAcctFab) return;
elAcctFab.classList.remove('pulse');
void elAcctFab.offsetWidth;
elAcctFab.classList.add('pulse');
}
function toast(msg, kind){
if (!elToast) return;
elToast.textContent = msg;
elToast.className = 'pc-toast' + (kind ? ' ' + kind : '');
void elToast.offsetWidth;
elToast.classList.add('show');
clearTimeout(elToast._hid);
elToast._hid = setTimeout(() => { elToast.classList.remove('show'); }, 2000);
}
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function applyAdminVisibility(){
let b = el.btnEditor || document.getElementById('btn-editor');
if (!b){
b = document.createElement('button');
b.id = 'btn-editor'; b.className = 'btn btn-editor'; b.type = 'button';
b.textContent = '🛠 EDITOR';
const mp = document.querySelector('.menu-play');
const play = document.getElementById('btn-play');
if (mp) mp.appendChild(b);
else if (play && play.parentNode) play.parentNode.insertBefore(b, play.nextSibling);
if (!b.dataset.bound){
b.dataset.bound = '1';
b.addEventListener('click', () => { if (window.PC.Editor && PC.Editor.openFromMenu) PC.Editor.openFromMenu(); });
}
} else if (!b.dataset.bound){
b.dataset.bound = '1';
b.addEventListener('click', () => { if (window.PC.Editor && PC.Editor.openFromMenu) PC.Editor.openFromMenu(); });
}
el.btnEditor = b;
const on = !!(PC.CONFIG && PC.CONFIG.EDITOR_PUBLIC) || (window.PC.Account && PC.Account.isAdmin());
b.style.display = on ? '' : 'none';
}
return {
init, setProgress, updateAttempts, refreshCoins, setPerf, refreshMute,
showMenu, hideMenu, showHUD, hideHUD, showPause, hidePause,
showVictory, hideVictory,
bindSplash, showSplash, hideSplash,
applyAdminVisibility, onLevelChanged,
};
})();