/* ════════════════════════════════════════════
PROYECTO CUBO · player.js  [CONSOLIDADO ESTABLE]
· MÚSICA EN RAÍZ: shim del constructor Audio (solo nombre de archivo).
· CÁMARA estilo GD: quieta al inicio, follow al llegar a ~1/3.
· ORBES click-only: mantener apretado NO los activa.
· ORBES/PADS de gravedad (gUp azul / gDown fucsia).
· FAKE: bloques con fake:true se atraviesan.
· ROTACIÓN: colisión de bloques/pinchos rotados.
· Mantiene: 6 modos, triggers COL/CAM, show/hide, pads, speed, grav.
════════════════════════════════════════════ */
window.PC = window.PC || {};

/* ── SHIM DE RUTAS DE AUDIO (mp3 al lado del index) ── */
(function(){
  try {
    var desc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src');
    if (!desc) return;
    var Orig = window.Audio;
    function RootAudio(){
      var el = new Orig();
      try {
        Object.defineProperty(el, 'src', {
          get: function(){ return desc.get.call(el); },
          set: function(v){
            if (typeof v === 'string' && !/^(blob:|data:|https?:)/.test(v)){
              v = v.split('/').pop();
            }
            desc.set.call(el, v);
          }
        });
      } catch (e) {}
      return el;
    }
    RootAudio.prototype = Orig.prototype;
    window.Audio = RootAudio;
  } catch (e) {}
})();

PC.Player = (function(){
'use strict';
const C = PC.CONFIG, U = PC.utils;
const CUBE_ROT_SPEED = 3.9, CUBE_SNAP_SPEED = 18;
const CUBE_COYOTE_FRAMES = 1, CUBE_JUMP_BUFFER = 1;
const CAM_MARGIN = 4, CAM_SPEED = 90, CAM_SPEED_SHIP = 120;
const CAM_X_FRAC = (C.CAM_X_FRAC != null) ? C.CAM_X_FRAC : 0.35;
const CAM_ENTRY  = (C.CAM_ENTRY  != null) ? C.CAM_ENTRY  : 2;
const P = {
  x:0, y:0, vx:C.SPEED, vy:0, py:0,
  mode:'cube', grounded:true, grav:1, dir:1,
  rot:0, tilt:0, sqx:1, sqy:1, dead:false,
  trail:[], _trailTick:0, _dbgTick:0, _dustAcc:0,
  _wasGrounded:true, _prevHeld:false, _slide:false,
  jumping:false, canJump:true, hasJumped:false,
  jumpPressed:false, jumpHeld:false, jumpReleased:false,
  _coyote:0, _jumpBuf:0,
};
const S = C.PLAYER_SIZE;
const DBG_MAX_RUNS = 2, DBG_MAX_PTS = 700;
function contactY(){ return (P.grav === 1) ? P.y : (P.y + S); }
function orbCol(o){
  return o.col || (C.ORB_COLORS && C.ORB_COLORS[o.color]) ||
    (o.color === 'gUp' ? '#5e9dff' : o.color === 'gDown' ? '#ff5edb' : '#ffd23f');
}
function padCol(p){
  return p.col || (C.PAD_COLORS && C.PAD_COLORS[p.color]) ||
    (p.color === 'gUp' ? '#5e9dff' : p.color === 'gDown' ? '#ff5edb' : '#ffd23f');
}
/* ── rotación ── */
function rotPt(px, py, cx, cy, rad){
  const c = Math.cos(rad), s = Math.sin(rad);
  const dx = px - cx, dy = py - cy;
  return [cx + dx*c - dy*s, cy + dx*s + dy*c];
}
function hitRect(b){
  const r = ((b.rot % 360) + 360) % 360;
  if (!r || r === 180) return { x:b.x, y:b.y, w:b.w, h:b.h };
  const cx = b.x + b.w/2, cy = b.y + b.h/2;
  if (r === 90 || r === 270) return { x:cx - b.h/2, y:cy - b.w/2, w:b.h, h:b.w };
  const rad = r * Math.PI/180, c = Math.abs(Math.cos(rad)), s = Math.abs(Math.sin(rad));
  const w = b.w*c + b.h*s, h = b.w*s + b.h*c;
  return { x:cx - w/2, y:cy - h/2, w, h };
}
/* ── cámara GD: clamp de inicio ── */
function camMinX(){
  const lvl = PC.G.level;
  const sp = (lvl && lvl.spawn) ? lvl.spawn.x : -4;
  return sp + S/2 + CAM_ENTRY;
}
function camTargetX(){
  const w = (PC.Render && PC.Render.W) ? PC.Render.W : 800;
  const frac = (P.dir === -1) ? (1 - CAM_X_FRAC) : CAM_X_FRAC;
  const follow = P.x + S/2 - (w * frac) / C.BLOCK;
  return Math.max(follow, camMinX());
}
function reset(){
  const lvl = PC.G.level;
  P.x = lvl.spawn.x; P.y = lvl.spawn.y;
  P.vx = C.SPEED; P.vy = 0; P.py = P.y;
  P.mode = 'cube'; P.grounded = true; P.grav = 1; P.dir = 1;
  P.rot = 0; P.tilt = 0; P.sqx = 1; P.sqy = 1; P.dead = false;
  P.trail.length = 0;
  P._dustAcc = 0; P._wasGrounded = true; P._prevHeld = false; P._dbgTick = 0;
  P._slide = false;
  P.jumping = false; P.canJump = true; P.hasJumped = false;
  P.jumpPressed = false; P.jumpHeld = false; P.jumpReleased = false;
  P._coyote = 0; P._jumpBuf = 0;
  for (const pt of lvl.portals) pt._used = false;
  for (const c of lvl.colors) c._used = false;
  for (const c of lvl.cams) c._used = false;
  PC.G.bgColor = lvl.bg || '#0b1c34';
  PC.G.camZoom = 1;
  PC.G.progress = 0; PC.G.camX = camTargetX(); PC.G.camY = 0;
}
function step(dt){
  if (PC.G.mode !== 'playing') return;
  const lvl = PC.G.level;
  const held = PC.Input.held;
  const jp = held && !P._prevHeld;
  const jr = !held && P._prevHeld;
  P.jumpHeld = held; P.jumpPressed = jp; P.jumpReleased = jr;
  const bufMax = CUBE_JUMP_BUFFER;
  if (jp) P._jumpBuf = bufMax;
  else if (P._jumpBuf > 0) P._jumpBuf--;
  P.py = P.y;
  P.x += P.vx * P.dir * dt;
  const groundedStart = P.grounded;
  if      (P.mode === 'cube')   PC.CubeFeel.air(P, dt, groundedStart, held, jp);
  else if (P.mode === 'ship')   PC.ShipFeel.air(P, dt);
  else if (P.mode === 'wave')   PC.WaveFeel.air(P, dt);
  else if (P.mode === 'ball')   PC.BallFeel.air(P, dt, groundedStart, jp);
  else if (P.mode === 'ufo')    PC.UfoFeel.air(P, dt, jp);
  else if (P.mode === 'spider') PC.SpiderFeel.air(P, dt, jp);
  if (P.y < C.OUT_BOTTOM || P.y > C.OUT_TOP){ die(); return; }
  P.grounded = false;
  collideBlocks(lvl);
  if (!P.dead) collideHazards(lvl);
  if (!P.dead) collidePickups(lvl);
  if (!P.dead) collideTriggers(lvl, jp);
  if (P.dead) return;
  if (P.mode === 'cube') PC.CubeFeel.settle(P, dt);
  else if (P.mode === 'ball') PC.BallFeel.settle(P, dt);
  if (P.mode === 'wave' && P._slide){ P.rot = 0; P.tilt = 0; }
  P.sqx = U.approach(P.sqx, 1, dt * 5);
  P.sqy = U.approach(P.sqy, 1, dt * 5);
  if (P.grounded && (P.mode === 'cube' || P.mode === 'ball')){
    P._dustAcc += dt;
    if (P._dustAcc > 0.06){ P._dustAcc = 0; PC.particles.dust(P.x * C.BLOCK, -contactY() * C.BLOCK); }
  }
  if (P.grounded && !P._wasGrounded){
    P.sqx = 1.22; P.sqy = 0.78;
    PC.particles.dust((P.x + S/2) * C.BLOCK, -contactY() * C.BLOCK);
  }
  P._wasGrounded = P.grounded;
  const waveMode = (P.mode === 'wave');
  if ((P._trailTick++ & (waveMode ? 1 : 3)) === 0){
    P.trail.push({ x:(P.x + S/2) * C.BLOCK, y:(P.y + S/2) * C.BLOCK });
    const maxLen = waveMode ? C.TRAIL_LEN * 2 : C.TRAIL_LEN;
    while (P.trail.length > maxLen) P.trail.shift();
  }
  if (PC.G.fromEditor && PC.G.dbg && PC.G.dbg.enabled){
    if ((P._dbgTick++ & 7) === 0){
      const run = PC.G.dbg.runs[PC.G.dbg.runs.length - 1];
      if (run && run.length < DBG_MAX_PTS) run.push({ x:P.x + S/2, y:P.y + S/2 });
    }
  }
  PC.G.camX = camTargetX();
  let tgt;
  if (P.mode === 'ship'){
    const RH = (PC.Render && PC.Render.H) ? PC.Render.H : 800;
    const gY = RH * ((C.GAME_GROUND_FRAC != null) ? C.GAME_GROUND_FRAC : 0.78);
    const Z  = (C.GAME_ZOOM != null) ? C.GAME_ZOOM : 1;
    const SF = (C.SHIP_SCREEN_FRAC != null) ? C.SHIP_SCREEN_FRAC : 0.5;
    tgt = (RH * SF - gY) / C.BLOCK + Z * (P.y + S/2);
  } else {
    if (P.y >  CAM_MARGIN) tgt = P.y - CAM_MARGIN;
    else if (P.y < -CAM_MARGIN) tgt = P.y + CAM_MARGIN;
    else tgt = 0;
  }
  const camSpd = (P.mode === 'ship') ? CAM_SPEED_SHIP : CAM_SPEED;
  PC.G.camY = U.approach(PC.G.camY, tgt, dt * camSpd);
  PC.G.progress = U.clamp(P.x / lvl.finishX, 0, 1);
  PC.G.runTime += dt;
  P._prevHeld = PC.Input.held;
  if (P.dir === 1 && P.x >= lvl.finishX) win();
}
function overlap(bx, by, bw, bh){
  return P.x + S > bx && P.x < bx + bw && P.y + S > by && P.y < by + bh;
}
function collideBlocks(lvl){
  const G = P.grav;
  P._slide = false;
  if (P.y <= 0){
    if (P.mode === 'wave'){ P.y = 0; P._slide = true; }
    else { P.y = 0; if (P.vy < 0) P.vy = 0; if (G === 1) P.grounded = true; }
  }
  for (const b of lvl.blocks){
    if (b._hidden) continue;
    if (b.fake) continue;
    const R2 = hitRect(b);
    if (R2.x > P.x + 3 || R2.x + R2.w < P.x - 3) continue;
    const left = R2.x, w = R2.w, bottom = R2.y, top = R2.y + R2.h;
    if (!overlap(left, bottom, w, R2.h)) continue;
    if (P.mode === 'wave'){
      const tol = 0.2;
      const fromAbove = (P.py >= top - tol);
      const fromBelow = (P.py + S <= bottom + tol);
      if (fromAbove){ P.y = top; P._slide = true; }
      else if (fromBelow){ P.y = bottom - S; P._slide = true; }
      else { die(); return; }
      continue;
    }
    const fromAbove = (P.py >= top - 0.12);
    const fromBelow = (P.py + S <= bottom + 0.12);
    if (fromAbove && P.vy <= 0){ P.y = top; P.vy = 0; if (G === 1) P.grounded = true; }
    else if (fromBelow && P.vy >= 0){ P.y = bottom - S; P.vy = 0; if (G === -1) P.grounded = true; }
    else { die(); return; }
  }
}
function spikeTri(s){
  let ax, ay, bx, by, cx, cy;
  if (s.dir === 1){ ax = s.x; ay = s.y; bx = s.x+1; by = s.y; cx = s.x+0.5; cy = s.y+1; }
  else            { ax = s.x; ay = s.y+1; bx = s.x+1; by = s.y+1; cx = s.x+0.5; cy = s.y; }
  if (s.rot){
    const rad = s.rot * Math.PI/180;
    const gx0 = (ax+bx+cx)/3, gy0 = (ay+by+cy)/3;
    let p = rotPt(ax, ay, gx0, gy0, rad); ax = p[0]; ay = p[1];
    p = rotPt(bx, by, gx0, gy0, rad); bx = p[0]; by = p[1];
    p = rotPt(cx, cy, gx0, gy0, rad); cx = p[0]; cy = p[1];
  }
  const f = 1 - C.SPIKE_FORGIVE;
  const gx = (ax+bx+cx)/3, gy = (ay+by+cy)/3;
  ax = gx+(ax-gx)*f; ay = gy+(ay-gy)*f;
  bx = gx+(bx-gx)*f; by = gy+(by-gy)*f;
  cx = gx+(cx-gx)*f; cy = gy+(cy-gy)*f;
  return [ax, ay, bx, by, cx, cy];
}
function sgn(px, py, x1, y1, x2, y2){ return (px-x2)*(y1-y2)-(x1-x2)*(py-y2); }
function pointInTri(px, py, t){
  const d1 = sgn(px,py,t[0],t[1],t[2],t[3]);
  const d2 = sgn(px,py,t[2],t[3],t[4],t[5]);
  const d3 = sgn(px,py,t[4],t[5],t[0],t[1]);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}
function segSeg(x1,y1,x2,y2,x3,y3,x4,y4){
  const d = (x1-x2)*(y3-y4)-(y1-y2)*(x3-x4);
  if (Math.abs(d) < 1e-9) return false;
  const t = ((x1-x3)*(y3-y4)-(y1-y3)*(x3-x4))/d;
  const u = -((x1-x2)*(y1-y3)-(y1-y2)*(x1-x3))/d;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}
function aabbTri(px, py, pw, ph, t){
  const corners = [[px,py],[px+pw,py],[px,py+ph],[px+pw,py+ph]];
  for (const c of corners) if (pointInTri(c[0], c[1], t)) return true;
  const tri = [[t[0],t[1]],[t[2],t[3]],[t[4],t[5]]];
  for (const c of tri) if (c[0] >= px && c[0] <= px+pw && c[1] >= py && c[1] <= py+ph) return true;
  const te = [[t[0],t[1],t[2],t[3]],[t[2],t[3],t[4],t[5]],[t[4],t[5],t[0],t[1]]];
  const ae = [[px,py,px+pw,py],[px+pw,py,px+pw,py+ph],[px+pw,py+ph,px,py+ph],[px,py+ph,px,py]];
  for (const e1 of te) for (const e2 of ae)
    if (segSeg(e1[0],e1[1],e1[2],e1[3],e2[0],e2[1],e2[2],e2[3])) return true;
  return false;
}
function collideHazards(lvl){
  for (const s of lvl.spikes){
    if (s._hidden) continue;
    if (s.x > P.x + 2 || s.x + 1 < P.x - 2) continue;
    if (aabbTri(P.x, P.y, S, S, spikeTri(s))){ die(); return; }
  }
  for (const sw of lvl.saws){
    if (sw._hidden) continue;
    if (sw.x > P.x + 3 || sw.x + 1 < P.x - 3) continue;
    const r = sw.r * 0.9;
    const scx = sw.x + 0.5, scy = sw.y + sw.r;
    const nx = U.clamp(scx, P.x, P.x + S);
    const ny = U.clamp(scy, P.y, P.y + S);
    const dx = scx - nx, dy = scy - ny;
    if (dx*dx + dy*dy < r*r){ die(); return; }
  }
}
function collidePickups(lvl){
  const cx = P.x + S/2, cy = P.y + S/2;
  for (const pt of lvl.portals){
    if (pt._hidden) continue;
    const ph = pt.h || 3;
    if (!overlap(pt.x, pt.y, 1, ph)) continue;
    const kind = PC.Portals.apply(pt, P);
    if (!kind) continue;
    if (kind === 'dir'){ PC.Audio.sfx.grav(); PC.G.shake = Math.max(PC.G.shake, 0.5); }
    else PC.Audio.sfx.portal();
  }
  for (const cn of lvl.coins){
    if (cn._hidden) continue;
    if (PC.G.coinsRun[cn.id]) continue;
    const dx = cx - (cn.x + 0.5), dy = cy - (cn.y + 0.5);
    if (dx*dx + dy*dy < 0.36){
      PC.G.coinsRun[cn.id] = true;
      PC.Audio.sfx.coin();
      PC.particles.sparkle((cn.x + 0.5) * C.BLOCK, -(cn.y + 0.5) * C.BLOCK);
      PC.UI && PC.UI.refreshCoins && PC.UI.refreshCoins();
    }
  }
}
function collideTriggers(lvl, jp){
  const cx = P.x + S/2, cy = P.y + S/2;
  /* ── ORBES: click-only + gravedad ── */
  let orbConsumed = false;
  for (const o of lvl.orbs){
    if (o._hidden) continue;
    if (o.x > P.x + 2 || o.x + 1 < P.x - 2) continue;
    const ox = o.x + 0.5, oy = o.y + 0.5;
    const dx = cx - ox, dy = cy - oy;
    if (dx*dx + dy*dy >= C.ORB_RADIUS * C.ORB_RADIUS){ o._used = false; continue; }
    if (o._used || P.grounded) continue;
    if (o.color === 'gUp' || o.color === 'gDown'){
      if (jp && !orbConsumed){
        o._used = true; orbConsumed = true;
        P.grav = (o.gdir != null) ? o.gdir : (o.color === 'gUp' ? 1 : -1);
        P.vy = 0; P.grounded = false; P.hasJumped = true;
        PC.Audio.sfx.grav();
        PC.particles.ring(ox * C.BLOCK, -oy * C.BLOCK, orbCol(o));
        PC.particles.sparkle(ox * C.BLOCK, -oy * C.BLOCK, orbCol(o));
      }
      continue;
    }
    if (jp && !orbConsumed){
      o._used = true; orbConsumed = true;
      P.vy = C.JUMP_V * (C.ORB_FACTOR[o.color] || 1) * P.grav;
      P.grounded = false; P.hasJumped = true; P.jumping = true;
      P.sqx = 0.8; P.sqy = 1.25;
      PC.Audio.sfx.orb(o.color);
      PC.particles.ring(ox * C.BLOCK, -oy * C.BLOCK, orbCol(o));
      PC.particles.sparkle(ox * C.BLOCK, -oy * C.BLOCK, orbCol(o));
    }
  }
  /* ── PADS: salto + gravedad ── */
  for (const p of lvl.pads){
    if (p._hidden) continue;
    if (p.x > P.x + 2 || p.x + 1 < P.x - 2) continue;
    if (p.color === 'gUp' || p.color === 'gDown'){
      const gd = (p.gdir != null) ? p.gdir : (p.color === 'gUp' ? 1 : -1);
      if (P.x + S > p.x && P.x < p.x + 1 && P.y + S > p.y && P.y < p.y + C.PAD_H){
        if (P.grav !== gd){
          P.grav = gd; P.vy = 0; P.grounded = false; P.hasJumped = true;
          PC.Audio.sfx.grav();
          PC.particles.ring((p.x + 0.5) * C.BLOCK, -(p.y + 0.2) * C.BLOCK, padCol(p));
        }
      }
      continue;
    }
    if (P.x + S > p.x && P.x < p.x + 1 && P.y + S > p.y && P.y < p.y + C.PAD_H){
      if (P.vy * P.grav <= 0){
        P.vy = C.JUMP_V * (C.PAD_FACTOR[p.color] || 1.3) * P.grav;
        P.grounded = false; P.hasJumped = true; P.jumping = true;
        P.sqx = 0.78; P.sqy = 1.3;
        PC.Audio.sfx.pad(p.color);
        PC.particles.ring((p.x + 0.5) * C.BLOCK, -(p.y + 0.2) * C.BLOCK, padCol(p));
      }
    }
  }
  /* ── SPEED ── */
  for (const sp of lvl.speeds){
    if (sp._hidden) continue;
    if (Math.abs(P.x - sp.x) > 1.2){ sp._used = false; continue; }
    if (sp._used) continue;
    const sh = sp.h || 3;
    if (P.x + S > sp.x && P.x < sp.x + 1 && P.y + S > sp.y && P.y < sp.y + sh){
      sp._used = true; P.vx = C.SPEED * sp.mult; PC.Audio.sfx.speed(sp.mult);
    }
  }
  /* ── GRAV ── */
  for (const g of lvl.gravs){
    if (g._hidden) continue;
    if (Math.abs(P.x - g.x) > 1.5){ g._used = false; continue; }
    const gh = g.h || 5, gy0 = g.y || 0;
    if (P.x + S > g.x && P.x < g.x + 1 && P.y + S > gy0 && P.y < gy0 + gh && !g._used && P.grav !== g.dir){
      g._used = true; P.grav = g.dir; P.vy = 0; P.grounded = false;
      PC.Audio.sfx.grav(); PC.G.shake = Math.max(PC.G.shake, 0.4);
    }
  }
  /* ── COLOR de fondo ── */
  for (const c of lvl.colors){
    if (c._used) continue;
    if (P.x >= c.x){ c._used = true; PC.G.bgColor = c.color; }
  }
  /* ── CAMARA (zoom) ── */
  for (const c of lvl.cams){
    if (c._used) continue;
    if (P.x >= c.x){ c._used = true; PC.G.camZoom = c.zoom || 1; }
  }
  /* ── show/hide ── */
  for (const tr of lvl.triggers || []){
    if (tr._hidden || tr._left <= 0) continue;
    const inside = overlap(tr.x, tr.y, 1, tr.h || 2);
    if (inside && !tr._inside){
      tr._left--;
      applyToggle(lvl, tr);
      if (tr._left <= 0) tr._hidden = true;
      PC.Res.bakeLevel(lvl);
      PC.Audio.sfx.portal();
    }
    tr._inside = inside;
  }
}
function applyToggle(lvl, tr){
  const setAll = a => { if (a) for (const o of a){ if (o.id === tr.target) o._hidden = (tr.action === 'hide'); } };
  setAll(lvl.blocks); setAll(lvl.spikes); setAll(lvl.saws); setAll(lvl.portals); setAll(lvl.coins);
  setAll(lvl.orbs); setAll(lvl.pads); setAll(lvl.speeds); setAll(lvl.gravs); setAll(lvl.triggers);
}
function die(){
  if (P.dead) return;
  P.dead = true;
  if (PC.G.fromEditor && PC.G.dbg && PC.G.dbg.enabled){
    PC.G.dbg.deaths.push({ x: P.x + S/2, y: P.y + S/2 });
    PC.G.dbg.runs.push([]);
    if (PC.G.dbg.runs.length > DBG_MAX_RUNS) PC.G.dbg.runs.shift();
    if (PC.G.dbg.deaths.length > DBG_MAX_RUNS) PC.G.dbg.deaths.shift();
  }
  PC.G.mode = 'dead';
  PC.G.deathTimer = C.DEATH_DELAY;
  PC.G.slowmo = C.SLOWMO_DEATH;
  PC.G.shake = 1; PC.G.flash = 1;
  PC.particles.burst((P.x + S/2) * C.BLOCK, -(P.y + S/2) * C.BLOCK, PC.skinFor(P.mode).body);
  PC.Audio.sfx.death();
  const pct = Math.floor(PC.G.progress * 100);
  if (pct > PC.G.best) PC.G.best = pct;
  PC.Save.persist();
}
function win(){
  if (PC.G.mode === 'complete') return;
  P.dead = false;
  PC.G.mode = 'complete';
  PC.G.progress = 1; PC.G.best = 100; PC.G.winTimer = 0;
  PC.Audio.sfx.win();
  PC.particles.confetti((P.x + 6) * C.BLOCK, -4 * C.BLOCK);
  PC.Save.persist();
}
return { P, reset, step, die, win };
})();