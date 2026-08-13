/* ════════════════════════════════════════════
PROYECTO CUBO · editor.js  [PANEL ⚙ POR OBJETO + ORBES/PADS DE GRAVEDAD]
· NUEVO: con MOVER, clic al objeto = seleccionar; clic al ⚙ = ventanita
  de ajustes (ROTACIÓN 0-360 con botones, OPACIDAD %, FAKE en bloques,
  dirección de GRAVEDAD en orbes/pads G). Cambios al instante.
· NUEVO: herramientas ORBE G↑/G↓ y PAD G↑/G↓ (azul = normal, fucsia = invertida).
· drawObj respeta rot (gira sobre su centro) y op (alpha por objeto).
· Mantiene: categorías con teclas 1-5, FAKE, bloque 1x1 al clic, rastro
  visible en play + guardado al STOP, cámara GD en PROBAR, FAB toggle,
  opacidad global, MOVER con handles, spawn PELIGRO, modales, waveform.
════════════════════════════════════════════ */
window.PC = window.PC || {};
PC.Editor = (function(){
'use strict';
const C = PC.CONFIG;
const TAU = Math.PI * 2;
const CKEY = 'proyecto-cubo-custom-v1';
const OPKEY = 'pc-cubo-ed-opac';
const S = C.PLAYER_SIZE;
const clamp = (v,a,b)=> v<a?a:(v>b?b:v);
let canvas, ctx;
let W = 800, H = 600;
let originX = 80, originY = 400, ppb = C.BLOCK, zoom = 1;
let selected = 'spike';
let lastNonErase = 'spike';
let edObjs = [];
let selObj = null;
let edOpacity = 1;
let curOp = 1;
const cursor = { gx: 0, gy: 0, px: 0, py: 0, inside: false, waveT: null };
const drag = { active:false, button:0, mode:null, handle:null, lastX:0, lastY:0,
  start:null, cur:null, moving:null, offGX:0, offGY:0,
  origX:0, origY:0, origW:0, origH:0, origR:0, startGX:0, startGY:0, fakeVal:null };
let msg = '', msgT = 0;
let elEditor, elTools, elCats, elTool, elCoords, btnEditor;
let elEraseBtn = null, elToolbar = null;
let elOpacRange = null, elOpacNum = null;
let elChipTrail = null, elChipClear = null;
let modalEl = null, modalOpen = false;
const edMeta = { mode:'auto', duration:0 };
let edBpm = 128;
let edMusicName = '';
let edAudio = null, edAudioUrl = null, edAudioFile = '';
let edDuration = 0, edPeaks = null, edDecodeCtx = null, edAnalyzing = false, edPrevRAF = 0;
let edTrail = null;
let edTrailVisible = true;
let openCat = null;
let fab = null, fabSvgPath = null, fabLabel = null;
const COL = {
  spike:'#e6f7ff', block:'#274b85', blockEdge:'#7af5ff',
  saw:'#c9d6e8', coin:'#ffd23f', ship:'#ff9f1c', cube:'#35e0ff',
  grav: C.GRAV_COLOR, erase:'#ff4d5e', start:'#b6ff3f', move:'#ffd23f',
};
const TOOLS = [
  { id:'block',     label:'BLOQUE',   cat:'TERRENO', palette:true },
  { id:'spike',     label:'PINCHO',   cat:'TERRENO', palette:true },
  { id:'spikeDown', label:'PINCHO V', cat:'TERRENO', palette:true },
  { id:'saw',       label:'SIERRA',   cat:'TERRENO', palette:true },
  { id:'orbY',      label:'ORBE AM',  cat:'SALTO',   palette:true },
  { id:'orbP',      label:'ORBE RO',  cat:'SALTO',   palette:true },
  { id:'orbR',      label:'ORBE RJ',  cat:'SALTO',   palette:true },
  { id:'orbGU',     label:'ORBE G↑',  cat:'SALTO',   palette:true },
  { id:'orbGD',     label:'ORBE G↓',  cat:'SALTO',   palette:true },
  { id:'padY',      label:'PAD AM',   cat:'SALTO',   palette:true },
  { id:'padP',      label:'PAD RO',   cat:'SALTO',   palette:true },
  { id:'padGU',     label:'PAD G↑',   cat:'SALTO',   palette:true },
  { id:'padGD',     label:'PAD G↓',   cat:'SALTO',   palette:true },
  { id:'coin',      label:'MONEDA',   cat:'SALTO',   palette:true },
  { id:'pShip',     label:'P.NAVE',   cat:'PORTAL',  palette:true },
  { id:'pCube',     label:'P.CUBO',   cat:'PORTAL',  palette:true },
  { id:'pWave',     label:'P.FLECHA', cat:'PORTAL',  palette:true },
  { id:'pUfo',      label:'P.UFO',    cat:'PORTAL',  palette:true },
  { id:'pSpider',   label:'P.ARAÑA',  cat:'PORTAL',  palette:true },
  { id:'pRev',      label:'REVERSA',  cat:'PORTAL',  palette:true },
  { id:'pFwd',      label:'AVANCE',   cat:'PORTAL',  palette:true },
  { id:'gravDown',  label:'GRAV -',   cat:'PORTAL',  palette:true },
  { id:'gravUp',    label:'GRAV +',   cat:'PORTAL',  palette:true },
  { id:'spd05',     label:'VEL .5',   cat:'PORTAL',  palette:true },
  { id:'spd1',      label:'VEL 1',    cat:'PORTAL',  palette:true },
  { id:'spd2',      label:'VEL 2',    cat:'PORTAL',  palette:true },
  { id:'spd3',      label:'VEL 3',    cat:'PORTAL',  palette:true },
  { id:'startpos',  label:'INICIO',   cat:'NAVEG',   palette:true },
  { id:'move',      label:'MOVER',    cat:'HERRAM',  palette:true },
  { id:'fake',      label:'FAKE',     cat:'HERRAM',  palette:true },
  { id:'erase',     label:'BORRAR',   cat:'HERRAM',  palette:false },
];
const CATS = ['TERRENO','SALTO','PORTAL','NAVEG','HERRAM'];
const PORTAL_TOOL_MODE = { pShip:'ship', pCube:'cube', pWave:'wave', pUfo:'ufo', pSpider:'spider', pRev:'reverse', pFwd:'forward' };
function toolById(id){ return TOOLS.find(t => t.id === id); }
function curTool(){ return toolById(selected) || toolById('spike'); }
const curSize = { saw:1, portal:3, speed:3 };
function objColor(o){
  if (o.col) return o.col;
  if (o.color === 'gUp') return '#5e9dff';
  if (o.color === 'gDown') return '#ff5edb';
  const base = (o.t === 'orb') ? (C.ORB_COLORS && C.ORB_COLORS[o.color]) : (C.PAD_COLORS && C.PAD_COLORS[o.color]);
  return base || '#ffd23f';
}
function makeObj(id, gx, gy){
  const y = Math.max(0, gy);
  if (PORTAL_TOOL_MODE[id]) return { t:'portal', x:gx, y:y, mode:PORTAL_TOOL_MODE[id], h: curSize.portal };
  switch (id){
    case 'block':     return { t:'block', x:gx, y:y, w:1, h:1 };
    case 'spike':     return { t:'spike', x:gx, y:y, dir:1 };
    case 'spikeDown': return { t:'spike', x:gx, y:y, dir:-1 };
    case 'saw':       return { t:'saw',   x:gx, y:y, r: curSize.saw };
    case 'orbY':      return { t:'orb',   x:gx, y:y, color:'yellow' };
    case 'orbP':      return { t:'orb',   x:gx, y:y, color:'pink' };
    case 'orbR':      return { t:'orb',   x:gx, y:y, color:'red' };
    case 'orbGU':     return { t:'orb',   x:gx, y:y, color:'gUp',   gdir:1 };
    case 'orbGD':     return { t:'orb',   x:gx, y:y, color:'gDown', gdir:-1 };
    case 'padY':      return { t:'pad',   x:gx, y:y, color:'yellow' };
    case 'padP':      return { t:'pad',   x:gx, y:y, color:'pink' };
    case 'padGU':     return { t:'pad',   x:gx, y:y, color:'gUp',   gdir:1 };
    case 'padGD':     return { t:'pad',   x:gx, y:y, color:'gDown', gdir:-1 };
    case 'coin':      return coinCount() < 3 ? { t:'coin', x:gx, y:y, id: nextCoinId() } : null;
    case 'gravDown':  return { t:'grav',  x:gx, y:y, dir:-1, h:5 };
    case 'gravUp':    return { t:'grav',  x:gx, y:y, dir:1,  h:5 };
    case 'spd05':     return { t:'speed', x:gx, y:y, mult:0.5, h: curSize.speed };
    case 'spd1':      return { t:'speed', x:gx, y:y, mult:1,   h: curSize.speed };
    case 'spd2':      return { t:'speed', x:gx, y:y, mult:2,   h: curSize.speed };
    case 'spd3':      return { t:'speed', x:gx, y:y, mult:3,   h: curSize.speed };
    case 'startpos':  return { t:'startpos', x:gx, y:y };
    default:          return null;
  }
}
function variantKey(o){
  switch (o.t){
    case 'spike':  return 'd' + o.dir;
    case 'orb':    return 'c' + o.color;
    case 'pad':    return 'c' + o.color;
    case 'portal': return 'm' + o.mode;
    case 'speed':  return 's' + o.mult;
    case 'grav':   return 'd' + o.dir;
    default:       return '';
  }
}
function sizeOf(o){
  switch (o.t){
    case 'block':  return [o.w || 1, o.h || 1];
    case 'portal': return [1, o.h || 3];
    case 'speed':  return [1, o.h || 3];
    case 'grav':   return [1, o.h || 5];
    case 'startpos': return [1, 3];
    default:       return [1, 1];
  }
}
function contains(o, gx, gy){
  const s = sizeOf(o);
  return gx >= o.x && gx < o.x + s[0] && gy >= o.y && gy < o.y + s[1];
}
function objAt(gx, gy){
  for (let i = edObjs.length - 1; i >= 0; i--) if (contains(edObjs[i], gx, gy)) return edObjs[i];
  return null;
}
function isBlockCellExcluding(gx, gy, ex){
  for (const o of edObjs){
    if (o === ex) continue;
    if (o.t === 'block'){
      const w = o.w || 1, h = o.h || 1;
      if (gx >= o.x && gx < o.x + w && gy >= o.y && gy < o.y + h) return true;
    }
  }
  return false;
}
function spawnDanger(o){
  const x0 = o.x, x1 = o.x + S, y0 = o.y, y1 = o.y + S;
  for (const e of edObjs){
    if (e === o) continue;
    if (e.t === 'block' && !e.fake){
      if (x1 > e.x && x0 < e.x + (e.w||1) && y1 > e.y && y0 < e.y + (e.h||1)) return true;
    } else if (e.t === 'spike'){
      if (x1 > e.x && x0 < e.x + 1 && y1 > e.y && y0 < e.y + 1) return true;
    } else if (e.t === 'saw'){
      const cx = e.x + 0.5, cy = e.y + (e.r||0.5), r = (e.r||0.5);
      const nx = clamp(cx, x0, x1), ny = clamp(cy, y0, y1);
      const dx = cx - nx, dy = cy - ny;
      if (dx*dx + dy*dy < r*r) return true;
    }
  }
  return false;
}
function coinCount(){ let n = 0; for (const o of edObjs) if (o.t === 'coin') n++; return n; }
function nextCoinId(){
  for (let id = 0; id < 3; id++){
    let used = false;
    for (const o of edObjs) if (o.t === 'coin' && o.id === id) used = true;
    if (!used) return id;
  }
  return 0;
}
function placeAt(gx, gy){
  const t = curTool();
  if (t.id === 'erase'){ eraseAt(gx, gy); return; }
  if (t.id === 'block' || t.id === 'move') return;
  if (t.id === 'fake'){
    const o = objAt(gx, gy);
    if (o && o.t === 'block'){
      if (drag.fakeVal == null) drag.fakeVal = !o.fake;
      o.fake = drag.fakeVal;
    }
    return;
  }
  if (t.id === 'startpos'){
    edObjs = edObjs.filter(o => o.t !== 'startpos');
    edObjs.push({ t:'startpos', x:gx, y:Math.max(0, gy) });
    return;
  }
  const o = makeObj(t.id, gx, gy);
  if (!o){ flash('Limite de monedas (3)'); return; }
  const k = variantKey(o);
  for (const e of edObjs){
    if (e.t === o.t && e.x === o.x && e.y === o.y && variantKey(e) === k) return;
  }
  edObjs.push(o);
}
function eraseAt(gx, gy){
  for (let i = edObjs.length - 1; i >= 0; i--){
    if (contains(edObjs[i], gx, gy)){
      if (edObjs[i] === selObj) selObj = null;
      edObjs.splice(i, 1); return;
    }
  }
}
function placeBlockRect(x0, y0, x1, y1){
  for (let gx = x0; gx <= x1; gx++)
    for (let gy = y0; gy <= y1; gy++)
      if (isBlockCellExcluding(gx, gy, null)){ flash('Solapado con otro bloque'); return; }
  edObjs.push({ t:'block', x:x0, y:y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
}
function computeFinish(){
  let m = 60;
  for (const o of edObjs){ if (o.t === 'startpos') continue; const s = sizeOf(o); m = Math.max(m, o.x + s[0]); }
  return m + 12;
}
function effectiveFinish(){
  return edMeta.mode === 'manual' ? Math.max(8, Math.round(edMeta.duration * C.SPEED)) : computeFinish();
}
function effectiveDuration(){ return effectiveFinish() / C.SPEED; }
function cleanClone(o){ const c = Object.assign({}, o); delete c._used; return c; }
function flattenObjs(arr){
  const out = [];
  (function walk(a){ for (const it of a){ if (Array.isArray(it)) walk(it); else out.push(it); } })(arr || []);
  return out.map(cleanClone);
}
function getStartPos(){ return edObjs.find(o => o.t === 'startpos') || null; }
function buildLevel(){
  const sp = getStartPos();
  const spawn = sp ? { x: sp.x, y: Math.max(0, sp.y) } : { x: -4, y: 0 };
  const objs = edObjs.filter(o => o.t !== 'startpos').map(cleanClone);
  const def = { name:'CUSTOM', bpm: edBpm || 128, spawn: spawn, finishX: effectiveFinish(), objs: objs };
  if (edMusicName) def.music = edMusicName;
  return PC.parseLevel(def);
}
function near(ax, ay, bx, by){ const dx = ax - bx, dy = ay - by; return dx*dx + dy*dy <= 14*14; }
function gearPos(o){
  const s = sizeOf(o);
  return { x: sx(o.x + s[0]) + 16, y: sy(o.y + s[1]) - 16 };
}
function handlePoints(o){
  const pts = [];
  if (o.t === 'block'){
    const L = sx(o.x), R = sx(o.x + (o.w||1)), T = sy((o.y||0) + (o.h||1)), Bp = sy(o.y||0);
    pts.push({ id:'tr', x:R, y:T }, { id:'t', x:(L+R)/2, y:T }, { id:'r', x:R, y:(T+Bp)/2 });
  } else if (o.t === 'portal' || o.t === 'speed' || o.t === 'grav'){
    const L = sx(o.x), R = sx(o.x + 1), T = sy((o.y||0) + (o.h || (o.t==='grav'?5:3)));
    pts.push({ id:'t', x:(L+R)/2, y:T });
  } else if (o.t === 'saw'){
    const cx = sx(o.x + 0.5), cy = sy((o.y||0) + (o.r||0.5)), rpx = (o.r||0.5) * ppb;
    pts.push({ id:'r', x:cx + rpx, y:cy });
  }
  return pts;
}
function hitHandle(o, px, py){
  const pts = handlePoints(o);
  for (const p of pts) if (near(px, py, p.x, p.y)) return p.id;
  return null;
}
function drawHandles(o){
  if (o.t === 'startpos') return;
  let L, R, T, Bp;
  if (o.t === 'saw'){
    const cx = sx(o.x + 0.5), cy = sy((o.y||0) + (o.r||0.5)), rpx = (o.r||0.5) * ppb;
    L = cx - rpx; R = cx + rpx; T = cy - rpx; Bp = cy + rpx;
  } else if (o.t === 'block'){
    L = sx(o.x); R = sx(o.x + (o.w||1)); T = sy((o.y||0) + (o.h||1)); Bp = sy(o.y||0);
  } else {
    L = sx(o.x); R = sx(o.x + 1); T = sy((o.y||0) + (o.h|| (o.t==='grav'?5:3))); Bp = sy(o.y||0);
  }
  ctx.save();
  ctx.strokeStyle = 'rgba(255,210,63,.95)'; ctx.lineWidth = 1.5; ctx.setLineDash([5,4]);
  ctx.strokeRect(L, T, R - L, Bp - T); ctx.setLineDash([]);
  const pts = handlePoints(o);
  for (const p of pts){
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#10240a'; ctx.lineWidth = 2;
    ctx.fillRect(p.x - 6, p.y - 6, 12, 12);
    ctx.strokeRect(p.x - 6, p.y - 6, 12, 12);
  }
  ctx.restore();
}
/* ✔ ventanita de ajustes por objeto */
function openObjSettings(o){
  const isBlock = o.t === 'block';
  const isGOP = (o.t === 'orb' || o.t === 'pad') && (o.color === 'gUp' || o.color === 'gDown');
  const rot0 = o.rot || 0;
  const op0 = Math.round((o.op == null ? 1 : o.op) * 100);
  const body = openModal(
    '<h3 class="ed-modal-h">⚙ Ajustes del objeto</h3>' +
    '<div class="ed-modal-row" style="margin-bottom:8px">' +
    '<label style="font-size:.8rem;color:var(--ink-dim);min-width:80px">ROTACIÓN</label>' +
    '<input id="os-rot" type="range" min="0" max="360" step="15" value="' + rot0 + '" style="flex:1;accent-color:var(--cyan)">' +
    '<span id="os-rotv" style="font:700 12px ui-monospace,monospace;color:var(--ink-dim);min-width:44px;text-align:right">' + rot0 + '°</span></div>' +
    '<div class="ed-modal-row" style="margin-bottom:10px">' +
    '<button class="ed-btn" id="os-r15m" type="button">-15°</button>' +
    '<button class="ed-btn" id="os-r90m" type="button">-90°</button>' +
    '<button class="ed-btn" id="os-r0" type="button">0°</button>' +
    '<button class="ed-btn" id="os-r90p" type="button">+90°</button>' +
    '<button class="ed-btn" id="os-r15p" type="button">+15°</button></div>' +
    '<div class="ed-modal-row" style="margin-bottom:10px">' +
    '<label style="font-size:.8rem;color:var(--ink-dim);min-width:80px">OPACIDAD</label>' +
    '<input id="os-op" type="range" min="10" max="100" step="5" value="' + op0 + '" style="flex:1;accent-color:var(--cyan)">' +
    '<span id="os-opv" style="font:700 12px ui-monospace,monospace;color:var(--ink-dim);min-width:44px;text-align:right">' + op0 + '%</span></div>' +
    (isBlock ? '<div class="ed-modal-row" style="margin-bottom:10px"><label style="font-size:.8rem;color:var(--ink-dim);min-width:80px">FAKE</label><button class="ed-btn' + (o.fake ? ' ed-accent' : '') + '" id="os-fake" type="button">' + (o.fake ? 'FAKE: ON (atravesable)' : 'FAKE: OFF (sólido)') + '</button></div>' : '') +
    (isGOP ? '<div class="ed-modal-row" style="margin-bottom:10px"><label style="font-size:.8rem;color:var(--ink-dim);min-width:80px">GRAVEDAD</label><button class="ed-btn" id="os-gup" type="button">↑ NORMAL</button><button class="ed-btn" id="os-gdown" type="button">↓ INVERTIDA</button></div>' : '') +
    '<p class="ed-modal-note">Los cambios se aplican al instante.</p>');
  const rot = body.querySelector('#os-rot'), rotv = body.querySelector('#os-rotv');
  const op = body.querySelector('#os-op'), opv = body.querySelector('#os-opv');
  function setRot(v){ v = ((Math.round(v) % 360) + 360) % 360; o.rot = v; rot.value = v; rotv.textContent = v + '°'; }
  rot.addEventListener('input', () => setRot(+rot.value));
  body.querySelector('#os-r15m').addEventListener('click', () => setRot((o.rot||0) - 15));
  body.querySelector('#os-r90m').addEventListener('click', () => setRot((o.rot||0) - 90));
  body.querySelector('#os-r0').addEventListener('click', () => setRot(0));
  body.querySelector('#os-r90p').addEventListener('click', () => setRot((o.rot||0) + 90));
  body.querySelector('#os-r15p').addEventListener('click', () => setRot((o.rot||0) + 15));
  op.addEventListener('input', () => { const v = +op.value; o.op = v / 100; opv.textContent = v + '%'; });
  if (isBlock){
    body.querySelector('#os-fake').addEventListener('click', () => {
      o.fake = !o.fake;
      const b = body.querySelector('#os-fake');
      b.classList.toggle('ed-accent', !!o.fake);
      b.textContent = o.fake ? 'FAKE: ON (atravesable)' : 'FAKE: OFF (sólido)';
    });
  }
  if (isGOP){
    body.querySelector('#os-gup').addEventListener('click', () => { o.color = 'gUp'; o.gdir = 1; });
    body.querySelector('#os-gdown').addEventListener('click', () => { o.color = 'gDown'; o.gdir = -1; });
  }
}
function loadIntoEditor(idx){
  const def = PC.LEVELS[idx];
  if (!def){ flash('Nivel no encontrado'); return; }
  edObjs = flattenObjs(def.objs);
  edBpm = def.bpm || 128;
  edMusicName = def.music || '';
  edMeta.mode = 'auto'; edMeta.duration = 0;
  edTrail = null; edTrailVisible = true; selObj = null; refreshFabChip();
  resetView(); setCoords();
  flash('Cargado: ' + (def.name || ('Nivel ' + (idx + 1))));
}
function loadCustoms(){ try { return JSON.parse(localStorage.getItem(CKEY)) || []; } catch (e) { return []; } }
function saveCustoms(a){ try { localStorage.setItem(CKEY, JSON.stringify(a)); } catch (e) {} }
function loadCustom(name){
  const a = loadCustoms(); const rec = a.find(x => x.name === name);
  if (!rec){ flash('Borrador no encontrado'); return; }
  edObjs = flattenObjs(rec.objs);
  edBpm = rec.bpm || 128;
  edMusicName = rec.music || '';
  edMeta.mode = (rec.meta && rec.meta.mode === 'manual') ? 'manual' : 'auto';
  edMeta.duration = (rec.meta && rec.meta.duration) || 0;
  edTrail = null; edTrailVisible = true; selObj = null; refreshFabChip();
  resetView(); setCoords();
  flash('Borrador cargado: ' + name);
}
function saveCurrent(name){
  if (!name) return false;
  const a = loadCustoms();
  const rec = { name, objs: edObjs.map(cleanClone), bpm: edBpm, music: edMusicName || undefined,
    meta: { mode: edMeta.mode, duration: edMeta.duration } };
  const i = a.findIndex(x => x.name === name);
  if (i >= 0) a[i] = rec; else a.push(rec);
  saveCustoms(a);
  return true;
}
function deleteCustom(name){ saveCustoms(loadCustoms().filter(x => x.name !== name)); }
function exportTexts(){
  const objs = edObjs.filter(o => o.t !== 'startpos').map(cleanClone);
  const arrStr = '[\n    ' + objs.map(o => JSON.stringify(o)).join(',\n    ') + (objs.length ? '\n  ' : '') + ']';
  const finish = effectiveFinish();
  const sp = getStartPos();
  const spawnStr = sp ? ('{ x: ' + sp.x + ', y: ' + Math.max(0, sp.y) + ' }') : '{ x: -4, y: 0 }';
  const musicLine = edMusicName ? (',\n  music: ' + JSON.stringify(edMusicName)) : '';
  const full = '{\n  name: "MI NIVEL",\n  bpm: ' + (edBpm || 128) + musicLine +
    ',\n  spawn: ' + spawnStr + ',\n  finishX: ' + finish + ',\n  objs: ' + arrStr + '\n}';
  return { arrStr, full };
}
function copyText(t, fb){
  function fallback(){
    try {
      const ta = document.createElement('textarea');
      ta.value = t; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); document.body.removeChild(ta);
      if (fb) fb(true);
    } catch (e) { if (fb) fb(false); }
  }
  if (navigator.clipboard && window.isSecureContext){
    navigator.clipboard.writeText(t).then(() => fb && fb(true), fallback);
  } else fallback();
}
function ensureAudio(){
  if (!edAudio){
    edAudio = new Audio();
    edAudio.preload = 'auto';
    edAudio.addEventListener('loadedmetadata', () => {
      edDuration = isFinite(edAudio.duration) ? edAudio.duration : 0;
      if (modalOpen) refreshFit();
    });
  }
  return edAudio;
}
function ensureDecodeCtx(){
  if (!edDecodeCtx){
    try { edDecodeCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { edDecodeCtx = null; }
  }
  return edDecodeCtx;
}
function chooseAudioFile(file){
  if (!file) return;
  if (edAudioUrl){ try { URL.revokeObjectURL(edAudioUrl); } catch (e) {} edAudioUrl = null; }
  edPeaks = null;
  edAudioFile = file.name || 'audio';
  edMusicName = edAudioFile.replace(/\.[^.]+$/, '');
  edAudioUrl = URL.createObjectURL(file);
  const a = ensureAudio();
  a.src = edAudioUrl; a.loop = true;
  try { a.load(); } catch (e) {}
  edAnalyzing = true;
  if (modalOpen) refreshMusicPanel();
  const dctx = ensureDecodeCtx();
  if (!dctx){ edAnalyzing = false; if (modalOpen) refreshMusicPanel(); return; }
  file.arrayBuffer().then(buf => new Promise((res, rej) => {
    try { dctx.decodeAudioData(buf, res, () => rej(new Error('decode'))); } catch (e) { rej(e); }
  })).then(audioBuf => {
    edPeaks = computePeaks(audioBuf.getChannelData(0), 1600);
    edAnalyzing = false;
    if (modalOpen) refreshMusicPanel();
    flash('Forma de onda lista');
  }).catch(() => {
    edAnalyzing = false;
    if (modalOpen) refreshMusicPanel();
    flash('Audio cargado (sin forma de onda)');
  });
}
function computePeaks(data, N){
  const len = data.length;
  if (!len) return null;
  const block = Math.max(1, Math.floor(len / N));
  const peaks = new Float32Array(N);
  let gmax = 0.0001;
  for (let i = 0; i < N; i++){
    const s = i * block, e = Math.min(len, s + block);
    let m = 0;
    for (let j = s; j < e; j++){ const v = Math.abs(data[j]); if (v > m) m = v; }
    peaks[i] = m; if (m > gmax) gmax = m;
  }
  for (let i = 0; i < N; i++) peaks[i] = peaks[i] / gmax;
  return peaks;
}
function previewPlay(){
  if (!edAudioUrl) return;
  const a = ensureAudio();
  if (edDecodeCtx && edDecodeCtx.state === 'suspended') edDecodeCtx.resume();
  const p = a.play(); if (p && p.catch) p.catch(() => {});
  startPrevLoop();
  if (modalOpen) refreshMusicPanel();
}
function previewPause(){ if (edAudio){ edAudio.pause(); } if (modalOpen) refreshMusicPanel(); }
function previewStop(){ if (edAudio){ edAudio.pause(); try { edAudio.currentTime = 0; } catch (e) {} } stopPrevLoop(); if (modalOpen) refreshMusicPanel(); }
function previewSeek(t){ if (!edAudio || !edDuration) return; try { edAudio.currentTime = Math.max(0, Math.min(edDuration, t)); } catch (e) {} if (modalOpen) refreshMusicPanel(); }
function startPrevLoop(){ stopPrevLoop(); edPrevRAF = requestAnimationFrame(prevLoop); }
function stopPrevLoop(){ if (edPrevRAF){ cancelAnimationFrame(edPrevRAF); edPrevRAF = 0; } }
function prevLoop(){ edPrevRAF = 0; if (modalOpen) updatePrevBar(); if (edAudio && !edAudio.paused) edPrevRAF = requestAnimationFrame(prevLoop); }
function updatePrevBar(){
  const bar = modalEl && modalEl.querySelector('#ed-prev-bar');
  const tm = modalEl && modalEl.querySelector('#ed-prev-time');
  if (!edAudio) return;
  const t = edAudio.currentTime || 0;
  if (bar) bar.style.width = (edDuration ? (t / edDuration * 100) : 0) + '%';
  if (tm) tm.textContent = fmt(t) + ' / ' + fmt(edDuration);
}
function getPlaytestMusic(){ return edAudioUrl ? { url: edAudioUrl, name: edAudioFile } : null; }
function ensureModal(){
  if (modalEl) return modalEl;
  modalEl = document.createElement('div');
  modalEl.className = 'ed-modal hidden';
  modalEl.innerHTML =
    '<div class="ed-modal-back"></div>' +
    '<div class="ed-modal-panel">' +
    '<button class="ed-modal-x" type="button">✕</button>' +
    '<div class="ed-modal-body"></div>' +
    '</div>';
  document.body.appendChild(modalEl);
  modalEl.querySelector('.ed-modal-back').addEventListener('click', closeModal);
  modalEl.querySelector('.ed-modal-x').addEventListener('click', closeModal);
  return modalEl;
}
function openModal(html){
  ensureModal();
  modalEl.querySelector('.ed-modal-body').innerHTML = html;
  modalEl.classList.remove('hidden');
  modalOpen = true;
  return modalEl.querySelector('.ed-modal-body');
}
function closeModal(){ if (modalEl){ modalEl.classList.add('hidden'); modalOpen = false; } stopPrevLoop(); }
function openLoadModal(){
  let items = '';
  for (let i = 0; i < PC.LEVELS.length; i++){
    const nm = PC.LEVELS[i].name || ('Nivel ' + (i + 1));
    items += '<button class="ed-list-item" data-load-main="' + i + '">' +
      '<span class="ed-li-main">NIVEL ' + (i + 1) + '</span>' +
      '<span class="ed-li-name">' + nm + '</span>' +
      '<span class="ed-li-tag">principal</span></button>';
  }
  const customs = loadCustoms();
  if (customs.length){
    items += '<div class="ed-list-sep">TUS BORRADORES</div>';
    for (const c of customs){
      items += '<div class="ed-list-row">' +
        '<button class="ed-list-item grow" data-load-custom="' + esc(c.name) + '">' +
        '<span class="ed-li-name">' + esc(c.name) + '</span>' +
        '<span class="ed-li-tag custom">' + (c.objs ? c.objs.length : 0) + ' objs</span></button>' +
        '<button class="ed-li-del" data-del-custom="' + esc(c.name) + '" title="Borrar borrador">🗑</button></div>';
    }
  } else {
    items += '<div class="ed-list-sep">TUS BORRADORES</div>' +
      '<p class="ed-empty">Aún no guardaste borradores. Usá 💾 GUARDAR.</p>';
  }
  const body = openModal('<h3 class="ed-modal-h">📂 Cargar nivel al editor</h3>' +
    '<p class="ed-modal-p">Cargar <b>reemplaza</b> lo que haya en el lienzo.</p>' +
    '<div class="ed-list">' + items + '</div>');
  body.querySelectorAll('[data-load-main]').forEach(b => b.addEventListener('click', () => { loadIntoEditor(+b.dataset.loadMain); closeModal(); }));
  body.querySelectorAll('[data-load-custom]').forEach(b => b.addEventListener('click', () => { loadCustom(b.dataset.loadCustom); closeModal(); }));
  body.querySelectorAll('[data-del-custom]').forEach(b => b.addEventListener('click', () => { deleteCustom(b.dataset.delCustom); openLoadModal(); }));
}
function openSaveModal(){
  const customs = loadCustoms();
  const defName = customs.length ? (customs[customs.length - 1].name || 'MI NIVEL 1') : 'MI NIVEL 1';
  const body = openModal('<h3 class="ed-modal-h">💾 Guardar borrador</h3>' +
    '<div class="ed-modal-row">' +
    '<input class="ed-input" id="ed-save-name" type="text" maxlength="28" placeholder="Nombre del nivel">' +
    '<button class="ed-btn ed-accent" id="ed-save-go" type="button">GUARDAR</button></div>' +
    '<p class="ed-modal-note" id="ed-save-fb"></p>');
  const inp = body.querySelector('#ed-save-name');
  inp.value = defName;
  setTimeout(() => { inp.focus(); inp.select(); }, 30);
  const go = () => {
    const nm = inp.value.trim();
    if (!nm){ body.querySelector('#ed-save-fb').textContent = 'Poné un nombre.'; return; }
    if (saveCurrent(nm)){ closeModal(); flash('Guardado: ' + nm); }
    else body.querySelector('#ed-save-fb').textContent = 'No se pudo guardar.';
  };
  body.querySelector('#ed-save-go').addEventListener('click', go);
  inp.addEventListener('keydown', e => { if (e.code === 'Enter'){ e.preventDefault(); go(); } });
}
function openExportModal(){
  const t = exportTexts();
  const body = openModal(
    '<h3 class="ed-modal-h">📤 Exportar a <code>level.js</code></h3>' +
    '<div class="ed-exp-block"><div class="ed-exp-head"><span>SOLO OBJS</span>' +
    '<button class="ed-btn" id="ed-copy-arr" type="button">📋 COPIAR</button></div>' +
    '<textarea class="ed-ta" id="ed-exp-arr" readonly spellcheck="false"></textarea></div>' +
    '<div class="ed-exp-block"><div class="ed-exp-head"><span>NIVEL COMPLETO</span>' +
    '<button class="ed-btn" id="ed-copy-full" type="button">📋 COPIAR</button></div>' +
    '<textarea class="ed-ta" id="ed-exp-full" readonly spellcheck="false"></textarea></div>' +
    '<p class="ed-modal-note" id="ed-copy-fb"></p>');
  body.querySelector('#ed-exp-arr').value = t.arrStr;
  body.querySelector('#ed-exp-full').value = t.full;
  const fb = body.querySelector('#ed-copy-fb');
  const wire = (id, txt) => body.querySelector(id).addEventListener('click', () =>
    copyText(txt, ok => { fb.textContent = ok ? '✓ Copiado al portapapeles' : 'Seleccioná el texto a mano.'; }));
  wire('#ed-copy-arr', t.arrStr);
  wire('#ed-copy-full', t.full);
}
function openSettingsModal(){
  const body = openModal(settingsHTML());
  wireSettings(body);
  refreshMusicPanel();
  refreshFit();
}
function settingsHTML(){
  return '' +
    '<h3 class="ed-modal-h">⚙ Ajustes del nivel</h3>' +
    '<div style="margin:0 0 16px">' +
    '<div class="ed-modal-row" style="margin-bottom:8px">' +
    '<button class="ed-btn" id="ed-meta-auto" type="button" style="flex:1">AUTO</button>' +
    '<button class="ed-btn" id="ed-meta-manual" type="button" style="flex:1">MANUAL</button></div>' +
    '<div class="ed-modal-row" style="margin-bottom:6px">' +
    '<label style="font-size:.8rem;color:var(--ink-dim);min-width:96px">Duración (s)</label>' +
    '<input class="ed-input" id="ed-dur" type="number" min="5" max="600" step="0.5" style="max-width:120px"></div>' +
    '<div class="ed-modal-row" style="margin-bottom:6px">' +
    '<label style="font-size:.8rem;color:var(--ink-dim);min-width:96px">BPM</label>' +
    '<input class="ed-input" id="ed-bpm" type="number" min="40" max="300" step="1" style="max-width:120px"></div></div>' +
    '<div style="border-top:1px solid rgba(44,90,160,.5);padding-top:14px">' +
    '<div class="ed-modal-row" style="margin-bottom:10px">' +
    '<button class="ed-btn" id="ed-pick" type="button">🎵 Elegir audio…</button>' +
    '<button class="ed-btn ed-danger" id="ed-clear-music" type="button">Quitar</button>' +
    '<input id="ed-file" type="file" accept="audio/*" style="display:none"></div>' +
    '<div id="ed-music-info" style="font-size:.82rem;color:var(--ink);margin:0 0 10px"></div>' +
    '<div class="ed-modal-row" style="margin-bottom:10px">' +
    '<button class="ed-btn" id="ed-prev-play" type="button" style="min-width:42px">▶</button>' +
    '<button class="ed-btn" id="ed-prev-pause" type="button" style="min-width:42px">⏸</button>' +
    '<button class="ed-btn" id="ed-prev-stop" type="button" style="min-width:42px">■</button>' +
    '<div id="ed-prev-track" style="flex:1;height:14px;background:rgba(10,25,50,.8);border:1px solid var(--panel-edge);border-radius:8px;overflow:hidden;cursor:pointer;position:relative">' +
    '<div id="ed-prev-bar" style="height:100%;width:0%;background:linear-gradient(90deg,var(--cyan),var(--lime))"></div></div>' +
    '<span id="ed-prev-time" style="font:700 11px ui-monospace,monospace;color:var(--ink-dim);min-width:92px;text-align:right">0:00 / 0:00</span></div>' +
    '<div id="ed-fit" style="margin-top:12px;font:800 13px ui-monospace,monospace;padding:9px 12px;border-radius:10px;border:2px solid var(--panel-edge);background:rgba(10,25,50,.6)"></div></div>';
}
function wireSettings(body){
  const bAuto = body.querySelector('#ed-meta-auto');
  const bMan = body.querySelector('#ed-meta-manual');
  const dur = body.querySelector('#ed-dur');
  const bpmI = body.querySelector('#ed-bpm');
  function paintMeta(){
    const on = edMeta.mode === 'manual';
    bAuto.style.background = on ? 'rgba(20,48,89,.9)' : 'linear-gradient(180deg, var(--cyan),#1f8fff)';
    bAuto.style.color = on ? 'var(--ink)' : '#13233f';
    bMan.style.background = on ? 'linear-gradient(180deg,var(--cyan),#1f8fff)' : 'rgba(20,48,89,.9)';
    bMan.style.color = on ? '#13233f' : 'var(--ink)';
    dur.disabled = !on; dur.style.opacity = on ? '1' : '.5';
  }
  bAuto.addEventListener('click', () => { edMeta.mode = 'auto'; paintMeta(); refreshFit(); });
  bMan.addEventListener('click', () => {
    edMeta.mode = 'manual';
    if (!edMeta.duration) edMeta.duration = Math.round(effectiveDuration() * 10) / 10;
    dur.value = edMeta.duration; paintMeta(); refreshFit();
  });
  dur.value = edMeta.duration || Math.round(effectiveDuration() * 10) / 10;
  dur.addEventListener('input', () => { const v = parseFloat(dur.value); if (isFinite(v) && v > 0){ edMeta.duration = v; refreshFit(); } });
  bpmI.value = edBpm || 128;
  bpmI.addEventListener('input', () => { const v = parseInt(bpmI.value, 10); if (isFinite(v) && v > 0) edBpm = v; });
  paintMeta();
  body.querySelector('#ed-pick').addEventListener('click', () => body.querySelector('#ed-file').click());
  body.querySelector('#ed-file').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if (f) chooseAudioFile(f); e.target.value = ''; });
  body.querySelector('#ed-clear-music').addEventListener('click', clearMusic);
  body.querySelector('#ed-prev-play').addEventListener('click', previewPlay);
  body.querySelector('#ed-prev-pause').addEventListener('click', previewPause);
  body.querySelector('#ed-prev-stop').addEventListener('click', previewStop);
  body.querySelector('#ed-prev-track').addEventListener('click', e => { if (!edDuration) return; const r = e.currentTarget.getBoundingClientRect(); previewSeek((e.clientX - r.left) / r.width * edDuration); });
}
function clearMusic(){
  previewStop();
  if (edAudioUrl){ try { URL.revokeObjectURL(edAudioUrl); } catch (e) {} edAudioUrl = null; }
  edAudioFile = ''; edDuration = 0; edPeaks = null;
  if (modalOpen){ refreshMusicPanel(); refreshFit(); }
}
function refreshMusicPanel(){
  if (!modalEl) return;
  const info = modalEl.querySelector('#ed-music-info');
  if (info){
    if (edAnalyzing) info.innerHTML = '<span style="color:var(--cyan)">⏳ Analizando forma de onda…</span>';
    else if (edAudioUrl) info.innerHTML = '🎵 <b>' + esc(edAudioFile) + '</b>' + (edDuration ? ' · ' + fmt(edDuration) : '') + (edPeaks ? ' · <span style="color:var(--lime)">forma de onda ✓</span>' : '');
    else info.innerHTML = '<span style="color:var(--ink-dim)">Sin audio cargado.</span>';
  }
  updatePrevBar();
}
function refreshFit(){
  if (!modalEl) return;
  const fit = modalEl.querySelector('#ed-fit');
  if (!fit) return;
  const lvl = effectiveDuration();
  let html = 'NIVEL <b style="color:var(--cyan)">' + lvl.toFixed(1) + 's</b>';
  if (edDuration > 0){
    const d = Math.abs(lvl - edDuration);
    let col = 'var(--lime)', word = 'CLAVADO';
    if (d >= 3){ col = 'var(--red)'; word = 'DESAJUSTADO'; }
    else if (d >= 1){ col = 'var(--yellow)'; word = 'CERCA'; }
    html += ' · CANCIÓN <b style="color:var(--cyan)">' + fmt(edDuration) + '</b> · Δ ' + d.toFixed(1) + 's <span style="color:' + col + '">● ' + word + '</span>';
  }
  fit.innerHTML = html;
  fit.style.borderColor = (edDuration > 0 && Math.abs(lvl - edDuration) < 1) ? 'var(--lime)' : 'var(--panel-edge)';
}
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function fmt(s){ s = Math.max(0, s || 0); const m = Math.floor(s / 60); const ss = Math.floor(s % 60); return m + ':' + (ss < 10 ? '0' : '') + ss; }
function sx(wx){ return originX + wx * ppb; }
function sy(wy){ return originY - wy * ppb; }
function pixelX(t){ return originX + t * C.SPEED * ppb; }
function tFromPx(px){ return (px - originX) / (C.SPEED * ppb); }
function zoomAt(px, py, factor){
  const wx = (px - originX) / ppb, wy = (originY - py) / ppb;
  zoom = PC.utils.clamp(zoom * factor, 0.25, 3);
  ppb = C.BLOCK * zoom;
  originX = px - wx * ppb; originY = py + wy * ppb;
  setCoords();
}
function zoomCenter(f){ zoomAt(W / 2, H / 2, f); }
function resetView(){ W = PC.Render.W; H = PC.Render.H; originX = 80; originY = H * 0.72; zoom = 1; ppb = C.BLOCK; }
function hexA(hex, a){ const n = parseInt(hex.slice(1), 16); return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${a})`; }
function rr(g, x, y, w, h, r){
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function BAND_TOP(){ return elToolbar ? elToolbar.offsetHeight : 56; }
function BAND_H(){ return 60; }
function drawGrid(){
  const x0 = Math.floor((0 - originX) / ppb) - 1;
  const x1 = Math.ceil((W - originX) / ppb) + 1;
  const y1 = Math.ceil((originY) / ppb) + 1;
  const y0 = Math.floor((originY - H) / ppb) - 1;
  if (x1 - x0 > 400 || y1 - y0 > 400) return;
  ctx.lineWidth = 1;
  for (let gx = x0; gx <= x1; gx++){
    ctx.strokeStyle = gx % 5 === 0 ? 'rgba(53,224,255,.16)' : 'rgba(53,224,255,.06)';
    const X = sx(gx); ctx.beginPath(); ctx.moveTo(X, 0); ctx.lineTo(X, H); ctx.stroke();
  }
  for (let gy = y0; gy <= y1; gy++){
    ctx.strokeStyle = gy % 5 === 0 ? 'rgba(53,224,255,.16)' : 'rgba(53,224,255,.06)';
    const Y = sy(gy); ctx.beginPath(); ctx.moveTo(0, Y); ctx.lineTo(W, Y); ctx.stroke();
  }
}
function drawGuides(){
  ctx.strokeStyle = 'rgba(122,245,255,.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, sy(0)); ctx.lineTo(W, sy(0)); ctx.stroke();
  dashed(sx(-4), 'rgba(182,255,63,.55)'); label('START', sx(-4) + 6, sy(0) - 8, '#b6ff3f');
  const fx = effectiveFinish();
  dashed(sx(fx), 'rgba(182,255,63,.55)'); label('META', sx(fx) + 6, sy(0) - 8, '#b6ff3f');
}
function dashed(x, color){ ctx.save(); ctx.setLineDash([6, 6]); ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); ctx.restore(); }
function label(txt, x, y, color){ ctx.fillStyle = color; ctx.font = '900 12px Arial Black, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(txt, x, y); }
function drawTimelineBand(){
  const BT = BAND_TOP(), BH = BAND_H();
  ctx.fillStyle = 'rgba(8,18,38,.62)';
  ctx.fillRect(0, BT, W, BH);
  ctx.strokeStyle = 'rgba(53,224,255,.25)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, BT + BH); ctx.lineTo(W, BT + BH); ctx.stroke();
  const t0 = tFromPx(0), t1 = tFromPx(W);
  const midY = BT + BH / 2;
  if (edBpm > 0){
    const beat = 60 / edBpm;
    ctx.strokeStyle = 'rgba(255,94,219,.22)'; ctx.lineWidth = 1;
    const b0 = Math.max(0, Math.floor(t0 / beat)), b1 = Math.ceil(t1 / beat);
    for (let b = b0; b <= b1; b++){ const px = pixelX(b * beat); if (px < 0 || px > W) continue; ctx.beginPath(); ctx.moveTo(px, BT); ctx.lineTo(px, BT + BH); ctx.stroke(); }
  }
  const s0 = Math.max(0, Math.floor(t0)), s1 = Math.ceil(t1);
  for (let s = s0; s <= s1; s++){
    const px = pixelX(s); if (px < 0 || px > W) continue;
    const big = (s % 5 === 0);
    ctx.strokeStyle = big ? 'rgba(157,184,217,.55)' : 'rgba(157,184,217,.22)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px, BT); ctx.lineTo(px, BT + (big ? BH * 0.5 : BH * 0.28)); ctx.stroke();
    if (big){ ctx.fillStyle = 'rgba(234,244,255,.8)'; ctx.font = '700 10px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(fmt(s), px + 3, BT + 3); }
  }
  if (edPeaks && edDuration > 0){
    const N = edPeaks.length, amp = BH * 0.42;
    ctx.fillStyle = 'rgba(53,224,255,.85)';
    for (let px = 0; px <= W; px += 2){
      const t = tFromPx(px); if (t < 0 || t > edDuration) continue;
      const idx = Math.min(N - 1, Math.max(0, Math.floor(t / edDuration * N)));
      const h = Math.max(1, edPeaks[idx] * amp);
      ctx.fillRect(px, midY - h, 2, h * 2);
    }
  } else {
    ctx.fillStyle = 'rgba(157,184,217,.5)'; ctx.font = '700 11px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('⚙ AJUSTES → 🎵 Elegir audio para ver la forma de onda', 12, midY);
  }
}
function drawWaveInline(){
  if (!edPeaks || !edDuration) return;
  const BT = BAND_TOP(), BH = BAND_H();
  const N = edPeaks.length, fin = effectiveFinish();
  const midY = BT + BH / 2, amp = BH * 0.42;
  ctx.strokeStyle = 'rgba(53,224,255,.9)'; ctx.lineWidth = 2;
  ctx.lineJoin = 'round'; ctx.beginPath();
  let started = false;
  for (let i = 0; i < N; i++){
    const bx = (i / (N - 1)) * fin;
    const X = sx(bx);
    if (X < -60 || X > W + 60){ started = false; continue; }
    const Y = midY - edPeaks[i] * amp;
    if (!started){ ctx.moveTo(X, Y); started = true; } else ctx.lineTo(X, Y);
  }
  ctx.stroke();
}
function drawPlayheadAndMeta(){
  const BT = BAND_TOP(), BH = BAND_H();
  ctx.save();
  if (edDuration > 0){
    const x = pixelX(edDuration);
    if (x >= 0 && x <= W){
      ctx.strokeStyle = 'rgba(53,224,255,.5)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 5]);
      ctx.beginPath(); ctx.moveTo(x, BT); ctx.lineTo(x, H); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(53,224,255,.9)'; ctx.font = '700 10px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('FIN ♪ ' + fmt(edDuration), x + 3, BT + BH + 4);
    }
  }
  const tMeta = effectiveDuration(), x = pixelX(tMeta);
  if (x >= 0 && x <= W){
    ctx.strokeStyle = 'rgba(182,255,63,.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, BT); ctx.lineTo(x, H); ctx.stroke();
    ctx.fillStyle = 'rgba(182,255,63,.95)'; ctx.font = '800 10px ui-monospace, monospace'; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
    ctx.fillText('META ' + tMeta.toFixed(1) + 's', x - 3, BT + BH + 4);
  }
  ctx.restore();
}
function drawTrailEditor(){
  if (!edTrail || !edTrailVisible) return;
  const runs = edTrail.runs, deaths = edTrail.deaths;
  const n = runs.length;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++){
    const r = runs[i];
    if (r.length < 2) continue;
    const last = (i === n - 1);
    const a = last ? 0.85 : Math.max(0.12, 0.10 + 0.18 * (i / Math.max(1, n - 1)));
    ctx.globalAlpha = a;
    ctx.strokeStyle = last ? '#7af5ff' : '#35e0ff';
    ctx.lineWidth = last ? 2.4 : 1.4;
    if (last){ ctx.shadowColor = 'rgba(122,245,255,.8)'; ctx.shadowBlur = 8; } else ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(sx(r[0].x), sy(r[0].y));
    for (let k = 1; k < r.length; k++) ctx.lineTo(sx(r[k].x), sy(r[k].y));
    ctx.stroke();
  }
  ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  for (const d of deaths){
    const px = sx(d.x), py = sy(d.y);
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = 'rgba(255,77,94,.35)';
    ctx.beginPath(); ctx.arc(px, py, 11, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#ff4d5e'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(px - 5, py - 5); ctx.lineTo(px + 5, py + 5);
    ctx.moveTo(px + 5, py - 5); ctx.lineTo(px - 5, py + 5);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
function drawDbgLive(){
  const dbg = PC.G.dbg;
  if (!dbg || !dbg.enabled) return;
  const runs = dbg.runs, deaths = dbg.deaths;
  const n = runs.length;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++){
    const r = runs[i];
    if (r.length < 2) continue;
    const last = (i === n - 1);
    ctx.globalAlpha = last ? 0.95 : 0.35;
    ctx.strokeStyle = last ? '#7af5ff' : '#35e0ff';
    ctx.lineWidth = last ? 3 : 1.6;
    if (last){ ctx.shadowColor = 'rgba(122,245,255,.9)'; ctx.shadowBlur = 10; } else ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(sx(r[0].x), sy(r[0].y));
    for (let k = 1; k < r.length; k++) ctx.lineTo(sx(r[k].x), sy(r[k].y));
    ctx.stroke();
  }
  ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  for (const d of deaths){
    const px = sx(d.x), py = sy(d.y);
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = 'rgba(255,77,94,.4)';
    ctx.beginPath(); ctx.arc(px, py, 12, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#ff4d5e'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(px - 6, py - 6); ctx.lineTo(px + 6, py + 6);
    ctx.moveTo(px + 6, py - 6); ctx.lineTo(px - 6, py + 6);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
function ga(v){ ctx.globalAlpha = v * edOpacity * curOp; }
/* ✔ drawObj con rotación (sobre su centro) + opacidad por objeto */
function drawObj(o){
  const s = sizeOf(o);
  const cx = sx(o.x + s[0]/2), cy = sy(o.y + s[1]/2);
  const rot = o.rot || 0;
  curOp = (o.op == null) ? 1 : o.op;
  ctx.save();
  if (rot){ ctx.translate(cx, cy); ctx.rotate(rot * Math.PI / 180); ctx.translate(-cx, -cy); }
  ga(1);
  switch (o.t){
    case 'block': {
      const x = sx(o.x), y = sy(o.y + (o.h||1)), w = (o.w||1) * ppb, h = (o.h||1) * ppb;
      if (o.fake){
        ctx.save();
        ctx.fillStyle = 'rgba(39,75,133,.35)';
        ctx.fillRect(x, y, w, h);
        ctx.setLineDash([6,4]);
        ctx.strokeStyle = 'rgba(122,245,255,.85)'; ctx.lineWidth = Math.max(1.5, ppb * 0.05);
        ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(122,245,255,.9)';
        ctx.font = '900 ' + Math.max(10, ppb * 0.4) + 'px Arial Black, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('F', x + w/2, y + h/2);
        ctx.restore();
      } else {
        ctx.fillStyle = COL.block; ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = COL.blockEdge; ctx.lineWidth = Math.max(1, ppb * 0.04);
        ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
      }
      break;
    }
    case 'spike': {
      const x = sx(o.x), w = ppb;
      const baseY = o.dir === 1 ? sy(o.y) : sy(o.y + 1);
      const apexY = o.dir === 1 ? sy(o.y + 1) : sy(o.y);
      ctx.fillStyle = COL.spike;
      ctx.beginPath(); ctx.moveTo(x, baseY); ctx.lineTo(x + w, baseY); ctx.lineTo(x + w/2, apexY); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#0e2240'; ctx.lineWidth = Math.max(1, ppb * 0.04); ctx.stroke();
      break;
    }
    case 'saw': {
      const scx = sx(o.x + 0.5), scy = sy(o.y + (o.r||0.5)), r = (o.r||0.5) * ppb;
      ga(0.4);
      ctx.drawImage(PC.Res.getGlow('#ff4d5e', 256), scx - r*1.6, scy - r*1.6, r*3.2, r*3.2);
      ga(1);
      ctx.save();
      ctx.translate(scx, scy);
      ctx.rotate(performance.now() / 1000 * 9);
      const teeth = 10;
      ctx.fillStyle = '#c9d6e8';
      ctx.beginPath();
      for (let i = 0; i < teeth; i++){
        const a1 = (i + 0.5) / teeth * TAU;
        const a2 = (i + 1) / teeth * TAU;
        if (i === 0) ctx.moveTo(Math.cos(0) * r*0.72, Math.sin(0) * r*0.72);
        ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
        ctx.lineTo(Math.cos(a2) * r*0.72, Math.sin(a2) * r*0.72);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8fa3bd';
      ctx.beginPath(); ctx.arc(0, 0, r*0.72, 0, TAU); ctx.fill();
      ctx.fillStyle = '#0e2240';
      ctx.beginPath(); ctx.arc(0, 0, r*0.3, 0, TAU); ctx.fill();
      ctx.restore();
      break;
    }
    case 'orb': {
      const ocx = sx(o.x + 0.5), ocy = sy(o.y + 0.5), r = ppb * 0.32;
      const c = objColor(o);
      ga(0.6);
      ctx.drawImage(PC.Res.getGlow(c, 256), ocx - r*2.4, ocy - r*2.4, r*4.8, r*4.8);
      ga(1);
      ctx.strokeStyle = c; ctx.lineWidth = Math.max(1, ppb * 0.05);
      ctx.beginPath(); ctx.arc(ocx, ocy, r*1.25, 0, TAU); ctx.stroke();
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(ocx, ocy, r, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(ocx - r*0.3, ocy - r*0.3, r*0.25, 0, TAU); ctx.fill();
      break;
    }
    case 'pad': {
      const c = objColor(o);
      const w = ppb * 0.86, h = ppb * 0.32, pcx = sx(o.x + 0.5), pcy = sy(o.y + 0.18);
      ga(0.5);
      ctx.drawImage(PC.Res.getGlow(c, 256), pcx - w, pcy - h*3, w*2, w*2);
      ga(1);
      ctx.fillStyle = c; rr(ctx, pcx - w/2, pcy - h/2, w, h, h*0.4); ctx.fill();
      ctx.fillStyle = '#13233f';
      ctx.beginPath(); ctx.moveTo(pcx, pcy - h*1.6); ctx.lineTo(pcx - w*0.22, pcy - h*0.7); ctx.lineTo(pcx + w*0.22, pcy - h*0.7); ctx.closePath(); ctx.fill();
      break;
    }
    case 'coin': {
      const ccx = sx(o.x + 0.5), ccy = sy(o.y + 0.5), r = ppb * 0.3;
      ga(0.7);
      ctx.drawImage(PC.Res.getGlow('#ffd23f', 256), ccx - r*1.7, ccy - r*1.7, r*3.4, r*3.4);
      ga(1);
      ctx.fillStyle = COL.coin; ctx.beginPath(); ctx.arc(ccx, ccy, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#b8860b'; ctx.lineWidth = Math.max(1, ppb * 0.05); ctx.stroke();
      ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(ccx, ccy, r*0.5, 0, TAU); ctx.fill();
      break;
    }
    case 'portal': {
      const col = (window.PC.Portals && PC.Portals.color) ? PC.Portals.color(o.mode) : (o.mode === 'ship' ? COL.ship : COL.cube);
      const hh = o.h || 3;
      const pcx = sx(o.x + 0.5), top = sy(o.y + hh), h = hh * ppb;
      ctx.save();
      ctx.translate(pcx, top + h/2);
      if (PC.Res.drawPortal) PC.Res.drawPortal(ctx, { color: col, icon: o.mode, pulse: 0.7, h: h });
      ctx.restore();
      break;
    }
    case 'grav': {
      const hh = o.h || 5;
      const gcx = sx(o.x + 0.5), top = sy(o.y + hh), h = hh * ppb;
      ctx.save();
      ctx.translate(gcx, top + h/2);
      if (PC.Res.drawGravPortal) PC.Res.drawGravPortal(ctx, o.dir, o.dir < 0 ? '#ff5edb' : '#5e9dff', 0.7, hh);
      ctx.restore();
      break;
    }
    case 'speed': {
      const hh = o.h || 3;
      const scx2 = sx(o.x + 0.5), top = sy(o.y + hh), h = hh * ppb;
      ctx.save();
      ctx.translate(scx2, top + h/2);
      if (PC.Res.drawSpeedPortal) PC.Res.drawSpeedPortal(ctx, o.mult, C.SPEED_COLORS[String(o.mult)] || '#35e0ff', 0.7, hh);
      ctx.restore();
      break;
    }
    case 'startpos': {
      const danger = spawnDanger(o);
      const col = danger ? '#ff4d5e' : COL.start;
      const sel = (o === selObj);
      const cxp = sx(o.x + 0.5);
      ctx.save();
      ctx.setLineDash([5,5]); ctx.strokeStyle = danger ? 'rgba(255,77,94,.5)' : 'rgba(182,255,63,.5)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cxp, 0); ctx.lineTo(cxp, H); ctx.stroke();
      ctx.restore();
      const cs = S * ppb;
      const cyTop = sy(o.y + S);
      ctx.save();
      if (sel){ ctx.shadowColor = col; ctx.shadowBlur = 16; }
      ctx.fillStyle = danger ? 'rgba(255,77,94,.14)' : 'rgba(182,255,63,.14)';
      ctx.fillRect(sx(o.x) + (ppb - cs)/2, cyTop, cs, cs);
      ctx.strokeStyle = col; ctx.lineWidth = sel ? 3.5 : 2;
      ctx.strokeRect(sx(o.x) + (ppb - cs)/2, cyTop, cs, cs);
      ctx.restore();
      const poleTop = sy(o.y + S + 1.3);
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, ppb * 0.06);
      ctx.beginPath(); ctx.moveTo(cxp, cyTop); ctx.lineTo(cxp, poleTop); ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(cxp, poleTop); ctx.lineTo(cxp + ppb*0.62, poleTop + ppb*0.34); ctx.lineTo(cxp, poleTop + ppb*0.68); ctx.closePath(); ctx.fill();
      ctx.fillStyle = col; ctx.font = '800 9px ui-monospace,monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(danger ? '⚠ PELIGRO' : 'INICIO', cxp, poleTop - 3);
      break;
    }
  }
  ctx.restore();
  curOp = 1;
}
function drawCursor(){
  const t = curTool();
  const gx = cursor.gx, gy = cursor.gy;
  if (t.id === 'move'){
    const o = drag.active ? drag.moving : objAt(gx, gy);
    if (o && o !== selObj){
      const s = sizeOf(o);
      ctx.strokeStyle = drag.active ? COL.move : 'rgba(255,210,63,.55)';
      ctx.lineWidth = 2;
      if (drag.active) ctx.setLineDash([4, 3]);
      ctx.strokeRect(sx(o.x), sy(o.y + s[1]), s[0] * ppb, s[1] * ppb);
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = 'rgba(255,210,63,.85)'; ctx.lineWidth = 1;
    ctx.strokeRect(sx(gx), sy(gy + 1), ppb, ppb);
    return;
  }
  if (t.id === 'erase'){
    const o = objAt(gx, gy);
    if (o){ const s = sizeOf(o); ctx.strokeStyle = COL.erase; ctx.lineWidth = 2; ctx.strokeRect(sx(o.x), sy(o.y + s[1]), s[0] * ppb, s[1] * ppb); }
    ctx.strokeStyle = 'rgba(255,77,94,.9)'; ctx.lineWidth = 2;
    ctx.strokeRect(sx(gx), sy(gy + 1), ppb, ppb);
    ctx.beginPath();
    ctx.moveTo(sx(gx) + ppb*0.28, sy(gy + 1) + ppb*0.28); ctx.lineTo(sx(gx) + ppb*0.72, sy(gy + 1) + ppb*0.72);
    ctx.moveTo(sx(gx) + ppb*0.72, sy(gy + 1) + ppb*0.28); ctx.lineTo(sx(gx) + ppb*0.28, sy(gy + 1) + ppb*0.72);
    ctx.stroke();
    return;
  }
  if (t.id === 'fake'){
    const o = objAt(gx, gy);
    if (o && o.t === 'block'){
      ctx.strokeStyle = '#7af5ff'; ctx.lineWidth = 2; ctx.setLineDash([5,4]);
      ctx.strokeRect(sx(o.x), sy(o.y + (o.h||1)), (o.w||1) * ppb, (o.h||1) * ppb);
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = 'rgba(122,245,255,.8)'; ctx.lineWidth = 1;
    ctx.strokeRect(sx(gx), sy(gy + 1), ppb, ppb);
    return;
  }
  if (t.id === 'block'){
    let rx, ry, rw, rh;
    if (drag.active && drag.mode === 'rect' && drag.start && drag.cur){
      rx = Math.min(drag.start.gx, drag.cur.gx); ry = Math.min(drag.start.gy, drag.cur.gy);
      rw = Math.abs(drag.cur.gx - drag.start.gx) + 1; rh = Math.abs(drag.cur.gy - drag.start.gy) + 1;
    } else { rx = gx; ry = gy; rw = 1; rh = 1; }
    ctx.fillStyle = 'rgba(122,245,255,.18)';
    ctx.fillRect(sx(rx), sy(ry + rh), rw * ppb, rh * ppb);
    ctx.strokeStyle = COL.blockEdge; ctx.lineWidth = 2;
    ctx.strokeRect(sx(rx), sy(ry + rh), rw * ppb, rh * ppb);
    return;
  }
  let ghost;
  if (t.id === 'gravDown') ghost = { t:'grav', x:gx, y:Math.max(0,gy), dir:-1, h:5 };
  else if (t.id === 'gravUp') ghost = { t:'grav', x:gx, y:Math.max(0,gy), dir:1, h:5 };
  else if (t.id === 'startpos') ghost = { t:'startpos', x:gx, y:Math.max(0,gy) };
  else ghost = makeObj(t.id, gx, gy) || makeObj(t.id, gx, 0);
  if (ghost){
    const prev = edOpacity; edOpacity = 0.5;
    drawObj(ghost);
    edOpacity = prev;
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(234,244,255,.5)'; ctx.lineWidth = 1;
  ctx.strokeRect(sx(gx), sy(gy + 1), ppb, ppb);
}
function drawInlinePlayer(P){
  if (P.dead) return;
  const skin = (P.mode === 'cube') ? PC.SKINS.cube[PC.G.skinCube] : (PC.SKINS.ship[PC.G.skinShip] || PC.SKINS.ship[0]);
  const cx = sx(P.x + S/2), cy = sy(P.y + S/2);
  const sz = S * C.BLOCK;
  const gs = sz * 3.0;
  ctx.globalAlpha = 0.55;
  ctx.drawImage(PC.Res.getGlow(skin.glow, 256), cx - gs/2, cy - gs/2, gs, gs);
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(P.dir || 1, P.grav);
  if (P.mode === 'cube')            PC.Res.drawCube(ctx, skin, sz, P.rot, P.sqx, P.sqy);
  else if (P.mode === 'ship')       PC.Res.drawShip(ctx, skin, sz, P.tilt);
  else if (P.mode === 'wave' && PC.Res.drawWave)   PC.Res.drawWave(ctx, skin, sz, P.rot);
  else if (P.mode === 'ufo' && PC.Res.drawUfo)     PC.Res.drawUfo(ctx, skin, sz, P.tilt);
  else if (P.mode === 'spider' && PC.Res.drawSpider) PC.Res.drawSpider(ctx, skin, sz, P.rot);
  else                              PC.Res.drawShip(ctx, skin, sz, P.tilt);
  ctx.restore();
}
function draw(time){
  ctx = PC.Render.ctx; W = PC.Render.W; H = PC.Render.H;
  PC.Render.resetTransform();
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0b1c34'); g.addColorStop(1, '#0a1426');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  drawGrid();
  drawGuides();
  drawTimelineBand();
  drawTrailEditor();
  for (const o of edObjs) drawObj(o);
  ctx.globalAlpha = 1;
  drawPlayheadAndMeta();
  if (cursor.inside) drawCursor();
  if (selObj){
    drawHandles(selObj);
    const gp = gearPos(selObj);
    ctx.save();
    ctx.fillStyle = 'rgba(13,32,62,.95)';
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(gp.x, gp.y, 12, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('⚙', gp.x, gp.y + 1);
    ctx.restore();
  }
  if (msgT > time){
    ctx.fillStyle = 'rgba(255,210,63,.95)';
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(msg, 12, BAND_TOP() + BAND_H() + 22);
  }
}
function drawInline(time){
  ctx = PC.Render.ctx; W = PC.Render.W; H = PC.Render.H;
  PC.Render.resetTransform();
  const P = PC.Player.P;
  const B = C.BLOCK;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0b1c34'); g.addColorStop(1, '#0a1426');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const ox = originX, oy = originY, oz = zoom, op = ppb;
  zoom = 1; ppb = B;
  originY = oy + (PC.G.camY || 0) * B;
  const ENTRY = (window.PC.CONFIG && PC.CONFIG.CAM_ENTRY != null) ? PC.CONFIG.CAM_ENTRY : 2;
  const spX = (PC.G.level && PC.G.level.spawn) ? PC.G.level.spawn.x : -4;
  const minLeft = (spX + S/2 + ENTRY) * ppb;
  const follow  = (P.x + S/2) * ppb - W * 0.28;
  originX = -Math.max(follow, minLeft);
  drawGrid();
  drawGuides();
  drawWaveInline();
  drawTrailEditor();
  const prev = edOpacity; edOpacity = 1;
  for (const o of edObjs) drawObj(o);
  edOpacity = prev;
  ctx.globalAlpha = 1;
  drawDbgLive();
  ctx.save();
  ctx.translate(originX, originY);
  PC.particles.draw(ctx);
  ctx.restore();
  drawInlinePlayer(P);
  originX = ox; originY = oy; zoom = oz; ppb = op;
  if (msgT > time){
    ctx.fillStyle = 'rgba(255,210,63,.95)';
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(msg, 12, BAND_TOP() + BAND_H() + 22);
  }
}
function flash(m){ msg = m; msgT = performance.now() / 1000 + 1.8; setCoords(); }
function updateCursor(e){
  if (e.target !== canvas && !drag.active){ canvas.style.cursor = ''; return; }
  const r = canvas.getBoundingClientRect();
  const px = e.clientX - r.left, py = e.clientY - r.top;
  cursor.px = px; cursor.py = py;
  cursor.gx = Math.floor((px - originX) / ppb);
  cursor.gy = Math.floor((originY - py) / ppb);
  cursor.inside = true;
  const inBand = (py >= BAND_TOP() && py <= BAND_TOP() + BAND_H());
  cursor.waveT = (inBand && edDuration > 0) ? Math.max(0, Math.min(edDuration, tFromPx(px))) : null;
  setCoords();
  if (selected === 'move'){
    const hh = selObj ? hitHandle(selObj, px, py) : null;
    if (hh === 't') canvas.style.cursor = 'ns-resize';
    else if (hh === 'r') canvas.style.cursor = 'ew-resize';
    else if (hh === 'tr') canvas.style.cursor = 'nwse-resize';
    else if (objAt(cursor.gx, cursor.gy)) canvas.style.cursor = 'move';
    else canvas.style.cursor = 'default';
  } else {
    canvas.style.cursor = 'crosshair';
  }
}
function onDown(e){
  if (PC.G.mode !== 'editor') return;
  if (modalOpen) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
  const r = canvas.getBoundingClientRect();
  const px = e.clientX - r.left, py = e.clientY - r.top;
  cursor.px = px; cursor.py = py;
  cursor.gx = Math.floor((px - originX) / ppb);
  cursor.gy = Math.floor((originY - py) / ppb);
  drag.fakeVal = null;
  if (e.button === 2 || e.button === 1){
    drag.active = true; drag.button = e.button; drag.mode = 'pan';
    drag.lastX = e.clientX; drag.lastY = e.clientY;
    return;
  }
  const t = curTool();
  if (t.id === 'move'){
    /* ✔ clic al engranaje = panel de ajustes */
    if (selObj){
      const gp = gearPos(selObj);
      if (near(px, py, gp.x, gp.y)){ openObjSettings(selObj); return; }
    }
    const hh = selObj ? hitHandle(selObj, px, py) : null;
    if (hh){
      drag.active = true; drag.button = 0; drag.mode = 'resize'; drag.handle = hh; drag.moving = selObj;
      drag.origX = selObj.x; drag.origY = selObj.y; drag.origW = selObj.w; drag.origH = selObj.h; drag.origR = selObj.r;
      setCoords(); return;
    }
    const o = objAt(cursor.gx, cursor.gy);
    if (!o){ selObj = null; return; }
    const already = (selObj === o);
    selObj = o;
    drag.active = true; drag.button = 0; drag.moving = o;
    drag.offGX = cursor.gx - o.x; drag.offGY = cursor.gy - o.y;
    drag.origX = o.x; drag.origY = o.y; drag.origW = o.w; drag.origH = o.h; drag.origR = o.r;
    if (already) drag.mode = 'move';
    else { drag.mode = 'select-pending'; drag.startGX = cursor.gx; drag.startGY = cursor.gy; }
    setCoords(); return;
  }
  selObj = null;
  if (t.id === 'block'){
    drag.active = true; drag.button = 0; drag.mode = 'rect';
    drag.start = { gx: cursor.gx, gy: cursor.gy };
    drag.cur = { gx: cursor.gx, gy: cursor.gy };
  } else if (t.id === 'erase'){
    drag.active = true; drag.button = 0; drag.mode = 'erase';
    eraseAt(cursor.gx, cursor.gy);
  } else {
    drag.active = true; drag.button = 0; drag.mode = 'paint';
    placeAt(cursor.gx, cursor.gy);
  }
  setCoords();
}
function onMove(e){
  if (PC.G.mode !== 'editor') return;
  updateCursor(e);
  if (!drag.active) return;
  if (drag.mode === 'pan'){
    originX += e.clientX - drag.lastX; originY += e.clientY - drag.lastY;
    drag.lastX = e.clientX; drag.lastY = e.clientY;
  } else if (drag.mode === 'rect'){
    drag.cur = { gx: cursor.gx, gy: cursor.gy };
  } else if (drag.mode === 'paint'){
    placeAt(cursor.gx, cursor.gy);
  } else if (drag.mode === 'erase'){
    eraseAt(cursor.gx, cursor.gy);
  } else if (drag.mode === 'select-pending'){
    if (cursor.gx !== drag.startGX || cursor.gy !== drag.startGY) drag.mode = 'move';
    else return;
  }
  if (drag.mode === 'move' && drag.moving){
    const o = drag.moving;
    o.x = cursor.gx - drag.offGX;
    o.y = Math.max(0, cursor.gy - drag.offGY);
  } else if (drag.mode === 'resize' && drag.moving){
    const o = drag.moving, h = drag.handle;
    if (o.t === 'block'){
      if (h === 'r' || h === 'tr') o.w = Math.max(1, cursor.gx - o.x + 1);
      if (h === 't' || h === 'tr') o.h = Math.max(1, cursor.gy + 1 - o.y);
    } else if (o.t === 'portal' || o.t === 'speed'){
      if (h === 't') o.h = Math.max(2, cursor.gy + 1 - o.y);
    } else if (o.t === 'grav'){
      if (h === 't') o.h = Math.max(2, cursor.gy + 1 - o.y);
    } else if (o.t === 'saw'){
      const wx = (cursor.px - originX) / ppb, wy = (originY - cursor.py) / ppb;
      const d = Math.hypot(wx - (o.x + 0.5), wy - (o.y + o.r));
      const rng = [0.5,1,1.5,2,2.5,3]; let best = rng[0], bd = 1e9;
      for (const v of rng){ const dd = Math.abs(v - d); if (dd < bd){ bd = dd; best = v; } }
      o.r = best;
    }
  }
}
function onUp(e){
  if (PC.G.mode !== 'editor') return;
  if (!drag.active) return;
  if (drag.mode === 'move' && drag.moving){
    const o = drag.moving;
    if (o.t === 'block'){
      let bad = false;
      for (let gx = o.x; gx < o.x + (o.w||1); gx++)
        for (let gy = o.y; gy < o.y + (o.h||1); gy++)
          if (isBlockCellExcluding(gx, gy, o)) bad = true;
      if (bad){ o.x = drag.origX; o.y = drag.origY; flash('Solapado con otro bloque'); }
    }
  }
  if (drag.mode === 'rect' && drag.start && drag.cur){
    const x0 = Math.min(drag.start.gx, drag.cur.gx), x1 = Math.max(drag.start.gx, drag.cur.gx);
    const y0 = Math.min(drag.start.gy, drag.cur.gy), y1 = Math.max(drag.start.gy, drag.cur.gy);
    placeBlockRect(x0, y0, x1, y1);
  }
  drag.active = false; drag.mode = null; drag.handle = null; drag.start = drag.cur = null; drag.moving = null;
  drag.fakeVal = null;
  try { canvas.releasePointerCapture(e.pointerId); } catch (er) {}
  setCoords();
}
function onWheel(e){
  if (PC.G.mode !== 'editor') return;
  e.preventDefault();
  const r = canvas.getBoundingClientRect();
  const px = e.clientX - r.left, py = e.clientY - r.top;
  if (e.ctrlKey || e.metaKey) zoomAt(px, py, e.deltaY < 0 ? 1.12 : 0.89);
  else if (e.shiftKey) originY -= e.deltaY;
  else originX -= (e.deltaX || e.deltaY);
}
function onLeave(){ cursor.inside = false; cursor.waveT = null; canvas.style.cursor = ''; }
function onCtx(e){ if (PC.G.mode === 'editor') e.preventDefault(); }
function onKey(e){
  if (PC.G.mode !== 'editor') return;
  if (modalOpen){ if (e.code === 'Escape'){ e.preventDefault(); closeModal(); } return; }
  if (e.code === 'Escape'){ e.preventDefault(); selObj = null; PC.Game.toMenu(); return; }
  if (e.code === 'Enter'){ e.preventDefault(); togglePlaytest(); return; }
  const di = ['Digit1','Digit2','Digit3','Digit4','Digit5'].indexOf(e.code);
  if (di >= 0){ e.preventDefault(); toggleCat(CATS[di]); return; }
  if (e.code === 'Delete' || e.code === 'Backspace'){
    if (selObj){ edObjs = edObjs.filter(o => o !== selObj); selObj = null; e.preventDefault(); }
    return;
  }
  if (e.code === 'BracketLeft'){ e.preventDefault(); nudgeSize(-1); return; }
  if (e.code === 'BracketRight'){ e.preventDefault(); nudgeSize(1); return; }
}
function nudgeSize(dir){
  const o = selObj || objAt(cursor.gx, cursor.gy);
  if (!o) return;
  if (o.t === 'saw'){
    const rng = [0.5,1,1.5,2,2.5,3]; let i = rng.indexOf(o.r); if (i < 0) i = 1;
    o.r = rng[PC.utils.clamp(i + dir, 0, rng.length - 1)];
  } else if (o.t === 'block'){
    o.h = Math.max(1, (o.h||1) + dir);
  } else if (o.t === 'portal' || o.t === 'speed' || o.t === 'grav'){
    o.h = Math.max(2, (o.h||3) + dir);
  }
}
function buildPalette(){
  elCats.innerHTML = '';
  for (const cat of CATS){
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ed-catbtn'; b.textContent = cat;
    b.title = 'Tecla ' + (CATS.indexOf(cat) + 1);
    b.addEventListener('click', () => toggleCat(cat));
    elCats.appendChild(b);
  }
  renderTools();
}
function toggleCat(cat){
  openCat = (openCat === cat) ? null : cat;
  if (PC.Audio && PC.Audio.sfx) PC.Audio.sfx.click();
  renderTools();
}
function renderTools(){
  const cats = elCats.querySelectorAll('.ed-catbtn');
  for (const n of cats) n.classList.toggle('active', n.textContent === openCat);
  elTools.innerHTML = '';
  elTools.style.display = openCat ? 'flex' : 'none';
  if (!openCat) return;
  for (const t of TOOLS){
    if (!t.palette || t.cat !== openCat) continue;
    const btn = document.createElement('button');
    btn.className = 'ed-tool'; btn.dataset.id = t.id; btn.title = t.label;
    const cv = document.createElement('canvas'); cv.width = 40; cv.height = 40;
    const sp = document.createElement('span'); sp.textContent = t.label;
    btn.appendChild(cv); btn.appendChild(sp);
    btn.addEventListener('click', () => select(t.id));
    paintIcon(cv, t.id);
    if (t.id === selected) btn.classList.add('active');
    elTools.appendChild(btn);
  }
}
function refreshEraseBtn(){
  if (elEraseBtn) elEraseBtn.classList.toggle('ed-danger', selected !== 'erase');
}
function select(id){
  selected = id;
  if (id !== 'erase') lastNonErase = id;
  if (id !== 'move') selObj = null;
  const nodes = elTools.querySelectorAll('.ed-tool');
  for (const n of nodes) n.classList.toggle('active', n.dataset.id === id);
  if (elTool) elTool.textContent = curTool().label;
  if (PC.Audio && PC.Audio.sfx) PC.Audio.sfx.click();
  refreshEraseBtn();
}
function triUp(g, cx, by, ay, col){ g.fillStyle = col; g.beginPath(); g.moveTo(cx - 12, by); g.lineTo(cx + 12, by); g.lineTo(cx, ay); g.closePath(); g.fill(); }
function capIcon(g, col, mode, txt){
  g.strokeStyle = col; g.lineWidth = 2.5; g.fillStyle = hexA(col, 0.2);
  rr(g, 14, 6, 12, 28, 6); g.fill(); g.stroke();
  g.fillStyle = col;
  if (mode === 'down' || mode === 'up'){ const d = mode === 'down' ? 1 : -1; for (const cy of [15, 24]){ g.beginPath(); g.moveTo(20, cy + 4*d); g.lineTo(16, cy - 3*d); g.lineTo(24, cy - 3*d); g.closePath(); g.fill(); } }
  if (txt){ g.font = '900 11px Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 20, 20); }
}
function paintIcon(cv, id){
  const g = cv.getContext('2d'); g.clearRect(0, 0, 40, 40); g.lineWidth = 2;
  if (PORTAL_TOOL_MODE[id] && window.PC.Portals && PC.Portals.paintIcon){
    PC.Portals.paintIcon(g, PORTAL_TOOL_MODE[id]);
    return;
  }
  switch (id){
    case 'block': g.fillStyle = COL.block; g.fillRect(8, 8, 24, 24); g.strokeStyle = COL.blockEdge; g.strokeRect(9, 9, 22, 22); break;
    case 'spike': triUp(g, 20, 30, 8, COL.spike); break;
    case 'spikeDown': triUp(g, 20, 8, 30, COL.spike); break;
    case 'saw': g.fillStyle = COL.saw; g.beginPath(); g.arc(20, 20, 12, 0, TAU); g.fill(); g.fillStyle = '#0e2240'; g.beginPath(); g.arc(20, 20, 4, 0, TAU); g.fill(); break;
    case 'orbY': case 'orbP': case 'orbR': { const col = C.ORB_COLORS[id === 'orbY' ? 'yellow' : id === 'orbP' ? 'pink' : 'red']; g.strokeStyle = col; g.beginPath(); g.arc(20, 20, 13, 0, TAU); g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(20, 20, 9, 0, TAU); g.fill(); break; }
    case 'orbGU': case 'orbGD': { const col = id === 'orbGU' ? '#5e9dff' : '#ff5edb'; const up = id === 'orbGU'; g.strokeStyle = col; g.beginPath(); g.arc(20, 20, 13, 0, TAU); g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(20, 20, 9, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); if (up){ g.moveTo(20, 13); g.lineTo(15, 20); g.lineTo(25, 20); } else { g.moveTo(20, 27); g.lineTo(15, 20); g.lineTo(25, 20); } g.closePath(); g.fill(); break; }
    case 'padY': case 'padP': { const col = C.PAD_COLORS[id === 'padY' ? 'yellow' : 'pink']; g.fillStyle = col; rr(g, 8, 22, 24, 8, 4); g.fill(); g.fillStyle = '#13233f'; g.beginPath(); g.moveTo(20, 12); g.lineTo(14, 20); g.lineTo(26, 20); g.closePath(); g.fill(); break; }
    case 'padGU': case 'padGD': { const col = id === 'padGU' ? '#5e9dff' : '#ff5edb'; const up = id === 'padGU'; g.fillStyle = col; rr(g, 8, 24, 24, 8, 4); g.fill(); g.fillStyle = '#fff'; g.beginPath(); if (up){ g.moveTo(20, 10); g.lineTo(14, 18); g.lineTo(26, 18); } else { g.moveTo(20, 20); g.lineTo(14, 12); g.lineTo(26, 12); } g.closePath(); g.fill(); break; }
    case 'coin': g.fillStyle = COL.coin; g.beginPath(); g.arc(20, 20, 10, 0, TAU); g.fill(); g.strokeStyle = '#b8860b'; g.stroke(); break;
    case 'gravDown': capIcon(g, COL.grav, 'down'); break;
    case 'gravUp':  capIcon(g, COL.grav, 'up'); break;
    case 'spd05': capIcon(g, C.SPEED_COLORS['0.5'], 't', '.5'); break;
    case 'spd1': capIcon(g, C.SPEED_COLORS['1'], 't', '1'); break;
    case 'spd2': capIcon(g, C.SPEED_COLORS['2'], 't', '2'); break;
    case 'spd3': capIcon(g, C.SPEED_COLORS['3'], 't', '3'); break;
    case 'fake': g.setLineDash([4,3]); g.strokeStyle = COL.blockEdge; g.lineWidth = 2; g.strokeRect(8, 8, 24, 24); g.setLineDash([]); g.fillStyle = 'rgba(122,245,255,.9)'; g.font = '900 14px Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('F', 20, 21); break;
    case 'startpos': g.strokeStyle = COL.start; g.lineWidth = 2; g.beginPath(); g.moveTo(14, 32); g.lineTo(14, 14); g.stroke(); g.fillStyle = COL.start; g.beginPath(); g.moveTo(14, 14); g.lineTo(27, 18); g.lineTo(14, 22); g.closePath(); g.fill(); g.strokeRect(11, 24, 18, 12); break;
    case 'move': {
      g.strokeStyle = COL.move; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(20, 9); g.lineTo(20, 31); g.moveTo(9, 20); g.lineTo(31, 20); g.stroke();
      g.fillStyle = COL.move;
      g.beginPath(); g.moveTo(20, 7); g.lineTo(16, 13); g.lineTo(24, 13); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(20, 33); g.lineTo(16, 27); g.lineTo(24, 27); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(7, 20); g.lineTo(13, 16); g.lineTo(13, 24); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(33, 20); g.lineTo(27, 16); g.lineTo(27, 24); g.closePath(); g.fill();
      break;
    }
    case 'erase': g.strokeStyle = COL.erase; g.lineWidth = 4; g.beginPath(); g.moveTo(12, 12); g.lineTo(28, 28); g.moveTo(28, 12); g.lineTo(12, 28); g.stroke(); break;
  }
}
function setCoords(){
  if (!elCoords) return;
  let s = `x:${cursor.gx} y:${cursor.gy} · zoom ${Math.round(zoom*100)}% · ${edObjs.length} objs · ${effectiveDuration().toFixed(1)}s`;
  if (cursor.waveT != null) s += ` · ♪ ${fmt(cursor.waveT)}`;
  elCoords.textContent = s;
}
function showOverlay(v){
  if (elEditor) elEditor.classList.toggle('hidden', !v);
  if (!v) canvas.style.cursor = '';
}
function makeEdBtn(text, extraCls, fn, title){
  const b = document.createElement('button');
  b.className = 'ed-btn' + (extraCls ? ' ' + extraCls : '');
  b.type = 'button'; b.textContent = text;
  b.style.flexShrink = '0'; b.style.whiteSpace = 'nowrap';
  if (title) b.title = title;
  b.addEventListener('click', fn);
  return b;
}
function setOpacityPct(pct, from){
  pct = clamp(Math.round(pct), 0, 100);
  edOpacity = pct / 100;
  if (from !== 'range' && elOpacRange) elOpacRange.value = pct;
  if (from !== 'num' && elOpacNum) elOpacNum.value = pct;
  try { localStorage.setItem(OPKEY, String(pct)); } catch (e) {}
}
function ensureStyles(){
  if (document.getElementById('ed-extra-style')) return;
  const st = document.createElement('style');
  st.id = 'ed-extra-style';
  st.textContent =
    '.ed-opac{display:flex;align-items:center;gap:6px;background:rgba(10,25,50,.55);border:2px solid var(--panel-edge);border-radius:9px;padding:3px 8px}' +
    '.ed-opac .ed-opac-ico{font-size:.95rem;line-height:1}' +
    '.ed-opac-range{-webkit-appearance:none;appearance:none;width:84px;height:6px;border-radius:6px;background:linear-gradient(90deg, rgba(234,244,255,.18), var(--cyan));outline:none;cursor:pointer}' +
    '.ed-opac-range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:15px;height:15px;border-radius:50%;background:#fff;border:2px solid #13233f;box-shadow:0 1px 4px rgba(0,0,0,.5);cursor:pointer}' +
    '.ed-opac-range::-moz-range-thumb{width:13px;height:13px;border-radius:50%;background:#fff;border:2px solid #13233f;cursor:pointer}' +
    '.ed-opac-num{width:46px;font:700 12px ui-monospace,monospace;color:var(--ink);text-align:center;background:rgba(10,25,50,.8);border:1px solid var(--panel-edge);border-radius:6px;padding:2px 3px}' +
    '.ed-opac-num:focus{border-color:var(--cyan);outline:none}' +
    '#ed-cats{display:flex;gap:6px;flex-wrap:wrap}' +
    '.ed-catbtn{font-family:var(--display);font-size:.68rem;letter-spacing:.1em;color:var(--ink);background:rgba(20,48,89,.9);border:2px solid var(--panel-edge);border-radius:20px;padding:.5em 1.1em;cursor:pointer;transition:all .12s ease}' +
    '.ed-catbtn:hover{border-color:var(--cyan);color:#fff}' +
    '.ed-catbtn.active{background:linear-gradient(180deg,var(--cyan),#1f8fff);color:#13233f;border-color:#13233f;box-shadow:0 0 14px rgba(53,224,255,.4)}' +
    '#ed-tools{padding:2px 0 4px}' +
    '.ed-fab-wrap{position:fixed;right:24px;bottom:116px;z-index:9;display:flex;flex-direction:column;align-items:center;gap:12px;pointer-events:auto}' +
    '.ed-fab{width:84px;height:84px;border-radius:50%;border:3px solid #10240a;cursor:pointer;background:radial-gradient(circle at 35% 28%, #e3ff9a, var(--lime) 52%, #3fd44a 100%);box-shadow:0 7px 0 #10240a, 0 0 0 0 rgba(182,255,63,.6);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;animation:ed-fab-pulse 1.8s ease-in-out infinite;transition:transform .12s ease, filter .12s ease}' +
    '.ed-fab:hover{transform:scale(1.09) translateY(-2px);filter:brightness(1.09)}' +
    '.ed-fab:active{transform:scale(.95) translateY(2px);box-shadow:0 2px 0 #10240a}' +
    '.ed-fab svg{width:30px;height:30px;fill:#10240a;margin-left:3px;filter:drop-shadow(0 1px 0 rgba(255,255,255,.4))}' +
    '.ed-fab small{font:800 9px var(--display);color:#10240a;letter-spacing:.08em}' +
    '.ed-fab.stop{background:radial-gradient(circle at 35% 28%, #ffb3b9, var(--red) 52%, #c0263a 100%);border-color:#5a0e18;box-shadow:0 7px 0 #5a0e18, 0 0 0 0 rgba(255,77,94,.6)}' +
    '.ed-fab.stop:hover{filter:brightness(1.12);box-shadow:0 7px 0 #5a0e18, 0 0 30px 7px rgba(255,77,94,.4)}' +
    '.ed-fab.stop svg{fill:#1a0608}' +
    '.ed-fab.stop small{color:#1a0608}' +
    '@keyframes ed-fab-pulse{0%,100%{box-shadow:0 7px 0 #10240a,0 0 0 0 rgba(182,255,63,.5)}50%{box-shadow:0 7px 0 #10240a,0 0 30px 7px rgba(182,255,63,.32)}}' +
    '.ed-fab-chips{display:flex;gap:7px}' +
    '.ed-chip{font:700 11px ui-monospace,Menlo,Consolas,monospace;color:var(--ink);background:rgba(13,32,62,.92);border:2px solid var(--panel-edge);border-radius:20px;padding:6px 11px;cursor:pointer;display:flex;align-items:center;gap:6px;transition:transform .1s ease, border-color .12s ease, color .12s ease, box-shadow .12s ease}' +
    '.ed-chip:hover{border-color:var(--cyan);color:#fff;transform:translateY(-1px)}' +
    '.ed-chip .dot{width:8px;height:8px;border-radius:50%;background:#5a739c;transition:background .15s ease, box-shadow .15s ease}' +
    '.ed-chip.on{border-color:var(--cyan);color:var(--cyan);box-shadow:0 0 14px rgba(53,224,255,.3)}' +
    '.ed-chip.on .dot{background:var(--cyan);box-shadow:0 0 8px var(--cyan)}' +
    '.ed-chip-x{color:#ffd0d4;border-color:#7a2230}' +
    '.ed-chip-x:hover{border-color:var(--red);color:#fff;background:rgba(120,20,30,.5)}' +
    '.ed-fab-pop{animation:ed-pop .4s cubic-bezier(.2,1.6,.4,1) both}' +
    '@keyframes ed-pop{from{transform:scale(0) rotate(-25deg);opacity:0}to{transform:scale(1) rotate(0);opacity:1}}';
  document.head.appendChild(st);
}
function buildEditorDOM(){
  ensureStyles();
  let ed = document.getElementById('editor');
  if (!ed){ ed = document.createElement('div'); ed.id = 'editor'; document.body.appendChild(ed); }
  ed.className = 'hidden';
  ed.style.position = 'fixed'; ed.style.inset = '0'; ed.style.zIndex = '8';
  ed.style.pointerEvents = 'none';
  ed.innerHTML = '';
  elEditor = ed;
  const tb = document.createElement('div');
  tb.className = 'ed-toolbar';
  tb.style.display = 'flex'; tb.style.alignItems = 'center'; tb.style.justifyContent = 'space-between';
  tb.style.gap = '10px'; tb.style.flexWrap = 'wrap'; tb.style.padding = '8px 12px';
  tb.style.pointerEvents = 'auto';
  elToolbar = tb;
  const left = document.createElement('div');
  left.className = 'ed-left';
  left.style.display = 'flex'; left.style.alignItems = 'center'; left.style.gap = '8px'; left.style.flexWrap = 'wrap';
  left.appendChild(makeEdBtn('← MENU', '', () => PC.Game.toMenu(), 'Volver al menu principal'));
  left.appendChild(makeEdBtn('📂 CARGAR', '', openLoadModal, 'Cargar un nivel principal o un borrador'));
  left.appendChild(makeEdBtn('💾 GUARDAR', '', openSaveModal, 'Guardar borrador en este navegador'));
  left.appendChild(makeEdBtn('📤 EXPORTAR', '', openExportModal, 'Copiar el nivel como texto para level.js'));
  left.appendChild(makeEdBtn('⚙ AJUSTES', '', openSettingsModal, 'Duracion, BPM y musica del nivel'));
  const title = document.createElement('span');
  title.className = 'ed-title'; title.textContent = 'EDITOR';
  left.appendChild(title);
  const center = document.createElement('div');
  center.className = 'ed-center';
  center.style.display = 'flex'; center.style.alignItems = 'center'; center.style.justifyContent = 'center';
  center.style.gap = '10px'; center.style.minWidth = '0';
  const tw = document.createElement('span');
  tw.className = 'ed-toolwrap';
  tw.style.overflow = 'hidden'; tw.style.textOverflow = 'ellipsis'; tw.style.whiteSpace = 'nowrap'; tw.style.minWidth = '0';
  tw.innerHTML = 'Herramienta: <b id="ed-tool">PINCHO</b> · <span style="color:var(--ink-dim)">1-5 categorías · MOVER: clic = seleccionar · ⚙ = ajustes</span>';
  elTool = tw.querySelector('#ed-tool');
  center.appendChild(tw);
  const right = document.createElement('div');
  right.className = 'ed-right';
  right.style.display = 'flex'; right.style.alignItems = 'center'; right.style.gap = '8px'; right.style.flexWrap = 'wrap';
  right.appendChild(makeEdBtn('−', '', () => zoomCenter(0.8), 'Alejar'));
  right.appendChild(makeEdBtn('+', '', () => zoomCenter(1.25), 'Acercar'));
  const jugar = makeEdBtn('▶ JUGAR', 'ed-accent', playNormalFromEditor, 'Jugar en modo normal (pantalla completa)');
  jugar.style.fontWeight = '900';
  jugar.style.boxShadow = '0 0 14px rgba(182,255,63,.45), 0 3px 0 #10240a';
  right.appendChild(jugar);
  const opac = document.createElement('div');
  opac.className = 'ed-opac';
  opac.title = 'Opacidad de los objetos (solo se ve en el editor; JUGAR/PROBAR siempre al 100%)';
  const opacIco = document.createElement('span'); opacIco.className = 'ed-opac-ico'; opacIco.textContent = '◐';
  elOpacRange = document.createElement('input'); elOpacRange.type = 'range'; elOpacRange.min = 0; elOpacRange.max = 100; elOpacRange.className = 'ed-opac-range';
  elOpacNum = document.createElement('input'); elOpacNum.type = 'number'; elOpacNum.min = 0; elOpacNum.max = 100; elOpacNum.className = 'ed-opac-num';
  elOpacRange.addEventListener('input', () => setOpacityPct(+elOpacRange.value, 'range'));
  elOpacNum.addEventListener('input', () => { if (elOpacNum.value !== '') setOpacityPct(+elOpacNum.value, 'num'); });
  elOpacNum.addEventListener('change', () => setOpacityPct(+elOpacNum.value || 0, 'num'));
  opac.appendChild(opacIco); opac.appendChild(elOpacRange); opac.appendChild(elOpacNum);
  right.appendChild(opac);
  elEraseBtn = makeEdBtn('🧹 BORRAR', 'ed-danger', () => { if (selected === 'erase') select(lastNonErase || 'spike'); else select('erase'); }, 'Borrar objetos (toggle). Tambien arrastrando.');
  right.appendChild(elEraseBtn);
  right.appendChild(makeEdBtn('🗑 LIMPIAR', 'ed-danger', () => { if (confirm('Borrar todo el nivel del editor?')) { edObjs.length = 0; selObj = null; setCoords(); } }, 'Vaciar el lienzo'));
  tb.appendChild(left); tb.appendChild(center); tb.appendChild(right);
  const pal = document.createElement('div');
  pal.className = 'ed-palette';
  pal.style.pointerEvents = 'auto';
  pal.style.height = 'auto';
  pal.style.flexDirection = 'column';
  pal.style.alignItems = 'stretch';
  pal.style.gap = '6px';
  pal.style.padding = '6px 10px';
  elCats = document.createElement('div');
  elCats.id = 'ed-cats';
  elTools = document.createElement('div');
  elTools.id = 'ed-tools';
  pal.appendChild(elCats); pal.appendChild(elTools);
  elCoords = document.createElement('div');
  elCoords.id = 'ed-coords'; elCoords.className = 'ed-coords';
  elCoords.style.pointerEvents = 'none';
  const fabWrap = document.createElement('div');
  fabWrap.className = 'ed-fab-wrap ed-fab-pop';
  fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'ed-fab';
  fab.title = 'PROBAR en el editor (Enter)';
  fab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><small>PROBAR</small>';
  fabSvgPath = fab.querySelector('svg path');
  fabLabel = fab.querySelector('small');
  fab.addEventListener('click', togglePlaytest);
  const chips = document.createElement('div');
  chips.className = 'ed-fab-chips';
  elChipTrail = document.createElement('button');
  elChipTrail.type = 'button'; elChipTrail.className = 'ed-chip off';
  elChipTrail.title = 'Mostrar / ocultar el rastro de tus jugadas';
  elChipTrail.innerHTML = '<span class="dot"></span>🧭 sin rastro';
  elChipTrail.addEventListener('click', toggleTrail);
  elChipClear = document.createElement('button');
  elChipClear.type = 'button'; elChipClear.className = 'ed-chip ed-chip-x';
  elChipClear.title = 'Limpiar el rastro';
  elChipClear.textContent = '✕ rastro';
  elChipClear.addEventListener('click', clearTrail);
  chips.appendChild(elChipTrail); chips.appendChild(elChipClear);
  fabWrap.appendChild(fab); fabWrap.appendChild(chips);
  ed.appendChild(tb); ed.appendChild(pal); ed.appendChild(elCoords); ed.appendChild(fabWrap);
}
function recomputeBand(){
  if (elCoords) elCoords.style.top = (BAND_TOP() + BAND_H() + 6) + 'px';
}
function ensureMenuButton(){
  btnEditor = document.getElementById('btn-editor');
  if (!btnEditor){
    btnEditor = document.createElement('button');
    btnEditor.id = 'btn-editor';
    btnEditor.className = 'btn btn-editor';
    btnEditor.type = 'button';
    btnEditor.textContent = '🛠 EDITOR';
    const mp = document.querySelector('.menu-play');
    const play = document.getElementById('btn-play');
    if (mp) mp.appendChild(btnEditor);
    else if (play && play.parentNode) play.parentNode.insertBefore(btnEditor, play.nextSibling);
    else { const mi = document.querySelector('.menu-inner'); if (mi) mi.appendChild(btnEditor); }
  }
  if (!btnEditor.dataset.bound){
    btnEditor.dataset.bound = '1';
    btnEditor.addEventListener('click', () => openFromMenu());
  }
}
function trailCounts(){
  const t = edTrail;
  if (!t) return { runs:0, deaths:0 };
  let runs = 0; for (const r of t.runs) if (r.length > 1) runs++;
  return { runs, deaths: t.deaths.length };
}
function refreshFabChip(){
  if (!elChipTrail) return;
  if (!edTrail || !edTrailVisible){
    elChipTrail.classList.remove('on'); elChipTrail.classList.add('off');
    elChipTrail.innerHTML = '<span class="dot"></span>🧭 ' + (edTrail ? 'oculto' : 'sin rastro');
  } else {
    const c = trailCounts();
    elChipTrail.classList.add('on'); elChipTrail.classList.remove('off');
    elChipTrail.innerHTML = '<span class="dot"></span>🧭 ' + c.runs + ' · 💀 ' + c.deaths;
  }
}
function refreshFab(){
  if (!fab || !fabSvgPath || !fabLabel) return;
  const playing = !!(PC.G.inlinePlay && PC.G.mode === 'playing');
  if (playing){
    fabSvgPath.setAttribute('d', 'M6 4h4v16H6zM14 4h4v16h-4z');
    fabLabel.textContent = 'STOP';
    fab.title = 'Detener la prueba (Enter)';
    fab.classList.add('stop');
  } else {
    fabSvgPath.setAttribute('d', 'M8 5v14l11-7z');
    fabLabel.textContent = 'PROBAR';
    fab.title = 'PROBAR en el editor (Enter)';
    fab.classList.remove('stop');
  }
}
function toggleTrail(){
  if (!edTrail){ flash('Todavía no hay rastro: dale PROBAR y recoré el nivel.'); return; }
  edTrailVisible = !edTrailVisible;
  refreshFabChip();
  flash(edTrailVisible ? 'Rastro visible' : 'Rastro oculto');
}
function clearTrail(){
  edTrail = null; edTrailVisible = true;
  refreshFabChip();
  flash('Rastro limpiado');
}
function guardarRastroDesdeDbg(){
  const dbg = PC.G.dbg;
  if (!dbg) return;
  const runs = []; for (const r of dbg.runs) if (r.length > 1) runs.push(r.slice());
  edTrail = { runs, deaths: dbg.deaths.slice() };
  edTrailVisible = true;
  const c = trailCounts();
  if (c.runs || c.deaths) flash('🧭 Rastro: ' + c.runs + ' recorrido(s), ' + c.deaths + ' caida(s).');
}
function openFromMenu(){
  PC.G._playLevel = PC.G.level;
  PC.G._playIndex = PC.G.levelIndex;
  PC.G.fromEditor = false;
  PC.G.inlinePlay = false;
  PC.G.mode = 'editor';
  PC.Audio.unlock();
  PC.Audio.Music.stop();
  PC.particles.clear();
  PC.Player.reset();
  PC.UI.hideMenu();
  PC.UI.hideHUD();
  showOverlay(true);
  resetView(); setCoords(); refreshFabChip();
  refreshFab();
  requestAnimationFrame(recomputeBand);
}
function closeToMenu(){
  closeModal(); previewPause();
  PC.G.level = PC.G._playLevel || PC.G.level;
  PC.G.levelIndex = (PC.G._playIndex != null) ? PC.G._playIndex : PC.G.levelIndex;
  PC.Res.bakeLevel(PC.G.level);
  PC.G.fromEditor = false;
  PC.G.inlinePlay = false;
  PC.G.mode = 'menu';
  showOverlay(false);
  PC.Audio.Music.playMenu();
  PC.particles.clear();
  PC.Player.reset();
  PC.UI.hideHUD(); PC.UI.hidePause(); PC.UI.hideVictory();
  PC.UI.showMenu();
  refreshFab();
}
function returnFromPlaytest(){
  closeModal();
  guardarRastroDesdeDbg();
  refreshFabChip();
  PC.G.level = PC.G._playLevel || PC.G.level;
  PC.G.levelIndex = (PC.G._playIndex != null) ? PC.G._playIndex : PC.G.levelIndex;
  PC.Res.bakeLevel(PC.G.level);
  PC.G.fromEditor = false;
  PC.G.inlinePlay = false;
  PC.G.mode = 'editor';
  PC.Audio.Music.stop();
  PC.particles.clear();
  PC.Player.reset();
  PC.UI.hideHUD(); PC.UI.hidePause(); PC.UI.hideVictory();
  showOverlay(true); setCoords();
  refreshFab();
  requestAnimationFrame(recomputeBand);
}
function stopPlaytest(){
  if (!(PC.G.inlinePlay && PC.G.mode === 'playing')) return;
  guardarRastroDesdeDbg();
  PC.G.mode = 'editor';
  PC.G.inlinePlay = false;
  PC.G.dbg = null;
  PC.Audio.Music.stop();
  PC.particles.clear();
  PC.Player.reset();
  PC.UI.hideHUD();
  PC.UI.hidePause();
  PC.UI.hideVictory();
  refreshFab();
  refreshFabChip();
  setCoords();
}
function enterPlaytest(){
  closeModal(); previewPause();
  selObj = null;
  refreshFabChip();
  const lvl = buildLevel();
  PC.G.level = lvl;
  PC.G.levelIndex = 9999;
  PC.Res.bakeLevel(lvl);
  PC.Audio.setBpm(lvl.bpm || 128);
  PC.Game.startPlaytest();
  refreshFab();
}
function togglePlaytest(){
  if (PC.G.inlinePlay && PC.G.mode === 'playing') stopPlaytest();
  else enterPlaytest();
}
function playNormalFromEditor(){
  closeModal(); previewPause();
  selObj = null;
  edTrail = null;
  refreshFabChip();
  const lvl = buildLevel();
  PC.G.level = lvl;
  PC.G.levelIndex = 9999;
  PC.Res.bakeLevel(lvl);
  PC.Audio.setBpm(lvl.bpm || 128);
  PC.Game.startPlaytestNormal();
}
function init(){
  canvas = document.getElementById('game');
  if (!canvas) return;
  try {
    const raw = localStorage.getItem(OPKEY);
    edOpacity = (raw === null) ? 1 : clamp(parseInt(raw, 10) || 0, 0, 100) / 100;
  } catch (e) { edOpacity = 1; }
  try { buildEditorDOM(); } catch (e) { console.warn('editor buildEditorDOM:', e); }
  try { ensureMenuButton(); } catch (e) { console.warn('editor ensureMenuButton:', e); }
  try { buildPalette(); select('spike'); } catch (e) { console.warn('editor palette:', e); }
  setOpacityPct(Math.round(edOpacity * 100));
  canvas.addEventListener('pointerdown', onDown, { capture: true });
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', onCtx);
  window.addEventListener('keydown', onKey);
  window.addEventListener('resize', recomputeBand);
  resetView(); setCoords(); refreshEraseBtn(); refreshFabChip();
  refreshFab();
  requestAnimationFrame(recomputeBand);
}
return {
  init, draw, drawInline, showOverlay,
  openFromMenu, closeToMenu, returnFromPlaytest,
  getPlaytestMusic,
};
})();