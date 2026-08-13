/* ════════════════════════════════════════════
PROYECTO CUBO · input.js  [+ tecla H = mostrar hitboxes]
· H alterna PC.G.showHit (overlay de hitboxes en partida y editor).
· Mantiene el blindaje anti-atajos mientras escribís.
════════════════════════════════════════════ */
window.PC = window.PC || {};
PC.Input = (function(){
'use strict';
const state = { held: false };
let onAction = null;
function setHeld(v){ state.held = v; }
function isJumpKey(e){ return e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW'; }
function isTyping(t){
if (!t) return false;
const tag = t.tagName;
return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!t.isContentEditable;
}
function isUI(target){
if (!target || !target.closest) return false;
return !!target.closest(
'#menu, #pause, #victory, .splash, #hud-top, ' +
'.vol-pop, .vol-fab, .acct-fab, .acct-modal, ' +
'.ed-modal, .ed-toolbar, .ed-palette, .ed-fab-wrap, .ed-coords'
);
}
function bind(canvas, actionCb){
onAction = actionCb;
window.addEventListener('keydown', (e) => {
if (isTyping(e.target)) return;
if (isJumpKey(e)){ e.preventDefault(); setHeld(true); return; }
switch (e.code){
case 'KeyR': onAction && onAction('restart'); break;
case 'KeyP': case 'Escape': onAction && onAction('pause'); break;
case 'KeyM': onAction && onAction('mute'); break;
case 'KeyH': if (window.PC && PC.G) PC.G.showHit = !PC.G.showHit; break;
}
}, { passive: false });
window.addEventListener('keyup', (e) => { if (isJumpKey(e)) setHeld(false); });
canvas.addEventListener('pointerdown', (e) => {
e.preventDefault();
try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
setHeld(true);
}, { passive: false });
canvas.addEventListener('pointerup',     () => setHeld(false));
canvas.addEventListener('pointercancel', () => setHeld(false));
window.addEventListener('pointerdown', (e) => {
if (PC.G.mode !== 'playing') return;
if (isUI(e.target)) return;
setHeld(true);
}, { passive: true });
window.addEventListener('pointerup', (e) => {
if (PC.G.mode !== 'playing') return;
setHeld(false);
}, { passive: true });
window.addEventListener('blur', () => setHeld(false));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}
return {
get held(){ return state.held; },
bind,
};
})();