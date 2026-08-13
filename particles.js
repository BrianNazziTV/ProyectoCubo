/* ════════════════════════════════════════════
   PROYECTO CUBO · particles.js
   Sistema de partículas con OBJECT POOLING
   (swap-and-pop → cero presión de GC).
   Depende de: config.js
   ════════════════════════════════════════════ */
window.PC = window.PC || {};

PC.ParticleSystem = class ParticleSystem {
  constructor(max = 700){
    this.max = max;
    this.active = [];
    this.pool = [];
  }

  /* ── reservar partícula (reutiliza del pool) ── */
  spawn(props){
    if (this.active.length >= this.max) return null;
    const p = this.pool.pop() || {};
    p.x = 0; p.y = 0; p.vx = 0; p.vy = 0;
    p.life = 1; p.maxLife = 1; p.size = 3;
    p.color = '#fff'; p.type = 'circle';
    p.grav = 0; p.drag = 1; p.rot = 0; p.vr = 0; p.glow = false;
    Object.assign(p, props);
    p.maxLife = p.life;
    this.active.push(p);
    return p;
  }

  update(dt){
    const a = this.active;
    for (let i = a.length - 1; i >= 0; i--){
      const p = a[i];
      p.life -= dt;
      if (p.life <= 0){
        this.pool.push(p);
        a[i] = a[a.length - 1];   // swap-and-pop (O(1))
        a.pop();
        continue;
      }
      p.vy += p.grav * dt;
      p.vx *= p.drag; p.vy *= p.drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
  }

  clear(){
    while (this.active.length) this.pool.push(this.active.pop());
  }

  draw(g){
    for (const p of this.active){
      const t = p.life / p.maxLife;
      g.globalAlpha = Math.min(1, t * 1.6);
      switch (p.type){
        case 'circle':
          g.fillStyle = p.color;
          g.beginPath();
          g.arc(p.x, p.y, p.size * t, 0, PC.utils.TAU);
          g.fill();
          break;
        case 'square':
          g.save();
          g.translate(p.x, p.y);
          g.rotate(p.rot);
          g.fillStyle = p.color;
          g.fillRect(-p.size/2, -p.size/2, p.size, p.size);
          g.restore();
          break;
        case 'ring':
          g.strokeStyle = p.color;
          g.lineWidth = Math.max(1, p.size * 0.25 * t);
          g.beginPath();
          g.arc(p.x, p.y, p.size * (1.6 - t), 0, PC.utils.TAU);
          g.stroke();
          break;
        case 'streak':
          g.strokeStyle = p.color;
          g.lineWidth = p.size * t;
          g.beginPath();
          g.moveTo(p.x, p.y);
          g.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
          g.stroke();
          break;
      }
    }
    g.globalAlpha = 1;
  }

  /* ══════════ EMISORES ══════════ */
  dust(x, y, color = '#9db8d9'){
    for (let i = 0; i < 3; i++){
      this.spawn({
        x: x + PC.utils.rand(-4, 4), y,
        vx: PC.utils.rand(-40, -10), vy: PC.utils.rand(-30, 5),
        life: PC.utils.rand(0.25, 0.45), size: PC.utils.rand(2, 5),
        color, type: 'circle', grav: -20,
      });
    }
  }

  burst(x, y, color){
    for (let i = 0; i < 26; i++){
      const a = PC.utils.rand(0, PC.utils.TAU);
      const sp = PC.utils.rand(80, 420);
      this.spawn({
        x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: PC.utils.rand(0.4, 0.9), size: PC.utils.rand(3, 8),
        color, type: i % 3 ? 'square' : 'circle',
        grav: 500, drag: 0.98, vr: PC.utils.rand(-8, 8),
      });
    }
    this.spawn({ x, y, life: 0.4, size: 46, color, type: 'ring' });
  }

  sparkle(x, y, color = '#ffd23f'){
    for (let i = 0; i < 14; i++){
      const a = PC.utils.rand(0, PC.utils.TAU);
      const sp = PC.utils.rand(40, 200);
      this.spawn({
        x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        life: PC.utils.rand(0.4, 0.8), size: PC.utils.rand(2, 5),
        color, type: 'circle', grav: 220, glow: true,
      });
    }
    this.spawn({ x, y, life: 0.35, size: 30, color, type: 'ring' });
  }

  ring(x, y, color){
    this.spawn({ x, y, life: 0.5, size: 60, color, type: 'ring' });
    this.spawn({ x, y, life: 0.7, size: 40, color, type: 'ring' });
  }

  confetti(x, y){
    const colors = ['#ffd23f', '#35e0ff', '#b6ff3f', '#ff9f1c', '#ff4d5e'];
    for (let i = 0; i < 40; i++){
      this.spawn({
        x: x + PC.utils.rand(-200, 200), y: y + PC.utils.rand(-40, 0),
        vx: PC.utils.rand(-120, 120), vy: PC.utils.rand(-380, -120),
        life: PC.utils.rand(1.2, 2.2), size: PC.utils.rand(4, 9),
        color: PC.utils.pick(colors), type: 'square',
        grav: 420, drag: 0.995, vr: PC.utils.rand(-10, 10),
      });
    }
  }
};

/* instancia global */
PC.particles = new PC.ParticleSystem();