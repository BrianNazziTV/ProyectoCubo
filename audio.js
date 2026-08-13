/* ════════════════════════════════════════════
PROYECTO CUBO · audio.js  [FIX PAUSA REAL: congela el tiempo de la música]
· Music.pause(): pausa el <audio> AL INSTANTE (volumen a 0 y elemento
  pausado) → el currentTime se congela y la sincronía nivel/música no
  se mueve ni un milisegundo.
· Music.resume(): play() retoma desde el punto exacto + fade-in.
· stepFade(): al terminar cualquier fade a 0, pausa el elemento
  (stop/fadeOut ya no dejan el audio "sonando en silencio").
Música SOLO archivos (Menu Theme.mp3 / Level N.mp3 / blob del editor).
SFX procedurales + pulse por reloj al bpm del nivel.
════════════════════════════════════════════ */
window.PC = window.PC || {};
PC.Audio = (function(){
'use strict';
let ctx = null;
let master, comp, sfxBus, sfxGain, reverb, reverbGain, delay, delayFb;
let noiseBuf = null;
let muted = false;
let masterVol = 1;
let bpm = 128;
const G = () => window.PC.G;
function ensure(){
if (ctx) return;
ctx = new (window.AudioContext || window.webkitAudioContext)();
master = ctx.createGain();
master.gain.value = 1;
comp = ctx.createDynamicsCompressor();
comp.threshold.value = -16; comp.ratio.value = 5;
comp.attack.value = 0.003; comp.release.value = 0.25;
sfxBus = ctx.createGain();
sfxGain = ctx.createGain();
reverb = ctx.createConvolver();
reverb.buffer = makeImpulse(2.2, 2.8);
reverbGain = ctx.createGain();
reverbGain.gain.value = 0.30;
delay = ctx.createDelay(1.5);
delay.delayTime.value = 0.28;
delayFb = ctx.createGain();
delayFb.gain.value = 0.32;
sfxBus.connect(sfxGain);
sfxGain.connect(comp);
comp.connect(master);
master.connect(ctx.destination);
reverb.connect(reverbGain);
reverbGain.connect(comp);
delay.connect(delayFb);
delayFb.connect(delay);
delay.connect(comp);
delay.connect(reverb);
noiseBuf = makeNoise();
masterVol = muted ? 0 : 1;
updateGains();
}
function updateGains(){
if (sfxGain) sfxGain.gain.value = masterVol * G().sfxVol;
}
function makeNoise(){
const len = ctx.sampleRate * 1.2;
const buf = ctx.createBuffer(1, len, ctx.sampleRate);
const d = buf.getChannelData(0);
for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
return buf;
}
function makeImpulse(dur, decay){
const len = ctx.sampleRate * dur;
const buf = ctx.createBuffer(2, len, ctx.sampleRate);
for (let ch = 0; ch < 2; ch++){
const d = buf.getChannelData(ch);
for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
}
return buf;
}
function env(g, t, a, peak, dec, end = 0.0001){
g.gain.setValueAtTime(end, t);
g.gain.linearRampToValueAtTime(peak, t + a);
g.gain.exponentialRampToValueAtTime(end, t + a + dec);
}
function unlock(){
ensure();
if (ctx.state === 'suspended') ctx.resume();
}
function toggleMute(){
muted = !muted;
Music.setMuted(muted);
return muted;
}
function pulse(){
const beat = 60 / (bpm || 128);
const t = (typeof performance !== 'undefined' ? performance.now() : 0) / 1000;
let ph = (t % beat) / beat;
if (ph < 0) ph += 1;
return PC.utils.clamp(1 - ph, 0, 1);
}
function setBpm(n){ bpm = n; }
const sfx = {
jump(){
ensure(); const t = ctx.currentTime;
const o = ctx.createOscillator(), g = ctx.createGain();
o.type = 'square';
o.frequency.setValueAtTime(300, t);
o.frequency.exponentialRampToValueAtTime(620, t + 0.09);
env(g, t, 0.002, 0.12, 0.1);
o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.13);
},
death(){
ensure(); const t = ctx.currentTime;
const src = ctx.createBufferSource(); src.buffer = noiseBuf;
const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
lp.frequency.setValueAtTime(4000, t);
lp.frequency.exponentialRampToValueAtTime(120, t + 0.4);
const g = ctx.createGain(); env(g, t, 0.002, 0.5, 0.45);
src.connect(lp); lp.connect(g); g.connect(sfxBus); g.connect(reverb);
src.start(t); src.stop(t + 0.5);
const o = ctx.createOscillator(), og = ctx.createGain();
o.type = 'sawtooth';
o.frequency.setValueAtTime(220, t);
o.frequency.exponentialRampToValueAtTime(40, t + 0.35);
env(og, t, 0.002, 0.3, 0.4);
o.connect(og); og.connect(sfxBus); o.start(t); o.stop(t + 0.45);
},
coin(){
ensure(); const t = ctx.currentTime;
[880, 1320].forEach((fr, i) => {
const o = ctx.createOscillator(), g = ctx.createGain();
o.type = 'sine'; o.frequency.value = fr;
env(g, t + i * 0.07, 0.002, 0.2, 0.25);
o.connect(g); g.connect(sfxBus); g.connect(reverb);
o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.3);
});
},
portal(){
ensure(); const t = ctx.currentTime;
const o = ctx.createOscillator(), g = ctx.createGain();
o.type = 'sawtooth';
o.frequency.setValueAtTime(180, t);
o.frequency.exponentialRampToValueAtTime(1400, t + 0.28);
env(g, t, 0.01, 0.18, 0.3);
o.connect(g); g.connect(sfxBus); g.connect(delay);
o.start(t); o.stop(t + 0.35);
},
win(){
ensure(); const t = ctx.currentTime;
[523, 659, 784, 1046].forEach((fr, i) => {
const o = ctx.createOscillator(), g = ctx.createGain();
o.type = 'triangle'; o.frequency.value = fr;
env(g, t + i * 0.11, 0.004, 0.22, 0.5);
o.connect(g); g.connect(sfxBus); g.connect(reverb);
o.start(t + i * 0.11); o.stop(t + i * 0.11 + 0.55);
});
},
click(){
ensure(); const t = ctx.currentTime;
const o = ctx.createOscillator(), g = ctx.createGain();
o.type = 'square'; o.frequency.value = 700;
env(g, t, 0.001, 0.08, 0.04);
o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.05);
},
orb(color){
ensure(); const t = ctx.currentTime;
const base = color === 'pink' ? 520 : color === 'red' ? 360 : 660;
const o = ctx.createOscillator(), g = ctx.createGain();
o.type = 'triangle';
o.frequency.setValueAtTime(base, t);
o.frequency.exponentialRampToValueAtTime(base * 1.8, t + 0.12);
env(g, t, 0.002, 0.18, 0.16);
o.connect(g); g.connect(sfxBus); g.connect(reverb);
o.start(t); o.stop(t + 0.2);
},
pad(color){
ensure(); const t = ctx.currentTime;
const o = ctx.createOscillator(), g = ctx.createGain();
o.type = 'square';
o.frequency.setValueAtTime(color === 'pink' ? 300 : 220, t);
o.frequency.exponentialRampToValueAtTime(color === 'pink' ? 700 : 900, t + 0.14);
env(g, t, 0.002, 0.2, 0.18);
o.connect(g); g.connect(sfxBus);
o.start(t); o.stop(t + 0.22);
},
speed(mult){
ensure(); const t = ctx.currentTime;
const o = ctx.createOscillator(), g = ctx.createGain();
o.type = 'sawtooth';
const up = mult >= 1;
o.frequency.setValueAtTime(up ? 300 : 900, t);
o.frequency.exponentialRampToValueAtTime(up ? 900 : 300, t + 0.2);
env(g, t, 0.004, 0.16, 0.24);
o.connect(g); g.connect(sfxBus); g.connect(delay);
o.start(t); o.stop(t + 0.3);
},
grav(){
ensure(); const t = ctx.currentTime;
const o = ctx.createOscillator(), g = ctx.createGain();
o.type = 'sine';
o.frequency.setValueAtTime(500, t);
o.frequency.exponentialRampToValueAtTime(150, t + 0.18);
o.frequency.exponentialRampToValueAtTime(700, t + 0.34);
env(g, t, 0.006, 0.18, 0.34);
o.connect(g); g.connect(sfxBus); g.connect(reverb);
o.start(t); o.stop(t + 0.4);
},
};
/* ══════════ REPRODUCTOR DE MUSICA (SOLO ARCHIVOS) ══════════ */
const Music = (function(){
const C = PC.CONFIG;
const U = PC.utils;
let elMenu = null, elGame = null;
let menuLoaded = false, menuMissing = false;
let currentIdx = -1;
const missing = {};
const fMenu = { fade:0, target:0, inDur:C.MUSIC_FADE_IN, outDur:C.MUSIC_FADE_OUT };
const fGame = { fade:0, target:0, inDur:C.MUSIC_FADE_IN, outDur:C.MUSIC_FADE_OUT };
let raf = 0, lastT = 0, bound = false;
function pathLevel(idx){ return encodeURI(C.MUSIC_DIR + 'Level ' + (idx + 1) + '.mp3'); }
function pathMenuFile(){ return encodeURI(C.MUSIC_DIR + 'Menu Theme.mp3'); }
function isBlob(s){ return typeof s === 'string' && s.slice(0, 5) === 'blob:'; }
function makeEl(){
const e = new Audio();
e.preload = 'auto'; e.loop = true; e.crossOrigin = null;
return e;
}
function ensureMenu(){ if (!elMenu){ elMenu = makeEl(); elMenu.addEventListener('error', onMenuError); } return elMenu; }
function ensureGame(){ if (!elGame){ elGame = makeEl(); elGame.addEventListener('error', onGameError); } return elGame; }
function onMenuError(){ menuMissing = true; fMenu.target = 0; startTick(); }
function onGameError(){ missing[currentIdx] = true; fGame.target = 0; startTick(); }
function applyVol(){
const mv = masterVol * G().musicVol;
if (elMenu) elMenu.volume = U.clamp(fMenu.fade * mv, 0, 1);
if (elGame) elGame.volume = U.clamp(fGame.fade * mv, 0, 1);
}
/* ✔ FIX: cuando el fade llega a 0, el elemento se pausa SIEMPRE */
function stepFade(f, el, dt){
if (f.fade === f.target){
if (f.target === 0 && el && !el.paused){ try { el.pause(); } catch (e) {} }
return false;
}
const speed = (f.target > f.fade) ? (1 / Math.max(0.05, f.inDur)) : (1 / Math.max(0.05, f.outDur));
f.fade = U.approach(f.fade, f.target, speed * dt);
if (f.fade === f.target && f.target === 0 && el){ try { el.pause(); } catch (e) {} }
return true;
}
function tick(now){
raf = 0;
const t = now / 1000;
const dt = Math.min(0.05, t - (lastT || t));
lastT = t;
let moving = false;
if (stepFade(fMenu, elMenu, dt)) moving = true;
if (stepFade(fGame, elGame, dt)) moving = true;
applyVol();
if (moving) raf = requestAnimationFrame(tick);
}
function startTick(){ bindOnce(); lastT = 0; if (!raf) raf = requestAnimationFrame(tick); }
function resumeIf(){
if (window.PC && PC.G && PC.G.mode === 'menu'){
if (menuMissing || !elMenu) return;
if (fMenu.target > 0 && elMenu.paused){
fMenu.fade = 0; fMenu.target = 1; applyVol();
const p = elMenu.play(); if (p && p.catch) p.catch(() => {});
startTick();
}
} else {
if (!elGame) return;
if (fGame.target > 0 && elGame.paused){
fGame.fade = 0; fGame.target = 1; applyVol();
const p = elGame.play(); if (p && p.catch) p.catch(() => {});
startTick();
}
}
}
function bindOnce(){
if (bound) return;
bound = true;
window.addEventListener('pointerdown', resumeIf, { passive:true });
window.addEventListener('keydown', resumeIf, { passive:true });
window.addEventListener('touchstart', resumeIf, { passive:true });
}
function beginPlay(el, startTime){
const go = () => {
let seek = startTime || 0;
try {
if (startTime > 0 && isFinite(el.duration) && startTime > el.duration) seek = 0;
el.currentTime = seek;
} catch (e) {}
const p = el.play(); if (p && p.catch) p.catch(() => {});
};
if (el.readyState >= 1) go();
else el.addEventListener('loadedmetadata', function once(){ el.removeEventListener('loadedmetadata', once); go(); }, { once:true });
}
function init(idx){
masterVol = muted ? 0 : 1;
if (missing[idx]) return;
ensureGame();
currentIdx = idx;
const lv = PC.LEVELS && PC.LEVELS[idx];
elGame.src = (lv && lv.music) ? encodeURI(C.MUSIC_DIR + lv.music) : pathLevel(idx);
try { elGame.load(); } catch (e) {}
}
function playMenu(){
fGame.target = 0; fGame.outDur = 0.4;
if (menuMissing){ startTick(); return Promise.resolve(); }
ensureMenu();
if (!menuLoaded){
elMenu.src = pathMenuFile();
try { elMenu.load(); } catch (e) {}
menuLoaded = true;
}
fMenu.target = 1; fMenu.inDur = C.MUSIC_FADE_IN;
applyVol();
startTick();
let pr;
try { pr = elMenu.play(); } catch (e) { pr = Promise.reject(e); }
return (pr && pr.then) ? pr : Promise.resolve();
}
function playForLevel(idx, src, allowFallback, startTime){
fMenu.target = 0; fMenu.outDur = 0.4;
const useSrc = src || pathLevel(idx);
const blob = isBlob(useSrc);
if (!blob && missing[idx]){ fGame.target = 0; startTick(); return; }
ensureGame();
currentIdx = idx;
elGame.src = useSrc;
try { elGame.load(); } catch (e) {}
elGame.loop = true;
fGame.target = 1; fGame.inDur = C.MUSIC_FADE_IN;
applyVol();
beginPlay(elGame, startTime || 0);
startTick();
}
function fadeOut(dur){
const d = dur || C.MUSIC_FADE_OUT;
fGame.target = 0; fGame.outDur = d;
fMenu.target = 0; fMenu.outDur = d;
startTick();
}
function stop(){
fMenu.target = 0; fMenu.outDur = 0.4;
fGame.target = 0; fGame.outDur = 0.4;
currentIdx = -1;
startTick();
}
/* ✔ PAUSA REAL: congela el currentTime al instante (sincronía intacta) */
function pause(){
fGame.target = 0; fGame.fade = 0; fGame.outDur = 0.25;
if (elGame){ try { elGame.pause(); } catch (e) {} }
startTick();
}
/* ✔ RESUME: retoma desde el punto exacto con fade-in */
function resume(){
if (currentIdx < 0 || missing[currentIdx]) return;
if (!elGame) return;
fGame.fade = 0; fGame.target = 1; fGame.inDur = 0.25;
applyVol();
const p = elGame.play(); if (p && p.catch) p.catch(() => {});
startTick();
}
function setMuted(m){ muted = m; masterVol = m ? 0 : 1; updateGains(); applyVol(); }
function setMusicVol(v){ G().musicVol = PC.utils.clamp(v, 0, 1); PC.Save.persist(); updateGains(); applyVol(); }
function setSfxVol(v){ G().sfxVol = PC.utils.clamp(v, 0, 1); PC.Save.persist(); updateGains(); }
function getMusicVol(){ return G().musicVol; }
function getSfxVol(){ return G().sfxVol; }
return {
init, playMenu, playForLevel, fadeOut, stop, pause, resume,
setMuted, setMusicVol, setSfxVol, getMusicVol, getSfxVol,
isMuted: () => muted,
};
})();
return {
unlock, toggleMute, isMuted: () => muted,
pulse, setBpm, sfx, Music,
};
})();