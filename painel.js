/* Painel "Equipe": adicionar, remover, renomear, trocar função, sala e aparência sem mexer em código.
   As edições ficam no navegador (por id do agente) e podem ser exportadas para ajustes.json. */
(function () {
  'use strict';
  var R = window.RPX; if (!R) return;
  var $ = function (h) { var d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  var botao = $('<button id="abrir-equipe" type="button" aria-expanded="false">Equipe</button>');
  var painel = $('<aside id="painel" aria-label="Editar equipe" hidden>' +
    '<header><strong>Equipe</strong><button type="button" class="x" aria-label="Fechar">×</button></header>' +
    '<div class="acoes"><button type="button" data-a="novo">+ Agente</button><button type="button" data-a="exportar">Exportar ajustes</button><button type="button" data-a="limpar">Desfazer edições</button></div>' +
    '<div class="lista"></div><div class="editor" hidden></div>' +
    '<p class="nota">As mudanças aparecem na hora e ficam salvas neste navegador. Para gravar de vez, exporte e salve o arquivo como <b>ajustes.json</b> na pasta 3d.</p>' +
    '</aside>');
  document.body.appendChild(botao); document.body.appendChild(painel);
  var lista = painel.querySelector('.lista'), editor = painel.querySelector('.editor');
  var aberto = null;

  function abrir(sim) { painel.hidden = !sim; botao.setAttribute('aria-expanded', String(sim)); if (sim) desenhar(); }
  botao.onclick = function () { abrir(painel.hidden); };
  painel.querySelector('.x').onclick = function () { abrir(false); };

  function todos() {
    var d = R.efetivo() || { salas: [] }, out = [];
    if (d.centro) out.push(Object.assign({ sala: '(centro)', centro: true }, d.centro));
    d.salas.forEach(function (s) { s.agentes.forEach(function (a) { out.push(Object.assign({}, a, { sala: s.nome })); }); });
    return out;
  }
  function removidos() {
    var ed = R.edicoes(), b = R.base(), out = [];
    if (!b) return out;
    var nomes = {};
    (b.salas || []).forEach(function (s) { s.agentes.forEach(function (a) { nomes[a.id] = a.nome; }); });
    if (b.centro) nomes[b.centro.id] = b.centro.nome;
    Object.keys(ed.agentes).forEach(function (id) { if (ed.agentes[id].oculto) out.push({ id: id, nome: ed.agentes[id].nome || nomes[id] || id }); });
    return out;
  }
  function nomesSalas() {
    var d = R.efetivo() || { salas: [] }, b = R.base() || { salas: [] }, s = [];
    d.salas.concat(b.salas || []).forEach(function (x) { if (s.indexOf(x.nome) < 0) s.push(x.nome); });
    var semPasta = (b.ajustes && b.ajustes.salaSemPasta) || 'APOIO'; if (s.indexOf(semPasta) < 0) s.push(semPasta);
    return s;
  }

  function desenhar() {
    if (painel.hidden) return;
    var grupos = {}, ordem = [];
    todos().forEach(function (a) { if (!grupos[a.sala]) { grupos[a.sala] = []; ordem.push(a.sala); } grupos[a.sala].push(a); });
    var h = '';
    ordem.forEach(function (s) {
      h += '<h4>' + esc(s) + '</h4><ul>';
      grupos[s].forEach(function (a) { h += '<li><button type="button" data-id="' + esc(a.id) + '"' + (a.id === aberto ? ' class="ativo"' : '') + '>' + esc(a.nome) + (a.funcao ? '<small>' + esc(a.funcao) + '</small>' : '') + '</button></li>'; });
      h += '</ul>';
    });
    var rem = removidos();
    if (rem.length) { h += '<h4>Removidos</h4><ul>'; rem.forEach(function (a) { h += '<li class="rem"><span>' + esc(a.nome) + '</span><button type="button" data-volta="' + esc(a.id) + '">Voltar</button></li>'; }); h += '</ul>'; }
    lista.innerHTML = h;
    if (aberto) editar(aberto); else editor.hidden = true;
  }
  lista.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.volta) { var ed = R.edicoes(); if (ed.agentes[b.dataset.volta]) delete ed.agentes[b.dataset.volta].oculto; R.salvarEdicoes(ed); return; }
    aberto = b.dataset.id; desenhar();
  });

  function atual(id) { return todos().filter(function (a) { return a.id === id; })[0]; }
  function editar(id) {
    var a = atual(id); if (!a) { aberto = null; editor.hidden = true; return; }
    var ap = a.aparencia || {}, salas = nomesSalas();
    var op = function (v, rot, sel) { return '<option value="' + esc(v) + '"' + (v === sel ? ' selected' : '') + '>' + esc(rot) + '</option>'; };
    editor.innerHTML =
      '<h3>' + esc(a.nome) + '</h3>' +
      '<label>Nome<input name="nome" value="' + esc(a.nome) + '"></label>' +
      '<label>Função<input name="funcao" value="' + esc(a.funcao || '') + '" placeholder="sem função"></label>' +
      (a.centro ? '<p class="nota">Mesa central (definida em ajustes.json).</p>' :
        '<label>Sala<select name="sala">' + salas.map(function (s) { return op(s, s, a.sala); }).join('') + op('__nova', 'Nova sala…', '') + '</select></label>') +
      '<div class="dupla"><label>Corpo<select name="tipo">' + op('neutro', 'Neutro', ap.tipo || 'neutro') + op('feminino', 'Feminino', ap.tipo) + op('masculino', 'Masculino', ap.tipo) + '</select></label>' +
      '<label>Acessório<select name="acessorio">' + op('nenhum', 'Nenhum', ap.acessorio || 'nenhum') + op('oculos', 'Óculos', ap.acessorio) + op('fone', 'Fone', ap.acessorio) + op('bone', 'Boné', ap.acessorio) + '</select></label></div>' +
      '<div class="dupla"><label>Cabelo<select name="estiloCabelo">' + op('nenhum', 'Sem cabelo', ap.estiloCabelo || 'nenhum') + op('curto', 'Curto', ap.estiloCabelo) + op('longo', 'Longo', ap.estiloCabelo) + op('coque', 'Coque', ap.estiloCabelo) + '</select></label>' +
      '<label class="cor">Cor do cabelo<input type="color" name="cabelo" value="' + esc(ap.cabelo || '#2a2f38') + '"></label></div>' +
      '<label class="cor">Pele<input type="color" name="pele" value="' + esc(R.peleDe ? R.peleDe(a) : (ap.pele || '#cfd6df')) + '"></label>' +
      '<div class="acoes"><button type="button" data-e="remover" class="perigo">Remover</button><button type="button" data-e="fechar">Pronto</button></div>';
    editor.hidden = false;
    if (editor.dataset.id !== id) { editor.dataset.id = id; requestAnimationFrame(function () { editor.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }); }
  }
  function gravar(id, campo, valor) {
    var ed = R.edicoes(), ex = (ed.extras || []).filter(function (x) { return x.id === id; })[0];
    var alvo = ex || (ed.agentes[id] = ed.agentes[id] || {});
    if (['tipo', 'acessorio', 'estiloCabelo', 'cabelo', 'pele'].indexOf(campo) >= 0) { alvo.aparencia = alvo.aparencia || {}; alvo.aparencia[campo] = valor; }
    else alvo[campo] = valor;
    R.salvarEdicoes(ed);
  }
  var espera;
  editor.addEventListener('input', function (e) {
    var el = e.target; if (!el.name || el.name === 'sala') return;
    clearTimeout(espera); espera = setTimeout(function () { gravar(aberto, el.name, el.value); desenharLista(); }, el.type === 'color' ? 60 : 250);
  });
  editor.addEventListener('change', function (e) {
    var el = e.target; if (el.name !== 'sala') return;
    var v = el.value;
    if (v === '__nova') { v = (prompt('Nome da nova sala') || '').trim(); if (!v) { editar(aberto); return; } }
    gravar(aberto, 'sala', v); desenhar();
  });
  editor.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.e === 'fechar') { aberto = null; desenhar(); }
    if (b.dataset.e === 'remover') {
      var ed = R.edicoes(), n = (ed.extras || []).length;
      ed.extras = (ed.extras || []).filter(function (x) { return x.id !== aberto; });
      if (ed.extras.length === n) { ed.agentes[aberto] = ed.agentes[aberto] || {}; ed.agentes[aberto].oculto = true; }
      aberto = null; R.salvarEdicoes(ed); desenhar();
    }
  });
  function desenharLista() {
    var x = atual(aberto); if (!x) return;
    lista.querySelectorAll('button[data-id]').forEach(function (b) { if (b.dataset.id === aberto) b.innerHTML = esc(x.nome) + (x.funcao ? '<small>' + esc(x.funcao) + '</small>' : ''); });
    var h = editor.querySelector('h3'); if (h) h.textContent = x.nome;
  }

  painel.querySelector('.acoes').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var ed = R.edicoes();
    if (b.dataset.a === 'novo') {
      var id = 'local-' + Date.now().toString(36);
      ed.extras = ed.extras || [];
      ed.extras.push({ id: id, nome: 'Novo agente', funcao: '', sala: nomesSalas()[0] || 'APOIO', aparencia: {} });
      aberto = id; R.salvarEdicoes(ed); desenhar();
    }
    if (b.dataset.a === 'limpar' && confirm('Desfazer todas as edições feitas neste navegador?')) { localStorage.removeItem('rpx-escritorio-edicoes'); aberto = null; R.render(); desenhar(); }
    if (b.dataset.a === 'exportar') exportar();
  });

  function exportar() {
    var b = R.base() || {}, aj = JSON.parse(JSON.stringify(b.ajustes || {})), ed = R.edicoes();
    aj.agentes = aj.agentes || {}; aj.extras = aj.extras || [];
    Object.keys(ed.agentes).forEach(function (id) {
      var e = ed.agentes[id], t = aj.agentes[id] = aj.agentes[id] || {};
      ['nome', 'funcao', 'sala', 'oculto'].forEach(function (k) { if (e[k] !== undefined) t[k] = e[k]; });
      if (e.aparencia) t.aparencia = Object.assign({}, t.aparencia || {}, e.aparencia);
    });
    (ed.extras || []).forEach(function (x) {
      var i = aj.extras.findIndex(function (y) { return y.id === x.id; });
      if (i >= 0) aj.extras[i] = x; else aj.extras.push(x);
    });
    var blob = new Blob([JSON.stringify(aj, null, 2) + '\n'], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ajustes.json';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  R.aoMudar = function () { if (!painel.hidden && !editor.contains(document.activeElement)) desenhar(); };
})();
