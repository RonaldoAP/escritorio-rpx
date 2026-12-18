/* Veículos modelados por seções (em metros, frente em +x). Parte: 0 pintura, 1 vidro, 2 borracha e plástico, 3 farol, 4 lanterna, 5 roda, 6 carga clara. */
window.CriarVeiculos = function (T, leve) {
  'use strict';
  // seção: x, base, meia largura no ombro, altura do ombro, meia largura do teto, altura do teto | faixa até a próxima: b lataria, w para-brisa, v janela, p coluna
  var M = {
    hatch: { s: [[1.98, .36, .68, .60, .62, .64, 'b'], [1.84, .22, .82, .72, .72, .78, 'b'], [1.15, .20, .86, .86, .74, .94, 'b'], [.88, .20, .87, .92, .74, 1.00, 'w'], [.18, .20, .87, .95, .60, 1.45, 'v'], [-.48, .20, .87, .97, .61, 1.49, 'p'], [-.56, .20, .87, .97, .61, 1.49, 'v'], [-1.20, .20, .87, .99, .60, 1.46, 'p'], [-1.42, .20, .86, 1.0, .59, 1.43, 'w'], [-1.80, .24, .83, 1.0, .66, 1.06, 'b'], [-1.95, .38, .74, .88, .64, .94, 'b']], e: 1.25, r: .31 },
    seda: { s: [[2.25, .36, .70, .60, .64, .64, 'b'], [2.10, .22, .84, .72, .76, .77, 'b'], [1.20, .20, .88, .85, .77, .92, 'b'], [.86, .20, .89, .91, .77, .99, 'w'], [.10, .20, .89, .94, .61, 1.41, 'v'], [-.50, .20, .89, .96, .62, 1.44, 'p'], [-.58, .20, .89, .96, .62, 1.44, 'v'], [-1.18, .20, .89, .97, .60, 1.39, 'w'], [-1.72, .20, .88, .97, .74, 1.04, 'b'], [-2.15, .24, .84, .92, .74, 1.00, 'b'], [-2.26, .40, .76, .82, .70, .90, 'b']], e: 1.36, r: .32 },
    suv: { s: [[2.22, .42, .74, .72, .68, .78, 'b'], [2.08, .28, .88, .88, .80, .95, 'b'], [1.25, .26, .92, 1.02, .82, 1.10, 'b'], [.98, .26, .93, 1.07, .82, 1.15, 'w'], [.36, .26, .93, 1.10, .68, 1.66, 'v'], [-.38, .26, .93, 1.11, .69, 1.71, 'p'], [-.47, .26, .93, 1.11, .69, 1.71, 'v'], [-1.20, .26, .93, 1.12, .69, 1.70, 'p'], [-1.28, .26, .93, 1.12, .69, 1.69, 'v'], [-1.82, .26, .92, 1.13, .68, 1.64, 'w'], [-2.10, .30, .89, 1.12, .74, 1.20, 'b'], [-2.22, .44, .80, .98, .72, 1.06, 'b']], e: 1.38, r: .37 },
    onibus: { s: [[6.0, .45, 1.16, 1.10, 1.14, 1.15, 'w'], [5.82, .32, 1.26, 1.15, 1.18, 3.05, 'v'], [4.5, .32, 1.27, 1.25, 1.20, 3.15, 'p'], [4.3, .32, 1.27, 1.25, 1.20, 3.15, 'v'], [2.6, .32, 1.27, 1.25, 1.20, 3.15, 'p'], [2.45, .32, 1.27, 1.25, 1.20, 3.15, 'v'], [.75, .32, 1.27, 1.25, 1.20, 3.15, 'p'], [.6, .32, 1.27, 1.25, 1.20, 3.15, 'v'], [-1.1, .32, 1.27, 1.25, 1.20, 3.15, 'p'], [-1.25, .32, 1.27, 1.25, 1.20, 3.15, 'v'], [-2.95, .32, 1.27, 1.25, 1.20, 3.15, 'p'], [-3.1, .32, 1.27, 1.25, 1.20, 3.15, 'v'], [-5.0, .32, 1.27, 1.25, 1.20, 3.15, 'b'], [-5.9, .40, 1.25, 1.25, 1.16, 3.05, 'b'], [-6.0, .5, 1.2, 1.25, 1.10, 2.9, 'b']], e: 0, ex: [3.6, -3.3], r: .48 },
    caminhao: { s: [[4.1, .55, 1.0, 1.1, .98, 1.2, 'w'], [3.75, .45, 1.12, 1.25, 1.0, 2.45, 'v'], [2.9, .45, 1.12, 1.25, 1.02, 2.55, 'p'], [2.3, .45, 1.12, 1.25, 1.02, 2.55, 'b'], [2.25, .55, .95, 1.1, .9, 1.2, 'b'], [2.1, .6, .95, 1.1, .9, 1.2, 'b']], e: 0, ex: [3.0, -2.2, -3.1], r: .48, bau: [2.0, -4.1, 1.22, 1.05, 3.35] }
  };
  function faz(m) {
    var P = [], N = [], Q = [], seg = leve ? 8 : 12;
    function tri(a, b, c, na, nb, nc, k) { P.push.apply(P, a.concat(b, c)); N.push.apply(N, na.concat(nb, nc)); Q.push(k, k, k); }
    function plano(v, n, k) { tri(v[0], v[1], v[2], n, n, n, k); tri(v[0], v[2], v[3], n, n, n, k); }
    function caixa(x0, x1, y0, y1, z0, z1, k) { plano([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], k); plano([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], k); plano([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], k); plano([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], k); plano([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], k); }
    var an = m.s.map(function (s) { var x = s[0], b = s[1], w = s[2], o = s[3], r = s[4], t = s[5], l = [[x, b, w * .94], [x, b + (o - b) * .45, w], [x, o, w * .985], [x, t - (t - o) * .12, r], [x, t, r * .82], [x, t + .025, 0]]; return l.concat(l.slice(0, 5).reverse().map(function (p) { return [p[0], p[1], -p[2]]; })); });
    // normal suave por faixa: média das faces vizinhas no sentido do comprimento
    function nf(i, j) { var a = an[i][j], b = an[i + 1][j], c = an[i][j + 1], d = an[i + 1][j + 1], u = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], v = [c[0] - b[0], c[1] - b[1], c[2] - b[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map(function (q) { return q / l; }); if (n[1] * (a[1] - .9) + n[2] * (a[2] + c[2]) < 0) n = n.map(function (q) { return -q; }); return n; }
    function soma(l) { var s = [0, 0, 0]; l.forEach(function (n) { s[0] += n[0]; s[1] += n[1]; s[2] += n[2]; }); var q = Math.hypot(s[0], s[1], s[2]) || 1; return s.map(function (v) { return v / q; }); }
    for (var i = 0; i < an.length - 1; i++) for (var j = 0; j < 10; j++) {
      var f = m.s[i][6], faixa = j === 2 || j === 7, topo = j > 2 && j < 7, k = f === 'v' && faixa ? 1 : f === 'w' && (faixa || topo) ? 1 : j === 0 || j === 9 ? (m.ex ? 0 : 2) : 0;
      var n0 = nf(i, j), viz = function (a) { if (a < 0 || a > an.length - 2) return n0; var q = nf(a, j); return q[0] * n0[0] + q[1] * n0[1] + q[2] * n0[2] > .72 ? soma([q, n0]) : n0; }, na = viz(i - 1), nb = viz(i + 1);
      tri(an[i][j], an[i + 1][j], an[i + 1][j + 1], na, nb, nb, k); tri(an[i][j], an[i + 1][j + 1], an[i][j + 1], na, nb, na, k);
    }
    [0, an.length - 1].forEach(function (i) { var n = [i ? -1 : 1, 0, 0]; for (var j = 1; j < 10; j++) tri(an[i][0], an[i][j], an[i][j + 1], n, n, n, 0); });
    if (m.bau) { var B = m.bau; caixa(B[1], B[0], B[3], B[4], -B[2], B[2], 6); caixa(B[1], 2.2, .6, 1.0, -.5, .5, 2); }
    // faróis, lanternas, grade, para-choque e placa
    var a0 = m.s[0], a1 = m.s[m.s.length - 1], fx = a0[0], rx = m.bau ? m.bau[1] : a1[0], wz = a0[2], alt = (a0[1] + a0[3]) / 2 + .06, rz = m.bau ? 1.1 : a1[2], ra = m.bau ? .95 : m.ex ? .95 : a1[3] - .08;
    [-1, 1].forEach(function (s) { var z = s * (wz - .17); caixa(fx - .16, fx + .015, alt - .06, alt + .08, Math.min(z - .17, z + .17), Math.max(z - .17, z + .17), 3); z = s * (rz - .14); caixa(rx - .015, rx + .12, ra - .12, ra + .06, z - .15, z + .15, 4); });
    caixa(fx - .1, fx + .012, a0[1] + .02, alt - .08, -wz * .62, wz * .62, 2); if (!m.bau) caixa(rx - .012, rx + .1, a1[1] + .02, a1[1] + .16, -rz * .7, rz * .7, 2);
    // rodas com arco escuro
    var ex = m.ex || [m.e, -m.e * .96], lg = m.s[2][2];
    ex.forEach(function (x) { [-1, 1].forEach(function (s) { var R = m.r, z1 = s * (lg + .012), nz = [0, 0, s]; for (var i = 0; i < seg; i++) { var a = i / seg * 6.2832, b = (i + 1) / seg * 6.2832, c = function (q, r, z, y) { return [x + Math.cos(q) * r, Math.max(y || 0, R + Math.sin(q) * r), z]; };
      if (Math.sin((a + b) / 2) > -.45) tri([x, R, z1 - s * .006], c(a, R * 1.2, z1 - s * .006, .2), c(b, R * 1.2, z1 - s * .006, .2), nz, nz, nz, 2);
      tri([x, R, z1 + s * .008], c(a, R * .62, z1 + s * .008), c(b, R * .62, z1 + s * .008), nz, nz, nz, 5); tri(c(a, R * .62, z1 + s * .004), c(a, R, z1 + s * .004), c(b, R, z1 + s * .004), nz, nz, nz, 7); tri(c(a, R * .62, z1 + s * .004), c(b, R, z1 + s * .004), c(b, R * .62, z1 + s * .004), nz, nz, nz, 7);
      if (!leve) { var q0 = [Math.cos(a), Math.sin(a), 0], q1 = [Math.cos(b), Math.sin(b), 0]; tri(c(a, R, z1), c(b, R, z1), c(b, R, z1 - s * .22), q0, q1, q1, 7); tri(c(a, R, z1), c(b, R, z1 - s * .22), c(a, R, z1 - s * .22), q0, q1, q0, 7); } } }); });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('pt', new T.BufferAttribute(new Float32Array(Q), 1)); g.userData = { frente: fx, tras: rx, farol: alt, lant: ra, z: wz - .17, zr: rz - .14, comp: fx - rx, larg: lg * 2, tri: Q.length / 3 }; return g;
  }
  var r = {}; Object.keys(M).forEach(function (k) { r[k] = faz(M[k]); }); return r;
};
