/* Entorno real da Arena: prédios, ruas, rio, trilhos e árvores do OpenStreetMap (ODbL), montados no navegador. */
window.RPX_ENTORNO = function (T, scene, celular) {
  'use strict';
  var g = new T.Group(); g.name = 'entorno'; scene.add(g);
  var U = { t: { value: 0 }, nevN: { value: 900 }, nevF: { value: 3000 }, nevC: { value: new T.Color(0x0b1d3a) } };
  // ---- leitura do arquivo compacto
  var b = atob(window.RPX_BAIRRO), u8 = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u8[i] = b.charCodeAt(i);
  delete window.RPX_BAIRRO; var D = new Int16Array(u8.buffer), p = 0;
  function anel(n) { var r = new Float32Array(n * 2); for (var k = 0; k < n * 2; k++) r[k] = D[p++] / 10; return r; }
  var semente = 11; function R() { semente = (semente * 16807) % 2147483647; return semente / 2147483647; }
  var COMUM = 'uniform float nevN,nevF;uniform vec3 nevC;varying vec3 vW;\n' +
    'float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n' +
    'float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}\n' +
    'vec3 nevoa(vec3 c){float d=length(vW-cameraPosition);float f=smoothstep(nevN,nevF,d);return mix(c,nevC,f);}\n' +
    'float arena(){return exp(-max(0.,length(vW.xz*vec2(.8,1.))-95.)/120.);}\n';
  function mat(vs, fs, extra) {
    return new T.ShaderMaterial(Object.assign({ uniforms: { t: U.t, nevN: U.nevN, nevF: U.nevF, nevC: U.nevC }, vertexShader: vs, fragmentShader: COMUM + fs }, extra || {}));
  }
  var chao = function (fs, ordem, extra) { var m = mat('attribute vec3 uvw;varying vec3 vW;varying vec3 vU;void main(){vU=uvw;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', 'uniform float t;varying vec3 vU;\n' + fs, Object.assign({ depthWrite: false, side: T.DoubleSide }, extra || {})); m.userData.o = ordem; return m; };
  function malha(pos, uvw, idx, m) {
    var ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
    if (uvw) ge.setAttribute('uvw', new T.BufferAttribute(new Float32Array(uvw), 3));
    ge.setIndex(idx); var o = new T.Mesh(ge, m); o.frustumCulled = false; o.renderOrder = m.userData.o || 0; o.matrixAutoUpdate = false; g.add(o); return o;
  }

  // ---- céu
  var ceu = new T.Mesh(new T.SphereGeometry(5200, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { nevC: U.nevC },
    vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 v;uniform vec3 nevC;float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.5);}' +
      'void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 c=mix(nevC,vec3(.028,.072,.165),smoothstep(0.,.22,y));c=mix(c,vec3(.010,.026,.066),smoothstep(.15,.75,y));' +
      'float lado=.5+.5*dot(normalize(d.xz+1e-4),normalize(vec2(-.75,.66)));c+=vec3(.30,.17,.08)*pow(lado,3.)*exp(-y*13.);' +
      'vec3 q=d*210.;vec3 i=floor(q);float s=step(.9975,h(i));s*=smoothstep(.5,.1,length(fract(q)-.5))*smoothstep(.06,.3,y);c+=s*vec3(.6,.7,.9);gl_FragColor=vec4(c,1.);}' }));
  ceu.renderOrder = -100; ceu.frustumCulled = false; g.add(ceu);

  // ---- chão-base
  var base = malha([-5200, 0, -5200, 5200, 0, -5200, 5200, 0, 5200, -5200, 0, 5200], new Array(12).fill(0), [0, 2, 1, 0, 3, 2],
    chao('void main(){float n=ns(vW.xz*.03)*.6+ns(vW.xz*.22)*.4;vec3 c=mix(vec3(.036,.074,.072),vec3(.062,.112,.088),n);c+=vec3(.05,.12,.26)*arena();gl_FragColor=vec4(nevoa(c),1.);}', -60));
  base.position.y = 0;

  // ---- prédios
  var nP = D[p++], lim = celular ? 9000 : nP, pos = [], cor = [], inf = [], idx = [], telha = [[.42, .20, .15], [.36, .19, .15], [.30, .30, .33], [.40, .37, .34], [.27, .29, .33]], par = [[.46, .45, .44], [.50, .44, .37], [.38, .42, .48], [.48, .40, .37], [.40, .44, .42]];
  var lx = -.45, lz = -.55;
  for (var q = 0; q < nP; q++) {
    var n = D[p++], h = D[p++] / 10, c = anel(n); if (q >= lim) continue;
    var cp = par[Math.floor(R() * 5)], ct = telha[h < 8.5 ? Math.floor(R() * 5) : 2 + Math.floor(R() * 3)], sem = Math.floor(R() * 900), larg = 0;
    var ar = 0; for (var k = 0; k < n; k++) { var k2 = (k + 1) % n; ar += c[k * 2] * c[k2 * 2 + 1] - c[k2 * 2] * c[k * 2 + 1]; }
    var sg = ar > 0 ? 1 : -1;
    for (k = 0; k < n; k++) {
      k2 = (k + 1) % n; var x0 = c[k * 2], z0 = c[k * 2 + 1], x1 = c[k2 * 2], z1 = c[k2 * 2 + 1], L = Math.hypot(x1 - x0, z1 - z0); if (L < .05) continue;
      var nx = (z1 - z0) / L * sg, nz = -(x1 - x0) / L * sg, s = .50 + .34 * Math.max(0, nx * lx + nz * lz) + .12 * nz, v = pos.length / 3;
      // voltado para a Arena recebe a luz azul dela
      var dA = Math.hypot(x0, z0), az = Math.max(0, -(nx * x0 + nz * z0) / dA) * Math.exp(-Math.max(0, dA - 120) / 260);
      pos.push(x0, 0, z0, x1, 0, z1, x1, h, z1, x0, h, z0);
      for (var m = 0; m < 4; m++) cor.push(cp[0] * s + az * .10, cp[1] * s + az * .26, cp[2] * s + az * .55);
      inf.push(0, 0, h, sem, L, 0, h, sem, L, h, h, sem, 0, h, h, sem);
      idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
    }
    var ct2 = []; for (k = 0; k < n; k++) ct2.push(new T.Vector2(c[k * 2], c[k * 2 + 1]));
    var tri = T.ShapeUtils.triangulateShape(ct2, []); v = pos.length / 3; var vr = .85 + R() * .3;
    for (k = 0; k < n; k++) { pos.push(c[k * 2], h, c[k * 2 + 1]); cor.push(ct[0] * vr, ct[1] * vr, ct[2] * vr); inf.push(-1, h, h, sem); }
    tri.forEach(function (f) { idx.push(v + f[0], v + f[1], v + f[2]); });
  }
  var gp = new T.BufferGeometry(); gp.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); gp.setAttribute('cor', new T.BufferAttribute(new Float32Array(cor), 3));
  gp.setAttribute('inf', new T.BufferAttribute(new Float32Array(inf), 4)); gp.setIndex(idx); pos = cor = inf = idx = null;
  var pr = new T.Mesh(gp, mat('attribute vec3 cor;attribute vec4 inf;varying vec3 vW;varying vec3 vC;varying vec4 vI;void main(){vC=cor;vI=inf;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    'varying vec3 vC;varying vec4 vI;void main(){vec3 c=vC*vec3(.62,.68,.80);float d=length(vW-cameraPosition);' +
    'if(vI.x<0.){c*=.80+.25*ns(vW.xz*.6);c+=vec3(.04,.11,.25)*arena();}else{' +
    'float b=exp(-vW.y/3.2);c+=vC*vec3(1.05,.66,.34)*b*.7;c*=.62+.38*smoothstep(0.,2.5,vW.y);' +
    'vec2 g=vec2(vI.x/2.9,vW.y/3.05),i=floor(g),f=fract(g);float r=h1(i+vI.w);float alto=step(8.,vI.z);' +
    'float on=step(mix(.70,.52,alto),r)*step(vW.y,vI.z-.5);' +
    'vec2 e=fwidth(g)+.02;vec2 j=smoothstep(vec2(.26,.30)-e,vec2(.26,.30)+e,f)*(1.-smoothstep(vec2(.74,.80)-e,vec2(.74,.80)+e,f));float jan=j.x*j.y;' +
    'float perto=1.-smoothstep(900.,2000.,d);c=mix(c,c*.45,jan*.8*perto);' +
    'vec3 lz=mix(vec3(1.,.72,.38),vec3(.78,.88,1.),step(.86,h1(i.yx+vI.w*1.7)));c+=lz*on*jan*(.55+.5*h1(i+7.+vI.w));}' +
    'gl_FragColor=vec4(nevoa(c),1.);}', { side: T.DoubleSide }));
  pr.frustumCulled = false; g.add(pr);

  // ---- vias
  var nV = D[p++], cam = [], cls = [[], [], [], [], [], []], uvs = [[], [], [], [], [], []], ids = [[], [], [], [], [], []], postes = [];
  for (q = 0; q < nV; q++) {
    var cl = D[p++], w = D[p++] / 10, mao = D[p++]; n = D[p++]; c = anel(n); var P = cls[cl], Q = uvs[cl], I = ids[cl], s0 = P.length / 3, ac = 0, dirs = [];
    cam.push({ cl: cl, w: w, mao: mao, c: c });
    for (k = 0; k < n; k++) {
      var a = Math.max(0, k - 1), z = Math.min(n - 1, k + 1), ax = c[k * 2] - c[a * 2], az2 = c[k * 2 + 1] - c[a * 2 + 1], bx = c[z * 2] - c[k * 2], bz = c[z * 2 + 1] - c[k * 2 + 1], la = Math.hypot(ax, az2) || 1, lb = Math.hypot(bx, bz) || 1;
      if (k) ac += la;
      if (k === 0) { ax = bx; az2 = bz; la = lb; } if (k === n - 1) { bx = ax; bz = az2; lb = la; }
      var mx = ax / la + bx / lb, mz = az2 / la + bz / lb, lm = Math.hypot(mx, mz); if (lm < .3) { mx = bx / lb; mz = bz / lb; lm = 1; }
      mx /= lm; mz /= lm; var cs = Math.max(.55, mx * bx / lb + mz * bz / lb), hw = w / 2 / cs;
      P.push(c[k * 2] + mz * hw, 0, c[k * 2 + 1] - mx * hw, c[k * 2] - mz * hw, 0, c[k * 2 + 1] + mx * hw); Q.push(ac, w / 2, w, ac, -w / 2, w);
      if (k) { var o = s0 + k * 2; I.push(o - 2, o - 1, o, o - 1, o + 1, o); }
    }
    if (cl <= 2) { var pas = cl ? 34 : 42; for (var dd = 10; dd < ac; dd += pas) postes.push([c, dd, w, cl]); }
  }
  var VIA = 'void main(){float d=length(vW-cameraPosition),per=1.-smoothstep(500.,1500.,d);float a=abs(vU.y),b=vU.z*.5;vec3 c=COR;c*=.9+.2*ns(vW.xz*.9);' +
    'float l=vU.x/PASSO;float poc=exp(-pow((fract(l)-.5)*PASSO/13.,2.));c+=LUZ*(.52+.55*poc)*FORCA;FAIXA c+=vec3(.05,.13,.28)*arena();gl_FragColor=vec4(nevoa(c),1.);}';
  function via(cor, passo, luz, forca, faixa) { return VIA.replace('COR', cor).replace(/PASSO/g, passo).replace('LUZ', luz).replace('FORCA', forca).replace('FAIXA', faixa); }
  var AS = 'vec3(.085,.10,.135)', borda = 'c=mix(c,vec3(.55,.58,.62),per*.55*(1.-smoothstep(.10,.22,abs(a-b+.7))));',
    trac = 'if(vU.z>8.){float fx=abs(fract(vU.y/3.5)-.5)*3.5;c=mix(c,vec3(.62,.65,.70),per*.6*(1.-smoothstep(.06,.18,abs(fx-1.75+.0)))*step(.5,fract(vU.x/9.))*step(a,b-1.5));}';
  var cfg = [[AS, '42.', 'vec3(.46,.30,.13)', '1.0', borda + trac, -30], [AS, '34.', 'vec3(.48,.31,.13)', '1.0', trac, -31], [AS, '34.', 'vec3(.42,.26,.10)', '.8', '', -32], ['vec3(.075,.088,.115)', '34.', 'vec3(.20,.13,.06)', '.35', '', -33],
    ['vec3(.13,.14,.16)', '34.', 'vec3(.2,.13,.06)', '.4', '', -34], ['vec3(.10,.10,.11)', '40.', 'vec3(.1,.07,.05)', '.4', 'c=mix(c,vec3(.45,.48,.52),per*(1.-smoothstep(.06,.14,abs(a-.75))));', -29]];
  cfg.forEach(function (k, i) { if (cls[i].length) malha(cls[i], uvs[i], ids[i], chao(via(k[0], k[1], k[2], k[3], k[4]), k[5])); });

  // ---- áreas (verde, mata, água, estacionamento, quadra, banhado, urbano)
  var A = [0, 1, 2, 3, 4, 5, 6].map(function () { return { p: [], i: [] }; }), nA = D[p++];
  for (q = 0; q < nA; q++) {
    var tipo = D[p++], na = D[p++], an = []; for (k = 0; k < na; k++) { var nn = D[p++], r = anel(nn), l2 = []; for (m = 0; m < nn; m++) l2.push(new T.Vector2(r[m * 2], r[m * 2 + 1])); an.push(l2); }
    var fs = T.ShapeUtils.triangulateShape(an[0], an.slice(1)), ob = A[tipo], s1 = ob.p.length / 3; an.forEach(function (l) { l.forEach(function (v) { ob.p.push(v.x, 0, v.y); }); });
    fs.forEach(function (f) { ob.i.push(s1 + f[0], s1 + f[1], s1 + f[2]); });
  }
  var FA = function (c1, c2, e) { return 'void main(){float n=ns(vW.xz*' + (e || '.12') + ')*.6+ns(vW.xz*.9)*.4;vec3 c=mix(' + c1 + ',' + c2 + ',n);c+=vec3(.05,.12,.26)*arena();gl_FragColor=vec4(nevoa(c),1.);}'; };
  var AGUA = 'void main(){vec3 vd=normalize(cameraPosition-vW);float fr=pow(1.-max(vd.y,0.),3.);vec2 w=vW.xz;float n=ns(w*vec2(.05,.16)+vec2(t*.10,t*.25))+.5*ns(w*vec2(.16,.5)-vec2(t*.22,-t*.4));' +
    'vec3 c=mix(vec3(.016,.055,.115),vec3(.055,.15,.28),fr*.8+n*.14);float d=length(vW-cameraPosition);float br=smoothstep(1.08,1.42,n)*(1.-smoothstep(900.,2600.,d));c+=vec3(.16,.30,.48)*br*(.35+fr);' +
    'vec2 pa=normalize(w),pc=normalize(w-cameraPosition.xz);float rf=pow(max(0.,dot(pc,normalize(-cameraPosition.xz))),60.);c+=vec3(.10,.30,.62)*rf*(.4+.6*n)*fr;gl_FragColor=vec4(nevoa(c),1.);}';
  [[6, FA('vec3(.085,.100,.118)', 'vec3(.115,.130,.142)'), -55], [5, FA('vec3(.030,.072,.066)', 'vec3(.050,.105,.080)'), -54], [0, FA('vec3(.038,.105,.070)', 'vec3(.060,.150,.085)'), -53], [1, FA('vec3(.018,.056,.046)', 'vec3(.030,.080,.055)'), -52],
    [3, FA('vec3(.10,.115,.14)', 'vec3(.125,.14,.165)', '.3'), -51], [4, FA('vec3(.07,.22,.11)', 'vec3(.09,.27,.13)'), -50], [2, AGUA, -56]].forEach(function (k) { if (A[k[0]].p.length) malha(A[k[0]].p, A[k[0]].p.map(function () { return 0; }), A[k[0]].i, chao(k[1], k[2])); });

  // ---- árvores
  var nT = D[p++], arv = []; for (q = 0; q < nT; q++) arv.push([D[p++] / 10, D[p++] / 10, D[p++] / 100]);
  if (celular) arv = arv.filter(function (a, i) { return Math.hypot(a[0], a[1]) < 420 || i % 3 === 0; });
  var copa = new T.IcosahedronGeometry(1, celular ? 1 : 2), cpA = copa.attributes.position; for (k = 0; k < cpA.count; k++) { var f2 = 1 + .16 * Math.sin(cpA.getX(k) * 9 + cpA.getY(k) * 7) * Math.cos(cpA.getZ(k) * 8); cpA.setXYZ(k, cpA.getX(k) * f2, cpA.getY(k) * f2, cpA.getZ(k) * f2); }
  var ig = new T.InstancedBufferGeometry(); ig.index = copa.index; ig.setAttribute('position', cpA); ig.setAttribute('normal', cpA);
  var ia = new Float32Array(arv.length * 4); arv.forEach(function (a, i) { ia[i * 4] = a[0]; ia[i * 4 + 1] = a[1]; ia[i * 4 + 2] = a[2]; ia[i * 4 + 3] = R(); }); ig.setAttribute('ins', new T.InstancedBufferAttribute(ia, 4)); ig.instanceCount = arv.length;
  var MA = mat('attribute vec4 ins;varying vec3 vW;varying vec3 vN;varying float vS;varying float vY;void main(){vN=normalize(normal);vS=ins.w;vY=position.y;float e=ins.z*2.5;vec3 q=position*vec3(e,e*(1.+.35*ins.w),e);q.y+=e*1.45;vW=q+vec3(ins.x,0.,ins.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    'varying vec3 vN;varying float vS;varying float vY;void main(){float l=.36+.5*max(0.,vN.y)+.22*max(0.,dot(vN,vec3(-.6,.2,-.6)));vec3 c=mix(vec3(.06,.16,.11),vec3(.13,.24,.11),vS)*l*1.3*(.72+.5*ns(vW.xz*1.7+vW.y*1.3));c+=vec3(.04,.12,.30)*arena()*(.3+max(0.,dot(normalize(vec3(-vW.x,30.,-vW.z)),vN)));c+=vec3(.12,.07,.02)*max(0.,-vY)*.5;gl_FragColor=vec4(nevoa(c),1.);}');
  var mt = new T.Mesh(ig, MA); mt.frustumCulled = false; g.add(mt);

  // ---- carros parados e andando
  var nC = D[p++], paint = [0xd9dee5, 0xaab2bd, 0x3a424e, 0x161b22, 0x8d2b26, 0x274a78, 0xf1f3f6], cg = new T.BoxGeometry(1, 1, 1); cg.translate(0, .5, 0);
  var MC = mat('attribute vec3 tinta;varying vec3 vW;varying vec3 vC;varying vec3 vN;void main(){vC=tinta;vN=mat3(instanceMatrix)*normal;vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    'varying vec3 vC;varying vec3 vN;void main(){vec3 c=vC*(.24+.30*max(0.,normalize(vN).y))*vec3(.85,.95,1.25);c+=vC*vec3(.05,.13,.28)*arena();gl_FragColor=vec4(nevoa(c),1.);}');
  function frota(n) { var ge = cg.clone(), cr = new Float32Array(n * 3), cc = new T.Color(); for (var i = 0; i < n; i++) { cc.setHex(paint[Math.floor(R() * 7)]); cc.toArray(cr, i * 3); } ge.setAttribute('tinta', new T.InstancedBufferAttribute(cr, 3)); var o = new T.InstancedMesh(ge, MC, n); o.frustumCulled = false; g.add(o); return o; }
  var O = new T.Object3D(), pk = frota(nC), pt = frota(nC);
  for (q = 0; q < nC; q++) {
    O.position.set(D[p++] / 10, .25, D[p++] / 10); O.rotation.set(0, -D[p++] / 1000, 0); O.scale.set(4.2, .85, 1.75); O.updateMatrix(); pk.setMatrixAt(q, O.matrix);
    O.scale.set(2.2, 1.4, 1.5); O.updateMatrix(); pt.setMatrixAt(q, O.matrix);
  }
  // rotas: emenda de trechos para o trânsito
  function rota(v) { var ac = [0], c = v.c; for (var i = 1; i < c.length / 2; i++) ac.push(ac[i - 1] + Math.hypot(c[i * 2] - c[i * 2 - 2], c[i * 2 + 1] - c[i * 2 - 1])); return { c: c, ac: ac, L: ac[ac.length - 1], w: v.w, cl: v.cl, mao: v.mao }; }
  var rotas = cam.filter(function (v) { return v.cl <= 1; }).map(rota).filter(function (r) { return r.L > 90 && Math.hypot(r.c[0], r.c[1]) < 2300; }), tot = rotas.reduce(function (s, r) { return s + r.L * (r.cl ? .55 : 1.6); }, 0);
  var NA = celular ? 260 : 620, anda = [];
  rotas.forEach(function (r) { var q = Math.round(NA * r.L * (r.cl ? .55 : 1.6) / tot); for (var i = 0; i < q; i++) { var inv = !r.mao && R() < .5, fx = r.mao ? (Math.floor(R() * Math.max(1, Math.floor(r.w / 3.6))) + .5) * 3.6 - r.w / 2 : (inv ? -1 : 1) * r.w * .25; anda.push({ r: r, d: R() * r.L, v: (r.cl ? 11 : 22) * (.8 + R() * .4), inv: inv, fx: fx, s: R() }); } });
  var mv = frota(Math.max(1, anda.length));
  function ponto(r, d, o) { var a = 0, b = r.ac.length - 1; while (b - a > 1) { var m = (a + b) >> 1; if (r.ac[m] <= d) a = m; else b = m; } var f = (d - r.ac[a]) / Math.max(.01, r.ac[b] - r.ac[a]), c = r.c; o.dx = c[b * 2] - c[a * 2]; o.dz = c[b * 2 + 1] - c[a * 2 + 1]; var l = Math.hypot(o.dx, o.dz) || 1; o.dx /= l; o.dz /= l; o.x = c[a * 2] + (c[b * 2] - c[a * 2]) * f; o.z = c[a * 2 + 1] + (c[b * 2 + 1] - c[a * 2 + 1]) * f; return o; }

  // ---- luzes em ponto (postes, faróis, lanternas)
  function luzes(n, din) {
    var ge = new T.BufferGeometry(), a = new T.BufferAttribute(new Float32Array(n * 3), 3), c = new T.BufferAttribute(new Float32Array(n * 4), 4); if (din) a.setUsage(T.DynamicDrawUsage);
    ge.setAttribute('position', a); ge.setAttribute('cor', c);
    var m = mat('attribute vec4 cor;varying vec3 vW;varying vec3 vC;uniform float esc;void main(){vW=position;vec4 v=viewMatrix*vec4(position,1.);vC=cor.rgb;float s=cor.a*esc/-v.z;gl_PointSize=clamp(s,1.6,90.);vC*=min(1.,s/1.6+.25);gl_Position=projectionMatrix*v;}',
      'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-r),2.4)+.9*smoothstep(.28,.10,r);float d=length(vW-cameraPosition);a*=1.-smoothstep(nevN*1.1,nevF*1.15,d);gl_FragColor=vec4(vC*a,1.);}',
      { transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    m.uniforms.esc = U.esc = U.esc || { value: 900 };
    var o = new T.Points(ge, m); o.frustumCulled = false; o.renderOrder = 5; g.add(o); return o;
  }
  var w2 = {}, lp = [];
  postes.forEach(function (q) { var r = rota({ c: q[0], w: q[2], cl: q[3] }); if (q[1] > r.L) return; ponto(r, q[1], w2); var sd = (Math.round(q[1] / 34) % 2 ? 1 : -1); if (Math.hypot(w2.x, w2.z) > (celular ? 1300 : 2500)) return; lp.push([w2.x - w2.dz * q[2] * .5 * sd, q[3] ? 7 : 10, w2.z + w2.dx * q[2] * .5 * sd, q[3]]); });
  var Lp = luzes(lp.length); lp.forEach(function (l, i) { Lp.geometry.attributes.position.setXYZ(i, l[0], l[1], l[2]); if (l[3]) Lp.geometry.attributes.cor.setXYZW(i, .85, .56, .26, 4.6); else Lp.geometry.attributes.cor.setXYZW(i, .85, .72, .52, 6.5); });
  var Lc = luzes(anda.length * 2, true); anda.forEach(function (a, i) { Lc.geometry.attributes.cor.setXYZW(i * 2, .95, .92, .80, 3.6); Lc.geometry.attributes.cor.setXYZW(i * 2 + 1, .95, .10, .06, 2.8); });

  // ---- trem (Trensurb) no trilho real
  var tr = cam.filter(function (v) { return v.cl === 5; }).map(rota).sort(function (a, b) { return b.L - a.L; })[0], trem = null, vag = 6;
  if (tr && tr.L > 160) { trem = new T.InstancedMesh(cg, mat('varying vec3 vW;varying vec3 vP;varying vec3 vN;void main(){vP=position;vN=normal;vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    'varying vec3 vP;varying vec3 vN;void main(){vec3 c=vec3(.20,.25,.33);float j=step(.45,vP.y)*step(vP.y,.78)*step(.18,fract(vP.x*7.));if(abs(vN.z)>.5){c=mix(c,vec3(1.,.86,.60),j);c=mix(c,vec3(.10,.40,.85),step(.14,vP.y)*step(vP.y,.30));}gl_FragColor=vec4(nevoa(c),1.);}'), vag); trem.frustumCulled = false; g.add(trem); }

  var T0 = 0;
  return {
    grupo: g, uniformes: U, prediosTotal: nP,
    tamanho: function (h, fov) { U.esc.value = h / (2 * Math.tan(fov * Math.PI / 360)); },
    quadro: function (dt, cam3, parado) {
      ceu.position.copy(cam3.position); U.t.value += dt;
      if (parado && T0) return; T0 += dt || .001;
      var P = Lc.geometry.attributes.position;
      for (var i = 0; i < anda.length; i++) {
        var a = anda[i], r = a.r; a.d = (a.d + a.v * dt) % r.L; ponto(r, a.inv ? r.L - a.d : a.d, w2); var sg = a.inv ? -1 : 1, x = w2.x - w2.dz * a.fx, z = w2.z + w2.dx * a.fx, dx = w2.dx * sg, dz = w2.dz * sg;
        var f = Math.min(1, a.d / 14, (r.L - a.d) / 14); f = Math.max(.01, f);
        O.position.set(x, .25, z); O.rotation.set(0, -Math.atan2(dz, dx), 0); O.scale.set(4.3 * f, 1.35 * f, 1.8 * f); O.updateMatrix(); mv.setMatrixAt(i, O.matrix);
        P.setXYZ(i * 2, x + dx * 2.4, f > .5 ? .8 : -50, z + dz * 2.4); P.setXYZ(i * 2 + 1, x - dx * 2.4, f > .5 ? .9 : -50, z - dz * 2.4);
      }
      mv.instanceMatrix.needsUpdate = true; P.needsUpdate = true;
      if (trem) { var cic = (T0 * 17) % (tr.L * 1.25); for (i = 0; i < vag; i++) { var d = cic - i * 22.5, vis = d > 0 && d < tr.L; ponto(tr, Math.max(0, Math.min(tr.L, d)), w2); O.position.set(w2.x, .6, w2.z); O.rotation.set(0, -Math.atan2(w2.dz, w2.dx), 0); O.scale.set(vis ? 21.5 : .01, vis ? 3.7 : .01, vis ? 3 : .01); O.updateMatrix(); trem.setMatrixAt(i, O.matrix); } trem.instanceMatrix.needsUpdate = true; }
    }
  };
};
