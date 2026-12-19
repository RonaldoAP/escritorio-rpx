/* Arena RPX · navegação: voos de câmera, modos (arena, bairro, escritório, sala), pinos, letreiro e comemoração. */
(function () {
  'use strict';
  var X = window.RPX, T = X.T, cam = X.camera, ctl = X.controls, doc = document.documentElement, $ = function (s) { return document.querySelector(s); };
  var V = function (x, y, z) { return new T.Vector3(x, y, z); }, q = new URLSearchParams(location.search);
  $('#carga-logo').src = window.RPX_LOGO;
  var retrato = function () { return innerWidth / innerHeight < .8; };
  var LIMITE = {
    arena: { min: 170, max: 1000, p0: .1, p1: 1.5, az: 0, y: 14 }, bairro: { min: 500, max: 2400, p0: .1, p1: 1.36, az: 0, y: 0 },
    escritorio: { min: 10, max: 95, p0: .12, p1: 1.42, az: 0, y: 0 }
  };
  function destino(m) {
    var r = retrato();
    if (m === 'arena') return r ? { p: V(-560, 440, -760), a: V(-10, 6, -14) } : { p: V(-246, 196, -352), a: V(-6, 4, -22) };
    if (m === 'bairro') return r ? { p: V(-900, 1150, 1500), a: V(60, 0, -60) } : { p: V(-560, 520, 860), a: V(10, 0, -60) };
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
  function olharDentro() { var p = cam.position; return p.y < 56 && Math.pow(Math.abs(p.x) / 84, 4) + Math.pow(Math.abs(p.z) / 68, 4) < 1; }
  var alvoModo = 'arena';
  function cena(dentro) {                                    // dentro do estádio a cidade e a casca de fora não são desenhadas
    if (cena.d === dentro) return; cena.d = dentro; X.rotulosVisiveis = dentro;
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
    if (m === 'escritorio' && !dentro) { meio = [V(cam.position.x * .3, Math.max(130, cam.position.y * .6), cam.position.z * .3 + 12), V(d.p.x, 66, 18)]; }
    if (m !== 'escritorio' && dentro) { cena(false); X.rotulosVisiveis = false; meio = [V(0, 66, 12), V(d.p.x * .4, Math.max(130, d.p.y * .7), d.p.z * .4)]; }
    X.modo = 'voo'; X.rotulosVisiveis = dentro && m === 'escritorio';
    voar(d.p, d.a, dentro && m === 'escritorio' ? 1.1 : Math.min(4.2, 2 + L / 500), meio, function () { chega(m, d, ok); });
  }
  function irSala(nome, instante) {
    var foco = function () {
      var g, w = 5, dd = 4; if (nome === '*') g = X.ilha(); else { var s = X.salas()[nome]; if (!s) return; g = s.g; w = s.w; dd = s.d; }
      var a = V(0, 1, .2); g.updateWorldMatrix(true, false); g.localToWorld(a);
      var dist = Math.max(dd * 1.4 + 9, (w * 1.4 + 3) / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + dd * .7);
      var p = a.clone().add(V(0, .50, .86).normalize().applyAxisAngle(V(0, 1, 0), X.escritorio.rotation.y).multiplyScalar(dist)); X.marcarMexido(true); url('sala=' + encodeURIComponent(nome));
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
  pino('Entrar no escritório', 0, 47, 0, 'arena', function () { ir('escritorio'); });
  pino('Arena RPX', 0, 62, 0, 'bairro', function () { ir('arena'); });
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

  // ---- meta batida: fogos, confete e grito
  var NF = X.celular ? 1500 : 3200, fg = new T.BufferGeometry(), fp = new Float32Array(NF * 3), fv = new Float32Array(NF * 4), fc = new Float32Array(NF * 4), festa = 0, prox = 0, cursor = 0;
  fg.setAttribute('position', new T.BufferAttribute(fp, 3)); fg.setAttribute('cor', new T.BufferAttribute(fc, 4));
  var fm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { e: { value: 900 } }, vertexShader: 'attribute vec4 cor;varying vec4 c;uniform float e;void main(){c=cor;vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(2.6*e/-v.z,3.5,30.);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.5*c.rgb*c.a*(pow(max(0.,1.-r),2.)+smoothstep(.45,.1,r)),1.);}' });
  var fogos = new T.Points(fg, fm); fogos.frustumCulled = false; fogos.renderOrder = 9; fogos.visible = false; X.scene.add(fogos);
  var CF = [[.25, .62, 1], [1, 1, 1], [.45, .85, 1], [.12, .35, 1], [1, .85, .5]];
  function estouro(x, y, z, n, forca) { var c = CF[Math.floor(Math.random() * 5)]; for (var i = 0; i < n; i++) { var k = cursor++ % NF, u = Math.random() * 2 - 1, a = Math.random() * 6.283, s = Math.sqrt(1 - u * u), f = forca * (.75 + Math.random() * .3); fp[k * 3] = x; fp[k * 3 + 1] = y; fp[k * 3 + 2] = z; fv[k * 4] = s * Math.cos(a) * f; fv[k * 4 + 1] = u * f; fv[k * 4 + 2] = s * Math.sin(a) * f; fv[k * 4 + 3] = 1.5 + Math.random() * .7; fc[k * 4] = c[0]; fc[k * 4 + 1] = c[1]; fc[k * 4 + 2] = c[2]; } }
  var relGrito = 0;
  function comemorar() { fecharLista(); festa = 6.5; prox = 0; fogos.visible = true; if (X.festa) cena.d ? X.festa.fogos() : X.festa.disparar();   /* dentro, sem fumaça na frente da equipe */ casa = 14; if (X.publico && cena.d) { X.publico.mosaico(true); X.festa.subir(); } var g = $('#grito'); g.textContent = 'Meta batida!'; g.classList.add('on'); clearTimeout(relGrito); relGrito = setTimeout(function () { g.classList.remove('on'); }, 3200); }
  function quadroFesta(dt) {
    if (!fogos.visible) return; fm.uniforms.e.value = innerHeight * X.renderer.getPixelRatio() / (2 * Math.tan(cam.fov * Math.PI / 360));
    var dentro = X.modo === 'escritorio';
    if (festa > 0) { festa -= dt; prox -= dt; if (prox <= 0) { prox = X.reduzido ? 2 : .22 + Math.random() * .2; var a = Math.random() * 6.283; if (dentro) { var fr = cam.getWorldDirection(dir), l_ = Math.hypot(fr.x, fr.z) || 1, la = (Math.random() - .5) * 60; estouro(fr.x / l_ * 22 - fr.z / l_ * la, X.PISO + 14 + Math.random() * 9, fr.z / l_ * 22 + fr.x / l_ * la, 200, 11); } else estouro(Math.cos(a) * 85, 95 + Math.random() * 55, Math.sin(a) * 65, 230, 40); } }
    var vivo = false, at = Math.pow(.35, dt); for (var i = 0; i < NF; i++) { var l = fv[i * 4 + 3]; if (l <= 0) { fc[i * 4 + 3] = 0; continue; } vivo = true; fv[i * 4 + 3] = l - dt; fv[i * 4] *= at; fv[i * 4 + 1] = fv[i * 4 + 1] * at - (dentro ? 3 : 9) * dt; fv[i * 4 + 2] *= at; fp[i * 3] += fv[i * 4] * dt; fp[i * 3 + 1] += fv[i * 4 + 1] * dt; fp[i * 3 + 2] += fv[i * 4 + 2] * dt; fc[i * 4 + 3] = Math.min(1, l); }
    fg.attributes.position.needsUpdate = true; fg.attributes.cor.needsUpdate = true; if (!vivo && festa <= 0) fogos.visible = false;
  }

  // ---- laço
  var dir = V(0, 0, 0);
  // dentro do estádio a câmera gira 360°, sempre acima das arquibancadas e antes da parede do fundo
  var orb = { on: false, livre: V(0, 0, 0), usada: V(0, 0, 0) }, PERFIL = [[12, 1], [14, 3.6], [29, 12], [31, 19.4], [35, 27.5], [53, 40.5]], casa = 0;
  function desviar() {
    var p = cam.position, i = X.arena && X.arena.inversa(p.x, p.z); orb.livre.copy(p); orb.on = true; if (i) {
      var r = Math.min(i.r, 51 + Math.max(0, p.y - X.PISO - 38) * 6), y = 1; if (r !== i.r) { var a = X.arena.P(i.u, i.r, 0).clone(), b = X.arena.P(i.u, r, 0).clone(); p.x += b.x - a.x; p.z += b.z - a.z; }
      for (var k = 1; k < PERFIL.length; k++) if (r > PERFIL[k - 1][0]) y = PERFIL[k - 1][1] + (PERFIL[k][1] - PERFIL[k - 1][1]) * Math.min(1, (r - PERFIL[k - 1][0]) / (PERFIL[k][0] - PERFIL[k - 1][0]));
      p.y = Math.max(p.y, X.PISO + y); cam.lookAt(ctl.target);
    }
    orb.usada.copy(p); cam.updateMatrixWorld();
  }
  X.antes = function (dt) {
    if (!viagem) { if (X.modo === 'escritorio' && orb.on && cam.position.distanceToSquared(orb.usada) < 1e-6) cam.position.copy(orb.livre); return; } orb.on = false; var v = viagem; v.t = Math.min(1, v.t + dt / v.dur); var k = v.t < .5 ? 4 * v.t * v.t * v.t : 1 - Math.pow(-2 * v.t + 2, 3) / 2;
    v.c.getPoint(k, cam.position); ctl.target.lerpVectors(v.a0, v.a1, k); cam.lookAt(ctl.target);
    if (alvoModo === 'escritorio' && X.modo === 'voo' && olharDentro() && k > .82) cena(true);
    if (v.t >= 1) { viagem = null; ctl.enabled = true; if (v.fim) v.fim(); }
  };
  // ---- horário: dia, fim de tarde e noite. ?hora=dia abre direto; a escolha fica guardada
  var CL = window.ARENA_CLIMA;
  function hora(n, ja) { CL.mudar(n, ja || X.reduzido); document.querySelectorAll('#hora button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.c === CL.nome())); }); doc.setAttribute('data-hora', CL.nome()); try { localStorage.setItem('rpx-hora', CL.nome()); } catch (e) { /* sem armazenamento */ } }
  (function () { var n = q.get('hora'); if (!n) try { n = localStorage.getItem('rpx-hora'); } catch (e) { /* sem armazenamento */ } hora(/^(dia|tarde|noite)$/.test(n) ? n : 'noite', true); })();
  $('#hora').addEventListener('click', function (ev) { var b = ev.target.closest('[data-c]'); if (b) hora(b.dataset.c); });
  X.antesDoDesenho = function (dt) {
    CL.quadro(dt, cam);
    if (!viagem && (X.modo === 'arena' || X.modo === 'bairro')) { var l = X.modo === 'arena' ? 60 : 900; ctl.target.x = Math.max(-l, Math.min(l, ctl.target.x)); ctl.target.z = Math.max(-l, Math.min(l, ctl.target.z)); }
    if (!viagem && X.modo === 'escritorio') { ctl.target.x = Math.max(-50, Math.min(50, ctl.target.x)); ctl.target.z = Math.max(-34, Math.min(34, ctl.target.z)); desviar(); } else orb.on = false;
    var AR = X.arena; if (AR) {                                   // luzes, torcida da comemoração, placas e cobertura
      casa = Math.max(0, casa - dt); var U = AR.uniformes, ce = cena.d; U.t.value += dt; U.festa.value += ((casa > 1 ? 1 : 0) - U.festa.value) * Math.min(1, dt * 3); AR.torcida.visible = ce && casa > 0; AR.torcida.perto(cam); X.publico.quadro(dt); if (casa <= 3) X.publico.mosaico(false); var ola_ = 14 - casa - 3; U.ola.value = ce && casa > 0 && ola_ > 0 ? -2.2 - ola_ * .62 : -99; AR.gramado.quadro(cam, ce && !doc.hasAttribute('data-leve') && !q.has('leve')); X.festa.panos.visible = AR.torcida.visible; X.festa.quadro(dt, ce);
      /* câmera na altura do telhado: ele some */ var pc = cam.position, cob = !(pc.y > X.PISO + 36 && pc.y < X.PISO + 110 && Math.abs(pc.x) < 150 && Math.abs(pc.z) < 132); if (cob !== desviar.c) { desviar.c = cob; AR.cobrir(cob); } AR.barras.visible = ce; AR.leds.material.map.offset.x = (AR.leds.material.map.offset.x + dt * .035) % 1;
    }
    var d = cam.position.length(), nr = Math.max(.5, Math.min(12, cam.position.distanceTo(ctl.target) * .018)); if (X.modo === 'voo') nr = Math.min(nr, Math.max(.5, cam.position.y * .02));
    if (Math.abs(cam.near - nr) > .05 * nr) { cam.near = nr; cam.updateProjectionMatrix(); }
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
    cam.position.set(-700, 420, -1750); ctl.target.set(-200, 0, -100); cam.lookAt(ctl.target); X.modo = 'voo'; setTimeout(fim, 60);
    voar(d.p, d.a, 7, [V(-900, 210, -900), V(-560, 130, -640)], function () { chega('arena', d); }, true);
  };
  X.aoFalhar = function () { $('#carga span').textContent = 'Não foi possível carregar a Arena. Recarregue a página.'; };
  addEventListener('resize', function () { pinos.forEach(function (k) { k.w = 0; }); if (!viagem && (X.modo === 'arena' || X.modo === 'bairro')) { var d = destino(X.modo); cam.position.copy(d.p); ctl.target.copy(d.a); } });
  X.hora = hora; X.ir = ir; X.irSala = irSala; X.comemorar = comemorar;
})();
