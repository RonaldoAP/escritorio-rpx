/* RPX · Arena: escritório 3D dentro do estádio, com o entorno real (entorno.js) e a navegação (navega.js).
   Cenário: Arena nova (arena.js, festa.js, estatua.js, entorno.js).
   Derivado de app.js. A cena da equipe sai de equipe.js (gerado por atualizar.py). */
(function () {
  'use strict';
  var T = THREE;
  var AZUL = 0x2E90FF, CIANO = 0x6fd0ff;
  var celular = Math.min(innerWidth, innerHeight) < 700;
  // efeitos de imagem e fios de grama desligam sozinhos se o aparelho não acompanhar; ?leve abre sem eles
  var EF = null, leve = /[?&]leve\b/.test(location.search), lento = 0, medidos = 0; function vigia(dt) { if (leve || document.hidden) return; medidos += dt; if (medidos < 5) return; lento += ((dt > .034 ? 1 : 0) - lento) * .012; if (lento > .62) { leve = true; EF.ligar(false); document.documentElement.setAttribute('data-leve', '1'); } }
  var reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- base ----------
  var canvas = document.getElementById('cena');
  var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, celular ? 1.5 : 2));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  var scene = new T.Scene();
  var PISO = 7;                                                     // o gramado fica 7 m acima da rua
  var camera = new T.PerspectiveCamera(32, 1, 0.5, 9000);
  var controls = new T.OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.07;
  controls.minDistance = 14; controls.maxDistance = 140;
  controls.minPolarAngle = 0.25; controls.maxPolarAngle = 1.32;
  controls.rotateSpeed = 0.6; controls.zoomSpeed = 0.8; controls.panSpeed = 0.6;
  controls.screenSpacePanning = false;

  var ceuLuz = new T.HemisphereLight(0x6f9fe8, 0x08140c, 0.55), azuis = []; scene.add(ceuLuz);
  [[-20, -8], [20, -8], [0, 12], [0, -4]].forEach(function (p) { var l = new T.PointLight(0x2E90FF, 0.35, 40, 1.6); l.position.set(p[0], PISO + 12, p[1]); scene.add(l); azuis.push(l); });
  var quente = new T.PointLight(0xffd2a0, 0.5, 60, 1.4); quente.position.set(0, PISO + 10, 4); scene.add(quente);
  var sol = new T.DirectionalLight(0xd6e8ff, 0.55); sol.position.set(20, 60, 40); scene.add(sol);
  var contra = new T.DirectionalLight(0x3d7dff, 0.55); contra.position.set(-30, 30, -60); scene.add(contra);

  scene.environment = new T.PMREMGenerator(renderer).fromScene(new T.RoomEnvironment(), 0.04).texture;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  // luz-chave dos refletores (sombras no escritório); o estádio já vem iluminado do Blender
  sol.castShadow = true; sol.intensity = 1.2; sol.position.set(-20, 40, -26);
  sol.shadow.mapSize.set(celular ? 1024 : 2048, celular ? 1024 : 2048); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03;
  scene.add(sol.target);
  // luz das salas e das pessoas em cada horário: de dia vem do sol, à tarde e à noite dos refletores
  var HORA = { noite: { c: 0x6f9fe8, g: 0x08140c, h: .55, s: 0xd6e8ff, i: 1.2, b: .35, k: .55, q: .5 }, tarde: { c: 0xc9a9a4, g: 0x2a2018, h: .85, s: 0xffdcb8, i: 1.45, b: .12, k: .35, q: .6 }, dia: { c: 0xdcebff, g: 0x5a6e48, h: 1.15, s: 0xfff0d8, i: 2.1, b: 0, k: 0, q: 0 } };
  function luzes(n) {
    var l = HORA[n || window.ARENA_CLIMA.nome()], t = sol.target.position, d = window.ARENA_CLIMA.U.solD.value; ceuLuz.color.setHex(l.c); ceuLuz.groundColor.setHex(l.g); ceuLuz.intensity = l.h; sol.color.setHex(l.s); sol.intensity = l.i; azuis.forEach(function (p) { p.intensity = l.b; }); contra.intensity = l.k; quente.intensity = l.q;
    if (l === HORA.dia) sol.position.set(t.x + .52 * 52, t.y + .74 * 52, t.z - .42 * 52); else sol.position.set(t.x - 20, t.y + 40, t.z - 26);
  }
  window.ARENA_CLIMA.ouvir(luzes);
  var sombra = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShadowMaterial({ opacity: 0.42 }));
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = PISO + 0.02; sombra.receiveShadow = true; scene.add(sombra);

  // ---------- módulos GLB feitos no Blender (blender/scripts/exportar_modulos.py) ----------
  var MOD = 'modelos/', MODULOS = {}, PRONTO = false;
  var loader = new T.GLTFLoader(); if (window.MeshoptDecoder) loader.setMeshoptDecoder(MeshoptDecoder);
  function carregaScript(src) { return new Promise(function (ok, erro) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = erro; document.head.appendChild(s); }); }
  function glb(nome, arena) {
    var pronto = (arena ? carregaScript('modelos/' + nome + '.glb.js') : carregaScript(MOD + nome + '.glb.js')).then(function () { window.RPX_GLB = window.RPX_GLB || {}; if (arena) { window.RPX_GLB[nome] = window.ARENA_GLB[nome]; delete window.ARENA_GLB[nome]; } });
    return pronto.then(function () {
      var b = atob(window.RPX_GLB[nome]), u = new Uint8Array(b.length);
      for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
      delete window.RPX_GLB[nome];
      return new Promise(function (ok, erro) { loader.parse(u.buffer, '', ok, erro); });
    });
  }
  // ---------- logo RPX no alto (fixo na tela) ----------
  var logo = document.getElementById('logo'); if (logo) logo.src = window.RPX_LOGO;

  // ---------- escritório ----------
  var ESC = 1.4;
  var escritorio = new T.Group(); escritorio.scale.setScalar(ESC); escritorio.position.y = PISO; scene.add(escritorio);
  var rotulos = document.getElementById('rotulos');
  var ancoras = []; // {el, pos:Vector3}
  var tracos = null, tracosDados = [];
  var M_ACESS = new T.MeshStandardMaterial({ color: new T.Color(0x14171c).convertSRGBToLinear(), roughness: 0.55, metalness: 0.1, envMapIntensity: 0.25 });
  var M_CIANO = new T.MeshBasicMaterial({ color: CIANO });
  function caixa(g, m, x, y, z, pai) { var o = new T.Mesh(g, m); o.position.set(x, y, z); (pai || escritorio).add(o); return o; }

  // peças do kit da sala (1 m) — embrulhadas: a compressão guarda escala no próprio nó
  var KIT = {}, PLANTA = null, MESAS = {}, CABECA = {}, CENTRAL = null, Y0 = 0.08, ALT = 2.6;
  function sombrear(o, env) { o.traverse(function (c) { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; if (c.material) c.material.envMapIntensity = env === undefined ? 0.3 : env; } }); return o; }
  function peca(nome) { return sombrear(KIT[nome].clone(true)); }

  // tons de pele reais, fixos por id; o cinza antigo (#cfd6df) era só o padrão
  var PELES = ['#e3b593', '#d39a72', '#c68a62', '#a86b45', '#7d4a2e', '#5a3420'];
  function peleDe(a) {
    var p = ((a && a.aparencia) || {}).pele;
    if (p && p.toLowerCase() !== '#cfd6df') return p;
    var h = 2166136261, id = String((a && (a.id || a.nome)) || '');
    for (var i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return PELES[h % PELES.length];
  }
  function variante(ap) {
    var t = ap.tipo || 'neutro', e = ap.estiloCabelo || 'curto';
    if (t === 'feminino') return e === 'coque' ? 'feminino-coque' : 'feminino-longo';
    if (t === 'masculino') return 'masculino-curto';
    return 'neutro-curto';
  }
  function linear(hex) { return new T.Color(hex).convertSRGBToLinear(); }
  // caixa da cabeça de cada variante (para pôr óculos, fone e boné)
  function medirCabeca(cena) {
    var p = null; cena.traverse(function (o) { if (o.name === 'pessoa') p = o; });
    var b = new T.Box3(), v3 = new T.Vector3(); cena.updateMatrixWorld(true);
    var pts = [];
    p.traverse(function (m) { if (!m.isMesh) return; var at = m.geometry.attributes.position;
      for (var i = 0; i < at.count; i += 1) { v3.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld); pts.push(v3.clone()); } });
    var ymax = -1e9; pts.forEach(function (q) { ymax = Math.max(ymax, q.y); });
    // desce do topo em faixas de 2 cm; o pescoço é onde a largura cai para menos de 60% da cabeça
    var faixas = {}; pts.forEach(function (q) { var k = Math.floor((ymax - q.y) / 0.02); var f = faixas[k] = faixas[k] || [1e9, -1e9]; f[0] = Math.min(f[0], q.x); f[1] = Math.max(f[1], q.x); });
    var larg = 0, corte = ymax - 0.5;
    for (var k = 0; k < 60; k++) { var f = faixas[k]; if (!f) continue; var w = f[1] - f[0];
      if (k * 0.02 > 0.25 && w < larg * 0.6) { corte = ymax - k * 0.02; break; } larg = Math.max(larg, w); }
    pts.forEach(function (q) { if (q.y > corte) b.expandByPoint(q); });
    // olhos: parte de cima do material 'detalhe' (olhos e boca do modelo Kenney), quando existe
    var dp = [];
    p.traverse(function (m) { if (!m.isMesh || !/^detalhe/.test(m.material.name)) return; var at = m.geometry.attributes.position;
      for (var i = 0; i < at.count; i++) { v3.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld); if (v3.y > ymax - 0.6) dp.push(v3.clone()); } });
    if (dp.length) {
      var zf = -1e9; dp.forEach(function (q) { zf = Math.max(zf, q.z); });
      var rosto = new T.Box3(); dp.forEach(function (q) { if (q.z > zf - 0.025) rosto.expandByPoint(q); });   // só a frente: olhos e boca
      b.olhos = { y: rosto.min.y + (rosto.max.y - rosto.min.y) * 0.7, z: zf };
    }
    return b;
  }
  function acessorio(tipo, cab, pai) {
    if (!tipo || tipo === 'nenhum') return;
    var c = cab.getCenter(new T.Vector3()), s = cab.getSize(new T.Vector3());
    if (tipo === 'oculos') {
      var y = cab.olhos ? cab.olhos.y : cab.min.y + s.y * 0.42, z = (cab.olhos ? cab.olhos.z : cab.max.z) + 0.015;
      [-1, 1].forEach(function (k) { caixa(new T.BoxGeometry(s.x * 0.28, s.y * 0.16, 0.03), M_ACESS, c.x + k * s.x * 0.2, y, z, pai); });
      caixa(new T.BoxGeometry(s.x * 0.62, 0.02, 0.02), M_ACESS, c.x, y + s.y * 0.05, z, pai);
    }
    if (tipo === 'fone') {
      var arco = caixa(new T.TorusGeometry(s.x * 0.56, 0.03, 6, 18, Math.PI), M_ACESS, c.x, cab.max.y - s.y * 0.35, c.z, pai); arco.scale.y = 1.05;
      [-1, 1].forEach(function (k) { caixa(new T.CylinderGeometry(s.y * 0.16, s.y * 0.16, 0.08, 12), M_ACESS, c.x + k * s.x * 0.56, cab.min.y + s.y * 0.45, c.z, pai).rotation.z = Math.PI / 2; });
    }
    if (tipo === 'bone') {
      caixa(new T.BoxGeometry(s.x * 1.04, s.y * 0.3, s.z * 1.02), M_ACESS, c.x, cab.max.y - s.y * 0.13, c.z, pai);
      caixa(new T.BoxGeometry(s.x * 0.8, 0.03, s.z * 0.4), M_ACESS, c.x, cab.max.y - s.y * 0.27, cab.max.z + s.z * 0.18, pai);
    }
  }
  function pessoaEMesa(agente, semMesa) {
    var ap = agente.aparencia || {}, v = variante(ap);
    var g = MESAS[v].clone(true);
    if (semMesa) { var tira = []; g.traverse(function (o) { if (/^mesa_/.test(o.name)) tira.push(o); }); tira.forEach(function (o) { o.parent.remove(o); }); }
    var pele = peleDe(agente), cabelo = ap.estiloCabelo === 'nenhum' ? pele : (ap.cabelo || '#2a2f38');
    sombrear(g);
    g.traverse(function (c) {
      if (!c.isMesh) return;
      var n = c.material.name;
      if (n === 'pele' || n === 'cabelo') { c.material = c.material.clone(); c.material.color.copy(linear(n === 'pele' ? pele : cabelo)); }
      if (n === 'tela' || n === 'lampada' || n === 'led_azul') c.castShadow = false;
    });
    acessorio(ap.acessorio, CABECA[v], g);
    return g;
  }

  // modo dos nomes: a = só o nome (função ao passar o mouse), b = crachá na frente da mesa, c = nomes só de perto
  var MODO = (/[?&]rotulos=([abc])/.exec(location.search) || [])[1] || 'c';   // aprovado: c (encolhe de longe; de perto nome + função)
  document.documentElement.setAttribute('data-rotulos', MODO);
  function texTexto(linhas, opt) {
    // linhas: [{t, tam, peso, cor}]; desenha num canvas e devolve {tex, w, h} em proporção
    opt = opt || {};
    var esc2 = 4, pad = 22 * esc2, c = document.createElement('canvas'), g = c.getContext('2d');
    var larg = 0, alt = pad * 2 - 10 * esc2;
    linhas.forEach(function (l) { g.font = (l.peso || 700) + ' ' + l.tam * esc2 + 'px Figtree, "Helvetica Neue", Arial, sans-serif';
      if (l.esp) g.letterSpacing = l.esp * esc2 + 'px'; larg = Math.max(larg, g.measureText(l.t).width); alt += l.tam * esc2 * 1.25; });
    c.width = Math.ceil(larg + pad * 2); c.height = Math.ceil(alt);
    g = c.getContext('2d');
    var r = 14 * esc2;
    g.fillStyle = opt.fundo || 'rgba(4,12,28,0.92)'; g.beginPath(); g.roundRect(2, 2, c.width - 4, c.height - 4, r); g.fill();
    g.lineWidth = 2.5 * esc2; g.strokeStyle = opt.borda || '#2E90FF'; g.stroke();
    var y = pad - 6 * esc2;
    linhas.forEach(function (l) { g.font = (l.peso || 700) + ' ' + l.tam * esc2 + 'px Figtree, "Helvetica Neue", Arial, sans-serif';
      g.letterSpacing = (l.esp || 0) * esc2 + 'px'; g.fillStyle = l.cor || '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(l.t, c.width / 2 + (l.esp || 0) * esc2 / 2, y + l.tam * esc2 * 0.66); y += l.tam * esc2 * 1.25; });
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    return { tex: t, ratio: c.width / c.height };
  }
  function placa(pai, linhas, altura, x, y, z, rotY, opt) {
    var tt = texTexto(linhas, opt);
    var m = new T.Mesh(new T.PlaneGeometry(altura * tt.ratio, altura), new T.MeshBasicMaterial({ map: tt.tex, transparent: true, toneMapped: false }));
    m.position.set(x, y, z); m.rotation.y = rotY || 0; m.renderOrder = 3; pai.add(m); return m;
  }

  var nPosto = 0;
  function posto(pai, x, z, face, agente, novo) {
    // a pessoa fica de frente para a câmera, com a mesa à frente; mesas alternam o lado do monitor
    var g = new T.Group(); g.position.set(x, Y0, z + 0.3); g.userData.agente = agente.id; pai.add(g);
    var lado = (nPosto++ % 2) ? 1 : -1;
    var m = pessoaEMesa(agente); m.scale.x = lado; g.add(m);
    if (MODO === 'b') placa(g, [{ t: agente.nome, tam: 30 }].concat(agente.funcao ? [{ t: agente.funcao, tam: 20, peso: 500, cor: '#9fd0ff' }] : []), agente.funcao ? 0.36 : 0.24, 0, 0.5, 0.8, 0);
    if (!celular && nPosto % 2) { var luz = new T.PointLight(0xffc890, 0.7, 3, 2); luz.position.set(-0.38 * lado, 1.05, 0.46); g.add(luz); }
    if (novo && !reduzido) { g.scale.setScalar(0.01); g.userData.cresce = 0; }
    var cabeca = new T.Vector3(0, 1.95, -0.62); g.updateMatrixWorld(true);
    return { g: g, cabeca: cabeca };
  }

  var voo = null;
  function focar(obj) {
    obj.updateWorldMatrix(true, false); var alvo = new T.Vector3(0, 1.1, 0); obj.localToWorld(alvo);
    var dir = camera.position.clone().sub(controls.target).normalize();
    if (window.RPX.aoFocar) window.RPX.aoFocar(obj);
    voo = { t: 0, de: { p: camera.position.clone(), a: controls.target.clone() }, para: { p: alvo.clone().addScaledVector(dir, 9), a: alvo } };
    mexido = true;
  }
  function focavel(el, obj) { el.addEventListener('click', function () { focar(obj); }); }
  window.__focar = function (nome) { for (var i = 0; i < ancoras.length; i++) if (ancoras[i].el.textContent.indexOf(nome) === 0) { focar(ancoras[i].obj); return true; } return false; };
  function rotulo(classe, html, novo) {
    var el = document.createElement('div'); el.className = classe + (novo ? ' novo' : ''); el.innerHTML = html;
    rotulos.appendChild(el); return el;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pilula(a, lead) { return esc(a.nome) + (a.funcao ? ' <small>· ' + esc(a.funcao) + '</small>' : ''); }

  function compacto() { return innerWidth / innerHeight < 0.8; }
  function tamanhoSala(n, principal) {
    var cols = principal ? Math.min(n, compacto() ? 3 : 6) : n <= 1 ? 1 : n <= 4 ? 2 : (compacto() ? 2 : 3);
    var rows = Math.ceil(n / cols);
    return { cols: cols, rows: rows, w: cols * 3.1 + 1.2, d: rows * 2.8 + 1.0 };
  }

  function sala(dados, cx, cz, tam, idsAntigos) {
    var g = new T.Group(); g.position.set(cx, 0, cz); escritorio.add(g); SALAS[dados.nome] = { g: g, w: tam.w, d: tam.d, n: dados.agentes.length };
    var w = tam.w, d = tam.d, h = ALT;
    var piso = peca('sala_piso'); piso.scale.set(w, 1, d);
    piso.traverse(function (c) { if (c.isMesh) { c.castShadow = false; if (c.material.map) { var m = c.material = c.material.clone();
      ['map', 'normalMap', 'roughnessMap', 'metalnessMap'].forEach(function (k) { if (m[k]) { m[k] = m[k].clone(); m[k].repeat.multiply(new T.Vector2(w, d)); m[k].needsUpdate = true; } }); } } });
    g.add(piso);
    // vidro escuro + quadro de metal preto em grade (peças do Blender)
    function parede(x, z, comp, rot) {
      var p = peca('sala_vidro'); p.scale.set(comp, h, 1); p.position.set(x, Y0, z); p.rotation.y = rot;
      p.traverse(function (c) { if (c.isMesh) { c.castShadow = false; c.renderOrder = 2; c.material.transparent = true; c.material.depthWrite = false; c.material.envMapIntensity = 0.9; c.material.roughness = 0.05; } });
      g.add(p);
      var n = Math.max(2, Math.round(comp / 1.2));
      for (var i = 0; i <= n; i++) {
        var o = -comp / 2 + comp * i / n, mt = peca('sala_montante'); mt.scale.set(1, h, 1);
        mt.position.set(x + Math.cos(rot) * o, Y0, z - Math.sin(rot) * o); g.add(mt);
      }
      [0.11, 1.1, h + 0.08].forEach(function (y) { var t = peca('sala_travessa'); t.scale.set(comp + 0.06, 1, 1); t.position.set(x, y, z); t.rotation.y = rot; g.add(t); });
    }
    parede(0, -d / 2, w, 0); parede(0, d / 2, w, 0); parede(-w / 2, 0, d, Math.PI / 2); parede(w / 2, 0, d, Math.PI / 2);
    // fitas de led no chão
    [[-w / 2 + 0.6, d / 2 + 0.3], [w / 2 - 0.6, d / 2 + 0.3]].forEach(function (p) { var l = peca('sala_led'); l.position.set(p[0], 0, p[1]); g.add(l); });
    // mesas
    var n = dados.agentes.length, i = 0;
    for (var r = 0; r < tam.rows; r++) {
      var nesta = Math.min(tam.cols, n - r * tam.cols);
      for (var c = 0; c < nesta; c++, i++) {
        var a = dados.agentes[i];
        var x = (c - (nesta - 1) / 2) * 3.1, z = -d / 2 + 1.5 + r * 2.8;
        var novo = idsAntigos && !idsAntigos[a.id];
        var pt = posto(g, x, z, -1, a, novo);
        if (MODO !== 'b') {
          var el = rotulo('p', MODO === 'a' ? esc(a.nome) + (a.funcao ? '<small>· ' + esc(a.funcao) + '</small>' : '') : pilula(a), novo);
          el.setAttribute('data-id', a.id); ancoras.push({ el: el, obj: pt.g, local: pt.cabeca, escala: MODO === 'c' }); focavel(el, pt.g);
        }
      }
    }
    // planta no canto (Kenney, CC0)
    var vx = w / 2 - 0.45, vz = -d / 2 + 0.45;
    [[vx, vz], [-vx, vz]].forEach(function (q, i) { if (i && tam.cols < 2) return;
      var pl = sombrear(PLANTA.clone(true)); pl.position.set(q[0], Y0, q[1]); g.add(pl); });
    // placa com o nome da pasta, na parte de baixo do vidro da frente (entre o rodapé e a travessa do meio)
    var pl = placa(g, [{ t: String(dados.nome).toUpperCase(), tam: 34, esp: 3 }], 0.78, 0, 0.6, d / 2 + 0.05, 0, { fundo: 'rgba(3,9,20,0.94)', borda: '#3fa4ff' });
    var lim = Math.min(w * 0.85, 5.5); if (pl.geometry.parameters.width > lim) pl.scale.setScalar(lim / pl.geometry.parameters.width);
    var ledPl = caixa(new T.BoxGeometry(pl.geometry.parameters.width * pl.scale.x, 0.025, 0.02), M_CIANO, 0, 0.6 - 0.39 * pl.scale.y - 0.03, d / 2 + 0.05, g);
    return g;
  }

  // posiciona as salas ao redor da mesa central e afasta sobreposições
  function layout(salas) {
    var principal = salas.filter(function (s) { return s.principal; })[0] || null;
    var outras = salas.filter(function (s) { return s !== principal; });
    var caixas = [];
    var ilha = { x: 0, z: 0, w: 5, d: 4, fixa: true };
    caixas.push(ilha);
    if (principal) {
      var t = tamanhoSala(principal.agentes.length, true);
      caixas.push({ s: principal, tam: t, x: 0, z: 2 + 3.2 + t.d / 2, w: t.w, d: t.d, fixa: true });
    }
    var k = outras.length;
    outras.forEach(function (s, i) {
      var t = tamanhoSala(s.agentes.length, false);
      if (compacto()) {
        caixas.push({ s: s, tam: t, x: (i % 2 ? 1 : -1) * (t.w / 2 + 1), z: -5 - Math.floor(i / 2) * 9 - t.d / 2, w: t.w, d: t.d });
        return;
      }
      var th = k === 1 ? -Math.PI / 2 : Math.PI + 0.12 + (Math.PI - 0.24) * (i + 0.5) / k;
      caixas.push({ s: s, tam: t, x: Math.cos(th) * (9 + k * 2.2), z: Math.sin(th) * (6 + k * 1.3) - 1, w: t.w, d: t.d });
    });
    var GAP = 1.6;
    for (var it = 0; it < 300; it++) {
      var mexeu = false;
      for (var a = 0; a < caixas.length; a++) for (var b = a + 1; b < caixas.length; b++) {
        var A = caixas[a], B = caixas[b];
        var ox = (A.w + B.w) / 2 + GAP - Math.abs(A.x - B.x), oz = (A.d + B.d) / 2 + GAP - Math.abs(A.z - B.z);
        if (ox > 0 && oz > 0) {
          mexeu = true;
          var eixoX = ox < oz, sx = Math.sign(B.x - A.x) || 1, sz = Math.sign(B.z - A.z) || -1;
          var pA = A.fixa ? 0 : B.fixa ? 1 : 0.5, pB = 1 - pA;
          if (eixoX) { A.x -= sx * ox * pA; B.x += sx * ox * pB; } else { A.z -= sz * oz * pA; B.z += sz * oz * pB; }
        }
      }
      if (!mexeu) break;
    }
    return caixas.filter(function (c) { return c.s; });
  }

  var dadosAtuais = '', idsVistos = null, SALAS = {}, ILHA = null;
  function montar(dados) {
    // limpa
    while (escritorio.children.length) escritorio.remove(escritorio.children[0]);
    rotulos.innerHTML = ''; ancoras = []; tracosDados = []; SALAS = {};
    tracos = null; nPosto = 0;
    var novosIds = {};
    (dados.salas || []).forEach(function (s) { novosIds['sala:' + s.nome] = 1; s.agentes.forEach(function (a) { novosIds[a.id] = 1; }); });
    if (dados.centro) novosIds[dados.centro.id] = 1;

    // ilha central: piso de madeira, friso ciano, mesa da gestora (Blender) e a pessoa do centro
    var ilha = new T.Group(); escritorio.add(ilha); ILHA = ilha;
    var pi = peca('sala_piso'); pi.scale.set(4.2, 0.6, 3.2); pi.traverse(function (c) { if (c.isMesh && c.material.map) { var m = c.material = c.material.clone();
      ['map', 'normalMap', 'roughnessMap', 'metalnessMap'].forEach(function (k) { if (m[k]) { m[k] = m[k].clone(); m[k].repeat.multiply(new T.Vector2(4.2, 3.2)); m[k].needsUpdate = true; } }); } });
    ilha.add(pi);
    [[0, -1.6, 4.2, 0.08], [0, 1.6, 4.2, 0.08], [-2.1, 0, 0.08, 3.2], [2.1, 0, 0.08, 3.2]].forEach(function (b) {
      caixa(new T.BoxGeometry(b[2], 0.05, b[3]), M_CIANO, b[0], 0.06, b[1], ilha);
    });
    if (dados.centro) {
      var pc = new T.Group(); pc.position.set(0, 0.05, 0.3); pc.userData.agente = dados.centro.id; ilha.add(pc);
      pc.add(sombrear(CENTRAL.clone(true)));
      pc.add(pessoaEMesa(dados.centro, true));
      if (idsVistos && !idsVistos[dados.centro.id] && !reduzido) { pc.scale.setScalar(0.01); pc.userData.cresce = 0; }
      var el = rotulo('p lead', pilula(dados.centro)); el.setAttribute('data-id', dados.centro.id);
      ancoras.push({ el: el, obj: pc, local: new T.Vector3(0, 1.95, -0.62) }); focavel(el, pc);
    }

    // salas
    var pos = layout(dados.salas || []);
    var minX = -3, maxX = 3, minZ = -3, maxZ = 3;
    pos.forEach(function (c) {
      sala(c.s, c.x, c.z, c.tam, idsVistos);
      minX = Math.min(minX, c.x - c.w / 2); maxX = Math.max(maxX, c.x + c.w / 2);
      minZ = Math.min(minZ, c.z - c.d / 2); maxZ = Math.max(maxZ, c.z + c.d / 2);
      // ponto de chegada: lado da sala mais próximo do centro
      var px = Math.max(c.x - c.w / 2, Math.min(0, c.x + c.w / 2)), pz = Math.max(c.z - c.d / 2, Math.min(0, c.z + c.d / 2));
      if (Math.abs(px - c.x) < c.w / 2 && Math.abs(pz - c.z) < c.d / 2) pz = c.z + (c.z > 0 ? -c.d / 2 : c.d / 2);
      tracosDados.push([0, 0, px, pz]);
    });
    criarTracos();
    // no celular as salas formam uma coluna comprida: o escritório gira e acompanha o comprimento do campo, com a Geral ao fundo
    escritorio.rotation.y = compacto() ? -Math.PI / 2 : 0; escritorio.position.x = compacto() ? Math.min(0, 47 + minZ * ESC) : 0; escritorio.updateMatrixWorld(true);
    var cm = noCampo((minX + maxX) / 2 * ESC, 0, (minZ + maxZ) / 2 * ESC), cx = cm.x, cz = cm.z, ext = Math.max(maxX - minX, maxZ - minZ) * ESC / 2 + 4;
    sombra.position.set(cx, PISO + 0.02, cz); sombra.scale.set(ext * 2.2, ext * 2.2, 1);
    sol.target.position.set(cx, PISO, cz); luzes();
    var sc = sol.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 5; sc.far = 120; sc.updateProjectionMatrix();
    enquadrar(minX, maxX, minZ, maxZ);
    idsVistos = novosIds;
  }

  // linhas tracejadas brilhando (traços que andam)
  var PASSO = 0.7, fase = 0;
  function criarTracos() {
    var total = 0;
    tracosDados.forEach(function (t) { total += Math.floor(Math.hypot(t[2] - t[0], t[3] - t[1]) / PASSO); });
    var geo = new T.BoxGeometry(0.34, 0.03, 0.07);
    tracos = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ color: 0x55c8ff }), Math.max(1, total));
    tracos.count = total; escritorio.add(tracos); atualizarTracos();
  }
  var tmp = new T.Object3D();
  function atualizarTracos() {
    if (!tracos) return; var n = 0;
    tracosDados.forEach(function (t) {
      var dx = t[2] - t[0], dz = t[3] - t[1], L = Math.hypot(dx, dz), q = Math.floor(L / PASSO), ang = Math.atan2(dz, dx);
      for (var i = 0; i < q; i++) {
        var f = ((i + fase) * PASSO) % L;
        if (f < 2.2) { tmp.scale.setScalar(0.0001); } else tmp.scale.set(1, 1, 1);
        tmp.position.set(t[0] + Math.cos(ang) * f, 0.05, t[1] + Math.sin(ang) * f);
        tmp.rotation.set(0, -ang, 0); tmp.updateMatrix(); tracos.setMatrixAt(n++, tmp.matrix);
      }
    });
    tracos.instanceMatrix.needsUpdate = true;
  }

  function noCampo(x, y, z) { return new T.Vector3(x, y, z).applyAxisAngle(new T.Vector3(0, 1, 0), escritorio.rotation.y).add(new T.Vector3(escritorio.position.x, PISO, 0)); }
  var mexido = false, caixaVista = null, vista = null;
  controls.addEventListener('start', function () { mexido = true; });
  function enquadrar(minX, maxX, minZ, maxZ) {
    if (minX !== undefined) caixaVista = [(minX - 1) * ESC, (maxX + 1) * ESC, (minZ - 1) * ESC, (maxZ + 1) * ESC];
    if (!caixaVista) return;
    var b = caixaVista, cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2, prof = b[3] - b[2];
    var comp = compacto();
    var dir = comp ? new T.Vector3(0, 0.66, 0.75).normalize() : new T.Vector3(0, 0.45, 0.89).normalize();
    dir.applyAxisAngle(new T.Vector3(0, 1, 0), escritorio.rotation.y);
    var alvo = noCampo(cx, comp ? 0 : 3, cz - prof * (comp ? 0.22 : 0.20));
    var yMax = comp ? 0.5 : 0.46;
    var cam = camera.clone(); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
    var cantos = [];
    [b[0], b[1]].forEach(function (x) { [b[2], b[3]].forEach(function (z) { [0, 3.6].forEach(function (y) { cantos.push(noCampo(x, y, z)); }); }); });
    var dist = 10, p = new T.Vector3();
    for (; dist < 220; dist += 0.5) {
      cam.position.copy(alvo).addScaledVector(dir, dist); cam.lookAt(alvo); cam.updateMatrixWorld(true);
      var ok = cantos.every(function (c) { p.copy(c).project(cam); return Math.abs(p.x) < 0.99 && p.y > (comp ? -0.76 : -0.74) && p.y < yMax; });
      if (ok) break;
    }
    vista = { p: alvo.clone().addScaledVector(dir, dist), a: alvo.clone(), max: Math.max(dist * 1.05, Math.min(95, Math.max(70, dist * 1.35))) };
    if (mexido || window.RPX.modo !== 'escritorio') return;
    controls.target.copy(alvo);
    camera.position.copy(alvo).addScaledVector(dir, dist);
    controls.update();
  }

  // ---------- rótulos na tela ----------
  var v = new T.Vector3();
  function posicionarRotulos() {
    var dentro = window.RPX.rotulosVisiveis; rotulos.style.display = dentro ? '' : 'none'; if (!dentro) return;
    var W = innerWidth, H = innerHeight, itens = [];
    for (var i = 0; i < ancoras.length; i++) {
      var a = ancoras[i]; v.copy(a.local); a.obj.localToWorld(v); v.project(camera);
      var vis = v.z < 1 && v.x > -1.2 && v.x < 1.2 && v.y > -1.2 && v.y < 1.2;
      var k = 1;
      if (vis && a.escala) {   // modo c: o nome encolhe com a distância (de perto fica no tamanho normal)
        var pw = a.local.clone(); a.obj.localToWorld(pw);
        var bruto = 26 / pw.distanceTo(camera.position);
        k = Math.max(0.78, Math.min(1, bruto));
        var longe = bruto < 0.8; if (a.longe !== longe) { a.longe = longe; a.el.classList.toggle('longe', longe); a.w = 0; }
      }
      a.k = k;
      a.el.style.opacity = vis ? '' : '0';
      if (!vis) continue;
      if (!a.w) { a.w = a.el.offsetWidth; a.h = a.el.offsetHeight; }
      itens.push({ a: a, x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, z: v.z });
    }
    // mais perto primeiro; quem bate em outro sobe um degrau
    itens.sort(function (p, q) { return p.z - q.z; });
    var postos = [];
    itens.forEach(function (it) {
      var esc_ = it.a.k || 1, w = it.a.w * esc_, h = it.a.h * esc_, x = it.x - w / 2, y = it.y - h, tent = 0;
      while (tent < 6) {
        var bate = null;
        for (var k = 0; k < postos.length; k++) { var r = postos[k];
          if (x < r[0] + r[2] + 3 && x + w + 3 > r[0] && y < r[1] + r[3] + 3 && y + h + 3 > r[1]) { bate = r; break; } }
        if (!bate) break;
        y = bate[1] - h - 4; tent++;
      }
      postos.push([x, y, w, h]);
      it.a.el.style.transform = 'translate(' + x + 'px,' + y + 'px)' + (esc_ !== 1 ? ' scale(' + esc_.toFixed(3) + ')' : '');
    });
  }
  addEventListener('resize', function () { ancoras.forEach(function (a) { a.w = 0; }); enquadrar(); });

  // ---------- loop ----------
  var eraCompacto = null;
  function tamanho() {
    var w = innerWidth, h = innerHeight; renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = compacto() ? 44 : 32; camera.updateProjectionMatrix(); if (window.RPX && window.RPX.entorno) window.RPX.entorno.tamanho(h * renderer.getPixelRatio(), camera.fov); if (window.RPX && window.RPX.arena) window.RPX.arena.escP.value = h * renderer.getPixelRatio() / (2 * Math.tan(camera.fov * Math.PI / 360));
    if (eraCompacto !== null && eraCompacto !== compacto() && base) { ultimoMontado = ''; render(); }
    eraCompacto = compacto();
  }
  addEventListener('resize', tamanho); tamanho();
  var relogio = new T.Clock();
  function quadro() {
    var dt = Math.min(0.05, relogio.getDelta());
    if (!reduzido) { fase = (fase + dt * 1.4) % 1000; atualizarTracos(); }
    escritorio.traverse(function (o) {
      if (o.userData.cresce !== undefined) {
        o.userData.cresce = Math.min(1, o.userData.cresce + dt * 1.6);
        var e = 1 - Math.pow(1 - o.userData.cresce, 3); o.scale.setScalar(Math.max(0.01, e));
        if (o.userData.cresce >= 1) delete o.userData.cresce;
      }
    });
    if (window.RPX.antes) window.RPX.antes(dt); if (window.RPX.vivos) window.RPX.vivos(dt);
    if (voo) { voo.t = Math.min(1, voo.t + dt / (reduzido ? 0.01 : 0.9)); var k = 1 - Math.pow(1 - voo.t, 3);
      camera.position.lerpVectors(voo.de.p, voo.para.p, k); controls.target.lerpVectors(voo.de.a, voo.para.a, k); if (voo.t >= 1) voo = null; }
    if (controls.enabled) controls.update(); if (window.RPX.antesDoDesenho) window.RPX.antesDoDesenho(dt); renderer.render(scene, camera); if (EF) { EF.aplica(); vigia(dt); } posicionarRotulos();
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);

  // ---------- dados: base (equipe.js) + edições do painel (guardadas por id no navegador) ----------
  var base = null, CHAVE = 'rpx-escritorio-edicoes';
  function edicoes() { try { return JSON.parse(localStorage.getItem(CHAVE)) || { agentes: {}, extras: [] }; } catch (e) { return { agentes: {}, extras: [] }; } }
  function salvarEdicoes(e) { localStorage.setItem(CHAVE, JSON.stringify(e)); render(); }
  function efetivo() {
    if (!base) return null;
    var ed = edicoes(), lista = [], ordem = [], principal = {};
    (base.salas || []).forEach(function (s) { ordem.push(s.nome); if (s.principal) principal[s.nome] = 1;
      s.agentes.forEach(function (a) { lista.push(Object.assign({}, a, { sala: s.nome })); }); });
    (ed.extras || []).forEach(function (x) { lista.push(Object.assign({ aparencia: {} }, x, { extra: true })); });
    var centro = base.centro ? Object.assign({}, base.centro) : null;
    function aplica(a) {
      var e = ed.agentes[a.id]; if (!e) return a;
      var r = Object.assign({}, a);
      ['nome', 'funcao', 'sala', 'oculto'].forEach(function (k) { if (e[k] !== undefined) r[k] = e[k]; });
      r.aparencia = Object.assign({}, a.aparencia || {}, e.aparencia || {});
      return r;
    }
    if (centro) { centro = aplica(centro); if (centro.oculto) centro = null; }
    var salas = {};
    lista.map(aplica).forEach(function (a) {
      if (a.oculto) return;
      var s = a.sala || (base.ajustes && base.ajustes.salaSemPasta) || 'APOIO';
      if (ordem.indexOf(s) < 0) ordem.push(s);
      (salas[s] = salas[s] || []).push(a);
    });
    return { centro: centro, salas: ordem.filter(function (n) { return salas[n] && salas[n].length; })
      .map(function (n) { return { nome: n, principal: !!principal[n], agentes: salas[n] }; }) };
  }
  var ultimoMontado = '';
  function render() {
    if (!PRONTO) return;
    var d = efetivo(); if (!d) return;
    var s = JSON.stringify(d); if (s === ultimoMontado) return; ultimoMontado = s;
    montar(d);
    document.documentElement.setAttribute('data-equipe', String(d.salas.reduce(function (n, x) { return n + x.agentes.length; }, d.centro ? 1 : 0)));
    if (window.RPX && window.RPX.aoMudar) window.RPX.aoMudar();
    var q = /[?&]foco=([^&]+)/.exec(location.search);
    if (q && !window.__focou) { window.__focou = window.__focar(decodeURIComponent(q[1])); if (voo) { voo.t = 0.999; } }
  }
  window.__equipe = function (dados) {
    var s = JSON.stringify(dados);
    if (s === dadosAtuais) return;
    dadosAtuais = s; base = dados; render();
  };
  window.RPX = { T: T, scene: scene, renderer: renderer, PISO: PISO, escritorio: escritorio, celular: celular, reduzido: reduzido, compacto: compacto, modo: 'arena', rotulosVisiveis: false,
    salas: function () { return SALAS; }, ilha: function () { return ILHA; }, vista: function () { return vista; }, pararVoo: function () { voo = null; }, marcarMexido: function (v) { mexido = v; }, temEscritorio: function () { return PRONTO && !!vista; },
    remedir: function () { ancoras.forEach(function (a) { a.w = 0; }); }, camera: camera, controls: controls, peleDe: peleDe, base: function () { return base; }, efetivo: efetivo, edicoes: edicoes, salvarEdicoes: salvarEdicoes, render: render };
  // carrega os módulos e só então monta a cena
  var VARS = ['feminino-longo', 'feminino-coque', 'masculino-curto', 'neutro-curto'];
  // ordem de carga: cidade + estádio primeiro (já dá para navegar), pessoas e salas em seguida
  function passo(n) { if (window.RPX.aoCarregar) window.RPX.aoCarregar(n); }
  function respira() { return new Promise(function (ok) { setTimeout(ok, 20); }); }
  var fontes = document.fonts && document.fonts.load ? Promise.race([Promise.all(['800 40px "Roboto Condensed"', '900 40px "Roboto Condensed"', 'italic 900 40px "Roboto Condensed"', '700 40px Roboto', '600 40px "Roboto Slab"', '800 40px Figtree'].map(function (f) { return document.fonts.load(f, 'ARENA RPX'); })), new Promise(function (ok) { setTimeout(ok, 1800); })]).catch(function () {}) : Promise.resolve();
  var marca_ = new Promise(function (ok) { var i = new Image(); i.onload = function () { window.RPX_LOGO_IMG = i; ok(); }; i.onerror = ok; i.src = window.RPX_LOGO; });
  // telão: sem jogo, mostra a marca do escritório
  function telao(AR) { var im = new Image(); im.onload = function () { var c = AR.telao.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 384); g.addColorStop(0, '#0b3f86'); g.addColorStop(1, '#04122a'); c.fillStyle = g; c.fillRect(0, 0, 768, 384); var w = 520, h = w * im.height / im.width; c.drawImage(im, (768 - w) / 2, (330 - h) / 2, w, h); c.font = '700 46px Figtree,Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#cfe6ff'; c.fillText('Escritório no gramado', 384, 330); AR.telaoTx.needsUpdate = true; }; im.src = window.RPX_LOGO; }
  Promise.all([carregaScript('modelos/gente.js'), carregaScript('modelos/movimentos.js'), carregaScript('bairro.js').then(function () { passo(0.3); }), fontes, marca_]).then(respira).then(function () {
    window.RPX.entorno = window.RPX_ENTORNO(T, scene, celular); passo(0.45); return respira();
  }).then(function () { return Promise.all([glb('arena', true), glb('estatua', true)]); }).then(function (r) {
    window.GENTE = window.CriarGente(T, renderer, celular); var AR = window.RPX.arena = window.CriarArena(T, celular); scene.add(AR.grupo); AR.camera = camera; window.RPX.festa = window.CriarFesta(T, AR, celular); AR.mosaicoLado = -1; AR.mosaicoBaixo = true; window.RPX.publico = window.CriarPublico(T, AR, celular); EF = window.CriarEfeitos(T, renderer, celular); if (leve) EF.ligar(false); passo(0.7);
    return respira().then(function () { AR.estrutura(r[0], window.ARENA_GANHOS); window.CriarEstatua(T, AR, r[1], renderer); telao(AR); tamanho(); passo(1); });
  }).then(function () {
    return Promise.all([glb('sala_kit'), glb('mesa_central')].concat(VARS.map(function (n) { return glb('mesa_' + n); })));
  }).then(function (r) {
    r[0].scene.children.slice().forEach(function (o) { if (/^sala_/.test(o.name)) { var w = new T.Group(); w.name = o.name; w.add(o.clone(true)); KIT[o.name] = w; } });
    PLANTA = new T.Group(); r[0].scene.children.forEach(function (o) { if (!/^sala_/.test(o.name)) PLANTA.add(o.clone(true)); });
    CENTRAL = r[1].scene;
    VARS.forEach(function (n, i) { MESAS[n] = r[2 + i].scene; CABECA[n] = medirCabeca(MESAS[n]); });
    PRONTO = true; document.documentElement.setAttribute('data-modelos', '1'); render();
  }).catch(function (e) { console.error('RPX: falha ao carregar modelos', e); if (window.RPX.aoFalhar) window.RPX.aoFalhar(); });
  setInterval(function () {
    var sc = document.createElement('script');
    sc.src = 'equipe.js?t=' + Date.now();
    sc.onload = sc.onerror = function () { sc.remove(); };
    document.body.appendChild(sc);
  }, 4000);
})();
