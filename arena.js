/* Arena RPX: curva do estádio, cadeiras, torcida, gramado, fachada, letreiros e luzes. Código próprio. */
window.CriarArena = function (T, celular) {
  'use strict';
  var g = new T.Group(); g.position.y = 7;                       // a esplanada fica 7 m acima da rua
  var CL = window.ARENA_CLIMA, noturnos = [];                     // noturnos: luzes que somem de dia
  // ---- curva-base (a mesma de scripts/exportar_arena.py). x = norte, z = leste
  var A = 46, B = 29, RC = 40, ARC = Math.PI / 2 * RC, TR = [B, ARC, 2 * A, ARC, 2 * B, ARC, 2 * A, ARC, B], TOT = TR.reduce(function (a, b) { return a + b; }, 0);
  var CC = { 1: [A, B], 3: [-A, B], 5: [-A, -B], 7: [A, -B] };
  function base(u, o) {
    var s = (u - Math.floor(u)) * TOT, k = 0; while (k < 8 && s > TR[k]) { s -= TR[k]; k++; }
    var q = function (x, z, nx, nz, b) { o[0] = x; o[1] = z; o[2] = nx; o[3] = nz; o[4] = b; return o; }, b2 = function (v) { return (1 - v * v) * (1 - v * v); };
    if (k === 0) return q(A, s, 1, 0, b2(s / B)); if (k === 8) return q(A, s - B, 1, 0, b2((s - B) / B));
    if (k === 2) return q(A - s, B, 0, 1, b2((A - s) / A)); if (k === 4) return q(-A, B - s, -1, 0, b2((B - s) / B)); if (k === 6) return q(-A + s, -B, 0, -1, b2((s - A) / A));
    var a = (k - 1) / 2 * Math.PI / 2 + s / RC; return q(CC[k][0], CC[k][1], Math.cos(a), Math.sin(a), 0);
  }
  var _b = [0, 0, 0, 0, 0];
  function P(u, r, y, v) { base(u, _b); var d = r; return (v || new T.Vector3()).set(_b[0] + _b[2] * d, y || 0, _b[1] + _b[3] * d); }
  // ---- parte de fora (igual a scripts/exportar_arena.py): cobertura pelo contorno real e fachada oval
  var D_ = window.ARENA_DADOS, A2 = 70, B2 = 47, R2 = 59, ARC2 = Math.PI / 2 * R2, TR2 = [B2, ARC2, 2 * A2, ARC2, 2 * B2, ARC2, 2 * A2, ARC2, B2], PERF = [[0, 42.6], [.13, 44.3], [.45, 44.9], [.74, 43.0], [1, 36.8]];
  function P2(u) { var s = (u - Math.floor(u)) * TOT, k = 0; while (k < 8 && s > TR[k]) { s -= TR[k]; k++; } var f = s / TR[k], l = f * TR2[k]; if (k === 0) return [A2 + R2, l]; if (k === 8) return [A2 + R2, l - B2]; if (k === 2) return [A2 - l, B2 + R2]; if (k === 4) return [-A2 - R2, B2 - l]; if (k === 6) return [-A2 + l, -B2 - R2]; var a = (k - 1) / 2 * Math.PI / 2 + f * Math.PI / 2, c = { 1: [A2, B2], 3: [-A2, B2], 5: [-A2, -B2], 7: [A2, -B2] }[k]; return [c[0] + R2 * Math.cos(a), c[1] + R2 * Math.sin(a)]; }
  function hteto(t) { for (var i = 1; i < PERF.length; i++) if (t <= PERF[i][0]) return PERF[i - 1][1] + (PERF[i][1] - PERF[i - 1][1]) * (t - PERF[i - 1][0]) / (PERF[i][0] - PERF[i - 1][0]); return 36.8; }
  function T3(u, t, dy, v) { v = P(u, 18, 0, v); var q = P2(u); return v.set(v.x + (q[0] - v.x) * t, hteto(t) + (dy || 0), v.z + (q[1] - v.z) * t); }
  var EA = 128, EB = 114, EN = 2.5, ep = [], el = [0]; (function () { for (var i = 0; i <= 3600; i++) { var a = 2 * Math.PI * i / 3600, c = Math.cos(a), s = Math.sin(a); ep.push([EA * Math.sign(c) * Math.pow(Math.abs(c), 2 / EN), EB * Math.sign(s) * Math.pow(Math.abs(s), 2 / EN)]); if (i) el.push(el[i - 1] + Math.hypot(ep[i][0] - ep[i - 1][0], ep[i][1] - ep[i - 1][1])); } })(); var PERIM = el[3600], nE = [1, 0];
  function EX(w, off, y, v) { var d = (w - Math.floor(w)) * PERIM, a = 0, b = 3600; while (b - a > 1) { var m = (a + b) >> 1; if (el[m] <= d) a = m; else b = m; } var f = (d - el[a]) / Math.max(1e-9, el[b] - el[a]), x = ep[a][0] + (ep[b][0] - ep[a][0]) * f, z = ep[a][1] + (ep[b][1] - ep[a][1]) * f, nx = Math.sign(x) * Math.pow(Math.abs(x) / EA, EN - 1) / EA, nz = Math.sign(z) * Math.pow(Math.abs(z) / EB, EN - 1) / EB, l = Math.hypot(nx, nz) || 1; nE[0] = nx / l; nE[1] = nz / l; return (v || new T.Vector3()).set(x + nE[0] * off, y || 0, z + nE[1] * off); }
  function inversa(x, z) {                                        // ponto do plano -> {u, r}
    var cx = Math.max(-A, Math.min(A, x)), cz = Math.max(-B, Math.min(B, z)), dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); if (d < .01) return null; var s, b = 0;
    if (dx && dz) { var a = Math.atan2(dz, dx); if (a < 0) a += 2 * Math.PI; var kq = Math.min(3, Math.floor(a / (Math.PI / 2))); s = [B, B + ARC + 2 * A, B + 2 * ARC + 2 * A + 2 * B, B + 3 * ARC + 4 * A + 2 * B][kq] + (a - kq * Math.PI / 2) * RC; }
    else { var e = function (v) { return (1 - v * v) * (1 - v * v); }; if (dx > 0) { s = cz >= 0 ? cz : TOT + cz; b = e(cz / B); } else if (dz > 0) { s = B + ARC + (A - cx); b = e(cx / A); } else if (dx < 0) { s = B + 2 * ARC + 2 * A + (B - cz); b = e(cz / B); } else { s = B + 3 * ARC + 2 * A + 2 * B + (cx + A); b = e(cx / A); } }
    var r = d; return { u: s / TOT, r: r };
  }

  // ---- anéis, blocos e setores
  var NB = 36, PASSO = .52;
  var ANEIS = [{ r0: 14, y0: 1.5, r1: 31, y1: 9.9, n: 22, cent: 100 }, { r0: 29.2, y0: 12.4, r1: 34.4, y1: 14.8, n: 6, cent: 200 }, { r0: 32, y0: 17, r1: 36, y1: 18.6, n: 4, cent: 300 }, { r0: 35.6, y0: 20.9, r1: 54, y1: 34.6, n: 23, cent: 400 }];
  ANEIS.forEach(function (a) { a.d = (a.r1 - a.r0) / a.n; a.h = (a.y1 - a.y0) / a.n; });
  // na Norte, a Geral sobe até a parede do letreiro e ocupa o lugar da gold
  var NORTE_ = (function (a, n) { return { r0: a.r0, y0: a.y0, r1: a.r0 + a.d * n, y1: a.y0 + a.h * n, n: n, cent: a.cent, d: a.d, h: a.h }; })(ANEIS[0], 27);
  function anelDe(t, b) { return eGeral(t, b) ? NORTE_ : ANEIS[t]; }
  function existe(t, b) { return t !== 1 || !eGeral(0, b); }
  function lado(b) { base(b / NB, _b); return Math.abs(_b[2]) > Math.abs(_b[3]) ? (_b[2] > 0 ? 'Norte' : 'Sul') : (_b[3] > 0 ? 'Leste' : 'Oeste'); }
  // setores do mapa da Arena: N, NE, L, SE, S, SW, O, NW; visitantes só no anel de cima, entre as placas 415 e 418
  function quad(b) { return b <= 2 || b >= 34 ? 'N' : b <= 5 ? 'NE' : b <= 12 ? 'L' : b <= 15 ? 'SE' : b <= 20 ? 'S' : b <= 23 ? 'SW' : b <= 30 ? 'O' : 'NW'; }
  function visitante(t, b) { return t === 3 && b >= 15 && b <= 17; }
  function setor(t, b) { return eGeral(t, b) ? 'Geral' : visitante(t, b) ? 'Visitantes' : (t === 0 ? 'Gramado ' : t === 1 ? 'Gold ' : t === 2 ? 'Camarote ' : 'Alta ') + { N: 'Norte', NE: 'Nordeste', L: 'Leste', SE: 'Sudeste', S: 'Sul', SW: 'Sudoeste', O: 'Oeste', NW: 'Noroeste' }[quad(b)]; }
  function eGeral(t, b) { return t === 0 && (b <= 3 || b >= 33); }            // Arquibancada Norte: degraus pintados, em pé
  function numero(t, b) { return ANEIS[t].cent + b + 1; }

  // ---- cadeiras
  var fileiras = [], pos = [], dir = [], cor = [], inf = [], v1 = new T.Vector3(), v2 = new T.Vector3(), semente = 77; function R() { semente = (semente * 16807) % 2147483647; return semente / 2147483647; }
  ANEIS.forEach(function (a, t) {
    fileiras[t] = [];
    for (var b = 0; b < NB; b++) {
      fileiras[t][b] = []; a = anelDe(t, b); var u0 = (b - .5) / NB, u1 = (b + .5) / NB; if (!existe(t, b)) continue;
      for (var f = 0; f < a.n; f++) {
        var r = a.r0 + a.d * (f + .62), y = a.y0 + a.h * f, ac = [0], M = 28; P(u0, r, 0, v1); for (var k = 1; k <= M; k++) { P(u0 + (u1 - u0) * k / M, r, 0, v2); ac.push(ac[k - 1] + v1.distanceTo(v2)); v1.copy(v2); }
        var L = ac[M], folga = t === 3 && f >= 6 && f <= 10 ? 1.55 : .75, n = Math.floor((L - folga * 2) / PASSO), ini = (L - (n - 1) * PASSO) / 2, j = 0; fileiras[t][b].push({ i0: pos.length / 3, n: n });
        for (var c = 0; c < n; c++) {
          var d = ini + c * PASSO; while (j < M - 1 && ac[j + 1] < d) j++; var u = u0 + (u1 - u0) * (j + (d - ac[j]) / (ac[j + 1] - ac[j])) / M; P(u, r, y, v1); pos.push(v1.x, y, v1.z); dir.push(_b[2], _b[3]);
          var du = u > .5 ? u - 1 : u, q = null, e = .94 + R() * .1; if (!q) q = t === 2 ? [.045, .12, .34] : [.13, .50, .84]; cor.push(q[0] * e, q[1] * e, q[2] * e); inf.push(t * NB + b, R());
        }
      }
    }
  });
  var N = pos.length / 3; pos = new Float32Array(pos); dir = new Float32Array(dir); cor = new Float32Array(cor); inf = new Float32Array(inf);
  var U = { foco: { value: new T.Vector4(0, 0, 0, 0) }, det: { value: new T.Vector3(-9, -9, -9) }, t: { value: 0 }, festa: { value: 0 }, luz: { value: 1 }, gente: { value: 0 } };
  var LUZ = CL.GLSL + 'uniform vec4 foco;uniform float luz;vec3 ilumina(vec3 c,vec3 n,vec3 p,vec2 d){vec3 l=normalize(vec3(-p.x*.6,46.-p.y,-p.z*.6));float k=.40+.62*max(0.,dot(n,l))+.16*max(0.,n.y);k*=mix(.80,1.08,smoothstep(0.,34.,p.y));vec3 q=c*k*luz;q=mix(q,c*1.12*(ambC*(1.02+.22*n.y)+solC*max(0.,dot(n,solD))*solNaBoca(p)*1.1+acesa*.30),dia);float r=length(p-foco.xyz);vec3 s=vec3(.62,.64,.70)+exp(-r*r/34.)*vec3(.62,.66,.62)+exp(-r*r/1.6)*vec3(.35,.4,.35);return q*mix(vec3(1.),s,foco.w);}\n';
  function instancias(ge, a, b, c, d) { var ig = new T.InstancedBufferGeometry(); ig.index = ge.index; ig.setAttribute('position', ge.attributes.position); if (ge.attributes.normal) ig.setAttribute('normal', ge.attributes.normal); if (ge.attributes.uv) ig.setAttribute('uv', ge.attributes.uv); ig.setAttribute('ip', new T.InstancedBufferAttribute(a, 3)); ig.setAttribute('idr', new T.InstancedBufferAttribute(b, 2)); ig.setAttribute('ic', new T.InstancedBufferAttribute(c, 3)); ig.setAttribute('ii', new T.InstancedBufferAttribute(d, 2)); ig.instanceCount = a.length / 3; return ig; }
  function matCad(det) {
    return new T.ShaderMaterial({ side: T.DoubleSide, uniforms: CL.uni({ foco: U.foco, det: U.det, luz: U.luz, sel: { value: new T.Vector3(0, -99, 0) } }),
      vertexShader: 'attribute vec3 ip;attribute vec2 idr;attribute vec3 ic;attribute vec2 ii;uniform vec3 det,sel;varying vec3 vC;varying float vS;' + LUZ +
        'void main(){vec3 X=vec3(-idr.y,0.,idr.x),Z=vec3(-idr.x,0.,-idr.y);vec3 p=X*position.x+vec3(0.,position.y,0.)+Z*position.z;vec3 n=normalize(X*normal.x+vec3(0.,normal.y,0.)+Z*normal.z);' + (det ? '' : 'if(any(lessThan(abs(vec3(ii.x)-det),vec3(.5))))p*=0.;') +
        'p+=ip;float s=step(distance(ip,sel),.1);vC=mix(ilumina(ic,n,p,idr),vec3(1.,.80,.18)*(.6+.5*max(0.,n.y+.3)),s);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader: 'varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}' });
  }
  function geo(v, n, i) { var ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(new Float32Array(v), 3)); if (n) ge.setAttribute('normal', new T.BufferAttribute(new Float32Array(n), 3)); ge.setIndex(i); return ge; }
  var h = .23, gs = geo([-h, .43, .02, h, .43, .02, h, .44, .44, -h, .44, .44, -h, .44, .44, h, .44, .44, h, .33, .46, -h, .33, .46, -h, .42, .02, h, .42, .02, h, .88, -.09, -h, .88, -.09],
    [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, .2, 1, 0, .2, 1, 0, .2, 1, 0, .2, 1, 0, .25, .97, 0, .25, .97, 0, .25, .97, 0, .25, .97], [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 8, 9, 10, 8, 10, 11]);
  // cadeira de perto: concha curva com espessura
  var gd = (function () {
    var pf = [[.47, .33], [.465, .40], [.44, .435], [.32, .425], [.18, .405], [.06, .42], [.01, .47], [-.02, .56], [-.045, .68], [-.065, .80], [-.085, .88], [-.11, .905], [-.135, .88]], v = [], ix = [], S = 8;
    [0, 1].forEach(function (costa) { var s0 = v.length / 3; pf.forEach(function (q, i) { for (var j = 0; j <= S; j++) { var x = j / S * 2 - 1, w = .228 * (1 - .10 * Math.pow(Math.max(0, i - 8) / 4, 2)), c = Math.pow(Math.abs(x), 4) * .028, enc = i > 6; v.push(x * w, q[1] + (enc ? 0 : c) - (costa && !enc ? .03 : 0), q[0] + (enc ? c : 0) - (costa && enc ? .035 : 0)); } });
      for (var i = 0; i < pf.length - 1; i++) for (var j = 0; j < S; j++) { var a = s0 + i * (S + 1) + j, b = a + 1, c = a + S + 1, d = c + 1; costa ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); } });
    [[-.16, .1], [.16, .1]].forEach(function (p) { var s = v.length / 3, e = .018; [[-e, -e], [e, -e], [e, e], [-e, e]].forEach(function (k) { v.push(p[0] + k[0], .0, p[1] + k[1], p[0] + k[0], .4, p[1] + k[1]); }); for (var k = 0; k < 4; k++) { var a = s + k * 2, b = s + (k + 1) % 4 * 2; ix.push(a, a + 1, b, b, a + 1, b + 1); } });
    var ge = geo(v, null, ix); ge.computeVertexNormals(); return ge;
  })();
  function filtra(f) { var ids = []; for (var i = 0; i < N; i++) { var id = inf[i * 2]; if (!eGeral(Math.floor(id / NB), id % NB) && f(id)) ids.push(i); } var pega = function (a, k) { var o = new Float32Array(ids.length * k); ids.forEach(function (i, j) { for (var m = 0; m < k; m++) o[j * k + m] = a[i * k + m]; }); return o; }; return [pega(pos, 3), pega(dir, 2), pega(cor, 3), pega(inf, 2)]; }
  var todas = filtra(function () { return true; }), longe = new T.Mesh(instancias(gs, todas[0], todas[1], todas[2], todas[3]), matCad(false)); longe.frustumCulled = false; g.add(longe);
  var perto = null, pertoId = '';
  function detalhar(t, b) {
    var id = t + '/' + b; if (id === pertoId) return; pertoId = id; if (perto) { g.remove(perto); perto.geometry.dispose(); perto = null; }
    if (t < 0) { U.det.value.set(-9, -9, -9); return; } var bs = [(b + NB - 1) % NB, b, (b + 1) % NB].map(function (k) { return t * NB + k; }); U.det.value.set(bs[0], bs[1], bs[2]);
    var q = filtra(function (id) { return bs.indexOf(id) >= 0; }); perto = new T.Mesh(instancias(gd, q[0], q[1], q[2], q[3]), matPerto); perto.frustumCulled = false; g.add(perto);
  }
  var matPerto = matCad(true);
  function cadeira(t, b, f, c) { var q = fileiras[t][b][f], i = q.i0 + c; return { x: pos[i * 3], y: pos[i * 3 + 1], z: pos[i * 3 + 2], nx: dir[i * 2], nz: dir[i * 2 + 1], geral: eGeral(t, b) }; }
  function selecionar(s) { var v = s ? s : { x: 0, y: -99, z: 0 }; longe.material.uniforms.sel.value.set(v.x, v.y, v.z); matPerto.uniforms.sel.value.set(v.x, v.y, v.z); anelSel.position.set(v.x, v.y + .06, v.z); anelSel.visible = !!(s && s.geral); }
  var anelSel = new T.Mesh(new T.RingGeometry(.26, .40, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffd23c, toneMapped: false, depthTest: false, transparent: true })); anelSel.renderOrder = 12; anelSel.visible = false; g.add(anelSel);
  function apontar(o, d, teto) {                                    // raio (no espaço do grupo) -> cadeira mais próxima
    var best = 1e9, a = null; if (d.y >= 0) return null;
    if (teto && o.y > 43) { var tt = (43.5 - o.y) / d.y, i0 = inversa(o.x + d.x * tt, o.z + d.z * tt); if (i0 && i0.r > 18) return null; }
    ANEIS.forEach(function (n, t) {                                  // corta a rampa contínua do anel (na altura do assento)
      var alto = t ? n.y1 : NORTE_.y1, fim = t ? n.r1 : NORTE_.r1, k0 = Math.max(.3, (alto + 1 - o.y) / d.y), k1 = (n.y0 + .2 - o.y) / d.y, ant = null, ka = 0, m = (n.y1 - n.y0) / (n.r1 - n.r0), L = Math.min(k1, best);
      for (var k = k0; k <= L + .4; k += .4) {
        var x = o.x + d.x * k, y = o.y + d.y * k, z = o.z + d.z * k, q = inversa(x, z), r = q ? q.r : 0, s = y - (n.y0 + (r - n.r0) * m + .45);
        if (ant !== null && ant > 0 && s <= 0) { var f = ant / (ant - s), kk = ka + (k - ka) * f, q2 = inversa(o.x + d.x * kk, o.z + d.z * kk); var bb = q2 ? Math.floor(q2.u * NB + .5) % NB : 0, nb = anelDe(t, bb); if (q2 && q2.r >= n.r0 && q2.r < Math.min(fim, nb.r1) && existe(t, bb) && kk < best) { best = kk; a = { t: t, b: bb, f: Math.min(nb.n - 1, Math.floor((q2.r - n.r0) / n.d)), x: o.x + d.x * kk, z: o.z + d.z * kk }; } break; }
        ant = s; ka = k;
      } });
    if (!a) return null; var r = fileiras[a.t][a.b][a.f], m = 1e9; a.c = 0; for (var i = 0; i < r.n; i++) { var e = Math.hypot(pos[(r.i0 + i) * 3] - a.x, pos[(r.i0 + i) * 3 + 2] - a.z); if (e < m) { m = e; a.c = i; } } a.perto = m < .7; return a;
  }

  // ---- realce de blocos e setores
  var realces = [], mr = new T.MeshBasicMaterial({ color: 0x8fdcff, transparent: true, opacity: .38, depthWrite: false, side: T.DoubleSide, toneMapped: false }), gr = new T.Group(); g.add(gr);
  ANEIS.forEach(function (a, t) { for (var b = 0; b < NB; b++) { a = anelDe(t, b); var v = [], ix = []; for (var k = 0; k <= 8; k++) { var u = (b - .46 + .92 * k / 8) / NB; P(u, a.r0 + .1, a.y0 + 1.15, v1); v.push(v1.x, v1.y, v1.z); P(u, a.r1, a.y1 + 1.0, v1); v.push(v1.x, v1.y, v1.z); if (k) { var o = k * 2; ix.push(o - 2, o - 1, o, o, o - 1, o + 1); } } var m = new T.Mesh(geo(v, null, ix), mr); m.visible = false; m.renderOrder = 4; gr.add(m); realces.push(m); } });
  function realcar(f) { realces.forEach(function (m, i) { m.visible = !!(f && existe(Math.floor(i / NB), i % NB) && f(Math.floor(i / NB), i % NB)); }); }

  // ---- torcida: figuras desenhadas em canvas, uma por cadeira
  var at = document.createElement('canvas'); at.width = 1024; at.height = 512; (function () {
    var c = at.getContext('2d'), pel = ['#e0b08c', '#c58d66', '#9a6440', '#6d442b', '#e7bd9b', '#b57a52', '#7f5034', '#d19c77'], cab = ['#1b1411', '#2a1b14', '#15100e', '#100c0b', '#8a5a2c', '#1f1613', '#0e0b0a', '#c39a5a'], rou = ['listra', '#1184d6', 'listra', '#f2f5f9', 'listra', '#10151d', '#5bb8f2', 'listra'];
    for (var p = 0; p < 2; p++) for (var i = 0; i < 8; i++) { c.save(); c.translate(i * 128, p * 256); c.beginPath(); c.rect(0, 0, 128, 256); c.clip(); c.lineCap = 'round'; c.lineJoin = 'round';
      c.fillStyle = '#1a2436'; c.beginPath(); c.roundRect(40, 168, 22, 86, 8); c.roundRect(66, 168, 22, 86, 8); c.fill();
      var braco = function (pts) { c.strokeStyle = rou[i] === 'listra' ? '#1184d6' : rou[i]; c.lineWidth = 17; c.beginPath(); c.moveTo(pts[0], pts[1]); c.lineTo(pts[2], pts[3]); c.stroke(); c.strokeStyle = pel[i]; c.lineWidth = 12; c.beginPath(); c.moveTo(pts[2], pts[3]); c.lineTo(pts[4], pts[5]); c.stroke(); };
      if (p) { braco([38, 92, 20, 62, 18 + i % 3 * 6, 18]); braco([90, 92, 108, 62, 110 - i % 2 * 8, 16]); } else { braco([36, 94, 26, 130, 44, 152]); braco([92, 94, 102, 130, 84, 154]); }
      c.save(); c.beginPath(); c.roundRect(32, 80, 64, 100, 18); c.clip(); if (rou[i] === 'listra') { ['#1184d6', '#f2f6fa', '#0b0f15', '#f2f6fa', '#1184d6', '#f2f6fa', '#0b0f15', '#f2f6fa', '#1184d6'].reduce(function (x, k, j) { var w = j % 2 ? 3 : 11; c.fillStyle = k; c.fillRect(x, 78, w, 106); return x + w; }, 31); } else { c.fillStyle = rou[i]; c.fillRect(30, 78, 70, 106); } var s = c.createLinearGradient(32, 0, 96, 0); s.addColorStop(0, 'rgba(0,0,0,.28)'); s.addColorStop(.4, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,.25)'); c.fillStyle = s; c.fillRect(30, 78, 70, 106); c.restore();
      c.fillStyle = pel[i]; c.fillRect(56, 68, 16, 16); c.beginPath(); c.ellipse(64, 50, 19, 23, 0, 0, 7); c.fill(); c.fillStyle = cab[i]; c.beginPath(); c.ellipse(64, 40, 21, 18, 0, Math.PI, 0); c.fill(); if (i % 4 === 1) { c.beginPath(); c.roundRect(43, 38, 8, 46, 4); c.roundRect(77, 38, 8, 46, 4); c.fill(); } if (i === 5) { c.fillStyle = '#1184d6'; c.beginPath(); c.ellipse(64, 38, 22, 17, 0, Math.PI, 0); c.fill(); c.fillRect(60, 35, 30, 5); }
      c.fillStyle = 'rgba(30,15,10,.75)'; c.fillRect(55, 50, 5, 3); c.fillRect(68, 50, 5, 3); if (p) { c.beginPath(); c.ellipse(64, 63, 5, 4, 0, 0, 7); c.fill(); } c.restore(); } })();
  var tAt = new T.CanvasTexture(at); tAt.anisotropy = 4; tAt.premultiplyAlpha = true;
  var gq = geo([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], null, [0, 1, 2, 0, 2, 3]);
  var torcida = new T.Mesh(instancias(gq, pos, dir, cor, inf), new T.ShaderMaterial({ side: T.DoubleSide, uniforms: CL.uni({ at: { value: tAt }, t: U.t, festa: U.festa, foco: U.foco, luz: U.luz }),
    vertexShader: CL.GLSL + 'attribute vec3 ip;attribute vec2 idr;attribute vec3 ic;attribute vec2 ii;uniform float t,festa;varying vec2 vU;varying float vL;varying float vV;void main(){float h=ii.y,h2=fract(h*91.7);vec3 w=(modelMatrix*vec4(ip,1.)).xyz;vec3 c=cameraPosition-w;float dist=length(c);vec2 f=normalize(c.xz);vec3 X=vec3(f.y,0.,-f.x);' +
      'float nt=step(ii.x,35.)*step(.94,idr.x);float vis=0.;float ex=clamp(festa*1.6-h2*.6,0.,1.)*(1.-vis);float lg=step(11.,dist);ex*=lg;float pe=max(nt,max(ex,step(.90,h2)))*lg;float pul=abs(sin(t*(5.+h2*2.5)+h*30.))*(ex*.34+nt*.12);float esc=step(h,.93)*step(3.6,dist);float al=(1.78+.16*h2)*esc;' +
      'vec3 p=ip+vec3(-idr.x*.12,0.,-idr.y*.12)+X*(position.x*.92*esc+sin(t*1.4+h*40.)*.03*position.y);p.y+=position.y*al+mix(-.42,0.,pe)*esc+pul;' +
      'float i=floor(h2*8.),br=lg*max(step(.55,fract(h*17.3))*ex,step(.985,h2)+nt*step(.7,fract(h*7.7)));vU=vec2((i+position.x+.5)/8.,1.-(br+1.-position.y)/2.);vL=(.72+.36*fract(h*53.))*mix(1.,.86+.55*solNaBoca(ip),dia);vV=0.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);}',
    fragmentShader: 'uniform sampler2D at;uniform float luz;varying vec2 vU;varying float vL;varying float vV;void main(){vec4 c=texture2D(at,vU);if(c.a<.5)discard;vec3 k=c.rgb/c.a;float az=step(.12,k.b-k.r);k=mix(k,vec3(.77,.13,.07)*(.45+.75*k.b),az*vV);float px=fract((1.-vU.y)*2.)*256.,lx=fract(vU.x*8.)*128.;float tr=step(80.,px)*step(px,178.)*step(33.,lx)*step(lx,95.)*vV;k=mix(k,mix(vec3(.77,.13,.07),vec3(.04),step(.5,fract((px-80.)/33.)))*(1.-.3*abs(lx-64.)/32.),tr);gl_FragColor=vec4(k*vL*luz,1.);}' }));
  torcida.frustumCulled = false; torcida.visible = false; g.add(torcida);

  // ---- gramado: listras de corte transversais e marcação oficial (105 x 68)
  (function () {
    var v = [0, 0, 0], ix = [], n = 180; for (var i = 0; i < n; i++) { P(i / n, 13.4, 0, v1); v.push(v1.x, 0, v1.z); ix.push(0, 1 + (i + 1) % n, 1 + i); }
    var m = new T.Mesh(geo(v, null, ix), new T.ShaderMaterial({ side: T.DoubleSide, uniforms: CL.uni({ luz: U.luz }), vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: CL.GLSL + 'varying vec2 p;uniform float luz;float h(vec2 q){q=fract(q*vec2(123.3,456.2));q+=dot(q,q+45.3);return fract(q.x*q.y);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
        'float li(float d){float e=max(fwidth(d),.002);return 1.-smoothstep(.06,.06+e*1.3,abs(d));}float caixa(vec2 q,vec2 b){vec2 d=q-b;return max(d.x,d.y);}' +
        'void main(){vec2 a=abs(p);float dist=length(fwidth(p));float fora=step(0.,max(a.x-52.5,a.y-34.));float s=sin(p.x*3.14159/5.25);float w=fwidth(p.x)*1.2;float f=smoothstep(-.06-w,.06+w,s);vec3 c=mix(vec3(.105,.405,.135),vec3(.175,.535,.175),f);c=mix(c,vec3(.065,.275,.125),smoothstep(0.,.8,max(a.x-53.5,a.y-35.2)));' +
        'float g=n(p*1.3)*.5+n(p*7.)*.3+n(p*31.)*.2;float per=1.-smoothstep(.01,.06,dist);c*=.90+.20*g+(n(p*vec2(95.,60.))-.5)*.34*per;c*=1.06-.22*smoothstep(.2,1.,max(a.x/62.,a.y/44.));' +
        'float L=li(caixa(a,vec2(52.5,34.)));float D=1.-fora;L=max(L,D*li(p.x));L=max(L,D*li(length(p)-9.15));vec2 e=vec2(52.5-a.x,a.y);L=max(L,D*li(max(e.x-16.5,e.y-20.16)));L=max(L,D*li(max(e.x-5.5,e.y-9.16)));float pen=length(e-vec2(11.,0.));L=max(L,D*step(16.5,e.x)*li(pen-9.15));L=max(L,D*li(length(vec2(52.5,34.)-a)-1.));L=max(L,1.-smoothstep(.10,.12+dist*.4,min(pen,length(p))));' +
        'vec3 cn=mix(c,vec3(.95,.98,.94),L*.93)*luz,cd=mix(c*vec3(1.75,1.02,1.15),vec3(.98),L*.93)*mix(ambC*.92,ambC*.80+solC*1.02,solNaBoca(vec3(p.x,0.,p.y)))+mix(c*1.1,vec3(.6),L*.93)*acesa*.62;gl_FragColor=vec4(mix(cn,cd,dia),1.);}' })); g.add(m);
  })();

  // ---- tiras com textura ao longo da curva
  function cv(w, hh, f) { var c = document.createElement('canvas'); c.width = w; c.height = hh; f(c.getContext('2d'), w, hh); var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = T.RepeatWrapping; t.anisotropy = 8; return t; }
  function tira(r0, y0, r1, y1, tex, rep, o) { o = o || {}; var n = o.n || 360, a = o.u0 || 0, b = o.u1 === undefined ? 1 : o.u1, v = [], uv = [], ix = []; for (var i = 0; i <= n; i++) { var u = a + (b - a) * i / n, x = (o.fora ? 1 - i / n : i / n) * rep; (o.E ? EX : P)(u, r0, y0, v1); v.push(v1.x, y0, v1.z); (o.E ? EX : P)(u, r1, y1, v1); v.push(v1.x, y1, v1.z); uv.push(x, 0, x, 1); if (i) { var k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } }
    var ge = geo(v, null, ix); ge.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); var m = new T.Mesh(ge, new T.MeshBasicMaterial(Object.assign({ map: tex, side: T.DoubleSide, toneMapped: false }, o.mat || {}))); g.add(m); return m; }
  var F = '"Roboto Condensed","Arial Narrow",Arial,sans-serif', tris = function (c, x, y, hh) { ['#1a94e6', '#f4f8fb', '#05090f'].forEach(function (k, i) { c.fillStyle = k; c.beginPath(); c.moveTo(x + i * hh * .3 + hh * .16, y); c.lineTo(x + i * hh * .3 + hh * .42, y); c.lineTo(x + i * hh * .3 + hh * .26, y + hh); c.lineTo(x + i * hh * .3, y + hh); c.fill(); }); };
  var leds = tira(12.75, .05, 12.95, 1.05, cv(2048, 64, function (c, w, hh) { c.fillStyle = '#04142b'; c.fillRect(0, 0, w, hh); c.font = '800 italic 50px ' + F; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('RPX', 90, 35); tris(c, 520, 10, 44); c.fillStyle = '#fff'; c.fillText('ARENA RPX', 760, 35); tris(c, 1330, 10, 44); c.fillStyle = '#6cc6ff'; c.fillText('PORTO ALEGRE', 1560, 35); }), 10);
  tira(28.12, 11.52, 28.12, 12.52, cv(4096, 64, function (c, w, hh) { c.fillStyle = '#08254c'; c.fillRect(0, 0, w, hh); c.font = '700 46px ' + F; c.textBaseline = 'middle'; c.fillStyle = '#d5ecff'; for (var i = 0; i < 4; i++) { c.fillText('ARENA RPX', 60 + i * 1024, 34); c.fillStyle = '#58b8f0'; c.fillText('ESCRITÓRIO', 480 + i * 1024, 34); tris(c, 800 + i * 1024, 14, 36); c.fillStyle = '#d5ecff'; } }), 4, { u0: 3.5 / NB, u1: 1 - 3.5 / NB });
  // painel de LED na frente dos camarotes
  tira(31.12, 16.02, 31.12, 16.98, cv(4096, 128, function (c, w, hh) { c.fillStyle = '#05080d'; c.fillRect(0, 0, w, hh); c.scale(2, 2); c.textBaseline = 'middle'; for (var i = 0; i < 4; i++) { var x = i * 512; c.font = '800 italic 50px ' + F; c.fillStyle = '#f4f8fb'; c.fillText('RPX', x + 40, 34); c.font = '700 34px ' + F; c.fillStyle = '#6cc6ff'; c.fillText('ARENA RPX', x + 220, 34); tris(c, x + 436, 14, 36); } }), 14);
  tira(34.22, 20.17, 34.22, 21.07, cv(2048, 64, function (c, w, hh) { c.fillStyle = '#071d3e'; c.fillRect(0, 0, w, hh); c.fillStyle = '#2b87cf'; c.fillRect(0, 54, w, 5); c.font = '700 42px ' + F; c.textBaseline = 'middle'; c.fillStyle = '#b9dfff'; c.fillText('ARENA RPX', 80, 30); tris(c, 520, 10, 36); c.fillStyle = '#b9dfff'; c.fillText('PORTO ALEGRE', 1080, 30); }), 10);
  tira(35.92, 18.65, 35.92, 20.58, cv(2048, 96, function (c, w, hh) { c.fillStyle = '#111c2c'; c.fillRect(0, 0, w, hh); for (var i = 0; i < 32; i++) { var q = R(); c.fillStyle = q < .55 ? '#f2d9a0' : q < .75 ? '#8fb8d6' : '#22354a'; c.fillRect(i * 64 + 3, 12, 58, 70); if (q < .55) { c.fillStyle = 'rgba(70,45,20,.5)'; for (var k = 0; k < 3; k++) c.fillRect(i * 64 + 8 + R() * 46, 46 + R() * 10, 7, 36); } c.fillStyle = '#0c1522'; c.fillRect(i * 64 + 31, 12, 2, 70); } }), 6);
  // fachada de vidro: montantes, faixas entre andares, janelas acesas e banhos de luz azul
  var fachada = tira(0, 7.1, 0, 21.2, cv(4096, 512, function (c, w, hh) {
    var gr0 = c.createLinearGradient(0, 0, 0, hh); gr0.addColorStop(0, '#04133a'); gr0.addColorStop(.5, '#061f66'); gr0.addColorStop(1, '#04164a'); c.fillStyle = gr0; c.fillRect(0, 0, w, hh);
    for (var i = 0; i < w; i += 43) { c.fillStyle = 'rgba(' + (R() < .5 ? '40,110,255,' : '0,5,30,') + (R() * .20).toFixed(2) + ')'; c.fillRect(i, 0, 43, hh); }
    c.globalCompositeOperation = 'lighter'; for (i = 0; i < 6; i++) { var x = (i + .5) * w / 6 + (R() - .5) * 120, y = hh * (.45 + R() * .2), q = c.createRadialGradient(x, y, 0, x, y, 250); q.addColorStop(0, 'rgba(50,150,255,.95)'); q.addColorStop(.12, 'rgba(10,80,255,.75)'); q.addColorStop(.5, 'rgba(0,40,200,.35)'); q.addColorStop(1, 'rgba(0,20,120,0)'); c.fillStyle = q; c.fillRect(x - 250, 0, 500, hh); } c.globalCompositeOperation = 'source-over';
    [158, 300, 420].forEach(function (y) { c.fillStyle = 'rgba(26,92,220,.55)'; c.fillRect(0, y, w, 26); c.fillStyle = 'rgba(140,190,255,.22)'; c.fillRect(0, y, w, 2); });
    for (i = 0; i < 95; i++) { if (R() < .50) { c.fillStyle = R() < .62 ? '#f5e2a0' : '#9fd2ff'; c.globalAlpha = .65 + R() * .35; c.fillRect(i * 43 + 5, 62, 14, 82); c.fillRect(i * 43 + 22, 62, 14, 82); c.globalAlpha = 1; } if (R() < .35) { c.fillStyle = 'rgba(90,150,230,.22)'; c.fillRect(i * 43 + 4, 200, 35, 88); } }
    for (i = 0; i < w; i += 43) { c.fillStyle = 'rgba(1,6,28,.85)'; c.fillRect(i, 0, 3, hh); c.fillStyle = 'rgba(70,130,235,.35)'; c.fillRect(i + 3, 0, 1, hh); if (i % 86 === 0) { c.fillStyle = 'rgba(1,6,28,.6)'; c.fillRect(i + 21, 0, 2, hh); } }
    for (i = 0; i < 12; i++) { c.fillStyle = '#eaf6ff'; c.fillRect((i + .25) * w / 12, 236, 12, 10); }
  }), 7, { fora: true, n: 720, E: true });
  // a mesma fachada de dia: vidro azul refletindo o céu
  fachada.material.onBeforeCompile = function (s) { CL.uni(s.uniforms); s.uniforms.nev = CL.U.nev; s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = CL.GLSL + 'uniform vec3 nev;varying vec3 vWp;float fh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}\n' + s.fragmentShader.replace('#include <output_fragment>',
    'if(dia>0.){vec3 n=normalize(cross(dFdx(vWp),dFdy(vWp))),v=normalize(olho-vWp);if(dot(n,v)<0.)n=-n;vec2 g=vec2(vUv.x*95.2,vUv.y*12.),f=fract(g),e=fwidth(g)+.01;n=normalize(n+vec3(fh(floor(g))-.5,fh(floor(g)+7.)-.5,fh(floor(g)+3.)-.5)*.07);vec3 r=reflect(-v,n);float fr=.30+.70*pow(1.-max(0.,dot(n,v)),3.);' +
    'vec3 ceu=mix(nev*.92,alto,smoothstep(0.,.75,r.y));ceu=mix(vec3(.28,.31,.33)*ambC*1.5,ceu,smoothstep(-.10,.06,r.y));vec3 c=mix(vec3(.030,.20,.52)*(.82+.36*fh(floor(g)))*(ambC*1.2+solC*max(0.,dot(n,solD))*.8),ceu,fr*.62);c+=solC*pow(max(0.,dot(r,solD)),120.)*1.4;' +
    'float m=max(1.-smoothstep(.03,.03+e.x,min(f.x,1.-f.x)),1.-smoothstep(.05,.05+e.y,min(f.y,1.-f.y)));c=mix(c,vec3(.05,.12,.28),m*.55*(1.-smoothstep(.2,.8,e.x)));float fx=step(.5,fract(vUv.y*3.+.12))*step(fract(vUv.y*3.+.12),.62);c=mix(c,vec3(.10,.40,.78)*luzDia(n,1.),fx);c+=vec3(1.,.78,.42)*step(.72,fh(floor(g)+21.))*step(8.,g.y)*step(g.y,10.)*acesa*.45;' +
    'outgoingLight=mix(outgoingLight,pow(max(c,0.),vec3(2.2)),dia);}\n#include <output_fragment>'); };
  // ---- Arquibancada Norte: degraus pintados, como na Arena real
  var barras; var LG = window.RPX_LOGO_IMG, logo = function (c, x, y, w) { if (LG) c.drawImage(LG, x, y, w, w * LG.height / LG.width); };
  function estrela(c, x, y, rx, ry, k) { c.fillStyle = k; c.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? .42 : 1; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q); } c.closePath(); c.fill(); }
  (function () {
    var AZ = '#0a56cf', PR = '#0b0e14', BR = '#eef3f8', W = 2100, H = 560, bl = 300, M = W / 2;
    var tx = cv(W, H, function (c) {
      var X = function (b) { return M + b * bl; }, Y = function (v) { return H * (1 - v); };
      for (var b = -3; b <= 3; b++) { c.fillStyle = Math.abs(b) < 2 ? '#071a3a' : Math.abs(b) === 2 ? '#0a3f9c' : AZ; c.fillRect(X(b - .5), 0, bl, H); }
      [-2.5, -1.5, 1.5, 2.5].forEach(function (b) { c.fillStyle = BR; c.fillRect(X(b) - 15, 0, 30, H); });
      if (LG) c.drawImage(LG, M - 400, H * .5 - 162, 800, 324);      // marca pintada nos degraus, já corrigida para a inclinação
    });
    tx.wrapS = T.ClampToEdgeWrapping; var a = NORTE_, nd = ANEIS[0].n, v = [], uv = [], ix = [], n = 112, sh = [];
    for (var f = 0; f < a.n; f++) for (var parte = 0; parte < 2; parte++) { var o = v.length / 3, rA = a.r0 + a.d * (f + parte) - .015, rB = a.r0 + a.d * (f + 1) - .015, yA = a.y0 + a.h * f + .015, yB = yA + (parte ? a.h : 0), vA = (f + (parte ? .72 : 0)) / nd, vB = (f + (parte ? 1 : .72)) / nd;
      for (var i = 0; i <= n; i++) { var x = i / n, u = (x * 7 - 3.5) / NB; P(u, rA, yA, v1); v.push(v1.x, yA, v1.z); P(u, rB, yB, v1); v.push(v1.x, yB, v1.z); uv.push(x, vA, x, vB); sh.push(parte ? .62 : .84, parte ? .74 : 1); if (i) { var k = o + i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } } }
    var ge = geo(v, null, ix); ge.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); ge.setAttribute('sh', new T.BufferAttribute(new Float32Array(sh), 1));
    var m = new T.Mesh(ge, new T.ShaderMaterial({ side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -60, uniforms: CL.uni({ m: { value: tx }, foco: U.foco, luz: U.luz }), vertexShader: 'attribute float sh;varying vec2 u;varying float s;varying vec3 p;void main(){u=uv;s=sh;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: CL.GLSL + 'uniform sampler2D m;uniform vec4 foco;uniform float luz;varying vec2 u;varying float s;varying vec3 p;void main(){vec3 c=texture2D(m,u).rgb*s*luz*.96;c=mix(c,c*(ambC*1.35+solC*solNaBoca(p)*.9),dia);float r=length(p-foco.xyz);c*=mix(1.,.72+.5*exp(-r*r/26.),foco.w);gl_FragColor=vec4(c,1.);}' })); g.add(m); tx.encoding = T.LinearEncoding;
    // barras de apoio
    var bx = function (x, y, w, hh) { var q = new T.BoxGeometry(w, hh, .05); q.translate(x, y, 0); return q; }, ps = [bx(0, 1.02, 2.5, .05), bx(-1.23, .5, .05, 1.0), bx(1.23, .5, .05, 1.0)], bv = [], bi = []; ps.forEach(function (q) { var o = bv.length / 3; bv.push.apply(bv, q.attributes.position.array); q.index.array.forEach(function (i) { bi.push(i + o); }); });
    var L = [], O = new T.Object3D(); for (f = 1; f < 26; f += 3) for (var b = -3; b <= 3; b++) { var q = f % 2 ? [-.30, 0, .30] : [-.17, .17]; q.forEach(function (e) { var u = (b + e) / NB; P(u, a.r0 + a.d * f + .12, a.y0 + a.h * f, v1); O.position.copy(v1); O.rotation.y = Math.atan2(_b[2], _b[3]); O.updateMatrix(); L.push(O.matrix.clone()); }); }
    var im = new T.InstancedMesh(geo(bv, null, bi), new T.MeshBasicMaterial({ color: 0x5f7387 }), L.length); barras = im; L.forEach(function (q, i) { im.setMatrixAt(i, q); }); im.frustumCulled = false; g.add(im);
    // letreiro sobre o setor e faixas na grade da frente
    tira(34.78, 12.2, 34.78, 14.3, cv(4096, 128, function (c, w, hh) { c.fillStyle = '#0b1019'; c.fillRect(0, 0, w, hh); c.textBaseline = 'middle'; c.font = '800 108px "Roboto",Arial,sans-serif'; c.fillStyle = '#f4f8fb'; var t = ['ARENA RPX', 'ESCRITÓRIO', 'PORTO', 'ALEGRE'], s = ['#cfd8e0', '#cfd8e0', '#cfd8e0'], g0 = 130, W2 = t.reduce(function (x, y) { return x + c.measureText(y).width; }, 0), e = (w - 140) / (W2 + g0 * 3), x = 70; t.forEach(function (k, i) { c.save(); c.translate(x, 74); c.scale(e, .98); c.fillStyle = '#f4f8fb'; c.fillText(k, 0, 0); x += c.measureText(k).width * e; c.restore(); if (i < 3) { estrela(c, x + g0 * e / 2, 70, 42, 44, s[i]); x += g0 * e; } }); }), 1, { u0: -2.2 / NB, u1: 2.2 / NB, n: 60, mat: { side: T.BackSide } });
    ['PORTO ALEGRE', 'ARENA RPX', 'ESCRITÓRIO RPX', 'ARENA RPX', 'PORTO ALEGRE'].forEach(function (k, i) { tira(13.62, 1.5, 13.62, 2.42, cv(1024, 92, function (c, w, hh) { c.fillStyle = '#0d7cc4'; c.fillRect(0, 0, w, hh); c.fillStyle = '#080c12'; c.fillRect(0, 0, w, 9); c.fillRect(0, hh - 9, w, 9); c.font = '800 58px ' + F; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k, w / 2, 48, 800);  }), 1, { u0: (i - 2.44) / NB, u1: (i - 1.56) / NB, n: 14, mat: { side: T.BackSide } }); });
  })();

  function letreiro(u, larg) { var du = larg / 2 / PERIM; tira(.95, 8.3, .95, 8.3 + larg * .175, cv(2048, 358, function (c, w, hh) { c.fillStyle = '#eaf6ff'; c.fillRect(0, 0, w, hh); c.fillStyle = '#0a4f94'; c.fillRect(16, 16, w - 32, hh - 32); c.fillStyle = '#fff'; c.textBaseline = 'alphabetic'; c.font = '800 250px ' + F; var a = c.measureText('ARENA').width, e = 190 * 613 / 165, K = 1.12, x = (w - (a * K + 90 + e)) / 2; c.setTransform(K, 0, 0, 1, x, 0); c.fillText('ARENA', 0, 270); c.setTransform(1, 0, 0, 1, 0, 0); logo(c, x + a * K + 90, 82, e); }), 1, { fora: true, E: true, u0: u - du, u1: u + du, n: 40 }); tira(0, 8.3 + larg * .175, .95, 8.3 + larg * .175, null, 1, { E: true, u0: u - du, u1: u + du, n: 30, mat: { map: null, color: 0xbfe4ff } }); }
  letreiro(.5, 64); letreiro(0, 64);

  // ---- cobertura: raios de luz, pontos e brilho
  var teto = new T.Group(); g.add(teto);
  (function () {
    var v = [], uv = [], ix = [], n = 100; for (var i = 0; i < n; i++) { var u = (i + .5) / n, o = v.length / 3; [[.134, .22, 1.0], [.21, .22, 2.0], [.31, .22, 3.2], [.43, .22, 4.4]].forEach(function (q, k) { [-1, 1].forEach(function (s) { T3(u, q[0], q[1], v1); v2.set(-_b[3], 0, _b[2]).multiplyScalar(s * q[2] / 2); v.push(v1.x + v2.x, v1.y, v1.z + v2.z); uv.push((s + 1) / 2, k / 3); }); if (k) ix.push(o + k * 2 - 2, o + k * 2 - 1, o + k * 2, o + k * 2, o + k * 2 - 1, o + k * 2 + 1); }); }
    var ge = geo(v, null, ix); ge.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
    var m = new T.Mesh(ge, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;void main(){float x=abs(v.x-.5)*2.;float a=pow(max(0.,1.-x),1.6)*pow(1.-v.y,1.25);gl_FragColor=vec4((vec3(.15,.34,.95)*1.5+vec3(.45,.65,.6)*pow(max(0.,1.-x),8.)*(1.-v.y))*a,1.);}' })); m.renderOrder = 3; teto.add(m); noturnos.push(m);
  })();
  function pontos(l, tam, c, pai) {
    var ge = new T.BufferGeometry(), a = new Float32Array(l.length * 3); l.forEach(function (p, i) { a[i * 3] = p.x; a[i * 3 + 1] = p.y; a[i * 3 + 2] = p.z; }); ge.setAttribute('position', new T.BufferAttribute(a, 3));
    var m = new T.Points(ge, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { e: escP, s: { value: tam }, c: { value: new T.Color(c) } }, vertexShader: 'uniform float e,s;varying float k;void main(){vec4 v=modelViewMatrix*vec4(position,1.);float q=s*e/-v.z;k=min(1.,q/2.+.2);gl_PointSize=clamp(q,2.,120.);gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform vec3 c;varying float k;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*k*(pow(max(0.,1.-r),3.)*.9+smoothstep(.22,.08,r)),1.);}' })); m.renderOrder = 6; m.frustumCulled = false; (pai || g).add(m); noturnos.push(m); return m;
  }
  var escP = { value: 900 }, l1 = [], l2 = [], l3 = [], l4 = [], i; for (i = 0; i < 100; i++) l1.push(T3((i + .5) / 100, .133, .35)); for (i = 0; i < 96; i++) { [[i / 96, .085, 38.2], [(i + .5) / 96, .21, 37.6], [i / 96, .35, 37.2]].forEach(function (q) { var p = T3(q[0], q[1]); p.y = q[2]; l2.push(p); }); } D_.postes.forEach(function (p) { l3.push(new T.Vector3(p[0], 8.15, p[1])); }); D_.bordaLuz.forEach(function (p) { l4.push(new T.Vector3(p[0], .5, p[1])); });
  (function () { var v = [], c = [], uv = [], ix = []; function poca(x, z, raio, cr) { v1.set(x, 0, z); var o = v.length / 3; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (k) { v.push(v1.x + k[0] * raio, .07, v1.z + k[1] * raio); uv.push(k[0], k[1]); c.push(cr[0], cr[1], cr[2]); }); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    D_.postes.forEach(function (p) { poca(p[0], p[1], 7.6, [.60, .55, .22]); }); D_.bordaLuz.forEach(function (p) { poca(p[0], p[1], 3.4, [.04, .30, .80]); }); var ge = geo(v, null, ix); ge.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); ge.setAttribute('c', new T.BufferAttribute(new Float32Array(c), 3));
    var m = new T.Mesh(ge, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, vertexShader: 'attribute vec3 c;varying vec3 k;varying vec2 u;void main(){k=c;u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 k;varying vec2 u;void main(){float r=length(u);gl_FragColor=vec4(k*pow(max(0.,1.-r),1.5),1.);}' })); m.renderOrder = 2; g.add(m); noturnos.push(m); })();
  pontos(l1, 1.7, 0xbfe2ff, teto); var refl = pontos(l2, 2.6, 0xe9f4ff, teto); pontos(l3, 2.6, 0xfff0b8); pontos(l4, 3.2, 0x3aa6ff); var l5 = []; for (var rn in D_.rampas) D_.rampas[rn].forEach(function (p, i) { if (i % 4 === 2) l5.push(new T.Vector3(p[0], p[2] + 1.3, p[1])); }); pontos(l5, 2.6, 0xffc27a);

  // ---- telões, traves, bancos, bandeirinhas
  var telao = document.createElement('canvas'); telao.width = 768; telao.height = 384; var tt = new T.CanvasTexture(telao); tt.encoding = T.sRGBEncoding;
  function placar(a, b, gol) { var c = telao.getContext('2d'); c.fillStyle = gol ? '#0d86da' : '#04122a'; c.fillRect(0, 0, 768, 384); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; if (gol) { c.font = '900 260px ' + F; c.fillText('GOOOL!', 384, 210); } else { c.fillStyle = '#0d86da'; c.fillRect(0, 0, 768, 74); c.fillStyle = '#fff'; c.font = '700 48px ' + F; c.fillText('ARENA RPX', 384, 40); c.font = '800 130px ' + F; logo(c, 134, 150, 500); } tt.needsUpdate = true; }
  var teloes = new T.Group(); g.add(teloes); placar(0, 0); [[1, -Math.PI / 2], [-1, Math.PI / 2]].forEach(function (s) { var m = new T.Mesh(new T.PlaneGeometry(13, 6.5), new T.MeshBasicMaterial({ map: tt, toneMapped: false })); m.position.set(s[0] * (A + 29), 35.2, 0); m.rotation.y = s[1]; m.rotation.order = 'YXZ'; m.rotation.x = .16; teloes.add(m); var f = new T.Mesh(new T.BoxGeometry(13.6, 7.1, .5), new T.MeshBasicMaterial({ color: 0x060b14 })); f.position.set(0, 0, -.3); m.add(f); });
  var br = new T.MeshLambertMaterial({ color: 0xf6f9fc, emissive: 0x777c82 }); function tubo(a, b, r, m) { var d = b.clone().sub(a), o = new T.Mesh(new T.CylinderGeometry(r, r, d.length(), 8), m); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); g.add(o); }
  var VV = function (x, y, z) { return new T.Vector3(x, y, z); }, rede = [];
  [1, -1].forEach(function (s) { var x = s * 52.5, f = s * 54.5; [-3.66, 3.66].forEach(function (z) { tubo(VV(x, 0, z), VV(x, 2.44, z), .06, br); tubo(VV(x, 2.44, z), VV(s * 53.5, 2.44, z), .03, br); tubo(VV(f, 0, z), VV(s * 53.5, 2.44, z), .025, br); }); tubo(VV(x, 2.44, -3.66), VV(x, 2.44, 3.66), .06, br);
    for (var i = 0; i <= 36; i++) { var z = -3.66 + 7.32 * i / 36; rede.push(x, 2.44, z, s * 53.5, 2.44, z, s * 53.5, 2.44, z, f, 0, z); } for (i = 0; i <= 12; i++) { var k = i / 12; rede.push(s * (53.5 + k), 2.44 * (1 - k), -3.66, s * (53.5 + k), 2.44 * (1 - k), 3.66); [-3.66, 3.66].forEach(function (z) { rede.push(x, 2.44 * (1 - k), z, s * (53.5 + k), 2.44 * (1 - k), z); }); }
    [-34, 34].forEach(function (z) { tubo(VV(x, 0, z), VV(x, 1.5, z), .025, br); var b = new T.Mesh(new T.PlaneGeometry(.45, .32), new T.MeshBasicMaterial({ color: 0xffd23c, side: T.DoubleSide })); b.position.set(x - s * .23, 1.33, z); g.add(b); }); });
  var gr2 = new T.BufferGeometry(); gr2.setAttribute('position', new T.BufferAttribute(new Float32Array(rede), 3)); g.add(new T.LineSegments(gr2, new T.LineBasicMaterial({ color: 0xdfe8f0, transparent: true, opacity: .42 })));
  [-14, 14].forEach(function (x) { var az = new T.MeshLambertMaterial({ color: 0x0f66b4, emissive: 0x06264a }), m = new T.Mesh(new T.BoxGeometry(11, .12, 2), az); m.position.set(x, 2.15, -39); g.add(m); m = new T.Mesh(new T.BoxGeometry(11, 2.1, .1), new T.MeshBasicMaterial({ color: 0x9fd4ff, transparent: true, opacity: .22, depthWrite: false })); m.position.set(x, 1.1, -39.95); g.add(m); for (var i = 0; i < 12; i++) { m = new T.Mesh(new T.BoxGeometry(.6, .9, .6), az); m.position.set(x - 4.95 + i * .9, .45, -39.2); g.add(m); } });

  // ---- guarda-corpos de vidro e placas numeradas das saídas do anel superior
  [[13.8, 1.5], [28.9, 12.55, 1], [31.6, 17.1], [35.2, 20.95]].forEach(function (q) { var tr = q[2] ? { u0: 3.5 / NB, u1: 1 - 3.5 / NB } : {}; tira(q[0], q[1], q[0], q[1] + .95, null, 1, Object.assign({ mat: { map: null, color: 0xa9d2f0, transparent: true, opacity: .13, depthWrite: false } }, tr)); tira(q[0], q[1] + .95, q[0], q[1] + 1.03, null, 1, Object.assign({ mat: { map: null, color: 0xb9c8d8 } }, tr)); });
  (function () { var c = document.createElement('canvas'); c.width = c.height = 768; var x = c.getContext('2d'), a = ANEIS[3], v = [], uv = [], ix = []; x.fillStyle = '#0a1420'; x.fillRect(0, 0, 768, 768); x.fillStyle = '#fff'; x.font = '800 74px ' + F; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (var b = 0; b < 36; b++) { var cx = b % 6, cy = Math.floor(b / 6), o = b * 4; x.fillText(String(a.cent + (b + NB - 1) % NB + 1), cx * 128 + 64, cy * 128 + 68); P((b - .5) / NB, a.r0 + a.d * 10.75, 0, v1); var tx = -_b[3], tz = _b[2], y = a.y0 + a.h * 6 + 2.25; [[-1.05, 0], [1.05, 0], [1.05, .8], [-1.05, .8]].forEach(function (k) { v.push(v1.x + tx * k[0], y + k[1], v1.z + tz * k[0]); }); uv.push(cx / 6, 1 - (cy + .82) / 6, (cx + 1) / 6, 1 - (cy + .82) / 6, (cx + 1) / 6, 1 - (cy + .22) / 6, cx / 6, 1 - (cy + .22) / 6); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    var ge = geo(v, null, ix), t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; ge.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.add(new T.Mesh(ge, new T.MeshBasicMaterial({ map: t, side: T.DoubleSide, toneMapped: false }))); })();

  // ---- estrutura assada no Blender
  // peças do Blender de dia: cor própria + sol, com a sombra do telhado onde ela cai
  var DIA = { arquibancada: ['vec3(.56,.57,.58)', 1], escadas: ['vec3(.62,.61,.58)', 1], muros: ['vec3(.16,.20,.27)', 1], cobertura: ['vec3(.80,.82,.84)', 0], aros: ['vec3(.62,.65,.69)', 0], trelica: ['vec3(.84,.86,.88)', 3], apoios: ['vec3(.80,.82,.84)', 0], caixas: ['vec3(.74,.76,.78)', 0], faixas: ['vec3(.07,.31,.60)', 0], terreo: ['vec3(.30,.32,.35)', 2], esplanada: ['vec3(.60,.59,.56)', 2], rampas: ['vec3(.58,.57,.54)', 0], rua_baixa: ['vec3(.36,.37,.38)', 0], guarda_corpo: ['vec3(.66,.69,.72)', 0], postes: ['vec3(.50,.53,.57)', 0], publico: ['', 2] };
  function diurno(m, n) {
    var k = DIA[n] || ['vec3(.6)', 0]; m.onBeforeCompile = function (s) { CL.uni(s.uniforms); s.vertexShader = 'varying vec3 vLp;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvLp=(modelMatrix*vec4(transformed,1.)).xyz-vec3(0.,7.,0.);');
      s.fragmentShader = CL.GLSL + 'varying vec3 vLp;float dh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float dn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(dh(i),dh(i+vec2(1,0)),f.x),mix(dh(i+vec2(0,1)),dh(i+vec2(1,1)),f.x),f.y);}\n' + s.fragmentShader.replace('#include <output_fragment>', 'if(dia>0.){vec3 n=normalize(cross(dFdx(vLp),dFdy(vLp)));if(dot(n,olho-vec3(0.,7.,0.)-vLp)<0.)n=-n;vec3 al=' + (k[0] || 'clamp(pow(max(diffuseColor.rgb,0.),vec3(.45)),0.,.95)') + ';' +
        (n === 'esplanada' ? 'al*=.90+.14*dn(vLp.xz*.35)+.08*dn(vLp.xz*2.1);vec2 q=abs(fract(vLp.xz/3.)-.5);al*=1.-.16*smoothstep(.485,.497,max(q.x,q.y))*(1.-smoothstep(60.,220.,length(olho-vLp)));' : n === 'publico' ? '' : 'al*=.93+.12*dn(vLp.xz*.5+vLp.y*.4);') + (n === 'cobertura' ? 'al*=.80+.20*smoothstep(.0,.10,dot(diffuseColor.rgb,vec3(.33)));if(n.y<-.2)al*=.75;' : '') +
        'float so=' + ['1.', 'solNaBoca(vLp)', 'solNaEsplanada(vLp)', 'mix(1.,solNaBoca(vLp),step(length(max(abs(vLp.xz)-vec2(70.,47.),0.)),50.))'][k[1]] + ';vec3 c=al*luzDia(n,so)' + (k[1] === 1 || k[1] === 3 ? '*1.12+al*(.10+.22*acesa)' : '') + ';outgoingLight=mix(outgoingLight,pow(max(c,0.),vec3(2.2)),dia);}\n#include <output_fragment>\nif(dia>0.)gl_FragColor.rgb=mix(gl_FragColor.rgb,outgoingLight,dia);'); };
    m.customProgramCacheKey = function () { return 'dia-' + n; };
  }
  var FORCA = { arquibancada: .17, escadas: .24, muros: .42, cobertura: 1.15, aros: .17, trelica: .36, apoios: 6.5, caixas: 7.0, faixas: 3.0, terreo: 1.25, esplanada: 2.5, rampas: 2.9, rua_baixa: 2.4, guarda_corpo: 1.6, postes: 2.4, publico: 2.4 }, partes = {};
  function estrutura(gl, ganhos) {
    gl.scene.traverse(function (o) { if (!o.isMesh) return; var r = o; while (r.parent && r.parent !== gl.scene) r = r.parent; var m = o.material; o.material = new T.MeshBasicMaterial({ color: m.color.clone().multiplyScalar((ganhos[r.name] || 1) * (FORCA[r.name] || 1)), vertexColors: true, side: T.DoubleSide }); diurno(o.material, r.name); (partes[r.name] = partes[r.name] || []).push(o); });
    var AMB = { arquibancada: .34, escadas: .38, muros: .14, trelica: .34, apoios: .5, aros: .2, postes: .3, guarda_corpo: .4, rua_baixa: .16, rampas: .24, caixas: .42, esplanada: .16, terreo: .12, publico: .15 };
    for (var n in AMB) (partes[n] || []).forEach(function (o) { var c = o.geometry.attributes.color, q = c.array instanceof Uint8Array ? 255 : c.array instanceof Uint16Array ? 65535 : 1, k = new Float32Array(c.count * 3), a = AMB[n]; for (var i = 0; i < c.count; i++) { k[i * 3] = a + (1 - a) * c.getX(i) / q; k[i * 3 + 1] = a + (1 - a) * c.getY(i) / q; k[i * 3 + 2] = a + (1 - a) * c.getZ(i) / q; } o.geometry.setAttribute('color', new T.BufferAttribute(k, 3)); });
    g.add(gl.scene); gl.scene.updateMatrixWorld(true);
    (partes.cobertura || []).concat(partes.esplanada || [], partes.rampas || [], partes.terreo || []).forEach(function (o) { var ge = o.geometry.clone(), m = o.matrixWorld.clone(); m.premultiply(new T.Matrix4().copy(g.matrixWorld).invert()); var p = ge.attributes.position, a = new Float32Array(p.count * 3), v = new T.Vector3(); for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; } var q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(a, 3)); q.setIndex(ge.index); g.add(CL.sombra(q, '', .075, 7)); });
    g.add(CL.sombra(fachada.geometry, '', .075, 7));
    CL.ouvir(function (n) { noturnos.forEach(function (m) { m.material.visible = n !== 'dia'; }); });
  }
  function cobrir(v) { teto.visible = v; ['cobertura', 'aros', 'trelica', 'apoios', 'caixas'].forEach(function (n) { (partes[n] || []).forEach(function (o) { o.visible = v; }); }); refl.visible = v; }
  return { T: T, grupo: g, P: P, tira: tira, cv: cv, geo: geo, normal: function () { return _b; }, EX: EX, nE: nE, T3: T3, dados: D_, estrela: estrela, inversa: inversa, ANEIS: ANEIS, anelDe: anelDe, existe: existe, NB: NB, total: N, fileiras: fileiras, lado: lado, quad: quad, visitante: visitante, setor: setor, numero: numero, eGeral: eGeral, cadeira: cadeira, apontar: apontar, detalhar: detalhar, selecionar: selecionar, realcar: realcar, torcida: torcida, uniformes: U, placar: placar, telao: telao, telaoTx: tt, leds: leds, barras: barras, estrutura: estrutura, cobrir: cobrir, teloes: teloes, partes: partes, escP: escP };
};
