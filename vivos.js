/* Agentes vivos: cada boneco mostra o que o agente está fazendo no OpenBot. Os dados vêm de vigiar.py, que só existe no computador do escritório;
   sem ele (site público, arquivo aberto direto) nada é inventado: os bonecos só respiram e o resumo não aparece. */
(function () {
  'use strict';
  var X = window.RPX, T = X.T, LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), est = null, recebido = 0, L = [], marca = null, rel = 0, calmo = X.reduzido, esc = X.escritorio;
  var NOME = { trabalha: 'trabalhando', espera: 'esperando você', pronto: 'livre', dorme: 'descansando' };
  function tempo(m) { return m < 1 ? 'agora' : m < 60 ? 'há ' + Math.round(m) + ' min' : m < 1440 ? 'há ' + Math.round(m / 60) + ' h' : 'há ' + Math.round(m / 1440) + (m < 2160 ? ' dia' : ' dias'); }
  // balões: reticências de quem digita, aviso de quem espera e o "z" de quem descansa
  function tex(f) { var c = document.createElement('canvas'); c.width = 256; c.height = 128; f(c.getContext('2d')); var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; }
  function balao(x, cor, borda) { x.fillStyle = cor; x.strokeStyle = borda; x.lineWidth = 6; x.beginPath(); x.roundRect(28, 10, 200, 84, 40); x.fill(); x.stroke(); x.beginPath(); x.moveTo(112, 92); x.lineTo(128, 120); x.lineTo(146, 92); x.fill(); }
  var TX = { trabalha: [0, 1, 2, 3].map(function (k) { return tex(function (x) { balao(x, '#0c2a1c', '#35e07f'); for (var i = 0; i < 3; i++) { x.fillStyle = i < k ? '#eafff2' : '#35e07f55'; x.beginPath(); x.arc(84 + i * 44, 52, 13, 0, 7); x.fill(); } }); }),
    espera: [tex(function (x) { balao(x, '#3a2a05', '#ffc23c'); x.fillStyle = '#ffe9b8'; x.font = '800 66px Figtree,Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 128, 56); })],
    dorme: [tex(function (x) { x.fillStyle = '#b9d4f2'; x.font = '800 62px Figtree,Arial'; x.fillText('z', 70, 110); x.font = '800 48px Figtree,Arial'; x.fillText('z', 116, 78); x.font = '800 36px Figtree,Arial'; x.fillText('z', 152, 46); })] };
  // ---- articulação: a malha vem inteira, mas cabeça e braços são peças soltas. Cada vértice ganha (peça, posição ao longo do braço) e o shader gira cada peça
  var GL = 'attribute vec2 peca;uniform mat4 paP,doP,cabM,brM[4];mat4 vivo(){if(peca.x<.5)return mat4(1.);if(peca.x<1.5)return doP*cabM*paP;int i=peca.x<2.5?0:2;float w=smoothstep(.40,.62,peca.y);mat4 a=i==0?brM[0]:brM[2],b=i==0?brM[1]:brM[3];return doP*(a*(1.-w)+b*w)*paP;}\n';
  function injeta(m, u, so) { m.onBeforeCompile = function (s) { Object.assign(s.uniforms, u); s.vertexShader = GL + s.vertexShader.replace(so ? '#no' : '#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nmat4 vv=vivo();objectNormal=mat3(vv)*objectNormal;').replace('#include <begin_vertex>', (so ? 'mat4 vw=vivo();' : '') + 'vec3 transformed=(' + (so ? 'vw' : 'vv') + '*vec4(position,1.)).xyz;'); }; m.customProgramCacheKey = function () { return so ? 'vivo-s' : 'vivo'; }; return m; }
  var S0 = [.34, -.18, 0], E0 = [.59, -.48, .05], H0 = [.84, -.78, .10], AL = Math.hypot(.5, .6, .1);
  function pecas(p) {                                                       // uma vez por modelo: separa as peças pela ligação dos triângulos
    var L = [], K = {}, par = [], P_ = [], v = new T.Vector3(), I; p.updateWorldMatrix(true, true); I = p.matrixWorld.clone().invert(); p.traverse(function (c) { if (c.isMesh) L.push(c); }); if (L[0].geometry.attributes.peca) return; function ach(i) { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }
    var M_ = L.map(function (c) { var a = c.geometry.attributes.position, M = I.clone().multiply(c.matrixWorld), m = [], x = c.geometry.index, i; for (i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M); var k = v.x.toFixed(2) + ',' + v.y.toFixed(2) + ',' + v.z.toFixed(2); if (K[k] === undefined) { K[k] = P_.length; par.push(P_.length); P_.push(v.toArray()); } m.push(K[k]); } for (i = 0; i < x.count; i += 3) { var r = ach(m[x.getX(i)]); par[ach(m[x.getX(i + 1)])] = r; par[ach(m[x.getX(i + 2)])] = r; } return m; });
    var G = {}; P_.forEach(function (q, i) { var o = G[ach(i)] = G[ach(i)] || { x0: 9, x1: -9, y0: 9, y1: -9 }; o.x0 = Math.min(o.x0, q[0]); o.x1 = Math.max(o.x1, q[0]); o.y0 = Math.min(o.y0, q[1]); o.y1 = Math.max(o.y1, q[1]); });
    for (var k in G) { var o = G[k]; o.t = o.y0 > -.08 ? 1 : o.y1 < .02 && o.x1 > .60 && o.x0 > .05 ? 3 : o.y1 < .02 && o.x0 < -.60 && o.x1 < -.05 ? 2 : 0; }
    L.forEach(function (c, j) { var m = M_[j], a = new Float32Array(m.length * 2); m.forEach(function (i, n) { var q = P_[i]; a[n * 2] = G[ach(i)].t; a[n * 2 + 1] = ((Math.abs(q[0]) - S0[0]) * .5 - (q[1] - S0[1]) * .6 + q[2] * .1) / (AL * AL); }); c.geometry.setAttribute('peca', new T.BufferAttribute(a, 2)); });
  }
  // leva o trecho a→b do repouso para c→d (gira e estica no comprimento)
  var va = new T.Vector3(), vb = new T.Vector3(), q1 = new T.Quaternion(), m1 = new T.Matrix4(), m2 = new T.Matrix4();
  function trecho(M, a, b, c, d, n) { va.set(n * (b[0] - a[0]), b[1] - a[1], b[2] - a[2]); vb.set(n * (d[0] - c[0]), d[1] - c[1], d[2] - c[2]); var l = va.length(), e = vb.length() / l - 1, x = va.x / l, y = va.y / l, z = va.z / l; vb.normalize(); va.divideScalar(l); q1.setFromUnitVectors(va, vb); m1.set(1 + e * x * x, e * x * y, e * x * z, 0, e * x * y, 1 + e * y * y, e * y * z, 0, e * x * z, e * y * z, 1 + e * z * z, 0, 0, 0, 0, 1); M.makeRotationFromQuaternion(q1).multiply(m1).multiply(m2.makeTranslation(-n * a[0], -a[1], -a[2])); M.premultiply(m2.makeTranslation(n * c[0], c[1], c[2])); }
  function prepara(k) {
    pecas(k.p); k.p.updateWorldMatrix(true, true); k.cabM = new T.Matrix4(); k.br = [0, 1, 2, 3].map(function () { return new T.Matrix4(); }); k.at = null; var I = k.p.matrixWorld.clone().invert(), mesa = false, uC = { value: k.cabM }, uB = { value: k.br };
    k.p.traverse(function (c) { if (!c.isMesh) return; var A = I.clone().multiply(c.matrixWorld), u = { paP: { value: A }, doP: { value: A.clone().invert() }, cabM: uC, brM: uB }; c.material = injeta(c.material.clone(), u); c.customDepthMaterial = injeta(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), u, true); c.frustumCulled = false; });
    k.ac = []; k.g.traverse(function (c) { if (c.name === 'mesa_tampo') mesa = true; }); k.mesa = mesa; k.p.parent.children.forEach(function (c) { if (c.isMesh && !c.name) { c.updateMatrix(); c.matrixAutoUpdate = false; k.ac.push({ o: c, m: c.matrix.clone() }); } });      // óculos, fone e boné seguem a cabeça
    k.p.updateMatrix(); k.pm = k.p.matrix.clone(); k.pmi = k.pm.clone().invert();
  }
  var aro = new T.RingGeometry(.62, .74, 48).rotateX(-Math.PI / 2), COR = { trabalha: 0x35e07f, espera: 0xffc23c };
  function coleta() {                                                       // refaz a lista quando a cena é remontada
    L = []; esc.traverse(function (o) { if (!o.userData.agente) return; var k = { id: o.userData.agente, g: o, s: '', n: L.length }; o.traverse(function (c) { if (c.name === 'pessoa') k.p = c; if (c.isMesh && c.material && c.material.name === 'tela' && !k.t) { k.t = c; c.material = c.material.clone(); k.cor = c.material.color.clone(); k.em = c.material.emissive ? c.material.emissive.clone() : null; } }); L.push(k); });
    L.forEach(function (k) { k.b = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false })); k.b.scale.set(.74, .37, 1); k.b.visible = false; k.b.renderOrder = 4; k.g.add(k.b); k.a = new T.Mesh(aro, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, opacity: .8 })); k.a.position.set(0, .03, -.62); k.a.visible = false; k.g.add(k.a); if (k.p) { k.p0 = k.p.position.clone(); k.q0 = k.p.quaternion.clone(); k.piv = new T.Vector3(k.p0.x, .42, k.p0.z); prepara(k); } });
  }
  function estado(id) { var e = est && est.agentes[id]; if (!e) return null; var m = e.min + (Date.now() - recebido) / 60000; return { s: e.s === 'trabalha' || e.s === 'espera' ? e.s : m > 1440 ? 'dorme' : 'pronto', m: m }; }
  function pinta() {                                                        // rótulos e resumo
    var n = { trabalha: 0, espera: 0, pronto: 0, dorme: 0 }, viu = false, mudou = false;
    L.forEach(function (k) { var e = estado(k.id); k.s = e ? e.s : ''; if (e) { viu = true; n[e.s]++; } var el = document.querySelector('#rotulos [data-id="' + k.id + '"]'); if (!el) return; var d = el.querySelector('.st'), f = el.querySelector('.faz'), txt = e ? e.s === 'trabalha' ? 'trabalhando agora' : e.s === 'espera' ? 'esperando você' : 'parou ' + tempo(e.m) : '';
      if (!e) { if (d) { d.remove(); f.remove(); mudou = true; } return; } if (!d) { d = document.createElement('i'); el.insertBefore(d, el.firstChild); f = document.createElement('span'); el.appendChild(f); mudou = true; } d.className = 'st ' + e.s; f.className = 'faz ' + e.s; if (f.textContent !== txt) { f.textContent = txt; mudou = true; } });
    if (mudou) X.remedir(); var v = document.getElementById('vivos'); v.hidden = !viu; if (viu) v.innerHTML = ['trabalha', 'espera', 'pronto', 'dorme'].filter(function (s) { return n[s]; }).map(function (s) { return '<span><i class="st ' + s + '"></i>' + n[s] + ' ' + (n[s] > 1 && s === 'pronto' ? 'livres' : n[s] > 1 && s === 'espera' ? 'esperando você' : NOME[s]) + '</span>'; }).join('');
  }
  var E = new T.Euler(), Q = new T.Quaternion(), P = new T.Vector3(), prox = 0;
  X.vivos = function (dt) {
    rel += dt; if (marca !== esc.children[0]) { marca = esc.children[0]; if (marca) { coleta(); pinta(); } } prox -= dt; if (prox <= 0) { prox = 2; if (est && Date.now() - recebido > 60000) est = null; pinta(); } if (X.modo !== 'escritorio') return;
    L.forEach(function (k) {
      if (k.g.userData.cresce !== undefined) return; var t = calmo ? 1 : rel + k.n * 1.37, s = k.s;
      if (k.p) {
        // alvo: mãos [x, y, z] esquerda e direita, cotovelos, cabeça [inclina, vira, tomba] e tronco, no espaço do boneco
        var on = Math.sin, m = k.mesa, y0 = m ? .04 : -.30, z0 = m ? .80 : .50, A = { m: [[.30, y0, z0], [.30, y0, z0]], c: [[.64, m ? -.22 : -.42, .40], [.64, m ? -.22 : -.42, .40]], h: [.02 + .015 * on(t * 1.5), 0, 0], t: .012 * on(t * 1.5) }, f, b;
        if (s === 'trabalha') { f = on(t * .43) > -.75; for (b = 0; b < 2; b++) { var x_ = t * (8.6 + b * .9) + b * 2.1; if (f) { A.m[b][0] = .24 + .05 * on(t * 2.3 + b * 2); A.m[b][1] = y0 + .07 * Math.max(0, on(x_)) * (.6 + .4 * on(t * 1.7 + b)); A.m[b][2] = z0 + .06 + .03 * on(t * 1.9 + b * 3); } } A.h = [.10 + .05 * on(t * .9) + .02 * on(t * 4.3), .16 * on(t * .62) * Math.max(0, on(t * .23)), .03 * on(t * .7)]; A.t = .05 + .01 * on(t * 2.1); if (!f) { A.h[0] = -.04; A.h[1] = .10; } }
        else if (s === 'espera') { A.m[1] = [.80 + .16 * on(t * 6.2), .50, .16]; A.c[1] = [.80, -.02, .12]; A.h = [-.10, .10 * on(t * 1.1), .10 * on(t * 1.6)]; A.t = -.02; }
        else if (s === 'dorme') { A.m = [[.08, y0 + .02, z0 - .10], [.02, y0 + .10, z0 - .02]]; A.h = [.42 + .03 * on(t * 1.05), .12, .16]; A.t = .16 + .015 * on(t * 1.05); }
        else { var g_ = on(t * .37 + k.n), o_ = Math.max(0, on(t * .21 + k.n * 2)); A.h[1] = .42 * g_ * o_; A.h[0] += .06 * on(t * .5); A.h[2] = .04 * on(t * .61); A.m[0][0] += .03 * on(t * .8); A.m[1][1] += .05 * Math.max(0, on(t * 5.2)) * Math.max(0, on(t * .29 + k.n)); }
        if (!k.at) k.at = A; else { var e = calmo ? 1 : 1 - Math.exp(-dt * (s === 'trabalha' ? 22 : 8)), mix = function (p, q) { for (var i = 0; i < p.length; i++) if (p[i].length) mix(p[i], q[i]); else p[i] += (q[i] - p[i]) * e; }; mix(k.at.m, A.m); mix(k.at.c, A.c); mix(k.at.h, A.h); k.at.t += (A.t - k.at.t) * e; } A = k.at;
        for (b = 0; b < 2; b++) { var n = b ? 1 : -1; trecho(k.br[b * 2], S0, E0, S0, A.c[b], n); trecho(k.br[b * 2 + 1], E0, H0, A.c[b], A.m[b], n); }
        Q.setFromEuler(E.set(A.h[0], A.h[1], A.h[2], 'YXZ')); k.cabM.makeRotationFromQuaternion(Q).multiply(m1.makeTranslation(0, .05, .05)).premultiply(m1.makeTranslation(0, -.05, -.05)); k.ac.forEach(function (a) { a.o.matrix.copy(k.pm).multiply(k.cabM).multiply(k.pmi).multiply(a.m); });
        Q.setFromEuler(E.set(A.t, 0, 0)); k.p.quaternion.copy(k.q0).premultiply(Q); P.copy(k.piv).sub(k.p0).applyQuaternion(Q); k.p.position.copy(k.piv).sub(P);
      }
      if (k.t) { var l = s === 'trabalha' ? 1.12 + .16 * Math.sin(t * 5.3) * Math.sin(t * 2.1) : s === 'dorme' ? .10 : s ? .62 : 1; k.t.material.color.copy(k.cor).multiplyScalar(l); if (k.em) k.t.material.emissive.copy(k.em).multiplyScalar(l); }
      var tx = TX[s]; k.b.visible = !!tx; if (tx) { var m = tx[Math.floor(t * 2.6) % tx.length]; if (k.b.material.map !== m) { k.b.material.map = m; k.b.material.needsUpdate = true; } k.b.position.set(s === 'dorme' ? .34 : .55, 1.52 + (calmo ? 0 : .04 * Math.sin(t * 1.6)), -.5); k.b.material.opacity = s === 'dorme' ? .55 + .35 * Math.sin(t * 1.1) : 1; }
      k.a.visible = !!COR[s]; if (COR[s]) { k.a.material.color.setHex(COR[s]); var z = calmo ? 1 : 1 + .10 * Math.sin(t * 3); k.a.scale.set(z, 1, z); k.a.material.opacity = .55 + .3 * Math.sin(t * 3); }
    });
  };
  window.__estado = function (d) { est = d; recebido = Date.now(); prox = 0; };
  function busca() { var s = document.createElement('script'); s.src = 'estado.js?t=' + Date.now(); s.onload = s.onerror = function () { s.remove(); }; document.body.appendChild(s); }
  if (LOCAL) { busca(); setInterval(busca, 5000); }
})();
