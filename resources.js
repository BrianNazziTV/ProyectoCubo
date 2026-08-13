/* ════════════════════════════════════════════
PROYECTO CUBO · resources.js  [SPEED = flechas JUNTAS]
· drawSpeedPortal: los chevrons de velocidad ahora salen agrupados
  (paso = 0.85 del ancho → casi solapados), no separados.
  3 flechas = vel 3 · 2 = vel 2 · 1 = vel 1 · 1 invertida = vel 0.5.
· Mantiene: portales anillo + badge, FLECHA fucsia, skins, glow, etc.
════════════════════════════════════════════ */
window.PC = window.PC || {};
PC.Res = (function(){
'use strict';
const B = PC.CONFIG.BLOCK;
const TAU = Math.PI * 2;
const glowCache = new Map();
const labelCache = new Map();
let groundPat = null;
function hexA(hex, a){
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${a})`;
}
function getGlow(color, size = 128){
  const key = color + '|' + size;
  if (glowCache.has(key)) return glowCache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
  grad.addColorStop(0, color);
  grad.addColorStop(0.35, hexA(color, 0.45));
  grad.addColorStop(1, hexA(color, 0));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  glowCache.set(key, c);
  return c;
}
function makeLabel(text, { size = 42, color = '#eaf4ff', stroke = '#13233f', weight = 900 } = {}){
  const key = `${text}|${size}|${color}|${stroke}|${weight}`;
  if (labelCache.has(key)) return labelCache.get(key);
  const font = `${weight} ${size}px 'Arial Black', sans-serif`;
  const meas = document.createElement('canvas').getContext('2d');
  meas.font = font;
  const w = Math.ceil(meas.measureText(text).width) + size;
  const h = Math.ceil(size * 1.5);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = size * 0.18; g.strokeStyle = stroke;
  g.strokeText(text, w/2, h/2);
  g.fillStyle = color; g.fillText(text, w/2, h/2);
  labelCache.set(key, c);
  return c;
}
function groundPattern(ctx){
  if (groundPat) return groundPat;
  const c = document.createElement('canvas');
  c.width = c.height = B;
  const g = c.getContext('2d');
  g.fillStyle = '#12294e'; g.fillRect(0, 0, B, B);
  g.strokeStyle = 'rgba(53,224,255,0.10)'; g.lineWidth = 2;
  g.strokeRect(1, 1, B-2, B-2);
  g.strokeStyle = 'rgba(53,224,255,0.05)';
  g.beginPath(); g.moveTo(0,0); g.lineTo(B,B); g.stroke();
  groundPat = ctx.createPattern(c, 'repeat');
  return groundPat;
}
function spikePath(s, path){
  const x = s.x * B, y = -s.y * B;
  if (s.dir === 1){ path.moveTo(x, y); path.lineTo(x + B, y); path.lineTo(x + B/2, y - B); }
  else { path.moveTo(x, y - B); path.lineTo(x + B, y - B); path.lineTo(x + B/2, y); }
  path.closePath();
}
function bakeLevel(level){
  const blocks = new Path2D(), spikes = new Path2D(), blockStroke = new Path2D();
  for (const b of level.blocks){
    const x = b.x * B, y = -(b.y + b.h) * B, w = b.w * B, h = b.h * B;
    blocks.rect(x, y, w, h);
    blockStroke.rect(x + 2, y + 2, w - 4, h - 4);
  }
  for (const s of level.spikes) spikePath(s, spikes);
  level._baked = { blocks, spikes, blockStroke };
  return level._baked;
}
function roundRect(g, x, y, w, h, r){
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function portalColor(mode){
  switch (mode){
    case 'cube':    return '#35e0ff';
    case 'ship':    return '#ff9f1c';
    case 'wave':    return '#ff3ef5';
    case 'ufo':     return '#b6ff3f';
    case 'spider':  return '#ff7a1a';
    case 'reverse': return '#c44dff';
    case 'forward': return '#ffd23f';
    case 'gravUp':  return '#5e9dff';
    case 'gravDown':return '#ff5edb';
    default:        return '#35e0ff';
  }
}
function drawPortalIcon(g, icon, mult, br){
  const s = br * 0.95;
  g.fillStyle = '#13233f';
  g.strokeStyle = '#13233f';
  g.lineWidth = br * 0.14; g.lineJoin = 'round'; g.lineCap = 'round';
  g.beginPath();
  switch (icon){
    case 'cube':
      g.rect(-s*0.42, -s*0.42, s*0.84, s*0.84); g.fill();
      g.fillStyle = '#fff';
      g.fillRect(-s*0.20, -s*0.12, s*0.14, s*0.18);
      g.fillRect(s*0.06, -s*0.12, s*0.14, s*0.18);
      break;
    case 'ship':
      g.moveTo(-s*0.45, s*0.35); g.lineTo(s*0.5, 0); g.lineTo(-s*0.45, -s*0.35); g.closePath(); g.fill();
      break;
    case 'wave':
      g.moveTo(s*0.5, 0); g.lineTo(-s*0.4, -s*0.4); g.lineTo(-s*0.1, 0); g.lineTo(-s*0.4, s*0.4); g.closePath(); g.fill();
      break;
    case 'ufo':
      g.ellipse(0, s*0.08, s*0.45, s*0.2, 0, 0, TAU); g.fill();
      g.beginPath(); g.arc(0, -s*0.10, s*0.22, Math.PI, 0); g.fill();
      break;
    case 'spider':
      g.arc(0, 0, s*0.3, 0, TAU); g.fill();
      g.beginPath();
      for (let i = 0; i < 3; i++){
        const a = -0.7 + i * 0.7;
        g.moveTo(Math.cos(a)*s*0.25, Math.sin(a)*s*0.25); g.lineTo(Math.cos(a)*s*0.5, Math.sin(a)*s*0.5 - s*0.1);
        g.moveTo(-Math.cos(a)*s*0.25, Math.sin(a)*s*0.25); g.lineTo(-Math.cos(a)*s*0.5, Math.sin(a)*s*0.5 - s*0.1);
      }
      g.stroke();
      break;
    case 'reverse':
      g.moveTo(s*0.1, -s*0.4); g.lineTo(-s*0.3, 0); g.lineTo(s*0.1, s*0.4);
      g.moveTo(s*0.5, -s*0.4); g.lineTo(s*0.1, 0); g.lineTo(s*0.5, s*0.4);
      g.stroke();
      break;
    case 'forward':
      g.moveTo(-s*0.1, -s*0.4); g.lineTo(s*0.3, 0); g.lineTo(-s*0.1, s*0.4);
      g.moveTo(-s*0.5, -s*0.4); g.lineTo(-s*0.1, 0); g.lineTo(-s*0.5, s*0.4);
      g.stroke();
      break;
    case 'gravDown':
      g.moveTo(0, s*0.42); g.lineTo(-s*0.32, 0); g.lineTo(s*0.32, 0); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(0, -s*0.42); g.lineTo(0, 0); g.stroke();
      break;
    case 'gravUp':
      g.moveTo(0, -s*0.42); g.lineTo(-s*0.32, 0); g.lineTo(s*0.32, 0); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(0, s*0.42); g.lineTo(0, 0); g.stroke();
      break;
    case 'speed':
      g.font = '900 ' + (br * 0.8) + "px 'Arial Black',sans-serif";
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText((mult || 1) + 'x', 0, br * 0.05);
      break;
  }
}
function drawPortal(g, o){
  const h = o.h || 3 * B;
  const ry = h / 2;
  const rx = B * 0.45;
  const band = B * 0.5;
  const col = o.color || '#35e0ff';
  const pul = o.pulse || 0;
  g.globalAlpha = 0.55;
  g.drawImage(getGlow(col, 256), -rx*3.4, -ry*1.5, rx*6.8, ry*3);
  g.globalAlpha = 1;
  g.save();
  g.lineWidth = band;
  g.strokeStyle = '#0a0a0f';
  g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.stroke();
  g.save();
  g.strokeStyle = 'rgba(255,255,255,.92)';
  g.lineWidth = band * 0.62;
  g.setLineDash([B*0.16, B*0.20]);
  g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.stroke();
  g.restore();
  g.shadowColor = col; g.shadowBlur = 14 + pul * 10;
  g.lineWidth = B * 0.08;
  g.strokeStyle = col;
  g.beginPath(); g.ellipse(0, 0, rx + band*0.5, ry + band*0.5, 0, 0, TAU); g.stroke();
  g.beginPath(); g.ellipse(0, 0, rx - band*0.5, ry - band*0.5, 0, 0, TAU); g.stroke();
  g.shadowBlur = 0;
  g.fillStyle = col;
  g.beginPath(); g.arc(0, -ry - band*0.9, B*0.09, 0, TAU); g.fill();
  g.beginPath(); g.arc(0, ry + band*0.9, B*0.09, 0, TAU); g.fill();
  g.beginPath(); g.arc(-rx - band*0.7, 0, B*0.07, 0, TAU); g.fill();
  g.beginPath(); g.arc(rx + band*0.7, 0, B*0.07, 0, TAU); g.fill();
  const br = B * 0.42;
  g.shadowColor = col; g.shadowBlur = 12;
  g.fillStyle = col;
  g.beginPath(); g.arc(0, 0, br, 0, TAU); g.fill();
  g.shadowBlur = 0;
  g.lineWidth = B * 0.06; g.strokeStyle = '#fff';
  g.beginPath(); g.arc(0, 0, br, 0, TAU); g.stroke();
  drawPortalIcon(g, o.icon, o.mult, br);
  g.restore();
}
/* ── chevron "⟩" grueso, centrado en (x,y) ── */
function chevronPath(g, x, y, w, h){
  g.beginPath();
  g.moveTo(x - w*0.50, y - h*0.5);
  g.lineTo(x - w*0.05, y - h*0.5);
  g.lineTo(x + w*0.50, y);
  g.lineTo(x - w*0.05, y + h*0.5);
  g.lineTo(x - w*0.50, y + h*0.5);
  g.lineTo(x + w*0.05, y);
  g.closePath();
}
/* ✔ SPEED: flechas AGRUPADAS (paso 0.85 → casi juntas), bicolor + borde blanco */
function drawSpeedPortal(g, mult, color, pulse, hBlocks){
  const h = (hBlocks || 3) * B;
  const col = color || '#35e0ff';
  const n = (mult <= 0.5) ? 1 : (mult >= 3) ? 3 : (mult >= 2) ? 2 : 1;
  const dir = (mult <= 0.5) ? -1 : 1;
  const chH = h * 0.80;
  const chW = chH * 0.60;
  const step = chW * 0.85;                 // ← juntas (antes estaban separadas)
  const total = (n - 1) * step;
  g.save();
  g.scale(dir, 1);
  g.globalAlpha = 0.5;
  g.drawImage(getGlow(col, 256), -total/2 - chW*1.7, -chH, total + chW*3.4, chH*2);
  g.globalAlpha = 1;
  for (let i = 0; i < n; i++){
    const cx = -total/2 + i*step;
    chevronPath(g, cx, 0, chW, chH);
    g.lineWidth = B*0.12; g.strokeStyle = '#0a0a0f'; g.stroke();
    chevronPath(g, cx, 0, chW, chH);
    g.lineWidth = B*0.07; g.strokeStyle = '#ffffff'; g.stroke();
    chevronPath(g, cx, 0, chW, chH);
    g.fillStyle = col; g.fill();
    g.save();
    chevronPath(g, cx, 0, chW, chH); g.clip();
    g.fillStyle = 'rgba(255,255,255,0.45)';
    g.fillRect(cx - chW, -chH, chW*2, chH*0.5);
    g.restore();
  }
  g.restore();
}
function drawGravPortal(g, dir, color, pulse, hBlocks){
  drawPortal(g, { color: color || '#ff5edb', icon: dir < 0 ? 'gravDown' : 'gravUp', pulse: pulse, h: (hBlocks || 5) * B });
}
function drawCube(g, skin, s, rot, sqx = 1, sqy = 1){
  g.save(); g.rotate(rot); g.scale(sqx, sqy);
  const h = s / 2;
  if (skin.shape === 'circle'){
    const rad = s * 0.55;
    const grad = g.createRadialGradient(-rad*0.32, -rad*0.36, rad*0.12, 0, 0, rad);
    grad.addColorStop(0, skin.accent); grad.addColorStop(0.55, skin.body); grad.addColorStop(1, hexA(skin.body, 0.92));
    g.fillStyle = grad;
    g.beginPath(); g.arc(0, 0, rad, 0, TAU); g.fill();
    g.lineWidth = s * 0.09; g.strokeStyle = skin.outline;
    g.beginPath(); g.arc(0, 0, rad, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.32)';
    g.beginPath(); g.ellipse(-rad*0.26, -rad*0.40, rad*0.46, rad*0.26, -0.5, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.16)';
    g.beginPath(); g.arc(-rad*0.52, rad*0.22, rad*0.16, 0, TAU); g.fill();
    g.beginPath(); g.arc(rad*0.52, rad*0.22, rad*0.16, 0, TAU); g.fill();
    g.fillStyle = '#fff';
    g.fillRect(-s*0.27, -s*0.10, s*0.20, s*0.26);
    g.fillRect(s*0.07, -s*0.10, s*0.20, s*0.26);
    g.fillStyle = skin.outline;
    g.fillRect(-s*0.21, -s*0.02, s*0.10, s*0.14);
    g.fillRect(s*0.13, -s*0.02, s*0.10, s*0.14);
    g.restore(); return;
  }
  const grad = g.createLinearGradient(-h, -h, h, h);
  grad.addColorStop(0, skin.body); grad.addColorStop(1, skin.accent);
  g.fillStyle = grad;
  roundRect(g, -h, -h, s, s, s * 0.16); g.fill();
  g.lineWidth = s * 0.09; g.strokeStyle = skin.outline;
  roundRect(g, -h, -h, s, s, s * 0.16); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.28)';
  roundRect(g, -h + s*0.12, -h + s*0.10, s*0.76, s*0.16, s*0.08); g.fill();
  g.fillStyle = '#fff';
  g.fillRect(-s*0.28, -s*0.10, s*0.20, s*0.26);
  g.fillRect(s*0.08, -s*0.10, s*0.20, s*0.26);
  g.fillStyle = skin.outline;
  g.fillRect(-s*0.22, -s*0.02, s*0.10, s*0.14);
  g.fillRect(s*0.14, -s*0.02, s*0.10, s*0.14);
  g.restore();
}
function drawShip(g, skin, s, tilt){
  g.save(); g.rotate(tilt);
  const w = s * 1.35, h = s * 0.62;
  const grad = g.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, skin.body); grad.addColorStop(1, skin.accent);
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(w*0.55, 0);
  g.quadraticCurveTo(w*0.25, -h, -w*0.45, -h*0.55);
  g.lineTo(-w*0.55, h*0.35);
  g.quadraticCurveTo(0, h, w*0.55, 0);
  g.closePath(); g.fill();
  g.lineWidth = s * 0.08; g.strokeStyle = skin.outline; g.stroke();
  g.fillStyle = 'rgba(234,244,255,0.9)';
  g.beginPath(); g.ellipse(w*0.05, -h*0.35, w*0.18, h*0.32, 0, Math.PI, 0); g.fill();
  g.fillStyle = skin.accent;
  g.beginPath();
  g.moveTo(-w*0.35, -h*0.4); g.lineTo(-w*0.55, -h*0.95); g.lineTo(-w*0.15, -h*0.5);
  g.closePath(); g.fill(); g.stroke();
  g.restore();
}
function drawWave(g, skin, s, rot){
  g.save(); g.rotate(rot);
  const w = s * 1.25, h = s * 0.62;
  const grad = g.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, skin.body); grad.addColorStop(1, skin.accent);
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(w*0.55, 0); g.lineTo(-w*0.35, -h*0.55); g.lineTo(-w*0.12, 0); g.lineTo(-w*0.35, h*0.55);
  g.closePath(); g.fill();
  g.lineWidth = s * 0.08; g.strokeStyle = skin.outline; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.beginPath(); g.moveTo(w*0.30, 0); g.lineTo(-w*0.05, -h*0.22); g.lineTo(-w*0.05, h*0.22);
  g.closePath(); g.fill();
  g.restore();
}
function drawUfo(g, skin, s, tilt){
  g.save(); g.rotate(tilt);
  const w = s * 1.25, h = s * 0.5;
  g.fillStyle = skin.body;
  g.fillRect(-s*0.16, -h*0.85, s*0.32, s*0.32);
  g.lineWidth = s * 0.05; g.strokeStyle = skin.outline;
  g.strokeRect(-s*0.16, -h*0.85, s*0.32, s*0.32);
  g.fillStyle = 'rgba(234,244,255,0.85)';
  g.beginPath(); g.ellipse(0, -h*0.30, w*0.22, h*0.55, 0, Math.PI, 0); g.closePath(); g.fill();
  g.lineWidth = s * 0.06; g.strokeStyle = skin.outline; g.stroke();
  const grad = g.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, skin.body); grad.addColorStop(1, skin.accent);
  g.fillStyle = grad;
  g.beginPath(); g.ellipse(0, 0, w*0.5, h*0.5, 0, 0, TAU); g.fill();
  g.lineWidth = s * 0.08; g.strokeStyle = skin.outline; g.stroke();
  g.fillStyle = '#ffd23f';
  for (let i = -1; i <= 1; i++){ g.beginPath(); g.arc(i * w * 0.26, h*0.18, s*0.06, 0, TAU); g.fill(); }
  g.restore();
}
function drawSpider(g, skin, s, rot){
  g.save(); g.rotate(rot);
  g.strokeStyle = skin.outline; g.lineWidth = s * 0.09; g.lineCap = 'round';
  g.beginPath();
  for (let i = 0; i < 4; i++){
    const a = -0.9 + i * 0.6;
    g.moveTo(Math.cos(a)*s*0.28, Math.sin(a)*s*0.28); g.lineTo(Math.cos(a)*s*0.62, Math.sin(a)*s*0.62 - s*0.10);
    g.moveTo(-Math.cos(a)*s*0.28, Math.sin(a)*s*0.28); g.lineTo(-Math.cos(a)*s*0.62, Math.sin(a)*s*0.62 - s*0.10);
  }
  g.stroke();
  const grad = g.createRadialGradient(-s*0.15, -s*0.18, s*0.08, 0, 0, s*0.42);
  grad.addColorStop(0, skin.accent); grad.addColorStop(1, skin.body);
  g.fillStyle = grad;
  g.beginPath(); g.arc(0, 0, s*0.40, 0, TAU); g.fill();
  g.lineWidth = s * 0.08; g.strokeStyle = skin.outline; g.stroke();
  g.fillStyle = '#fff';
  g.fillRect(s*0.02, -s*0.12, s*0.14, s*0.16);
  g.fillRect(s*0.20, -s*0.12, s*0.14, s*0.16);
  g.fillStyle = skin.outline;
  g.fillRect(s*0.06, -s*0.06, s*0.07, s*0.09);
  g.fillRect(s*0.24, -s*0.06, s*0.07, s*0.09);
  g.restore();
}
function drawOrb(g, color, pulse){
  const r = 0.34 * B;
  g.globalAlpha = 0.6;
  g.drawImage(getGlow(color, 256), -r*2.4, -r*2.4, r*4.8, r*4.8);
  g.globalAlpha = 1;
  g.lineWidth = B * 0.06; g.strokeStyle = color;
  g.beginPath(); g.arc(0, 0, r * (1.25 + pulse * 0.18), 0, TAU); g.stroke();
  const grd = g.createRadialGradient(-r*0.3, -r*0.3, r*0.1, 0, 0, r);
  grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.4, color); grd.addColorStop(1, hexA(color, 0.7));
  g.fillStyle = grd;
  g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.lineWidth = B * 0.05; g.strokeStyle = '#13233f'; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.7)';
  g.beginPath(); g.arc(-r*0.3, -r*0.32, r*0.22, 0, TAU); g.fill();
}
function drawPad(g, color){
  const w = B * 0.9, h = B * 0.34;
  g.globalAlpha = 0.5;
  g.drawImage(getGlow(color, 256), -w, -h*3, w*2, w*2);
  g.globalAlpha = 1;
  g.fillStyle = color;
  roundRect(g, -w/2, -h/2, w, h, h*0.4); g.fill();
  g.lineWidth = B * 0.05; g.strokeStyle = '#13233f';
  roundRect(g, -w/2, -h/2, w, h, h*0.4); g.stroke();
  g.fillStyle = '#13233f';
  g.beginPath();
  g.moveTo(0, -h*1.5); g.lineTo(-w*0.22, -h*0.7); g.lineTo(w*0.22, -h*0.7);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.45)';
  roundRect(g, -w*0.36, -h*0.36, w*0.72, h*0.22, h*0.1); g.fill();
}
return {
  getGlow, hexA, makeLabel, groundPattern, bakeLevel,
  drawCube, drawShip, drawWave, drawUfo, drawSpider, spikePath,
  drawOrb, drawPad,
  drawPortal, portalColor, drawSpeedPortal, drawGravPortal,
};
})();