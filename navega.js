/* Arena RPX · navegação: voos de câmera, modos (arena, bairro, escritório, sala), pinos, letreiro e comemoração. */
(function () {
  'use strict';
  var X = window.RPX, T = X.T, cam = X.camera, ctl = X.controls, doc = document.documentElement, $ = function (s) { return document.querySelector(s); };
  var V = function (x, y, z) { return new T.Vector3(x, y, z); }, q = new URLSearchParams(location.search);
  $('#carga-logo').src = window.RPX_LOGO;
  var retrato = function () { return innerWidth / innerHeight < .8; };
  var LIMITE = {
    arena: { min: 150, max: 1100, p0: .15, p1: 1.46, az: 0, y: 14 }, bairro: { min: 500, max: 2400, p0: .1, p1: 1.36, az: 0, y: 0 },
    escritorio: { min: 10, max: 95, p0: .25, p1: 1.32, az: 1.15, y: 0 }
  };
  function destino(m) {
    var r = retrato();
    if (m === 'arena') return r ? { p: V(250, 330, 660), a: V(0, 0, 0) } : { p: V(170, 178, 372), a: V(0, 8, 8) };
    if (m === 'bairro') return r ? { p: V(700, 1150, 1650), a: V(-60, 0, 60) } : { p: V(560, 640, 1150), a: V(-60, 0, -60) };
    var v = X.vista(); return { p: v.p.clone(), a: v.a.clone() };
  }
  function limites(m) {
    var l = LIMITE[m]; ctl.minDistance = l.min; ctl.maxDistance = m === 'escritorio' && X.vista() ? X.vista().max : l.max; ctl.minPolarAngle = l.p0; ctl.maxPolarAngle = l.p1;
    ctl.minAzimuthAngle = l.az ? -l.az : -Infinity; ctl.maxAzimuthAngle = l.az || Infinity; ctl.enablePan = m !== 'arena'; ctl.autoRotate = m === 'arena' && !X.reduzido; ctl.autoRotateSpeed = .22;
  }
  ctl.addEventListener('start', function () { ctl.autoRotate = false; if (viagem && viagem.pulavel) viagem.t = Math.max(viagem.t, .999); });

  // ---- voo: curva pelos pontos de passagem, com aceleração suave
  var viagem = null;
  function voar(p, a, dur, meio, fim, pulavel) {
    X.pararVoo(); var cp = new T.CatmullRomCurve3([cam.position.clone()].concat(meio || [], [p]), false, 'centripetal');
    viagem = { t: 0, dur: X.reduzido ? .01 : dur, c: cp, a0: ctl.target.clone(), a1: a, fim: fim, pulavel: pulavel }; ctl.enabled = false;
  }
  function olharDentro() { var p = cam.position; return p.y < 60 && Math.pow(Math.abs(p.x) / 72, 4) + Math.pow(Math.abs(p.z) / 60, 4) < 1; }
  var alvoModo = 'arena';
  function cena(dentro) {                                    // dentro do estádio a cidade e a casca de fora não são desenhadas
    if (cena.d === dentro) return; cena.d = dentro; X.fora.visible = !dentro; X.rotulosVisiveis = dentro; extras.visible = !dentro;
    if (X.entorno) X.entorno.grupo.children.forEach(function (o, i) { if (i > 0) o.visible = !dentro; });
  }
  function marca(m) { document.querySelectorAll('#doca [data-ir]').forEach(function (b) { if (b.dataset.ir === 'salas' || b.dataset.ir === 'meta') return; b.setAttribute('aria-pressed', String(b.dataset.ir === m)); }); doc.setAttribute('data-modo', m); }
  function url(h) { try { history.replaceState(null, '', location.pathname + location.search + (h ? '#' + h : '')); } catch (e) { /* file:// */ } }
  function espera(f) { if (X.temEscritorio()) f(); else setTimeout(function () { espera(f); }, 120); }
  function chega(m, d, ok) { limites(m); ctl.target.copy(d.a); cam.position.copy(d.p); ctl.enabled = true; ctl.update(); X.modo = m; cena(m === 'escritorio'); if (ok) ok(); }
  function ir(m, ok, instante) {
    fecharLista(); alvoModo = m; marca(m); url(m === 'arena' ? '' : m);
    if (m === 'escritorio' && !X.temEscritorio()) return espera(function () { if (alvoModo === m) ir(m, ok, instante); });
    var d = destino(m), dentro = X.modo === 'escritorio', meio = [], L = cam.position.distanceTo(d.p);
    X.marcarMexido(false);
    if (instante) return chega(m, d, ok);
    if (m === 'escritorio' && !dentro) { meio = [V(cam.position.x * .35, Math.max(120, cam.position.y * .62), cam.position.z * .35 + 40), V(d.p.x, 62, Math.min(44, d.p.z))]; }
    if (m !== 'escritorio' && dentro) { cena(false); X.rotulosVisiveis = false; meio = [V(0, 75, 30), V(d.p.x * .5, Math.max(130, d.p.y * .7), d.p.z * .5)]; }
    X.modo = 'voo'; X.rotulosVisiveis = dentro && m === 'escritorio';
    voar(d.p, d.a, dentro && m === 'escritorio' ? 1.1 : Math.min(4.2, 2 + L / 500), meio, function () { chega(m, d, ok); });
  }
  function irSala(nome, instante) {
    var foco = function () {
      var g, w = 5, dd = 4; if (nome === '*') g = X.ilha(); else { var s = X.salas()[nome]; if (!s) return; g = s.g; w = s.w; dd = s.d; }
      var a = V(0, 1, .2); g.updateWorldMatrix(true, false); g.localToWorld(a);
      var dist = Math.max(dd * 1.4 + 9, (w * 1.4 + 3) / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + dd * .7);
      var p = a.clone().add(V(0, .50, .86).normalize().multiplyScalar(dist)); X.marcarMexido(true); url('sala=' + encodeURIComponent(nome));
      if (instante) { ctl.target.copy(a); cam.position.copy(p); ctl.update(); return; }
      voar(p, a, 1.3, [], function () { ctl.target.copy(a); cam.position.copy(p); ctl.enabled = true; ctl.update(); });
    };
    fecharLista(); if (X.modo === 'escritorio' && !viagem) foco(); else ir('escritorio', foco, instante);
  }

  // ---- lista de salas
  var lista = $('#lista'), bSalas = $('[data-ir=salas]');
  function fecharLista() { lista.hidden = true; bSalas.setAttribute('aria-expanded', 'false'); }
  function abrirLista() {
    var e = X.efetivo(); if (!e) return; lista.innerHTML = '';
    var add = function (chave, nome, n) { var b = document.createElement('button'); b.type = 'button'; b.textContent = nome; var s = document.createElement('small'); s.textContent = n; b.appendChild(s); b.onclick = function () { irSala(chave); }; lista.appendChild(b); };
    if (e.centro) add('*', 'Mesa central', e.centro.nome);
    e.salas.forEach(function (s) { add(s.nome, s.nome, s.agentes.length + (s.agentes.length > 1 ? ' pessoas' : ' pessoa')); });
    lista.hidden = false; bSalas.setAttribute('aria-expanded', 'true'); lista.firstChild && lista.firstChild.focus({ preventScroll: true });
  }
  $('#doca').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-ir]'); if (!b) return; var m = b.dataset.ir;
    if (m === 'salas') return lista.hidden ? abrirLista() : fecharLista();
    if (m === 'meta') return comemorar(); ir(m);
  });
  addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if (!lista.hidden) { fecharLista(); bSalas.focus(); } });
  $('#cena').addEventListener('pointerdown', fecharLista);
  $('#zoom').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-z]'); if (!b || viagem) return; var z = +b.dataset.z; if (!z) return ir(alvoModo);
    var d = cam.position.clone().sub(ctl.target), n = Math.max(ctl.minDistance, Math.min(ctl.maxDistance, d.length() * (z > 0 ? .72 : 1.38))); X.marcarMexido(true); voar(ctl.target.clone().add(d.setLength(n)), ctl.target.clone(), .45, [], function () { ctl.enabled = true; });
  });

  // ---- pinos
  var pinos = [];
  function pino(txt, x, y, z, modos, acao) { var e = document.createElement(acao ? 'button' : 'div'); if (acao) { e.type = 'button'; e.onclick = acao; } e.className = 'pino'; var s = document.createElement('span'); s.textContent = txt; e.appendChild(s); $('#pinos').appendChild(e); pinos.push({ e: e, p: V(x, y, z), m: modos }); }
  pino('Entrar no escritório', 0, 40, 0, 'arena', function () { ir('escritorio'); });
  pino('Arena RPX', 0, 50, 0, 'bairro', function () { ir('arena'); });
  pino('Freeway', 245, 14, -262, 'bairro'); pino('Delta do Jacuí', -980, 10, -690, 'bairro'); pino('Rio Gravataí', 800, 10, 300, 'bairro');
  pino('Humaitá', -370, 20, 800, 'bairro'); pino('Farrapos', -900, 20, 238, 'bairro'); pino('Trensurb', 126, 16, 1565, 'bairro');
  var t3 = V(0, 0, 0);
  function desenharPinos() {
    pinos.forEach(function (k) {
      var on = X.modo === k.m && !viagem && festa <= 0; if (on) { t3.copy(k.p).project(cam); on = t3.z < 1 && Math.abs(t3.x) < 1 - ((k.w || 110) + 16) / innerWidth && t3.y < .86 && t3.y > -.72; }
      if (on) { if (!k.w) k.w = k.e.offsetWidth; k.e.style.transform = 'translate(' + ((t3.x + 1) / 2 * innerWidth - k.w / 2).toFixed(1) + 'px,' + ((1 - t3.y) / 2 * innerHeight - 58).toFixed(1) + 'px)'; }
      if (k.on !== on) { k.on = on; k.e.style.opacity = on ? 1 : 0; k.e.style.visibility = on ? 'visible' : 'hidden'; }
    });
  }

  // ---- letreiro na fachada e brilho sobre a boca do estádio
  var extras = new T.Group(); X.scene.add(extras);
  (function () {
    var im = new Image(); im.onload = function () {
      var W = 2048, H = 420, c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d');
      g.fillStyle = '#05142e'; g.fillRect(0, 0, W, H); g.strokeStyle = '#e8f4ff'; g.lineWidth = 12; g.strokeRect(10, 10, W - 20, H - 20);
      g.font = '900 250px Figtree,"Helvetica Neue",Arial,sans-serif'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; var w1 = g.measureText('ARENA').width, h2 = 190, w2 = h2 * im.width / im.height, ini = (W - w1 - 80 - w2) / 2; g.fillText('ARENA', ini, H / 2 + 12); g.drawImage(im, ini + w1 + 80, (H - h2) / 2, w2, h2);
      var tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.anisotropy = 8;
      [0, Math.PI].forEach(function (r) { var m = new T.Mesh(new T.PlaneGeometry(56, 56 * H / W), new T.MeshBasicMaterial({ map: tx, toneMapped: false })), gr = new T.Group(); gr.rotation.y = r; m.position.set(0, 16.5, 78.4); m.rotation.x = -.2; gr.add(m); extras.add(gr); });
    }; im.src = window.RPX_LOGO;
    var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(150,200,255,.55)'); r.addColorStop(.4, 'rgba(60,130,255,.20)'); r.addColorStop(1, 'rgba(20,60,160,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    var s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: .42, fog: false, toneMapped: false })); s.scale.set(330, 190, 1); s.position.set(0, 48, 0); extras.add(s);
  })();

  // ---- meta batida: fogos, confete e grito
  var NF = X.celular ? 1500 : 3200, fg = new T.BufferGeometry(), fp = new Float32Array(NF * 3), fv = new Float32Array(NF * 4), fc = new Float32Array(NF * 4), festa = 0, prox = 0, cursor = 0;
  fg.setAttribute('position', new T.BufferAttribute(fp, 3)); fg.setAttribute('cor', new T.BufferAttribute(fc, 4));
  var fm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { e: { value: 900 } }, vertexShader: 'attribute vec4 cor;varying vec4 c;uniform float e;void main(){c=cor;vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(2.6*e/-v.z,3.5,30.);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.5*c.rgb*c.a*(pow(max(0.,1.-r),2.)+smoothstep(.45,.1,r)),1.);}' });
  var fogos = new T.Points(fg, fm); fogos.frustumCulled = false; fogos.renderOrder = 9; fogos.visible = false; X.scene.add(fogos);
  var CF = [[.25, .62, 1], [1, 1, 1], [.45, .85, 1], [.12, .35, 1], [1, .85, .5]];
  function estouro(x, y, z, n, forca) { var c = CF[Math.floor(Math.random() * 5)]; for (var i = 0; i < n; i++) { var k = cursor++ % NF, u = Math.random() * 2 - 1, a = Math.random() * 6.283, s = Math.sqrt(1 - u * u), f = forca * (.75 + Math.random() * .3); fp[k * 3] = x; fp[k * 3 + 1] = y; fp[k * 3 + 2] = z; fv[k * 4] = s * Math.cos(a) * f; fv[k * 4 + 1] = u * f; fv[k * 4 + 2] = s * Math.sin(a) * f; fv[k * 4 + 3] = 1.5 + Math.random() * .7; fc[k * 4] = c[0]; fc[k * 4 + 1] = c[1]; fc[k * 4 + 2] = c[2]; } }
  var relGrito = 0;
  function comemorar() { fecharLista(); festa = 6.5; prox = 0; fogos.visible = true; var g = $('#grito'); g.textContent = 'Meta batida!'; g.classList.add('on'); clearTimeout(relGrito); relGrito = setTimeout(function () { g.classList.remove('on'); }, 3200); }
  function quadroFesta(dt) {
    if (!fogos.visible) return; fm.uniforms.e.value = innerHeight * X.renderer.getPixelRatio() / (2 * Math.tan(cam.fov * Math.PI / 360));
    var dentro = X.modo === 'escritorio';
    if (festa > 0) { festa -= dt; prox -= dt; if (prox <= 0) { prox = X.reduzido ? 2 : .22 + Math.random() * .2; var a = Math.random() * 6.283; if (dentro) estouro((Math.random() - .5) * 60, 15 + Math.random() * 8, -22 - Math.random() * 18, 200, 11); else estouro(Math.cos(a) * 85, 85 + Math.random() * 55, Math.sin(a) * 65, 230, 40); } }
    var vivo = false, at = Math.pow(.35, dt); for (var i = 0; i < NF; i++) { var l = fv[i * 4 + 3]; if (l <= 0) { fc[i * 4 + 3] = 0; continue; } vivo = true; fv[i * 4 + 3] = l - dt; fv[i * 4] *= at; fv[i * 4 + 1] = fv[i * 4 + 1] * at - (dentro ? 3 : 9) * dt; fv[i * 4 + 2] *= at; fp[i * 3] += fv[i * 4] * dt; fp[i * 3 + 1] += fv[i * 4 + 1] * dt; fp[i * 3 + 2] += fv[i * 4 + 2] * dt; fc[i * 4 + 3] = Math.min(1, l); }
    fg.attributes.position.needsUpdate = true; fg.attributes.cor.needsUpdate = true; if (!vivo && festa <= 0) fogos.visible = false;
  }

  // ---- laço
  var dir = V(0, 0, 0);
  X.antes = function (dt) {
    if (!viagem) return; var v = viagem; v.t = Math.min(1, v.t + dt / v.dur); var k = v.t < .5 ? 4 * v.t * v.t * v.t : 1 - Math.pow(-2 * v.t + 2, 3) / 2;
    v.c.getPoint(k, cam.position); ctl.target.lerpVectors(v.a0, v.a1, k); cam.lookAt(ctl.target);
    if (alvoModo === 'escritorio' && X.modo === 'voo' && olharDentro() && k > .82) cena(true);
    if (v.t >= 1) { viagem = null; ctl.enabled = true; if (v.fim) v.fim(); }
  };
  X.antesDoDesenho = function (dt) {
    if (!viagem && (X.modo === 'arena' || X.modo === 'bairro')) { var l = X.modo === 'arena' ? 60 : 900; ctl.target.x = Math.max(-l, Math.min(l, ctl.target.x)); ctl.target.z = Math.max(-l, Math.min(l, ctl.target.z)); }
    var d = cam.position.length(), nr = Math.max(.5, Math.min(12, cam.position.distanceTo(ctl.target) * .018)); if (X.modo === 'voo') nr = Math.min(nr, Math.max(.5, cam.position.y * .02));
    if (Math.abs(cam.near - nr) > .05 * nr) { cam.near = nr; cam.updateProjectionMatrix(); }
    X.scene.fog.near = Math.max(140, d * 1.6); X.scene.fog.far = Math.max(300, d * 5);
    if (X.entorno) { var u = X.entorno.uniformes; u.nevN.value = Math.max(800, d * 1.05); u.nevF.value = 2500 + d * 1.0; X.entorno.quadro(dt, cam, X.reduzido || cena.d); }
    quadroFesta(dt); desenharPinos();
  };

  // ---- carga e abertura
  X.aoCarregar = function (n) {
    $('#carga b').style.width = Math.round(n * 100) + '%'; if (n < 1) return;
    var h = decodeURIComponent(location.hash.slice(1)), sala = /^sala=(.+)/.exec(h), m = sala ? 'sala' : /^(bairro|escritorio)$/.test(h) ? h : 'arena';
    cena(false); var fim = function () { $('#carga').classList.add('fim'); doc.setAttribute('data-arena', '1'); };
    if (m !== 'arena') { var i = destino('arena'); cam.position.copy(i.p); ctl.target.copy(i.a); if (sala) irSala(sala[1], true); else ir(m, null, true); if (m === 'bairro') fim(); else espera(function () { setTimeout(fim, 250); }); return; }
    var d = destino('arena'); if (X.reduzido || q.has('direto')) { chega('arena', d); return fim(); }
    cam.position.set(-1350, 420, -1250); ctl.target.set(-200, 0, -200); cam.lookAt(ctl.target); X.modo = 'voo'; setTimeout(fim, 60);
    voar(d.p, d.a, 7, [V(-620, 210, -620), V(-420, 105, 130), V(-190, 100, 330)], function () { chega('arena', d); }, true);
  };
  X.aoFalhar = function () { $('#carga span').textContent = 'Não foi possível carregar a Arena. Recarregue a página.'; };
  addEventListener('resize', function () { pinos.forEach(function (k) { k.w = 0; }); if (!viagem && (X.modo === 'arena' || X.modo === 'bairro')) { var d = destino(X.modo); cam.position.copy(d.p); ctl.target.copy(d.a); } });
  X.ir = ir; X.irSala = irSala; X.comemorar = comemorar;
})();
