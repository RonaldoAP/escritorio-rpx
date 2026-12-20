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
  var aro = new T.RingGeometry(.62, .74, 48).rotateX(-Math.PI / 2), COR = { trabalha: 0x35e07f, espera: 0xffc23c };
  function coleta() {                                                       // refaz a lista quando a cena é remontada
    L = []; esc.traverse(function (o) { if (!o.userData.agente) return; var k = { id: o.userData.agente, g: o, s: '', n: L.length }; o.traverse(function (c) { if (c.name === 'pessoa') k.p = c; if (c.isMesh && c.material && c.material.name === 'tela' && !k.t) { k.t = c; c.material = c.material.clone(); k.cor = c.material.color.clone(); k.em = c.material.emissive ? c.material.emissive.clone() : null; } }); L.push(k); });
    L.forEach(function (k) { k.b = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false })); k.b.scale.set(.74, .37, 1); k.b.visible = false; k.b.renderOrder = 4; k.g.add(k.b); k.a = new T.Mesh(aro, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, opacity: .8 })); k.a.position.set(0, .03, -.62); k.a.visible = false; k.g.add(k.a); if (k.p) { k.p0 = k.p.position.clone(); k.piv = new T.Vector3(0, .50, -.62); } });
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
      if (k.g.userData.cresce !== undefined) return; var t = rel + k.n * 1.37, s = k.s, rx = 0, ry = 0, y = 0;
      if (!calmo) { if (s === 'trabalha') { rx = .05 + .012 * Math.sin(t * 17); ry = .05 * Math.sin(t * .9) + .012 * Math.sin(t * 13); y = .007 * Math.abs(Math.sin(t * 8.5)); } else if (s === 'dorme') { rx = .20 + .018 * Math.sin(t * 1.1); y = -.012 + .006 * Math.sin(t * 1.1); } else if (s === 'espera') { rx = -.03; ry = .16 * Math.sin(t * 2.1); y = .02 * Math.max(0, Math.sin(t * 3.1)); } else { rx = .012 * Math.sin(t * 1.5); ry = .20 * Math.sin(t * .31) * Math.max(0, Math.sin(t * .17)); } } else if (s === 'dorme') rx = .20;
      if (k.p) { Q.setFromEuler(E.set(rx, ry, 0)); k.p.quaternion.copy(Q); P.copy(k.piv).applyQuaternion(Q); k.p.position.copy(k.p0).add(k.piv).sub(P); k.p.position.y += y; }
      if (k.t) { var l = s === 'trabalha' ? 1.12 + .16 * Math.sin(t * 5.3) * Math.sin(t * 2.1) : s === 'dorme' ? .10 : s ? .62 : 1; k.t.material.color.copy(k.cor).multiplyScalar(l); if (k.em) k.t.material.emissive.copy(k.em).multiplyScalar(l); }
      var tx = TX[s]; k.b.visible = !!tx; if (tx) { var m = tx[Math.floor(t * 2.6) % tx.length]; if (k.b.material.map !== m) { k.b.material.map = m; k.b.material.needsUpdate = true; } k.b.position.set(s === 'dorme' ? .34 : .55, 1.52 + (calmo ? 0 : .04 * Math.sin(t * 1.6)), -.5); k.b.material.opacity = s === 'dorme' ? .55 + .35 * Math.sin(t * 1.1) : 1; }
      k.a.visible = !!COR[s]; if (COR[s]) { k.a.material.color.setHex(COR[s]); var z = calmo ? 1 : 1 + .10 * Math.sin(t * 3); k.a.scale.set(z, 1, z); k.a.material.opacity = .55 + .3 * Math.sin(t * 3); }
    });
  };
  window.__estado = function (d) { est = d; recebido = Date.now(); prox = 0; };
  function busca() { var s = document.createElement('script'); s.src = 'estado.js?t=' + Date.now(); s.onload = s.onerror = function () { s.remove(); }; document.body.appendChild(s); }
  if (LOCAL) { busca(); setInterval(busca, 5000); }
})();
