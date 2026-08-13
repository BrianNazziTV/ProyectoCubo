/* ════════════════════════════════════════════
PROYECTO CUBO · render.js  [ROTACIÓN + OPACIDAD por objeto]
· bakeLevel: bloques/pinchos con rot via DOMMatrix; objetos con op<1
  van a _baked.alpha y se dibujan aparte con su alpha.
· Orbes/pads de gravedad con color propio (gUp azul / gDown fucsia).
· Mantiene: menú con cast, 5 modos, trail, portales anillo, etc.
════════════════════════════════════════════ */
window.PC = window.PC || {};
PC.Render = (function(){
'use strict';
const C = PC.CONFIG, U = PC.utils, R = PC.Res;
const S = C.PLAYER_SIZE;
const SCROLL = 96;
const DEMO_SCREEN_X = 4;
const GROUND_FRAC = 0.80;
let canvas, ctx, W = 0, H = 0, dpr = 1;
let vignette = null;
let cast = null, menuLastT = 0;
function init(cv){
  canvas = cv;
  ctx = cv.getContext('2d', { alpha:false, desynchronized:true });
  resize();
  window.addEventListener('resize', resize);
}
function resize(){
  dpr = PC.G.quality.dpr;
  W = canvas.clientWidth; H = canvas.clientHeight;
  canvas.width = Math.max(1, Math.round(W * dpr));
  canvas.height = Math.max(1, Math.round(H * dpr));
  vignette = null;
}
function syncQuality(){ if (PC.G.quality.dpr !== dpr) resize(); }
function resetTransform(){ ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
function hash(i){ const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); }
function rotM(rot, cx, cy){
  if (!rot) return null;
  return new DOMMatrix().translateSelf(cx, cy).rotateSelf(rot).translateSelf(-cx, -cy);
}
function draw(time){
  if (PC.G.mode === 'editor' && window.PC.Editor && PC.Editor.draw){ PC.Editor.draw(time); return; }
  if (PC.G.inlinePlay && PC.G.mode !== 'menu' && PC.G.mode !== 'editor'){
    if (window.PC.Editor && PC.Editor.drawInline) PC.Editor.drawInline(time);
    return;
  }
  if (PC.G.mode === 'menu'){ drawMenuScene(time); return; }
  const q = PC.G.quality.tier;
  const camX = PC.G.camX * C.BLOCK;
  const camY = (PC.G.camY || 0) * C.BLOCK;
  const groundY = H * ((C.GAME_GROUND_FRAC != null) ? C.GAME_GROUND_FRAC : 0.78);
  const pul = PC.Audio.pulse();
  const Z = (C.GAME_ZOOM != null) ? C.GAME_ZOOM : 1;
  const ax = W * ((C.CAM_X_FRAC != null) ? C.CAM_X_FRAC : 0.35);
  const ay = groundY + camY;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const hue = U.lerp(215, 165, PC.G.progress);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, `hsl(${hue},62%,10%)`);
  sky.addColorStop(0.75, `hsl(${hue},55%,20%)`);
  sky.addColorStop(1, `hsl(${hue},50%,26%)`);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  if (q >= 1){
    const colors = ['#35e0ff', '#b6ff3f', '#ffd23f'];
    for (let i = 0; i < 7; i++){
      const bx = i * 620 + hash(i) * 300;
      let sxp = (bx - camX * 0.15) % (W + 400);
      sxp = ((sxp % (W + 400)) + (W + 400)) % (W + 400) - 200;
      const sy = H * 0.16 + hash(i + 50) * H * 0.38;
      const sz = (130 + hash(i + 99) * 170) * (1 + pul * 0.16);
      ctx.globalAlpha = 0.09 + hash(i + 7) * 0.08;
      ctx.drawImage(R.getGlow(colors[i % 3], 256), sxp - sz/2, sy - sz/2, sz, sz);
    }
    ctx.globalAlpha = 1;
  }
  const shx = (Math.random() - 0.5) * PC.G.shake * 26;
  const shy = (Math.random() - 0.5) * PC.G.shake * 26;
  ctx.save();
  ctx.translate(ax, ay); ctx.scale(Z, Z); ctx.translate(-ax, -ay);
  mountains(camX * 0.30, groundY + camY * 0.30, 90, 130, `hsl(${hue},50%,15%)`);
  mountains(camX * 0.55, groundY + camY * 0.55, 40, 90, `hsl(${hue},52%,12%)`);
  ctx.save();
  ctx.translate(-camX + shx, groundY + shy + camY);
  if (q >= 1) drawGrid(camX);
  drawGround(camX);
  drawStatic();
  drawFinish(time);
  drawPortals(time);
  drawGravs(time);
  drawSpeeds(time);
  drawCoins(time);
  drawOrbs(time);
  drawPads(time);
  drawSaws(time);
  drawTrail();
  drawPlayer();
  PC.particles.draw(ctx);
  ctx.restore();
  ctx.restore();
  drawVignette();
  if (PC.G.flash > 0){
    ctx.fillStyle = `rgba(255,60,70,${(PC.G.flash * 0.45).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
}
function drawMenuScene(time){
  const q = PC.G.quality.tier;
  const groundY = H * GROUND_FRAC;
  const camPx = (PC.G._menuT || 0) * SCROLL;
  const beat = 60 / 128;
  const pul = U.clamp(1 - ((time % beat) / beat), 0, 1);
  const dt = Math.min(0.05, menuLastT ? time - menuLastT : 0.016);
  menuLastT = time;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, 'hsl(212,60%,9%)');
  sky.addColorStop(0.7, 'hsl(212,54%,16%)');
  sky.addColorStop(1, 'hsl(212,50%,22%)');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  if (q >= 1){
    const colors = ['#35e0ff', '#b6ff3f', '#ffd23f'];
    for (let i = 0; i < 8; i++){
      const bx = i * 540 + hash(i) * 260;
      let sxp = (bx - camPx * 0.12) % (W + 400);
      sxp = ((sxp % (W + 400)) + (W + 400)) % (W + 400) - 200;
      const sy = H * 0.14 + hash(i + 50) * H * 0.42 + Math.sin(time * 0.6 + i) * 10;
      const sz = (120 + hash(i + 99) * 160) * (1 + pul * 0.18);
      ctx.globalAlpha = 0.08 + hash(i + 7) * 0.07 + pul * 0.03;
      ctx.drawImage(R.getGlow(colors[i % 3], 256), sxp - sz/2, sy - sz/2, sz, sz);
    }
    ctx.globalAlpha = 1;
  }
  mountains(camPx * 0.25 + time * 4, groundY, 95, 135, 'hsl(212,48%,13%)');
  mountains(camPx * 0.45 + time * 8, groundY, 42, 92, 'hsl(212,50%,10%)');
  if (q >= 1){
    for (let i = 0; i < 26; i++){
      const mx = (hash(i) * W + time * (8 + (i % 5) * 4)) % (W + 40) - 20;
      const my = hash(i + 30) * H * 0.7 + Math.sin(time * 0.7 + i) * 16;
      ctx.globalAlpha = 0.10 + 0.10 * (0.5 + 0.5 * Math.sin(time * 1.5 + i * 1.7));
      ctx.fillStyle = i % 3 ? '#7af5ff' : '#ffd23f';
      ctx.beginPath(); ctx.arc(mx, my, 1.4 + (i % 3) * 0.6, 0, U.TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  updateCast(dt, camPx);
  drawCast(time, groundY, camPx);
  ctx.save();
  ctx.translate(-camPx, groundY);
  drawGrid(camPx);
  drawGround(camPx);
  drawMenuDemo(time, camPx, pul);
  ctx.restore();
  drawVignette();
}
function spawnMember(kind, x){
  const depth = 0.6 + Math.random() * 0.5;
  const dir = Math.random() < 0.5 ? 1 : -1;
  return {
    kind, x, dir, depth,
    y: 0, vy: 0,
    speed: (50 + Math.random() * 60) * depth,
    scale: depth,
    alpha: 0.45 + depth * 0.5,
    skinIdx: (Math.random() * 4) | 0,
    rot: 0, tilt: 0, sqx: 1, sqy: 1,
    phase: Math.random() * 6.28,
    freq: 1 + Math.random() * 1.5,
    amp: 1 + Math.random() * 2,
    base: 1 + Math.random() * 2.5,
    timer: Math.random() * 1.2,
    zig: Math.random() < 0.5 ? 1 : -1,
    trail: [],
  };
}
function updateCast(dt, camPx){
  if (!cast){
    cast = [];
    const kinds = ['cube','ship','wave','spider','ufo','cube','ship','wave','spider','ufo'];
    for (let i = 0; i < kinds.length; i++)
      cast.push(spawnMember(kinds[i], Math.random() * (W + 300) - 150));
  }
  for (const a of cast){
    a.timer += dt;
    a.x += a.dir * a.speed * dt;
    if (a.kind === 'cube'){
      a.vy -= 94 * dt; a.y += a.vy * dt;
      if (a.y <= 0){ a.y = 0; a.vy = 0; a.rot = 0; a.sqx = 1.22; a.sqy = 0.78;
        if (a.timer > 0.9 + Math.random() * 0.6){ a.vy = 15 + Math.random() * 5; a.timer = 0; a.sqx = 0.82; a.sqy = 1.22; } }
      else a.rot += 3.9 * dt * a.dir;
      a.sqx += (1-a.sqx) * Math.min(1, dt*5); a.sqy += (1-a.sqy) * Math.min(1, dt*5);
    } else if (a.kind === 'ship'){
      const target = a.base + Math.sin(a.timer * a.freq + a.phase) * a.amp;
      a.y += (target - a.y) * Math.min(1, dt * 3);
      a.tilt = Math.cos(a.timer * a.freq + a.phase) * 0.3 * a.dir;
    } else if (a.kind === 'wave'){
      if (a.timer > 0.5){ a.timer = 0; a.zig = -a.zig; }
      a.y = Math.max(0.6, Math.min(4.4, a.y + a.zig * 6.4 * dt));
      a.tilt = (a.zig * a.dir) * 0.6;
    } else if (a.kind === 'spider'){
      a.vy -= 94 * dt; a.y += a.vy * dt;
      if (a.y <= 0){ a.y = 0; a.vy = 0;
        if (a.timer > 1.1 + Math.random() * 0.8){ a.vy = 10 + Math.random() * 4; a.timer = 0; } }
    } else if (a.kind === 'ufo'){
      a.vy -= 60 * dt; a.y += a.vy * dt;
      if (a.timer > 0.6 + Math.random() * 0.4){ a.timer = 0; a.vy = 8 + Math.random() * 3; }
      if (a.y < 0.4){ a.y = 0.4; a.vy = 0; }
      if (a.y > 4.5){ a.y = 4.5; a.vy = 0; }
      a.tilt = (a.vy > 0 ? 0.25 : -0.25) * a.dir;
    }
    a.trail.push({ x: a.x, y: a.y });
    if (a.trail.length > 16) a.trail.shift();
    const sx = a.x - camPx * (0.4 + a.depth * 0.4);
    if (a.dir > 0 && sx > W + 180) Object.assign(a, spawnMember(a.kind, 0), { x: camPx * (0.4 + a.depth * 0.4) - 180 });
    else if (a.dir < 0 && sx < -180) Object.assign(a, spawnMember(a.kind, 0), { x: camPx * (0.4 + a.depth * 0.4) + W + 180 });
  }
}
function drawCast(time, groundY, camPx){
  if (!cast) return;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const a of cast){
    const group = (a.kind === 'cube') ? PC.SKINS.cube : PC.SKINS.ship;
    const skin = group[a.skinIdx % group.length] || group[0];
    const sz = S * C.BLOCK * a.scale;
    const sx = a.x - camPx * (0.4 + a.depth * 0.4);
    const sy = groundY - a.y * (C.BLOCK * a.scale) - sz / 2;
    if (a.trail.length > 1){
      for (let k = 1; k < a.trail.length; k++){
        ctx.globalAlpha = a.alpha * 0.4 * (k / a.trail.length);
        ctx.strokeStyle = skin.glow;
        ctx.lineWidth = sz * 0.3 * (k / a.trail.length);
        ctx.beginPath();
        ctx.moveTo(a.trail[k-1].x - camPx * (0.4 + a.depth * 0.4), groundY - a.trail[k-1].y * (C.BLOCK * a.scale) - sz/2);
        ctx.lineTo(a.trail[k].x - camPx * (0.4 + a.depth * 0.4), groundY - a.trail[k].y * (C.BLOCK * a.scale) - sz/2);
        ctx.stroke();
      }
    }
    if (a.kind === 'cube' || a.kind === 'spider' || a.kind === 'ufo'){
      const lift = Math.max(0, a.y);
      const shA = a.alpha * 0.3 * Math.max(0, 1 - lift * 0.35);
      if (shA > 0.02){
        const shW = sz * (1 - Math.min(0.4, lift * 0.22));
        ctx.globalAlpha = shA; ctx.fillStyle = '#04080f';
        ctx.beginPath(); ctx.ellipse(sx, groundY + 3, shW * 0.52, shW * 0.16, 0, 0, U.TAU); ctx.fill();
      }
    }
    const gs = sz * 2.6;
    ctx.globalAlpha = a.alpha * 0.42;
    ctx.drawImage(R.getGlow(skin.glow, 256), sx - gs/2, sy - gs/2, gs, gs);
    ctx.globalAlpha = a.alpha;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(a.dir * a.scale, a.scale);
    if (a.kind === 'cube')            R.drawCube(ctx, skin, S * C.BLOCK, a.rot * a.dir, a.sqx, a.sqy);
    else if (a.kind === 'ship')       R.drawShip(ctx, skin, S * C.BLOCK, a.tilt);
    else if (a.kind === 'wave' && R.drawWave)   R.drawWave(ctx, skin, S * C.BLOCK, a.tilt);
    else if (a.kind === 'ufo' && R.drawUfo)     R.drawUfo(ctx, skin, S * C.BLOCK, a.tilt);
    else if (a.kind === 'spider' && R.drawSpider) R.drawSpider(ctx, skin, S * C.BLOCK, 0);
    else R.drawCube(ctx, skin, S * C.BLOCK, a.rot, a.sqx, a.sqy);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
function drawMenuDemo(time, camPx, pul){
  const d = PC.G._demo;
  if (!d) return;
  const skin = PC.SKINS.cube[PC.G.skinCube] || PC.SKINS.cube[0];
  const wx = camPx + DEMO_SCREEN_X * C.BLOCK;
  const tr = d.trail;
  if (tr.length > 1){
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (let i = 1; i < tr.length; i++){
      const a = (i / tr.length) * 0.32;
      ctx.globalAlpha = a;
      ctx.strokeStyle = skin.glow;
      ctx.lineWidth = C.BLOCK * 0.32 * (i / tr.length);
      ctx.beginPath();
      ctx.moveTo(tr[i-1].wx * C.BLOCK, -tr[i-1].wy * C.BLOCK);
      ctx.lineTo(tr[i].wx * C.BLOCK, -tr[i].wy * C.BLOCK);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const cx = wx;
  const szDemo = S * C.BLOCK;
  const half = (skin.shape === 'circle' ? 0.55 : 0.5) * szDemo * d.sqy;
  const cy = -d.y * C.BLOCK - half;
  const lift = Math.max(0, d.y);
  const shA = 0.36 * Math.max(0, 1 - lift * 0.45);
  if (shA > 0.02){
    const shW = szDemo * (1 - Math.min(0.4, lift * 0.22));
    ctx.globalAlpha = shA; ctx.fillStyle = '#04080f';
    ctx.beginPath(); ctx.ellipse(cx, 3, shW * 0.52, shW * 0.16, 0, 0, U.TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
  const gs = C.BLOCK * 3.0 * (1 + pul * 0.06);
  ctx.globalAlpha = 0.5;
  ctx.drawImage(R.getGlow(skin.glow, 256), cx - gs/2, cy - gs/2, gs, gs);
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(cx, cy);
  R.drawCube(ctx, skin, szDemo, d.rot, d.sqx, d.sqy);
  ctx.restore();
}
function mountains(off, gy, base, amp, color){
  const seg = 95;
  const startI = Math.floor(off / seg) - 1;
  const count = Math.ceil(W / seg) + 3;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-10, H + 10);
  for (let k = 0; k <= count; k++){ const i = startI + k; ctx.lineTo(i * seg - off, gy - base - hash(i) * amp); }
  ctx.lineTo(W + 10, H + 10);
  ctx.closePath();
  ctx.fill();
}
function drawGrid(camX){
  ctx.strokeStyle = 'rgba(53,224,255,0.05)'; ctx.lineWidth = 1;
  ctx.beginPath();
  const x0 = Math.floor(camX / C.BLOCK) * C.BLOCK;
  for (let x = x0; x < camX + W + C.BLOCK; x += C.BLOCK){ ctx.moveTo(x, -6 * C.BLOCK); ctx.lineTo(x, 0); }
  ctx.stroke();
}
function drawGround(camX){
  ctx.fillStyle = R.groundPattern(ctx);
  ctx.fillRect(camX - 60, 0, W + 120, H);
  ctx.strokeStyle = 'rgba(53,224,255,0.28)'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(camX - 60, 0); ctx.lineTo(camX + W + 60, 0); ctx.stroke();
  ctx.strokeStyle = 'rgba(122,245,255,0.95)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(camX - 60, 0); ctx.lineTo(camX + W + 60, 0); ctx.stroke();
}
/* ✔ bake con rotación (DOMMatrix) + lista alpha para opacidad por objeto */
function bakeLevel(level){
  const blocks = new Path2D(), spikes = new Path2D(), blockStroke = new Path2D();
  const alpha = [];
  for (const b of level.blocks){
    const x = b.x * B(), y = -(b.y + b.h) * B(), w = b.w * B(), h = b.h * B();
    const op = (b.op == null) ? 1 : b.op;
    if (op < 1){ alpha.push({ kind:'block', x, y, w, h, cx:x+w/2, cy:y+h/2, rot:b.rot||0, op }); continue; }
    const m = rotM(b.rot, x + w/2, y + h/2);
    if (m){
      const p = new Path2D(); p.rect(x, y, w, h); blocks.addPath(p, m);
      const p2 = new Path2D(); p2.rect(x+2, y+2, w-4, h-4); blockStroke.addPath(p2, m);
    } else {
      blocks.rect(x, y, w, h);
      blockStroke.rect(x + 2, y + 2, w - 4, h - 4);
    }
  }
  for (const s of level.spikes){
    const x = s.x * B(), y = -s.y * B();
    const p = new Path2D();
    if (s.dir === 1){ p.moveTo(x, y); p.lineTo(x + B(), y); p.lineTo(x + B()/2, y - B()); }
    else { p.moveTo(x, y - B()); p.lineTo(x + B(), y - B()); p.lineTo(x + B()/2, y); }
    p.closePath();
    const cx = x + B()/2, cy = y - B()/2;
    const op = (s.op == null) ? 1 : s.op;
    if (op < 1){ alpha.push({ kind:'spike', x, y, dir:s.dir, cx, cy, rot:s.rot||0, op }); continue; }
    const m = rotM(s.rot, cx, cy);
    if (m) spikes.addPath(p, m); else spikes.addPath(p);
  }
  level._baked = { blocks, spikes, blockStroke, alpha };
  return level._baked;
}
function B(){ return C.BLOCK; }
function drawStatic(){
  const bk = PC.G.level._baked;
  if (!bk) return;
  ctx.fillStyle = '#274b85'; ctx.fill(bk.blocks);
  ctx.strokeStyle = 'rgba(122,245,255,0.55)'; ctx.lineWidth = 2; ctx.stroke(bk.blockStroke);
  ctx.fillStyle = '#e6f7ff'; ctx.fill(bk.spikes);
  ctx.strokeStyle = '#0e2240'; ctx.lineWidth = 2; ctx.stroke(bk.spikes);
  if (bk.alpha && bk.alpha.length){
    for (const a of bk.alpha){
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, a.op));
      if (a.rot){ ctx.translate(a.cx, a.cy); ctx.rotate(a.rot * Math.PI / 180); ctx.translate(-a.cx, -a.cy); }
      if (a.kind === 'block'){
        ctx.fillStyle = '#274b85'; ctx.fillRect(a.x, a.y, a.w, a.h);
        ctx.strokeStyle = 'rgba(122,245,255,0.55)'; ctx.lineWidth = 2;
        ctx.strokeRect(a.x + 2, a.y + 2, a.w - 4, a.h - 4);
      } else {
        ctx.fillStyle = '#e6f7ff';
        ctx.beginPath();
        if (a.dir === 1){ ctx.moveTo(a.x, a.y); ctx.lineTo(a.x + B(), a.y); ctx.lineTo(a.x + B()/2, a.y - B()); }
        else { ctx.moveTo(a.x, a.y - B()); ctx.lineTo(a.x + B(), a.y - B()); ctx.lineTo(a.x + B()/2, a.y); }
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#0e2240'; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}
function drawFinish(time){
  const fx = PC.G.level.finishX * C.BLOCK;
  const h = 4.5 * C.BLOCK, w = 0.5 * C.BLOCK, cell = C.BLOCK / 2;
  ctx.globalAlpha = 0.5;
  ctx.drawImage(R.getGlow('#b6ff3f', 256), fx - 90, -h - 60, 220, 220);
  ctx.globalAlpha = 1;
  for (let r = 0; r < Math.ceil(h / cell); r++){
    for (let c = 0; c < 2; c++){
      ctx.fillStyle = (r + c) % 2 ? '#eaf4ff' : '#13233f';
      ctx.fillRect(fx + c * cell, -(r + 1) * cell, cell, cell);
    }
  }
  const lbl = R.makeLabel('META', { size: 38, color: '#b6ff3f' });
  const bob = Math.sin(time * 2.4) * 4;
  ctx.drawImage(lbl, fx - lbl.width / 2 + w / 2, -h - lbl.height - 14 + bob);
}
function drawPortals(time){
  for (const pt of PC.G.level.portals){
    const hh = pt.h || 3;
    const h = hh * C.BLOCK;
    const cx = pt.x * C.BLOCK + C.BLOCK / 2;
    const cy = -pt.y * C.BLOCK - h / 2;
    const col = R.portalColor(pt.mode);
    const pul = 0.7 + Math.sin(time * 5 + pt.x) * 0.3;
    ctx.save();
    ctx.translate(cx, cy);
    R.drawPortal(ctx, { color: col, icon: pt.mode, pulse: pul, h: h });
    ctx.restore();
  }
}
function drawCoins(time){
  for (const cn of PC.G.level.coins){
    if (PC.G.coinsRun[cn.id]) continue;
    const cx = (cn.x + 0.5) * C.BLOCK;
    const cy = -(cn.y + 0.5) * C.BLOCK + Math.sin(time * 3 + cn.id) * 0.12 * C.BLOCK;
    const r = 0.32 * C.BLOCK;
    ctx.globalAlpha = 0.7;
    ctx.drawImage(R.getGlow('#ffd23f', 256), cx - 55, cy - 55, 110, 110);
    ctx.globalAlpha = 1;
    const spin = Math.cos(time * 4 + cn.id);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(Math.max(0.15, Math.abs(spin)), 1);
    ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, U.TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, U.TAU); ctx.fill();
    ctx.restore();
  }
}
function drawSaws(time){
  for (const sw of PC.G.level.saws){
    const cx = (sw.x + 0.5) * C.BLOCK;
    const cy = -(sw.y + sw.r) * C.BLOCK;
    const rO = sw.r * C.BLOCK, rI = rO * 0.72;
    ctx.globalAlpha = 0.4;
    ctx.drawImage(R.getGlow('#ff4d5e', 256), cx - rO*1.6, cy - rO*1.6, rO*3.2, rO*3.2);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * 9);
    const teeth = 10;
    ctx.fillStyle = '#c9d6e8';
    ctx.beginPath();
    for (let i = 0; i < teeth; i++){
      const a1 = (i + 0.5) / teeth * U.TAU;
      const a2 = (i + 1) / teeth * U.TAU;
      if (i === 0) ctx.moveTo(Math.cos(0) * rI, Math.sin(0) * rI);
      ctx.lineTo(Math.cos(a1) * rO, Math.sin(a1) * rO);
      ctx.lineTo(Math.cos(a2) * rI, Math.sin(a2) * rI);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8fa3bd';
    ctx.beginPath(); ctx.arc(0, 0, rI, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#0e2240';
    ctx.beginPath(); ctx.arc(0, 0, rI * 0.3, 0, U.TAU); ctx.fill();
    ctx.restore();
  }
}
function drawOrbs(time){
  const camPx = PC.G.camX * C.BLOCK;
  for (const o of PC.G.level.orbs){
    const wx = (o.x + 0.5) * C.BLOCK;
    if (wx < camPx - 120 || wx > camPx + W + 120) continue;
    const wy = -(o.y + 0.5) * C.BLOCK + Math.sin(time * 3 + o.x) * 0.06 * C.BLOCK;
    const pulse = 0.5 + 0.5 * Math.sin(time * 6 + o.x);
    const col = o.col || (C.ORB_COLORS && C.ORB_COLORS[o.color]) ||
      (o.color === 'gUp' ? '#5e9dff' : o.color === 'gDown' ? '#ff5edb' : '#ffd23f');
    ctx.save();
    ctx.translate(wx, wy);
    if (o._used) ctx.globalAlpha = 0.32;
    R.drawOrb(ctx, col, pulse);
    ctx.restore();
  }
}
function drawPads(){
  const camPx = PC.G.camX * C.BLOCK;
  for (const p of PC.G.level.pads){
    const wx = (p.x + 0.5) * C.BLOCK;
    if (wx < camPx - 120 || wx > camPx + W + 120) continue;
    const col = p.col || (C.PAD_COLORS && C.PAD_COLORS[p.color]) ||
      (p.color === 'gUp' ? '#5e9dff' : p.color === 'gDown' ? '#ff5edb' : '#ffd23f');
    ctx.save();
    ctx.translate(wx, -(p.y + 0.2) * C.BLOCK);
    R.drawPad(ctx, col);
    ctx.restore();
  }
}
function drawSpeeds(time){
  const camPx = PC.G.camX * C.BLOCK;
  for (const sp of PC.G.level.speeds){
    const hh = sp.h || 3;
    const wx = (sp.x + 0.5) * C.BLOCK;
    if (wx < camPx - 120 || wx > camPx + W + 120) continue;
    const wy = -(sp.y + hh/2) * C.BLOCK;
    const pulse = 0.5 + 0.5 * Math.sin(time * 5 + sp.x);
    ctx.save();
    ctx.translate(wx, wy);
    if (sp._used) ctx.globalAlpha = 0.4;
    R.drawSpeedPortal(ctx, sp.mult, C.SPEED_COLORS[String(sp.mult)] || '#35e0ff', pulse, hh);
    ctx.restore();
  }
}
function drawGravs(time){
  const camPx = PC.G.camX * C.BLOCK;
  for (const g of PC.G.level.gravs){
    const wx = (g.x + 0.5) * C.BLOCK;
    if (wx < camPx - 120 || wx > camPx + W + 120) continue;
    const gh = g.h || 5, gy0 = g.y || 0;
    const wy = -(gy0 + gh/2) * C.BLOCK;
    const pulse = 0.5 + 0.5 * Math.sin(time * 5 + g.x);
    ctx.save();
    ctx.translate(wx, wy);
    if (g._used) ctx.globalAlpha = 0.4;
    R.drawGravPortal(ctx, g.dir, g.dir < 0 ? '#ff5edb' : '#5e9dff', pulse, gh);
    ctx.restore();
  }
}
function drawTrail(){
  const P = PC.Player.P;
  const n = P.trail.length;
  if (!n) return;
  const headX = (P.x + S/2) * C.BLOCK;
  const headY = -(P.y + S/2) * C.BLOCK;
  if (P.mode === 'wave'){
    const skin = PC.SKINS.ship[PC.G.skinShip] || PC.SKINS.ship[0];
    const pts = P.trail;
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (let i = 1; i <= n; i++){
      const a = i / n;
      const px = pts[i-1].x, py = -pts[i-1].y;
      const qx = (i < n) ? pts[i].x : headX;
      const qy = (i < n) ? -pts[i].y : headY;
      ctx.globalAlpha = a * 0.55;
      ctx.strokeStyle = skin.glow;
      ctx.lineWidth = Math.max(2, C.BLOCK * 0.36 * a);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(qx, qy); ctx.stroke();
    }
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = '#eafcff';
    ctx.lineWidth = Math.max(1.5, C.BLOCK * 0.12);
    ctx.beginPath();
    const from = Math.max(0, n - 8);
    ctx.moveTo(pts[from].x, -pts[from].y);
    for (let i = from + 1; i < n; i++) ctx.lineTo(pts[i].x, -pts[i].y);
    ctx.lineTo(headX, headY);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
    return;
  }
  const skin = PC.SKINS.cube[PC.G.skinCube];
  for (let i = 0; i < n; i++){
    const t = P.trail[i];
    const a = (i / n) * 0.30;
    ctx.globalAlpha = a;
    ctx.fillStyle = skin.glow;
    const s = C.BLOCK * 0.5 * (i / n);
    ctx.fillRect(t.x - s/2, -t.y - s/2, s, s);
  }
  ctx.globalAlpha = 1;
}
function drawPlayer(){
  const P = PC.Player.P;
  if (P.dead) return;
  const skin = (P.mode === 'cube') ? PC.SKINS.cube[PC.G.skinCube] : (PC.SKINS.ship[PC.G.skinShip] || PC.SKINS.ship[0]);
  const cx = (P.x + S/2) * C.BLOCK;
  const cy = -(P.y + S/2) * C.BLOCK;
  const gs = C.BLOCK * 3.2;
  ctx.globalAlpha = 0.55;
  ctx.drawImage(R.getGlow(skin.glow, 256), cx - gs/2, cy - gs/2, gs, gs);
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(P.dir || 1, P.grav);
  if (P.mode === 'cube')            R.drawCube(ctx, skin, S * C.BLOCK, P.rot, P.sqx, P.sqy);
  else if (P.mode === 'ship')       R.drawShip(ctx, skin, S * C.BLOCK, P.tilt);
  else if (P.mode === 'wave' && R.drawWave)   R.drawWave(ctx, skin, S * C.BLOCK, P.rot);
  else if (P.mode === 'ufo' && R.drawUfo)     R.drawUfo(ctx, skin, S * C.BLOCK, P.tilt);
  else if (P.mode === 'spider' && R.drawSpider) R.drawSpider(ctx, skin, S * C.BLOCK, P.rot);
  else                              R.drawShip(ctx, skin, S * C.BLOCK, P.tilt);
  ctx.restore();
}
function drawVignette(){
  if (!vignette){
    vignette = ctx.createRadialGradient(W/2, H/2, Math.min(W,H)*0.45, W/2, H/2, Math.max(W,H)*0.75);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(4,10,22,0.5)');
  }
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
}
return {
  init, resize, syncQuality, draw, resetTransform, bakeLevel,
  get ctx(){ return ctx; },
  get W(){ return W; },
  get H(){ return H; },
  get dpr(){ return dpr; },
};
})();