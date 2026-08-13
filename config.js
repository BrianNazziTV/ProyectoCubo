/* ════════════════════════════════════════════
PROYECTO CUBO · config.js  [SPEED_COLORS = paleta GD de flechas]
════════════════════════════════════════════ */
window.PC = window.PC || {};
PC.CONFIG = Object.freeze({
BLOCK: 48,
SIM_DT: 1 / 240,
MAX_STEPS: 10,
SPEED: 10.4,
GRAVITY: 94,
JUMP_V: 20.2,
SHIP_GRAVITY: 62,
SHIP_THRUST: 148,
SHIP_MAX_VY: 16,
SPIKE_HIT_W: 0.30,
SPIKE_HIT_H: 0.36,
SPIKE_FORGIVE: 0.14,
PLAYER_SIZE: 0.92,
OUT_BOTTOM: -200,
OUT_TOP: 200,
TARGET_FPS: 240,
DPR_MAX: 2,
TRAIL_LEN: 14,
COIN_COUNT: 3,
SLOWMO_DEATH: 0.35,
DEATH_DELAY: 0.9,
ORB_COLORS: Object.freeze({ yellow:'#ffd23f', pink:'#ff5edb', red:'#ff4d5e' }),
ORB_FACTOR: Object.freeze({ yellow:1.0,  pink:0.72, red:1.0 }),
ORB_RADIUS: 0.95,
PAD_COLORS: Object.freeze({ yellow:'#ffd23f', pink:'#ff5edb' }),
PAD_FACTOR: Object.freeze({ yellow:1.32, pink:0.92 }),
PAD_H: 0.45,
/* ✔ colores de velocidad = paleta GD de flechas */
SPEED_COLORS: Object.freeze({ '0.5':'#ff9f1c', '1':'#00e7ff', '2':'#2eff2e', '3':'#ff4df5', '4':'#ff3b3b' }),
GRAV_COLOR: '#ff5edb',
MUSIC_DIR: 'music/',
MUSIC_VOL: 0.9,
MUSIC_FADE_IN: 0.6,
MUSIC_FADE_OUT: 0.7,
MUSIC_WIN_FADE: 0.9,
EDITOR_PUBLIC: false,
ADMIN_CODE: 'BRIAN',
GAME_ZOOM: 1.6,
CAM_X_FRAC: 0.35,
GAME_GROUND_FRAC: 0.72,
SHIP_SCREEN_FRAC: 0.50,
});
PC.SKINS = Object.freeze({
cube: [
{ name:'Brian', body:'#ff5edb', accent:'#ff9ae6', outline:'#13233f', glow:'#ff5edb' },
{ name:'Frank', body:'#7a1f3d', accent:'#a83257', outline:'#13233f', glow:'#c0355f' },
{ name:'Goro',  body:'#ff7a1a', accent:'#ffb24d', outline:'#13233f', glow:'#ff7a1a' },
{ name:'Nova',  body:'#9b6bff', accent:'#c9b3ff', outline:'#13233f', glow:'#9b6bff', shape:'circle' },
],
ship: [
{ name:'Cerdo', body:'#ff5edb', accent:'#ff9ae6', outline:'#13233f', glow:'#ff5edb' },
{ name:'Vino',  body:'#7a1f3d', accent:'#a83257', outline:'#13233f', glow:'#c0355f' },
{ name:'Caida', body:'#ff7a1a', accent:'#ffb24d', outline:'#13233f', glow:'#ff7a1a' },
{ name:'Manco', body:'#9b6bff', accent:'#c9b3ff', outline:'#13233f', glow:'#9b6bff' },
],
wave: [
{ name:'Ziggy', body:'#ff5edb', accent:'#ff9ae6', outline:'#13233f', glow:'#ff5edb' },
{ name:'Vera',  body:'#7a1f3d', accent:'#a83257', outline:'#13233f', glow:'#c0355f' },
{ name:'Rocco', body:'#ff7a1a', accent:'#ffb24d', outline:'#13233f', glow:'#ff7a1a' },
{ name:'Luna',  body:'#9b6bff', accent:'#c9b3ff', outline:'#13233f', glow:'#9b6bff' },
],
ball: [
{ name:'Boli', body:'#ff5edb', accent:'#ff9ae6', outline:'#13233f', glow:'#ff5edb' },
{ name:'Tito', body:'#7a1f3d', accent:'#a83257', outline:'#13233f', glow:'#c0355f' },
{ name:'Romo', body:'#ff7a1a', accent:'#ffb24d', outline:'#13233f', glow:'#ff7a1a' },
{ name:'Lula', body:'#9b6bff', accent:'#c9b3ff', outline:'#13233f', glow:'#9b6bff' },
],
ufo: [
{ name:'Platito', body:'#ff5edb', accent:'#ff9ae6', outline:'#13233f', glow:'#ff5edb' },
{ name:'Orbit',   body:'#7a1f3d', accent:'#a83257', outline:'#13233f', glow:'#c0355f' },
{ name:'Cometa',  body:'#ff7a1a', accent:'#ffb24d', outline:'#13233f', glow:'#ff7a1a' },
{ name:'Vega',    body:'#9b6bff', accent:'#c9b3ff', outline:'#13233f', glow:'#9b6bff' },
],
spider: [
{ name:'Pupa',  body:'#ff5edb', accent:'#ff9ae6', outline:'#13233f', glow:'#ff5edb' },
{ name:'Tarzo', body:'#7a1f3d', accent:'#a83257', outline:'#13233f', glow:'#c0355f' },
{ name:'Moro',  body:'#ff7a1a', accent:'#ffb24d', outline:'#13233f', glow:'#ff7a1a' },
{ name:'Nina',  body:'#9b6bff', accent:'#c9b3ff', outline:'#13233f', glow:'#9b6bff' },
],
});
PC.utils = {
TAU: Math.PI * 2,
clamp(v, a, b){ return v < a ? a : (v > b ? b : v); },
lerp(a, b, t){ return a + (b - a) * t; },
rand(a, b){ return a + Math.random() * (b - a); },
pick(arr){ return arr[(Math.random() * arr.length) | 0]; },
approach(v, target, step){
if (v < target) return Math.min(v + step, target);
return Math.max(v - step, target);
},
snap90(a){ return Math.round(a / (Math.PI / 2)) * (Math.PI / 2); },
};