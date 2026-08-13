/* ════════════════════════════════════════════
PROYECTO CUBO · state.js  [+ skinBall + PC.skinFor con bola]
════════════════════════════════════════════ */
window.PC = window.PC || {};
PC.G = {
mode: 'menu',
level: null,
camX: 0, camY: 0,
progress: 0,
attempts: 1,
totalAttempts: 0,
best: 0,
bests: {},
coinsRun: [false, false, false],
coinsBest: {},
jumps: 0,
runTime: 0,
shake: 0, flash: 0, slowmo: 1,
deathTimer: 0, winTimer: 0,
quality: { dpr: 1, tier: 2 },
skinCube: 0, skinShip: 0, skinWave: 0, skinUfo: 0, skinSpider: 0, skinBall: 0,
tab: 'cube',
musicVol: 0.9, sfxVol: 0.9,
account: null,
fromEditor: false,
inlinePlay: false,
_menuT: 0, _demo: null, _cast: null,
};
/* ✔ fuente única de skin por modo de vehículo */
PC.skinFor = function(mode){
const SK = PC.SKINS;
switch (mode){
case 'ship':   return SK.ship[PC.G.skinShip || 0]     || SK.ship[0];
case 'wave':   return SK.wave[PC.G.skinWave || 0]     || SK.wave[0];
case 'ufo':    return SK.ufo[PC.G.skinUfo || 0]       || SK.ufo[0];
case 'spider': return SK.spider[PC.G.skinSpider || 0] || SK.spider[0];
case 'ball':   return SK.ball[PC.G.skinBall || 0]     || SK.ball[0];
default:       return SK.cube[PC.G.skinCube || 0]     || SK.cube[0];
}
};
PC.Account = (function(){
'use strict';
var SESS_KEY = 'pc-cubo-session';
var LEGACY_KEY = 'pc-cubo-v1';
var USERS = {
'BrianNazziTV': { pass: 'Admin', role: 'admin', display: 'BrianNazziTV' }
};
function init(){
try {
var u = localStorage.getItem(SESS_KEY);
if (u && USERS[u]) PC.G.account = { user: u, role: USERS[u].role, display: USERS[u].display || u };
else PC.G.account = null;
} catch (e) { PC.G.account = null; }
}
function saveKey(){ return PC.G.account ? ('pc-cubo-u-' + PC.G.account.user) : 'pc-cubo-guest'; }
function login(user, pass){
var u = USERS[user];
if (!u || u.pass !== pass) return { ok:false, err:'Usuario o contraseña incorrectos.' };
PC.G.account = { user: user, role: u.role, display: u.display || user };
try { localStorage.setItem(SESS_KEY, user); } catch (e) {}
var k = saveKey();
try {
if (!localStorage.getItem(k)){
var legacy = localStorage.getItem(LEGACY_KEY);
if (legacy) localStorage.setItem(k, legacy);
}
} catch (e) {}
PC.Save.load();
return { ok:true };
}
function logout(){
PC.G.account = null;
try { localStorage.removeItem(SESS_KEY); } catch (e) {}
PC.Save.load();
}
function isAdmin(){ return !!(PC.G.account && PC.G.account.role === 'admin'); }
function current(){ return PC.G.account ? PC.G.account.user : null; }
function display(){ return PC.G.account ? PC.G.account.display : null; }
return { init:init, login:login, logout:logout, isAdmin:isAdmin, current:current, display:display, saveKey:saveKey };
})();
PC.Save = (function(){
'use strict';
function load(){
try {
var key = (window.PC.Account && PC.Account.saveKey) ? PC.Account.saveKey() : 'pc-cubo-guest';
var raw = localStorage.getItem(key);
if (!raw) return;
var d = JSON.parse(raw);
if (typeof d.best === 'number') PC.G.best = d.best;
if (d.bests && typeof d.bests === 'object') PC.G.bests = d.bests;
if (d.coinsBest && typeof d.coinsBest === 'object') PC.G.coinsBest = d.coinsBest;
if (typeof d.total === 'number') PC.G.totalAttempts = d.total;
if (typeof d.sc === 'number') PC.G.skinCube = d.sc;
if (typeof d.ss === 'number') PC.G.skinShip = d.ss;
if (typeof d.sw === 'number') PC.G.skinWave = d.sw;
if (typeof d.su === 'number') PC.G.skinUfo = d.su;
if (typeof d.sp === 'number') PC.G.skinSpider = d.sp;
if (typeof d.sb === 'number') PC.G.skinBall = d.sb;
if (typeof d.mv === 'number') PC.G.musicVol = Math.max(0, Math.min(1, d.mv));
if (typeof d.sv === 'number') PC.G.sfxVol = Math.max(0, Math.min(1, d.sv));
var idx = PC.G.levelIndex || 0;
PC.G.best = (PC.G.bests[idx] != null) ? PC.G.bests[idx] : (d.best || 0);
} catch (e) {}
}
function persist(){
try {
PC.G.bests = PC.G.bests || {};
PC.G.coinsBest = PC.G.coinsBest || {};
PC.G.bests[PC.G.levelIndex || 0] = PC.G.best;
var key = (window.PC.Account && PC.Account.saveKey) ? PC.Account.saveKey() : 'pc-cubo-guest';
localStorage.setItem(key, JSON.stringify({
best: PC.G.best,
bests: PC.G.bests,
coinsBest: PC.G.coinsBest,
total: PC.G.totalAttempts,
sc: PC.G.skinCube,
ss: PC.G.skinShip,
sw: PC.G.skinWave,
su: PC.G.skinUfo,
sp: PC.G.skinSpider,
sb: PC.G.skinBall,
mv: PC.G.musicVol,
sv: PC.G.sfxVol,
}));
} catch (e) {}
}
return { load: load, persist: persist };
})();
PC.Quality = (function(){
'use strict';
var C = PC.CONFIG;
var acc = 0, frames = 0, cooldown = 0;
function init(){
PC.G.quality.dpr = Math.min(window.devicePixelRatio || 1, C.DPR_MAX);
PC.G.quality.tier = 2;
}
function sample(dt){
acc += dt; frames++;
cooldown -= dt;
if (acc < 1.0 || cooldown > 0) return;
var fps = frames / acc;
var q = PC.G.quality;
if (fps < 48 && q.tier > 0){ q.tier--; if (q.tier < 2) q.dpr = 1; cooldown = 2.0; }
else if (fps > 110 && q.tier < 2){ q.tier++; if (q.tier === 2) q.dpr = Math.min(window.devicePixelRatio || 1, C.DPR_MAX); cooldown = 2.0; }
acc = 0; frames = 0;
}
return { init: init, sample: sample };
})();