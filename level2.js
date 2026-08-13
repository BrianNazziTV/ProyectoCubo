/* ════════════════════════════════════════════
PROYECTO CUBO · level2.js  [TRIPLE AMENAZA · reversa direccional]
════════════════════════════════════════════ */
window.PC = window.PC || {};
(function(){
'use strict';
const dsl = PC.LevelDSL;
PC.registerLevel({
name: 'TRIPLE AMENAZA',
bpm: 140,
music: 'Level 2.mp3',
spawn: { x: -4, y: 0 },
finishX: 232,
objs: [
dsl.S(14), dsl.D(22), dsl.BK(30, 0, 2, 1), dsl.S(34), dsl.T(40),
// ── FLECHA: tunel con pilares ──
dsl.PT(50, 0, 'wave'),
dsl.BK(50, 7, 42, 1),
dsl.BK(62, 0, 2, 3),
dsl.BK(72, 0, 2, 4), dsl.CN(73, 5.2, 0),
dsl.BK(82, 0, 2, 3),
dsl.BK(88, 4, 2, 3),
dsl.PT(94, 0, 'cube'),
// ── UFO: torres para aletear ──
dsl.PT(100, 0, 'ufo'),
dsl.BK(108, 0, 2, 3),
dsl.BK(116, 0, 2, 4), dsl.CN(117, 5.4, 1),
dsl.BK(124, 0, 2, 5),
dsl.BK(132, 0, 2, 3),
// ── ARAÑA: piso/techo alternado ──
dsl.PT(138, 0, 'spider'),
dsl.BK(138, 6, 46, 1),
dsl.S(148), dsl.SC(154, 5), dsl.S(160), dsl.SC(166, 5), dsl.S(172),
dsl.GRAV(183, 1),
dsl.PT(186, 0, 'cube'),
dsl.D(196), dsl.T(204),
// ── REVERSA: ida y vuelta direccional ──
dsl.PT(214, 0, 'reverse'),
dsl.PT(198, 0, 'forward'),
dsl.CN(220, 2.4, 2), dsl.D(222),
],
});
})();