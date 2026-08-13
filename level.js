/* ════════════════════════════════════════════
PROYECTO CUBO · level.js  [+ fondo por objetos: DEC/COL/CAM]
El fondo ya no es fijo: se arma con objetos del editor.
· DEC  rect de decoracion (capa 0 detras / 1 delante).
· COL  trigger de color de fondo.
· CAM  trigger de zoom de camara.
════════════════════════════════════════════ */
window.PC = window.PC || {};
(function(){
'use strict';
const dsl = {
S:   (x, y = 0) => ({ t:'spike', x, y, dir: 1 }),
SC:  (x, y = 0) => ({ t:'spike', x, y, dir:-1 }),
D:   (x, y = 0) => [ dsl.S(x, y), dsl.S(x + 1, y) ],
T:   (x, y = 0) => [ dsl.S(x, y), dsl.S(x + 1, y), dsl.S(x + 2, y) ],
BK:  (x, y, w = 1, h = 1) => ({ t:'block', x, y, w, h }),
SAW: (x, y, r = 1) => ({ t:'saw', x, y, r }),
PT:  (x, y, mode, extra) => Object.assign({ t:'portal', x, y, mode }, extra),
CN:  (x, y, id) => ({ t:'coin', x, y, id }),
ORB: (x, y, color = 'yellow') => ({ t:'orb',   x, y, color, _used:false }),
PAD: (x, color = 'yellow')    => ({ t:'pad',   x, y:0, color, _used:false }),
SPD: (x, y = 0, mult = 1)     => ({ t:'speed', x, y, mult, _used:false }),
GRAV:(x, dir = -1)            => ({ t:'grav',  x, y:0, dir, _used:false }),
TRG: (x, y, action, target, uses = 1) => ({ t:'trigger', x, y, action, target, uses }),
DEC: (x, y, w, h, color, layer = 0, alpha = 0.3) => ({ t:'deco', x, y, w, h, color, layer, alpha }),
COL: (x, color) => ({ t:'color', x, color, _used:false }),
CAM: (x, zoom) => ({ t:'cam', x, zoom, _used:false }),
};
function parseLevel(def){
const out = {
name: def.name, bpm: def.bpm || 128,
spawn: def.spawn || { x: -4, y: 0 },
finishX: def.finishX, length: def.finishX + 12,
spikes: [], blocks: [], saws: [], portals: [], coins: [],
orbs: [], pads: [], speeds: [], gravs: [], triggers: [],
deco: [], colors: [], cams: [],
};
if (def.music) out.music = def.music;
if (def.bg) out.bg = def.bg;
const flat = [];
(function flatten(arr){ for (const it of arr){ if (Array.isArray(it)) flatten(it); else flat.push(it); } })(def.objs);
for (const o of flat){
switch (o.t){
case 'spike':  out.spikes.push(o);  break;
case 'block':  out.blocks.push(o);  break;
case 'saw':    out.saws.push(o);    break;
case 'portal': out.portals.push(o); break;
case 'coin':   out.coins.push(o);   break;
case 'orb':    out.orbs.push(o);    break;
case 'pad':    out.pads.push(o);    break;
case 'speed':  out.speeds.push(o);  break;
case 'grav':   out.gravs.push(o);   break;
case 'trigger':out.triggers.push(o);break;
case 'deco':   out.deco.push(o);    break;
case 'color':  out.colors.push(o);  break;
case 'cam':    out.cams.push(o);    break;
}
}
for (const k of ['spikes','blocks','saws','portals','coins','orbs','pads','speeds','gravs','triggers','deco','colors','cams'])
out[k].sort((a, b) => a.x - b.x);
return out;
}
function registerLevel(def){
if (!def || !def.name || !Array.isArray(def.objs)) return false;
PC.LEVELS.push(def); return true;
}
PC.LevelDSL = dsl; PC.parseLevel = parseLevel; PC.registerLevel = registerLevel;
PC.LEVELS = [];
})();