/* Movimento dos bonecos: toca capturas de pessoas reais (modelos/movimentos.js) nos 15 ossos de gente.js, mistura uma com a outra e acerta os pés no chão.
   Pose = {q: 15 quaternions globais, x, z: quadril, h: folga do pé mais baixo}. Ossos: 0 quadril, 1 tronco, 2 cabeça, 3/4 coxa D/E, 5/6 canela, 7/8 pé, 9/10 braço, 11/12 antebraço, 13/14 mão. */
window.CriarMovimento = function (T, GE) {
  'use strict';
  var C = {}, PAI = [-1, 0, 1, 0, 0, 3, 4, 5, 6, 1, 1, 9, 10, 11, 12], J = {}, v = new T.Vector3(), w = new T.Vector3(), q = new T.Quaternion(), m4 = new T.Matrix4(), qa = new T.Quaternion(), qb = new T.Quaternion(), NULA = function () { var p = { q: new Float32Array(60), x: 0, z: 0, h: 0 }; for (var i = 0; i < 15; i++) p.q[i * 4 + 3] = 1; return p; };
  function bin(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer); }
  for (var k in window.GENTE_MOV) { var o = window.GENTE_MOV[k]; C[k] = Object.assign({}, o, { q: bin(o.q), p: bin(o.p), D: (o.n - 1) / o.fps }); }
  ['h', 'f'].forEach(function (s) { var j = GE.J[s], L = []; [[j.q, 1], [j.t, 1], [j.c, 1], [j.x, -1], [j.x, 1], [j.jo, -1], [j.jo, 1], [j.p, -1], [j.p, 1], [j.o, -1], [j.o, 1], [j.e, -1], [j.e, 1], [j.u, -1], [j.u, 1]].forEach(function (a) { L.push(new T.Vector3(a[0].x * a[1], a[0].y, a[0].z)); }); J[s] = L; });
  function pega(p, nome, t, gira) {                                         // gira = repete em ciclo
    var c = C[nome], f = t * c.fps, n = c.n - 1; f = gira ? ((f % n) + n) % n : Math.max(0, Math.min(n - 1e-4, f)); var i = Math.floor(f), a = i * 60, b = a + 60, k = f - i, j = 0, Q = c.q, P = c.p; for (; j < 60; j++) p.q[j] = (Q[a + j] * (1 - k) + Q[b + j] * k) / 32767; i *= 3; p.x = (P[i] * (1 - k) + P[i + 3] * k) / 1000; p.z = (P[i + 1] * (1 - k) + P[i + 4] * k) / 1000; p.h = (P[i + 2] * (1 - k) + P[i + 5] * k) / 1000; return p;
  }
  // o = a -> b. pesos = força por osso (opcional)
  function junta(o, a, b, k, pesos) { for (var i = 0; i < 15; i++) { var g = pesos ? k * pesos[i] : k, j = i * 4, d = a.q[j] * b.q[j] + a.q[j + 1] * b.q[j + 1] + a.q[j + 2] * b.q[j + 2] + a.q[j + 3] * b.q[j + 3], s = d < 0 ? -g : g, h = 1 - g, x = a.q[j] * h + b.q[j] * s, y = a.q[j + 1] * h + b.q[j + 1] * s, z = a.q[j + 2] * h + b.q[j + 2] * s, r = a.q[j + 3] * h + b.q[j + 3] * s, l = 1 / Math.sqrt(x * x + y * y + z * z + r * r); o.q[j] = x * l; o.q[j + 1] = y * l; o.q[j + 2] = z * l; o.q[j + 3] = r * l; } var e = pesos ? k * pesos[0] : k; o.x = a.x + (b.x - a.x) * e; o.z = a.z + (b.z - a.z) * e; o.h = a.h + (b.h - a.h) * e; return o; }
  function espelha(o, a) { for (var i = 0; i < 15; i++) { var s = i < 3 ? i : i % 2 ? i + 1 : i - 1, j = i * 4, k = s * 4; T0[j] = a.q[k]; T0[j + 1] = -a.q[k + 1]; T0[j + 2] = -a.q[k + 2]; T0[j + 3] = a.q[k + 3]; } o.q.set(T0); o.x = -a.x; o.z = a.z; o.h = a.h; return o; } var T0 = new Float32Array(60);
  function deMatriz(p, M) { for (var i = 0; i < 15; i++) { q.setFromRotationMatrix(M[i]); p.q[i * 4] = q.x; p.q[i * 4 + 1] = q.y; p.q[i * 4 + 2] = q.z; p.q[i * 4 + 3] = q.w; } p.x = p.z = p.h = 0; return p; }
  // poses-chave feitas à mão (goleiro, cabeceio, comemoração), a partir dos ângulos de gente.js
  var eM = GE.ossos(), ID4 = new T.Matrix4(); function pe_(a) { GE.pose(eM, 'h', Object.assign({ raiz: ID4, mao: [0, 0] }, a)); return deMatriz(NULA(), eM); }
  var P = {
    base: pe_({ quad: [.34, 0, 0], tro: [.38, 0, 0], cab: [-.58, 0, 0], coxa: [[-1.02, .34], [-1.02, .34]], jo: [1.42, 1.42], pe: [-.42, -.42], bra: [[-.62, .66, .25], [-.62, .66, .25]], cot: [-.95, -.95] }),
    alto: pe_({ quad: [.24, 0, 0], tro: [.28, 0, 0], cab: [-.42, 0, 0], coxa: [[-.66, .30], [-.66, .30]], jo: [.94, .94], pe: [-.28, -.28], bra: [[-.52, .88, .25], [-.52, .88, .25]], cot: [-.80, -.80] }),
    carga: pe_({ quad: [.26, 0, -.30], tro: [.34, .10, -.14], cab: [-.35, .2, .2], coxa: [[-.30, .42], [-.95, .34]], jo: [.55, 1.25], pe: [-.1, -.30], bra: [[-.35, .40, .2], [-.75, .75, .1]], cot: [-.75, -.65] }),
    impulso: pe_({ quad: [.08, .10, -.98], tro: [.04, .05, -.16], cab: [-.1, .1, .25], coxa: [[-1.05, .22], [.20, .02]], jo: [1.25, .06], pe: [.25, .55], bra: [[-2.35, .25, 0], [-2.55, .22, 0]], cot: [-.35, -.22] }),
    voo: pe_({ quad: [0, .10, -1.36], tro: [-.12, 0, -.14], cab: [-.12, .1, .15], coxa: [[-.42, .26], [.10, 0]], jo: [.70, .14], pe: [.45, .55], bra: [[-2.88, .12, 0], [-2.92, .10, 0]], cot: [-.10, -.08] }),
    chao: pe_({ quad: [.10, .28, -1.50], tro: [.16, .10, .08], cab: [-.2, .1, .2], coxa: [[-.85, .12], [-.40, .02]], jo: [1.15, .62], pe: [.25, .35], bra: [[-2.45, .25, .1], [-2.70, .12, 0]], cot: [-.75, -.35] }),
    joelho: pe_({ quad: [.42, 0, 0], tro: [.62, 0, 0], cab: [-.70, 0, 0], coxa: [[-1.70, .22], [-1.15, .12]], jo: [2.05, 2.15], pe: [-.2, .5], bra: [[-1.05, .10, .25], [-1.05, .10, .25]], cot: [-.25, -.25] }),
    peito: pe_({ quad: [.10, 0, 0], tro: [.22, 0, 0], cab: [-.20, 0, 0], coxa: [[-.40, .20], [-.40, .20]], jo: [.60, .60], pe: [-.2, -.2], bra: [[-1.25, .10, .45], [-1.25, .10, .45]], cot: [-.75, -.75] }),
    cima: pe_({ quad: [-.05, 0, 0], tro: [-.10, 0, 0], cab: [-.30, 0, 0], coxa: [[-.05, .10], [-.35, .10]], jo: [.15, .75], pe: [.5, .5], bra: [[-2.92, .16, 0], [-2.92, .16, 0]], cot: [-.15, -.15] }),
    abre: pe_({ quad: [0, 0, 0], tro: [-.05, 0, 0], cab: [-.15, 0, 0], coxa: [[0, .1], [0, .1]], jo: [.1, .1], pe: [0, 0], bra: [[-.35, 1.42, 0], [-.35, 1.42, 0]], cot: [-.12, -.12] }),
    viva: pe_({ quad: [0, 0, 0], tro: [-.08, 0, 0], cab: [-.22, 0, 0], coxa: [[0, .1], [0, .1]], jo: [.1, .1], pe: [0, 0], bra: [[-2.75, .42, 0], [-2.75, .42, 0]], cot: [-.35, -.35] }),
    cabeca: pe_({ quad: [0, 0, 0], tro: [.14, 0, 0], cab: [.25, 0, 0], coxa: [[0, .1], [0, .1]], jo: [.1, .1], pe: [0, 0], bra: [[-2.15, .72, 0], [-2.15, .72, 0]], cot: [-2.25, -2.25] }),
    neutro: pe_({ quad: [0, 0, 0], tro: [.02, 0, 0], cab: [.02, 0, 0], coxa: [[0, .06], [0, .06]], jo: [.05, .05], pe: [-.03, -.03], bra: [[-.06, .10, .15], [-.06, .10, .15]], cot: [-.28, -.28] }),
    arco: pe_({ quad: [-.06, 0, 0], tro: [-.30, 0, 0], cab: [-.22, 0, 0], coxa: [[.22, .10], [.10, .12]], jo: [.95, .75], pe: [.5, .5], bra: [[-.75, .95, .2], [-.75, .95, .2]], cot: [-1.05, -1.05] }),
    golpe: pe_({ quad: [.05, 0, 0], tro: [.42, 0, 0], cab: [.30, 0, 0], coxa: [[-.30, .10], [-.18, .12]], jo: [.40, .30], pe: [.5, .5], bra: [[.35, .70, .1], [.35, .70, .1]], cot: [-1.0, -1.0] }) };
  // vira cabeça e um pouco do tronco para um lado (ângulo no espaço do boneco)
  var EY = new T.Vector3(0, 1, 0); function olha(p, ang) { [[1, .22], [9, .22], [10, .22], [11, .22], [12, .22], [13, .22], [14, .22], [2, .85]].forEach(function (o) { var j = o[0] * 4; qb.set(p.q[j], p.q[j + 1], p.q[j + 2], p.q[j + 3]).premultiply(qa.setFromAxisAngle(EY, ang * o[1])); p.q[j] = qb.x; p.q[j + 1] = qb.y; p.q[j + 2] = qb.z; p.q[j + 3] = qb.w; }); return p; }
  // braço (9/10) e antebraço (11/12) apontam para um ponto dado no espaço do boneco, depois de "aplica"
  var MB = GE.ossos(), JW = []; for (k = 0; k < 15; k++) JW.push(new T.Vector3());
  // monta as 15 matrizes. mundo = matriz do boneco; alt = altura do quadril (undefined: pé mais baixo na folga h)
  // giro do braço no próprio eixo, limitado para a manga não furar (a direção do braço não muda)
  var qt = new T.Quaternion(), qr = new T.Quaternion(), ax = new T.Vector3(), GIRO = .32; function destorce(q, i, L) { qr.copy(QS[1]).invert().multiply(q); ax.copy(L[i + 2]).sub(L[i]).normalize(); var d = qr.x * ax.x + qr.y * ax.y + qr.z * ax.z, an = 2 * Math.atan2(d, qr.w); if (an > Math.PI) an -= 2 * Math.PI; else if (an < -Math.PI) an += 2 * Math.PI; if (Math.abs(an) <= GIRO) return; qt.setFromAxisAngle(ax, (an > 0 ? GIRO : -GIRO) - an); q.multiply(qt); }
  var PES = [[0, 0, .172], [0, 0, -.062]];
  function aplica(M, s, p, mundo, alt) {
    var L = J[s], i, j, y = 9, b; for (i = 0; i < 15; i++) { j = i * 4; q.set(p.q[j], p.q[j + 1], p.q[j + 2], p.q[j + 3]); if (!i) JW[0].set(p.x, 0, p.z); else { b = PAI[i]; v.copy(L[i]).sub(L[b]).applyQuaternion(QS[b]); JW[i].copy(JW[b]).add(v); } if (i === 9 || i === 10) destorce(q, i, L); QS[i].copy(q); }
    if (alt === undefined) { for (i = 7; i < 9; i++) for (j = 0; j < 2; j++) { v.set(0, -L[i].y, PES[j][2]).applyQuaternion(QS[i]); y = Math.min(y, JW[i].y + v.y); } alt = p.h - y; }
    for (i = 0; i < 15; i++) { M[i].makeRotationFromQuaternion(QS[i]); v.copy(L[i]).applyQuaternion(QS[i]); M[i].setPosition(JW[i].x - v.x, JW[i].y + alt - v.y, JW[i].z - v.z); if (mundo) M[i].premultiply(mundo); } p.alt = alt; return M;
  } var QS = []; for (k = 0; k < 15; k++) QS.push(new T.Quaternion());
  // ponto do osso i (posição de repouso r) já no mundo do boneco
  function ponto(M, s, i, o, dx, dy, dz) { var l = J[s][i]; return o.set(l.x + (dx || 0), l.y + (dy || 0), l.z + (dz || 0)).applyMatrix4(M[i]); }
  // vira braço e antebraço do lado k (0 direita, 1 esquerda) para o alvo (no espaço do boneco, com o quadril em x, alt, z)
  var dr = new T.Vector3();
  function alcanca(p, s, k, alvo, forca, dobra) { var L = J[s], om = 9 + k, b1 = 1; v.copy(L[1]).sub(L[0]).applyQuaternion(q.set(p.q[0], p.q[1], p.q[2], p.q[3])); w.set(p.x, p.alt || 0, p.z).add(v); v.copy(L[om]).sub(L[1]).applyQuaternion(q.set(p.q[4], p.q[5], p.q[6], p.q[7])); w.add(v); dr.copy(alvo).sub(w); if (dr.lengthSq() < 1e-4) return; dr.normalize(); v.copy(L[13 + k]).sub(L[om]).normalize(); qa.setFromUnitVectors(v, dr); [om, om + 2, om + 4].forEach(function (i) { var j = i * 4; qb.set(p.q[j], p.q[j + 1], p.q[j + 2], p.q[j + 3]).slerp(qa, forca); p.q[j] = qb.x; p.q[j + 1] = qb.y; p.q[j + 2] = qb.z; p.q[j + 3] = qb.w; }); }
  // corrida contínua: mistura andar, trotar e correr pela velocidade; a passada acompanha a distância, para o pé não patinar
  var a1 = NULA(), a2 = NULA(), CI = ['anda', 'trota', 'corre'].map(function (n) { var c = C[n]; return { n: n, v: c.v, d: c.v * c.T, T: c.D, f0: c.f0 || 0 }; });
  function locomove(p, fase, vel) { var i = vel < CI[1].v ? 0 : 1, a = CI[i], b = CI[i + 1], k = Math.max(0, Math.min(1, (vel - a.v) / (b.v - a.v))); pega(a1, a.n, (fase + a.f0) * a.T, true); pega(a2, b.n, (fase + b.f0) * b.T, true); junta(p, a1, a2, k); p.x *= .5; p.z *= .5; return p; }
  function passada(vel) { var i = vel < CI[1].v ? 0 : 1, a = CI[i], b = CI[i + 1], k = Math.max(0, (vel - a.v) / (b.v - a.v)); return Math.max(.6, vel < a.v ? a.d * Math.max(.55, vel / a.v) : a.d + (b.d - a.d) * Math.min(1.9, k)); }
  return { C: C, J: J, P: P, olha: olha, nova: NULA, pega: pega, junta: junta, espelha: espelha, deMatriz: deMatriz, aplica: aplica, ponto: ponto, alcanca: alcanca, locomove: locomove, passada: passada, BRACOS: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1], APRUMO: [.55, .62, .72, .35, .35, .3, .3, .3, .3, .30, .30, .15, .15, .15, .15], TRONCO: [0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1] };
};
