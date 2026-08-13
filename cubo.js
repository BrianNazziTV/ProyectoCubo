/* PROYECTO CUBO · cubo.js [Fase 7: giro aware de reversa/gravedad] */
window.PC = window.PC || {};
PC.CubeFeel = (function(){
'use strict';
const ROT_SPEED = 3.9, SNAP_SPEED = 18, COYOTE = 1, BUFFER = 1;
function air(P, dt, groundedStart, held, jp){
  const C = PC.CONFIG, S = C.PLAYER_SIZE;
  const canJumpNow = groundedStart || (P._coyote > 0 && !P.hasJumped);
  P.canJump = canJumpNow;
  let want = false;
  if (groundedStart && held && !P.hasJumped) want = true;
  else if (canJumpNow && !P.hasJumped && (jp || P._jumpBuf > 0)) want = true;
  if (want){
    P.vy = C.JUMP_V * P.grav;
    P.grounded = false; P.hasJumped = true;
    P._coyote = 0; P._jumpBuf = 0;
    P.sqx = 0.82; P.sqy = 1.22;
    PC.G.jumps++;
    PC.Audio.sfx.jump();
    PC.particles.dust((P.x + S/2) * C.BLOCK, -P.y * C.BLOCK);
  }
  P.vy -= C.GRAVITY * P.grav * dt;
  P.y += P.vy * dt;
}
function settle(P, dt){
  if (P.grounded){ P._coyote = COYOTE; P.hasJumped = false; }
  else if (P._coyote > 0) P._coyote--;
  P.jumping = !P.grounded && P.hasJumped;
  P.canJump = P.grounded || (P._coyote > 0 && !P.hasJumped);
  if (!P.grounded){
    P.rot += dt * ROT_SPEED * (P.dir || 1) * P.grav;
  } else {
    P.rot = PC.utils.approach(P.rot, PC.utils.snap90(P.rot), dt * SNAP_SPEED);
  }
}
return { air: air, settle: settle, COYOTE: COYOTE, BUFFER: BUFFER };
})();