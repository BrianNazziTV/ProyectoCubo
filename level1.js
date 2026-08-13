/* ════════════════════════════════════════════
PROYECTO CUBO · level1.js  [VOLTAJE + fondo por objetos]
Agrega DEC (fondo), COL (cambio de color) y CAM (zoom) de ejemplo.
════════════════════════════════════════════ */
window.PC = window.PC || {};
(function(){
'use strict';
const dsl = PC.LevelDSL;
PC.registerLevel({
name: 'VOLTAJE',
bpm: 128,
bg: '#0b1c34',
spawn: { x: -4, y: 0 },
finishX: 412,
objs: [
// fondo de ejemplo (capa 0, detras)
dsl.DEC(-6, 0, 60, 10, '#12294e', 0, 0.5),
dsl.DEC(54, 0, 60, 12, '#14305a', 0, 0.5),
dsl.DEC(114, 0, 70, 14, '#0e2240', 0, 0.5),
dsl.COL(108, '#1a2f55'),
dsl.COL(180, '#2a1a4e'),
dsl.COL(270, '#123a3a'),
dsl.CAM(108, 1.0),
dsl.CAM(180, 1.15),
dsl.CAM(270, 1.0),
// gameplay
dsl.S(14), dsl.S(24), dsl.D(36),
dsl.S(46), dsl.ORB(46, 2.6, 'yellow'),
dsl.BK(56, 0, 2, 1), dsl.CN(57, 2, 0),
dsl.PAD(66, 'yellow'),
dsl.BK(69, 0, 2, 2), dsl.CN(69, 3.2, 1),
dsl.S(78),
dsl.SPD(84, 2), dsl.S(92), dsl.S(98), dsl.SPD(104, 1),
dsl.PT(108, 0, 'ship'), dsl.BK(108, 7, 66, 1),
dsl.BK(124, 0, 3, 2), dsl.BK(138, 5, 3, 2), dsl.BK(152, 0, 3, 2), dsl.BK(166, 5, 3, 2),
dsl.PT(176, 0, 'cube'),
dsl.PT(180, 0, 'wave'), dsl.BK(180, 7, 44, 1),
dsl.BK(192, 0, 2, 3), dsl.BK(204, 4, 2, 3), dsl.CN(205, 2.5, 2), dsl.BK(216, 0, 2, 3),
dsl.PT(226, 0, 'cube'),
dsl.PT(230, 0, 'ufo'),
dsl.BK(240, 0, 2, 2), dsl.BK(250, 0, 2, 3), dsl.BK(260, 0, 2, 2),
dsl.PT(270, 0, 'spider'), dsl.BK(270, 6, 36, 1),
dsl.S(280), dsl.SC(286, 5), dsl.S(292), dsl.SC(298, 5),
dsl.GRAV(304, 1), dsl.PT(306, 0, 'cube'),
dsl.PT(318, 0, 'reverse'), dsl.PT(310, 0, 'forward'),
dsl.S(330), dsl.D(338),
dsl.BK(348, 6, 40, 1), dsl.GRAV(352, -1), dsl.SC(364, 5), dsl.SC(376, 5), dsl.GRAV(384, 1),
dsl.SPD(388, 1), dsl.D(396), dsl.S(402),
],
});
})();