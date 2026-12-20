/* Fogos e fumaça. Fogos: cada faísca é um risco de luz que segue a própria trajetória (arrasto, queda e vento), com foguete subindo, clarão e fumaça do estouro.
   Fumaça: nuvens com ruído que se abre e se desfaz, sombra por dentro e luz do horário. Tudo calculado na placa de vídeo, só com o tempo. */
window.CriarFogos = function (T, AR, celular) {
  'use strict';
  var g = AR.grupo, P = AR.P, CL = window.ARENA_CLIMA, R = Math.random, ft = { value: -1 }, sm = { value: -1 }, rl = { value: 0 }, clarao = { value: new T.Vector4(0, 0, 0, 0) }, FIM = 24, FIMF = 27;
  // cores de sais de metal, já com a cor para onde a estrela vira no fim
  var OURO = [1, .62, .22], COR = { azul: [.10, .34, 1], ciano: [.22, .72, 1], branco: [.95, .97, 1], prata: [.80, .88, 1], ouro: OURO, ambar: [1, .45, .12] };
  // tipos: 0 cometa, 1 peônia, 2 salgueiro (dourado, cai devagar), 3 crepitante (pisca no fim), 4 foguete subindo, 5 estrela com miolo
  var VS = 'attribute vec3 p0,v,c,d;attribute vec4 b;attribute vec2 e2;uniform float ft,e;varying vec3 k;varying vec2 q2;\n' +
    'float h(float x){return fract(sin(x*127.1)*43758.5453);}\n' +
    'vec3 traj(float q,float D,float G){float x=(1.-exp(-D*q))/D;vec3 p=p0+v*x;p.y-=G/D*(q-x);p.x+=.55*q*q*e2.y;p.z-=.20*q*q*e2.y;return p;}\n' +
    'void main(){float a=ft-b.x,tp=b.z,sd=b.w,vida=b.y;float D=1.75,G=6.,rast=.30,w=.16;if(tp<.5){D=.55;G=9.8;rast=.62;w=.20;}else if(tp<1.5){}else if(tp<2.5){D=1.25;G=4.6;rast=1.25;w=.11;}else if(tp<3.5){D=1.9;G=5.;rast=.16;w=.15;}else if(tp<4.5){D=1.1;G=0.;rast=.55;w=.16;}else{D=1.5;G=5.4;rast=.48;w=.15;}' +
    'float s=position.y,q=a-s*rast*min(1.,.25+a*.9);float viva=step(0.,ft)*step(0.,a)*step(0.,q)*step(a,vida+rast);float x=clamp(q/vida,0.,1.);vec3 A=traj(max(0.,q),D,G),B=traj(max(0.,q)+.03,D,G);' +
    'vec4 va=modelViewMatrix*vec4(A,1.),vb=modelViewMatrix*vec4(B,1.);vec2 dr=vb.xy-va.xy;float l=length(dr);dr=l>1e-4?dr/l:vec2(0.,1.);float px=max(.1,-va.z)/e,lg=w*e2.x*mix(1.,.28,s);float lon=smoothstep(60.,230.,-va.z);float lf=max(max(lg,px*1.15),-va.z*.0012*lon);float perde=mix(min(1.,lg/lf+.28),2.8,lon);' +
    // de longe o risco fica mais grosso e mais claro, como a luz que estoura na câmera
    '' +
    'float f=pow(1.-s,tp>1.5&&tp<2.5?1.15:1.9);float morre=1.-smoothstep(vida*.62,vida,q);if(tp>1.5&&tp<2.5)morre=1.-smoothstep(vida*.45,vida,q);' +
    // brasas do rastro piscam; crepitante estoura em branco no fim
    'float br=1.;if(tp>1.5&&tp<2.5)br=.35+1.3*step(.42,h(sd+floor(s*14.)*.37+floor(ft*22.)*.11));else if(tp<.5||tp>3.5)br=.55+.75*h(sd+floor(s*14.)*.31+floor(ft*26.)*.17);float est=step(2.5,tp)*step(tp,3.5)*smoothstep(.52,.60,x);' +
    'vec3 cr=mix(c,d,smoothstep(.30,.75,x));cr=mix(cr,vec3(1.,.95,.86),exp(-q*7.)*.9);cr=mix(cr,vec3(1.,.96,.88),est);br=mix(br,3.2*step(.72,h(sd*3.1+floor(ft*30.))),est);cr=mix(cr,cr*vec3(1.,.55,.22),s*.75*step(tp,5.5)*(tp>.5&&tp<1.5?.25:1.));' +
    'k=cr*f*morre*br*perde*(tp>1.5&&tp<2.5?1.25:tp>3.5&&tp<4.5?.75:1.9)*viva;va.xy+=vec2(-dr.y,dr.x)*position.x*lf*1.9+dr*step(s,.001)*lf*1.2;q2=vec2(position.x,s);gl_Position=viva>.5?projectionMatrix*va:vec4(0.,0.,-9.,1.);}';
  var FS = 'varying vec3 k;varying vec2 q2;void main(){float x=abs(q2.x);float m=exp(-x*x*9.)+.22*exp(-x*x*2.2)*(1.-x);vec3 c=k*m;gl_FragColor=vec4(c+vec3(1.)*dot(c,vec3(.33))*smoothstep(.75,1.4,dot(c,vec3(.4)))*.5,1.);}';
  var SEG = celular ? 6 : 10, tira = (function () { var p = [], ix = []; for (var i = 0; i <= SEG; i++) { p.push(-1, i / SEG, 0, 1, i / SEG, 0); if (i) { var k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } } return { p: new T.BufferAttribute(new Float32Array(p), 3), i: ix }; })();
  function riscos(L, relogio) {                                            // L: [p0, v, cor, cor final, t0, vida, tipo, escala, vento]
    var n = L.length, A = { p0: 3, v: 3, c: 3, d: 3, b: 4, e2: 2 }, ig = new T.InstancedBufferGeometry(), at = {}; ig.setAttribute('position', tira.p); ig.setIndex(tira.i); for (var k in A) { at[k] = new T.InstancedBufferAttribute(new Float32Array(n * A[k]), A[k]); ig.setAttribute(k, at[k]); } L.forEach(function (s, i) { poe(at, i, s); }); ig.instanceCount = n;
    var m = new T.Mesh(ig, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { ft: relogio, e: AR.escP }, vertexShader: VS, fragmentShader: FS })); m.frustumCulled = false; m.renderOrder = 10; m.visible = false; g.add(m); m.at = at; return m;
  }
  function poe(at, i, s) { at.p0.setXYZ(i, s[0][0], s[0][1], s[0][2]); at.v.setXYZ(i, s[1][0], s[1][1], s[1][2]); at.c.setXYZ(i, s[2][0], s[2][1], s[2][2]); at.d.setXYZ(i, s[3][0], s[3][1], s[3][2]); at.b.setXYZW(i, s[4], s[5], s[6], R() * 50); at.e2.setXY(i, s[7], s[8]); }
  // um estouro: estrelas bem distribuídas na esfera, com pequena irregularidade
  function estrelas(p, t, tipo, n, vel, c, d, esc) {
    var L = [], gi = R() * 6.28, inc = (R() - .5) * 1.2, ci = Math.cos(inc), si = Math.sin(inc), anel = tipo === 6, vida = { 1: 1.9, 2: 4.2, 3: 2.5, 5: 2.3, 6: 2.0 }[tipo];
    for (var i = 0; i < n; i++) { var y = anel ? (R() - .5) * .05 : 1 - 2 * (i + .5) / n, s = Math.sqrt(1 - y * y), a = i * 2.39996 + gi, f = vel * (.93 + R() * .12), x = Math.cos(a) * s, z = Math.sin(a) * s, miolo = tipo === 5 && i % 3 === 0; if (miolo) f *= .48; if (tipo === 2) f *= .82 + R() * .3; var y2 = y * ci - x * si, x2 = y * si + x * ci; L.push([p, [x2 * f, y2 * f, z * f], miolo ? COR.branco : c, miolo ? COR.ouro : d, t, vida * (.85 + R() * .3), anel ? 1 : tipo, esc, esc]); } return L;
  }
  // ---- o show: cometas em leque na borda da cobertura e bombas por cima
  var L = [], BOMBAS = []; (function () {
    var bases = [.085, .165, .335, .415, .585, .665, .835, .915].map(function (u) { var n = (P(u, 24.5), AR.normal().slice()), p = AR.T3(u, .115, .2).clone(); return { p: [p.x, p.y, p.z], n: [n[2], n[3]], t: [-n[3], n[2]] }; });
    [[0, [1, 2, 5, 6]], [1.7, [0, 3, 4, 7]], [3.6, [1, 2, 5, 6]], [6.2, [0, 1, 2, 3, 4, 5, 6, 7]], [9.4, [0, 3, 4, 7]], [12.6, [0, 1, 2, 3, 4, 5, 6, 7]]].forEach(function (o, w) { o[1].forEach(function (i) { var B = bases[i], n = celular ? 5 : 8, c = [OURO, COR.prata, OURO][w % 3]; for (var j = 0; j < n; j++) { var f = (j / (n - 1) - .5) * 2, inc = f * .56 + (R() - .5) * .07, tr = (R() - .5) * .22 + .06, vel = 43 + R() * 9, q = [(B.t[0] * Math.sin(inc) + B.n[0] * tr) * vel, Math.cos(inc) * vel, (B.t[1] * Math.sin(inc) + B.n[1] * tr) * vel]; L.push([B.p, q, c, COR.ambar, o[0] + j * .055 + R() * .03, 2.1 + R() * .5, 0, 1, .4]); } }); });
    var ST = [['azul', 'ciano', 5], ['ouro', 'ambar', 2], ['branco', 'prata', 3], ['ciano', 'azul', 1], ['azul', 'branco', 6], ['ouro', 'ouro', 3], ['branco', 'azul', 5], ['ouro', 'ambar', 2]], N = celular ? 8 : 15;
    for (var e = 0; e < N; e++) { var st = ST[e % 8], fim = e > N - 5, t = fim ? 12.6 + (e - N + 4) * .42 : 1.9 + e * (celular ? 2.1 : .98) + R() * .25, gr = st[2] === 2, p = [(R() - .5) * 125, 82 + R() * 30 + (gr ? 12 : 0), (R() - .5) * 84], b = bases[(e * 3) % 8].p, sobe = 1.25, v0 = 1.1 / (1 - Math.exp(-1.1 * sobe)); L.push([b, [(p[0] - b[0]) * v0, (p[1] - b[1]) * v0, (p[2] - b[2]) * v0], COR.ambar, COR.ambar, t - sobe, sobe, 4, 1, 0]); BOMBAS.push({ t: t, p: p, c: COR[st[0]], gr: gr }); L = L.concat(estrelas(p, t, st[2], Math.round((gr ? 74 : st[2] === 6 ? 46 : 120) * (celular ? .5 : 1)), gr ? 31 : 38 + R() * 12, COR[st[0]], COR[st[1]], 1)); }
  })();
  var show = riscos(L, ft), K = celular ? 5 : 9, NE = celular ? 46 : 84, vazio = []; for (var i = 0; i < K * NE; i++) vazio.push([[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], -99, .1, 1, 1, 0]); var perto = riscos(vazio, rl), vez = 0, pertoFim = -9;
  // estouros soltos e menores, perto da câmera (comemoração do escritório). Coordenadas do grupo do estádio
  function estouro(x, y, z, vel) { var tp = [1, 5, 3, 1, 2][Math.floor(R() * 5)], cs = [['azul', 'ciano'], ['ciano', 'branco'], ['branco', 'prata'], ['ouro', 'ambar']], c = tp === 2 ? cs[3] : cs[Math.floor(R() * 4)], l = estrelas([x, y, z], rl.value, tp, NE, vel || 11, COR[c[0]], COR[c[1]], .30); l.forEach(function (s, i) { s[5] *= .8; poe(perto.at, vez * NE + i, s); }); for (var k in perto.at) perto.at[k].needsUpdate = true; vez = (vez + 1) % K; pertoFim = rl.value + 5; perto.visible = true; }
  // clarão no céu, na cor da bomba que acabou de abrir
  var clz = new T.Sprite(new T.SpriteMaterial({ map: AR.cv(128, 128, function (x) { var q = x.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(.08, 'rgba(230,236,255,.55)'); q.addColorStop(.32, 'rgba(170,190,255,.16)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); }), blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false })); clz.renderOrder = 9; clz.visible = false; g.add(clz);

  // ---- fumaça
  var ruido = (function () {                                              // ruído que se repete: R = nuvem grande, G = detalhe
    var N = 256, d = new Uint8Array(N * N * 4), s = 11, rnd = function () { s = s * 16807 % 2147483647; return s / 2147483647; }, camada = function (c) { var a = []; for (var i = 0; i < c * c; i++) a.push(rnd()); return function (x, y) { x = x / N * c; y = y / N * c; var i = Math.floor(x), j = Math.floor(y), f = x - i, h = y - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); var q = function (u, v) { return a[(v % c) * c + u % c]; }; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - h) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * h; }; }, A = [4, 8, 16, 32, 64].map(camada), B = [11, 23, 47, 96].map(camada);
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) { var v = 0, w = 0, k = .5, i; for (i = 0; i < 5; i++) { v += A[i](x, y) * k; k *= .5; } k = .52; for (i = 0; i < 4; i++) { w += Math.abs(B[i](x, y) * 2 - 1) * k; k *= .5; } var o = (y * N + x) * 4; d[o] = Math.max(0, Math.min(255, (v - .22) * 2.0 * 255)); d[o + 1] = Math.min(255, (1 - w) * 255); d[o + 3] = 255; }
    var t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  })();
  var VF = CL.GLSL + 'attribute vec3 o,c;attribute vec4 s,j;attribute vec2 w;uniform float ft,fim;uniform vec4 clarao;varying vec2 u;varying vec4 k;varying vec4 z;varying vec3 ld;varying vec3 lz;\n' +
    'void main(){float a=ft-j.x,f=a/j.y;float on=step(0.,a)*step(f,1.)*step(0.,ft)*(1.-smoothstep(fim-2.5,fim,ft));float h=1.-exp(-f*2.6);vec3 p=o;' +
    // sobe perdendo força, abre em cone, ondula em colunas e deriva com o vento
    'p.y+=w.x*h;float ab=w.x*.085*h+j.z*.10;float fs=p.y*.11-ft*.55+j.w*6.28;p.x+=(s.y-.5)*ab*2.+sin(fs+s.z*1.8)*ab*.75+w.x*.20*f*f*w.y;p.z+=(s.z-.5)*ab*2.+cos(fs*.83+s.y*1.8)*ab*.75-w.x*.07*f*f*w.y;' +
    'float r=j.z*(.20+.62*sqrt(f)+.55*f)*(.82+.45*s.w);float g=(s.y-.5)*5.+a*(s.z-.5)*.55;u=position.xy;vec4 v=modelViewMatrix*vec4(p,1.);vec4 vc=v;v.xy+=mat2(cos(g),sin(g),-sin(g),cos(g))*position.xy*r;' +
    'float al=on*smoothstep(0.,.035,f)*pow(1.-f,1.35);al*=smoothstep(r*.6,r*.6+20.,-vc.z);k=vec4(c*(.90+.20*s.w),al);z=vec4(s.y*3.+s.x*7.,s.z*3.+s.w*5.,f,a);' +
    'vec3 L=normalize(mix(vec3(-p.x*.012,1.,-p.z*.012),solD,dia));vec3 lv=(viewMatrix*vec4(L,0.)).xyz;ld=vec3(mat2(cos(g),-sin(g),sin(g),cos(g))*lv.xy,lv.z);' +
    // de noite a luz dos refletores pega a coluna dentro da boca; acima dela, só a cidade e o clarão dos fogos
    'float boca=1.-smoothstep(34.,78.,p.y);vec3 nt=mix(vec3(.46,.54,.72),vec3(1.22,1.22,1.18),boca);float so=mix(solNaBoca(p),1.,step(40.,p.y));lz=mix(nt,ambC*1.05+solC*(.22+.78*so)+vec3(.12)*acesa,dia)+clarao.rgb*clarao.w*smoothstep(10.,55.,p.y);gl_Position=on>.5&&al>.004?projectionMatrix*v:vec4(0.,0.,-9.,1.);}';
  var FF = 'uniform sampler2D m;uniform float den;varying vec2 u;varying vec4 k;varying vec4 z;varying vec3 ld;varying vec3 lz;float D(vec2 q){float a=texture2D(m,q*.23+z.xy).r;vec2 d=vec2(a-.5)*.16;float b=texture2D(m,q*.46+z.yx+d+vec2(0.,-z.w*.018)).g;return a*.62+b*.50;}\n' +
    'void main(){float r=length(u);if(r>1.)discard;float n=D(u);float casca=1.-r*r;float ero=.34+.30*z.z;float a=smoothstep(ero-.04,ero+.42+.20*z.z,casca*.70+n*.52-.12);a*=smoothstep(1.,.72,r);if(a*k.a<.006)discard;' +
    // sombra por dentro: compara a densidade com a do lado de onde vem a luz
    'float d2=D(u+ld.xy*.20);float bo=sqrt(max(0.,1.-r*r));vec3 N=normalize(vec3(u*.95+(n-.5)*.5,bo+.25));float l=clamp(.5+.5*dot(N,ld),0.,1.);float au=clamp(.72+(n-d2)*1.7,.25,1.2);float lu=.40+.78*l*au+.12*(1.-a);' +
    // a luz que atravessa clareia as bordas finas
    'vec3 c=k.rgb;float fino=(1.-a)*.55+z.z*.30;c=mix(c,c*.65+vec3(.42,.46,.52)*dot(c,vec3(.9)),fino*.55);c=pow(c,vec3(1.+.30*(1.-lu)));gl_FragColor=vec4(c*lu*lz,a*k.a*den);}';
  function fumaca(L, relogio, fim, den, pai) {                                  // L: colunas {p, c, n, sobe, raio, ini, dur, vida, vento}
    var col = L.map(function (q) { var l = [], fa = R(); for (var i = 0; i < q.n; i++) l.push([q.p, q.c, [R(), R(), R(), R()], [q.ini + (i + R() * .7) / q.n * q.dur, q.vida * (.8 + R() * .35), q.raio, fa], [q.sobe * (.80 + R() * .35), q.vento]]); l.sort(function (a, b) { return a[3][0] - b[3][0]; }); return { p: q.p, l: l, d: 0 }; }), n = 0; col.forEach(function (c) { n += c.l.length; });
    var A = [['o', 3], ['c', 3], ['s', 4], ['j', 4], ['w', 2]], at = {}, ig = new T.InstancedBufferGeometry(); ig.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); ig.setIndex([0, 1, 2, 0, 2, 3]); A.forEach(function (k) { at[k[0]] = new T.InstancedBufferAttribute(new Float32Array(n * k[1]), k[1]); ig.setAttribute(k[0], at[k[0]]); }); ig.instanceCount = n;
    function grava() { var i = 0; col.forEach(function (c) { c.l.forEach(function (q) { A.forEach(function (k, h) { at[k[0]].array.set(q[h], i * k[1]); }); i++; }); }); A.forEach(function (k) { at[k[0]].needsUpdate = true; }); } grava();
    var m = new T.Mesh(ig, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: CL.uni({ ft: relogio, fim: { value: fim }, m: { value: ruido }, den: { value: den }, clarao: clarao }), vertexShader: VF, fragmentShader: FF })); m.frustumCulled = false; m.renderOrder = 8; m.visible = false; (pai || g).add(m);
    // colunas de trás primeiro, para as cores não se atravessarem
    m.ordena = function (c) { col.forEach(function (q) { q.d = Math.hypot(q.p[0] - c.x, q.p[2] - c.z); }); var ok = true; for (var i = 1; i < col.length; i++) if (col[i].d > col[i - 1].d + 1) ok = false; if (ok) return; col.sort(function (a, b) { return b.d - a.d; }); grava(); }; return m;
  }
  var K3 = [[.045, .40, .94], [.93, .95, .98], [.085, .092, .115]], dentro = [], fora = [], brasa = [];
  function coluna(l, u, r, y, cor, n, sobe, raio, ini, dur, vida, vento) { var p = P(u, r, y).clone(); l.push({ p: [p.x, p.y, p.z], c: K3[cor], n: n, sobe: sobe, raio: raio, ini: ini + R() * .5, dur: dur, vida: vida, vento: vento }); return p; }
  for (i = 0; i < 18; i++) brasa.push(coluna(dentro, .125 + i / 17 * .25, 13.15, .7, [0, 1, 2][Math.floor(i / 2) % 3], celular ? 24 : 46, 19, 3.4, .1, 8.5, 8.5, 1)); [-3.2, -2.5, -1.8, 1.8, 2.5, 3.2].forEach(function (b, i) { brasa.push(coluna(dentro, b / AR.NB, 13.15, .7, i % 3, celular ? 24 : 46, 19, 3.4, .1, 8.5, 8.5, 1)); });
  for (i = 0; i < 14; i++) coluna(fora, (i + .5) / 14, 14.5, 30, [0, 1, 0, 2][i % 4], celular ? 20 : 42, 64, 17, .2, 10, 12, 1);
  var fd = fumaca(dentro, sm, FIMF, .80), ff = fumaca(fora, sm, FIMF, .78), fe = fumaca(BOMBAS.map(function (b) { return { p: b.p, c: [.40, .43, .50], n: celular ? 4 : 9, sobe: 3, raio: b.gr ? 15 : 19, ini: b.t + .10, dur: .25, vida: 7.5, vento: 9 }; }), ft, FIM, .26);
  // brasa do sinalizador no pé de cada coluna
  var bg = new T.BufferGeometry(), ba = new Float32Array(brasa.length * 3); brasa.forEach(function (p, i) { ba.set([p.x, p.y + .1, p.z], i * 3); }); bg.setAttribute('position', new T.BufferAttribute(ba, 3)); var bm = new T.Points(bg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ft: sm, e: AR.escP }, vertexShader: 'uniform float ft,e;varying float k;void main(){vec4 v=modelViewMatrix*vec4(position,1.);k=step(0.,ft)*(1.-smoothstep(8.,9.2,ft))*(.65+.35*sin(ft*43.+position.x*9.)*sin(ft*71.+position.z));gl_PointSize=clamp(1.7*e/-v.z,2.,90.);gl_Position=k>0.?projectionMatrix*v:vec4(0.,0.,-9.,1.);}', fragmentShader: 'varying float k;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4((vec3(1.,.45,.14)*pow(max(0.,1.-r),2.6)+vec3(1.,.92,.78)*smoothstep(.22,.05,r))*k,1.);}' })); bm.frustumCulled = false; bm.renderOrder = 9; bm.visible = false; g.add(bm);

  var ord = 0, loc = new T.Vector3();
  return {
    FIM: FIM, criarFumaca: fumaca, K3: K3, tempo: ft, tempoF: sm, estouro: estouro, BOMBAS: BOMBAS, fim: function () { ft.value = sm.value = -1; },
    quadro: function (dt, inter) {
      var cam = AR.camera; rl.value += dt; if (perto.visible && rl.value > pertoFim) perto.visible = false;
      if (ft.value >= 0) { ft.value += dt; if (ft.value > FIM) ft.value = -1; } if (sm.value >= 0) { sm.value += dt; if (sm.value > FIMF) sm.value = -1; }
      var on = ft.value >= 0, so = sm.value >= 0, w = 0, q = null; show.visible = fe.visible = on; fd.visible = bm.visible = so && inter; ff.visible = so;
      if (on) BOMBAS.forEach(function (b) { var a = ft.value - b.t; if (a >= 0 && a < .9) { var f = Math.exp(-a * 6); if (f > w) { w = f; q = b; } } }); if (q) { clz.position.set(q.p[0], q.p[1], q.p[2]); clz.scale.setScalar(75 + 165 * w); clz.material.color.setRGB(.55 + .45 * q.c[0], .55 + .45 * q.c[1], .6 + .4 * q.c[2]); clz.material.opacity = w * (1 - .65 * CL.U.dia.value); clarao.value.set(q.c[0] + .3, q.c[1] + .3, q.c[2] + .3, w * .55 * (1 - .8 * CL.U.dia.value)); } else clarao.value.w = 0; clz.visible = !!q && w > .02;
      ord -= dt; if (cam && (on || so) && ord <= 0) { ord = .25; loc.copy(cam.position); g.worldToLocal(loc); [fd, ff, fe].forEach(function (m) { if (m.visible) m.ordena(loc); }); }
    }
  };
};
