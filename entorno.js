/* Entorno real da Arena: prédios, ruas, rio, trilhos e árvores do OpenStreetMap (ODbL), montados no navegador. */
window.RPX_ENTORNO = function (T, scene, celular) {
  'use strict';
  var g = new T.Group(); g.name = 'entorno'; scene.add(g);
  var CL = window.ARENA_CLIMA, U = { t: { value: 0 }, nevN: { value: 900 }, nevF: { value: 3000 }, nevC: CL.U.nev };
  // ---- leitura do arquivo compacto
  var b = atob(window.RPX_BAIRRO), u8 = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u8[i] = b.charCodeAt(i);
  delete window.RPX_BAIRRO; var D = new Int16Array(u8.buffer), p = 0;
  function anel(n) { var r = new Float32Array(n * 2); for (var k = 0; k < n * 2; k++) r[k] = D[p++] / 10; return r; }
  var semente = 11; function R() { semente = (semente * 16807) % 2147483647; return semente / 2147483647; }
  var COMUM = CL.GLSL + 'uniform float nevN,nevF;uniform vec3 nevC;varying vec3 vW;\n' +
    'float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n' +
    'float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}\n' +
    'vec3 nevoa(vec3 c){float d=length(vW-cameraPosition);float f=smoothstep(nevN,nevF,d);return mix(c,nevC,f);}\n' +
    'float arena(){return exp(-max(0.,length(vW.xz*vec2(.8,1.))-95.)/120.);}\n';
  function mat(vs, fs, extra) {
    return new T.ShaderMaterial(Object.assign({ uniforms: CL.uni({ t: U.t, nevN: U.nevN, nevF: U.nevF, nevC: U.nevC }), vertexShader: vs, fragmentShader: COMUM + fs }, extra || {}));
  }
  var chao = function (fs, ordem, extra) { var m = mat('attribute vec3 uvw;varying vec3 vW;varying vec3 vU;void main(){vU=uvw;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', 'uniform float t;varying vec3 vU;\n' + fs, Object.assign({ depthWrite: false, side: T.DoubleSide }, extra || {})); m.userData.o = ordem; return m; };
  function malha(pos, uvw, idx, m) {
    var ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
    if (uvw) ge.setAttribute('uvw', new T.BufferAttribute(new Float32Array(uvw), uvw.length / (pos.length / 3)));
    ge.setIndex(idx); var o = new T.Mesh(ge, m); o.frustumCulled = false; o.renderOrder = m.userData.o || 0; o.matrixAutoUpdate = false; g.add(o); return o;
  }

  // ---- céu
  var ceu = new T.Mesh(new T.SphereGeometry(5200, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: CL.uni({ nevC: U.nevC, t: U.t }),
    vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: CL.GLSL + 'varying vec3 v;uniform vec3 nevC;uniform float t;float h2(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.5);}' +
      'void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 c=mix(nevC,vec3(.028,.072,.165),smoothstep(0.,.22,y));c=mix(c,vec3(.010,.026,.066),smoothstep(.15,.75,y));' +
      'float lado=.5+.5*dot(normalize(d.xz+1e-4),normalize(vec2(-.75,.66)));c+=vec3(.30,.17,.08)*pow(lado,3.)*exp(-y*13.);' +
      'vec3 q=d*210.;vec3 i=floor(q);float s=step(.9975,h(i));s*=smoothstep(.5,.1,length(fract(q)-.5))*smoothstep(.06,.3,y);c+=s*vec3(.6,.7,.9);' +
      'if(dia>0.){vec3 e=mix(nevC,alto,smoothstep(0.,.55,y));float m=max(0.,dot(d,solD));e+=solC*(pow(m,7.)*.22+pow(m,60.)*.30+smoothstep(.99955,.9998,m)*1.4);vec2 w=d.xz/(y+.10)*1.5+vec2(t*.006,0.);float f=nz(w)*.5+nz(w*2.1+3.)*.27+nz(w*4.3+9.)*.15+nz(w*9.+5.)*.08;float nu=smoothstep(.50,.78,f)*smoothstep(.015,.20,y);e=mix(e,ambC*.75+solC*(.55+.5*pow(m,3.)),nu*.85);c=mix(c,e,dia);}gl_FragColor=vec4(c,1.);}' }));
  ceu.renderOrder = -100; ceu.frustumCulled = false; g.add(ceu);

  // ---- chão-base
  var base = malha([-5200, 0, -5200, 5200, 0, -5200, 5200, 0, 5200, -5200, 0, 5200], new Array(12).fill(0), [0, 2, 1, 0, 3, 2],
    chao('void main(){float n=ns(vW.xz*.03)*.6+ns(vW.xz*.22)*.4;vec3 c=mix(vec3(.036,.074,.072),vec3(.062,.112,.088),n);c+=vec3(.05,.12,.26)*arena();vec3 cd=mix(vec3(.28,.39,.17),vec3(.38,.47,.22),n)*luzDia(vec3(0.,1.,0.),1.);c=mix(c,cd,dia);gl_FragColor=vec4(nevoa(c),1.);}', -60));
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
    'if(dia>0.){vec3 nn=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(nn,cameraPosition-vW)<0.)nn=-nn;vec3 cd;if(vI.x<0.)cd=(vC*1.25+.04)*(.86+.22*ns(vW.xz*.6))*luzDia(vec3(0.,1.,0.),1.);else{vec3 al=mix(vC/.62,vec3(.80,.78,.73),.45)*(.90+.14*h1(vec2(vI.w,3.)));vec2 g=vec2(vI.x/2.9,vW.y/3.05),f=fract(g);vec2 e=fwidth(g)+.02;vec2 j=smoothstep(vec2(.26,.30)-e,vec2(.26,.30)+e,f)*(1.-smoothstep(vec2(.74,.80)-e,vec2(.74,.80)+e,f));float jan=j.x*j.y*step(vW.y,vI.z-.5)*(1.-smoothstep(900.,2200.,d));al=mix(al,vec3(.16,.21,.27),jan*.88);al*=.80+.20*smoothstep(0.,3.,vW.y);cd=al*luzDia(nn,1.);cd+=vec3(1.,.72,.38)*jan*step(.62,h1(floor(g)+vI.w))*acesa*.75;}c=mix(c,cd,dia);}' +
    'gl_FragColor=vec4(nevoa(c),1.);}', { side: T.DoubleSide }));
  g.add(CL.sombra(gp, '', .06, 0));
  pr.frustumCulled = false; g.add(pr);

  // ---- vias: faixa de asfalto com pintura, calçada, viaduto com mureta e poças de luz embaixo de cada poste
  var ACO = [.8, .3, .3], PAS = [42, 34, 34];
  function faixas(w, cl, dupla) { var a = ACO[cl] || .3, n = Math.max(1, Math.floor((w - 1) / 3.3)); if (dupla) n = Math.max(2, Math.floor(n / 2) * 2); return { n: n, l: (w - 2 * a) / n, a: a }; }
  var nV = D[p++], cam = [], G = {}, postes = [], elev = [], tab = {}, tabG = {};
  function grupo(k) { return G[k] || (G[k] = { p: [], u: [], i: [] }); }
  function rumo(c, k) { var n = c.length / 2, a = Math.max(0, k - 1), z = Math.min(n - 1, k + 1), ax = c[k * 2] - c[a * 2], az = c[k * 2 + 1] - c[a * 2 + 1], bx = c[z * 2] - c[k * 2], bz = c[z * 2 + 1] - c[k * 2 + 1], la = Math.hypot(ax, az), lb = Math.hypot(bx, bz); if (la < 1e-4) { ax = bx; az = bz; la = lb || 1; } if (lb < 1e-4) { bx = ax; bz = az; lb = la; } var mx = ax / la + bx / lb, mz = az / la + bz / lb, lm = Math.hypot(mx, mz); if (lm < .3) return [bx / lb, bz / lb, 1]; mx /= lm; mz /= lm; return [mx, mz, 1 / Math.max(.55, mx * bx / lb + mz * bz / lb)]; }
  function tira(g, c, hw, w, X, alt, y0) { var ac = 0, n = c.length / 2, b0 = g.p.length / 3; for (var k = 0; k < n; k++) { if (k) ac += Math.hypot(c[k * 2] - c[k * 2 - 2], c[k * 2 + 1] - c[k * 2 - 1]); var r = rumo(c, k), h = hw * r[2], y = (alt ? alt[k] : 0) + y0, x = X ? X[k] : 16; g.p.push(c[k * 2] + r[1] * h, y, c[k * 2 + 1] - r[0] * h, c[k * 2] - r[1] * h, y, c[k * 2 + 1] + r[0] * h); g.u.push(ac, hw, w, x, ac, -hw, w, x); if (k) { var o = b0 + k * 2; g.i.push(o - 2, o - 1, o, o - 1, o + 1, o); } } return ac; }
  // abre pontos perto dos cruzamentos para a pintura parar antes deles; X = distância até a via que cruza
  function abrir(c, mk) {
    var ac = [0], n = c.length / 2, k; for (k = 1; k < n; k++) ac.push(ac[k - 1] + Math.hypot(c[k * 2] - c[k * 2 - 2], c[k * 2 + 1] - c[k * 2 - 1])); var L = ac[n - 1], m = mk.map(function (q) { return [ac[q[0]], q[1]]; }), S = ac.slice();
    m.forEach(function (q, i) { S.push(q[0] - q[1] - 16, q[0] + q[1] + 16); if (i) S.push((m[i - 1][0] + m[i - 1][1] + q[0] - q[1]) / 2); }); S = S.filter(function (s) { return s >= 0 && s <= L; }).sort(function (a, b) { return a - b; }).filter(function (s, i, l) { return !i || s - l[i - 1] > .02; });
    var o = [], X = [], j = 0; S.forEach(function (s) { while (j < n - 2 && ac[j + 1] < s) j++; var f = (s - ac[j]) / Math.max(.001, ac[j + 1] - ac[j]); o.push(c[j * 2] + (c[j * 2 + 2] - c[j * 2]) * f, c[j * 2 + 1] + (c[j * 2 + 3] - c[j * 2 + 1]) * f); X.push(m.reduce(function (a, q) { return Math.min(a, Math.abs(s - q[0]) - q[1]); }, 16)); }); return { c: o, X: X };
  }
  for (q = 0; q < nV; q++) {
    var cl = D[p++], w = D[p++] / 10, mao = D[p++]; n = D[p++]; c = anel(n); var alt = null, mk = [];
    if (mao >= 2) { mao -= 2; alt = []; for (k = 0; k < n; k++) alt.push(D[p++] / 10); } else { var nm = D[p++]; for (k = 0; k < nm; k++) { var im = D[p++]; mk.push([im, D[p++] / 10]); } }
    cam.push({ cl: cl, w: w, mao: mao, c: c, alt: alt }); var ws = mao || cl === 0 ? w : -w, ac, e2 = cl <= 2 && mk.length ? abrir(c, mk) : { c: c, X: null };
    if (alt) { var id = elev.length; elev.push({ c: c, alt: alt, w: w }); ac = tira(grupo('v' + Math.min(cl, 2)), c, w / 2, ws, null, alt, .14 + id % 7 * .02); for (k = 1; k < n; k++) { var cx = Math.floor((c[k * 2] + c[k * 2 - 2]) / 48), cz = Math.floor((c[k * 2 + 1] + c[k * 2 - 1]) / 48); (tab[cx + ',' + cz] = tab[cx + ',' + cz] || []).push([id, k]); } }
    else { ac = tira(grupo(cl), e2.c, w / 2, ws, e2.X, null, 0); if (cl <= 2 || cl === 5) for (k = 1; k < n; k++) { var L_ = Math.hypot(c[k * 2] - c[k * 2 - 2], c[k * 2 + 1] - c[k * 2 - 1]); for (var s_ = 0; s_ <= L_; s_ += 3) { var kx = Math.floor((c[k * 2 - 2] + (c[k * 2] - c[k * 2 - 2]) * s_ / L_) / 12) + ',' + Math.floor((c[k * 2 - 1] + (c[k * 2 + 1] - c[k * 2 - 1]) * s_ / L_) / 12); (tabG[kx] = tabG[kx] || []).push([c[k * 2 - 2] + (c[k * 2] - c[k * 2 - 2]) * s_ / L_, c[k * 2 - 1] + (c[k * 2 + 1] - c[k * 2 - 1]) * s_ / L_, w / 2 + 1.3]); } } if (cl === 1 || cl === 2) tira(grupo('c'), e2.c, w / 2 + 2.3, ws, e2.X, null, 0); }
    if (cl <= 2) for (var dd = 10, kp = 0; dd < ac; dd += PAS[cl], kp++) postes.push([c, dd, w, cl, alt, kp]);
  }
  var LUZVIA = 'vec3 poste(float P,float b,float at,float d){float k=floor((vU.x-10.)/P+.5),ds=vU.x-10.-k*P,sd=mod(k,2.)*2.-1.,ly=-sd*(b-1.2);float r=exp(-ds*ds/120.-(vU.y-ly)*(vU.y-ly)/62.)+.35*exp(-ds*ds/420.);return vec3(1.,.80,.54)*mix(r,.42,smoothstep(500.,1500.,d))*at;}\n' +
    'float risco(float x,float m,float f){return (1.-smoothstep(m,m+f,abs(x)))*min(1.,m*2.2/f);}\n';
  function via(cl, forca) {
    return LUZVIA + 'void main(){float d=length(vW-cameraPosition),per=1.-smoothstep(500.,1500.,d),y=vU.y,a=abs(y),w=abs(vU.z),b=w*.5,dup=step(vU.z,0.),X=vU.w,ACO=' + (cl ? '.3' : '.8') + ';' +
      'float nl=max(1.,floor((w-1.)/3.3));if(dup>.5)nl=max(2.,floor(nl*.5)*2.);float lw=(w-2.*ACO)/nl,q=(y+b-ACO)/lw,fq=(fract(q)-.5)*lw;' +
      'vec3 c=vec3(.105,.112,.125)*(.80+.28*ns(vW.xz*.16)+.16*ns(vW.xz*2.3));float g=ns(vW.xz*11.)*.6+ns(vW.xz*27.)*.4;c*=1.+(g-.5)*.34*(1.-smoothstep(25.,90.,d));' +
      'c*=1.-per*(.17*exp(-pow((abs(fq)-.82)/.30,2.))+.09*exp(-fq*fq/.16));c*=1.-.20*per*step(.94,h1(vec2(floor(vU.x/9.),floor(q)+3.)));' +
      'float jt=abs(fract(vU.x/' + (cl ? '31.' : '24.') + ')-.5);' +
      'float fy=fwidth(y)+.008,fx=fwidth(vU.x)+.01,mk=0.,am=0.,kq=floor(q+.5),dl=(q-kq)*lw,dentro=step(.5,kq)*step(kq,nl-.5),meio=dup*step(abs(kq-nl*.5),.1);' +
      (cl === 2 ? 'am=meio*dentro*risco(dl,.06,fy)*smoothstep(.0,fx/6.,.5-abs(fract(vU.x/6.)-.5)-.17)*.8;' : 'mk=dentro*(1.-meio)*risco(dl,.07,fy)*smoothstep(0.,fx/12.,.5-abs(fract(vU.x/12.)-.5)-.33);am=meio*dentro*(risco(dl-.14,.06,fy)+risco(dl+.14,.06,fy));') +
      (cl === 0 ? 'mk=max(mk,risco(a-b+ACO,.08,fy));' : '') + 'float livre=smoothstep(5.6,6.2,X);mk*=livre;am*=livre;' +
      (cl === 1 ? 'float zb=smoothstep(1.2,1.2+fx,X)*(1.-smoothstep(4.2,4.2+fx,X))*step(a,b-.4)*max(dup,step(10.5,w));mk=max(mk,zb*mix(.5,smoothstep(.22,.22+fy,abs(fract(y/.95)-.5)),1.-smoothstep(.3,.9,fy)));mk=max(mk,risco(X-5.3,.2,fx)*step(a,b-.4)*smoothstep(4.,5.,X)*max(dup,step(10.5,w)));' : '') +
      'float gasto=.62+.38*ns(vW.xz*1.7);c=mix(c,vec3(.40,.41,.42),min(1.,mk)*gasto*per);c=mix(c,vec3(.44,.31,.06),min(1.,am)*gasto*per);' +
      (cl ? 'c=mix(c,vec3(.24,.245,.25),per*smoothstep(b-.22,b-.18,a));' : 'c*=1.-.25*smoothstep(b-.7,b-.2,a);') +
      'vec3 L=poste(' + PAS[cl] + '.,b,' + forca + ',d);vec3 cd=min(vec3(.90),c*3.15)*luzDia(vec3(0.,1.,0.),1.);c=c*(vec3(.74,.86,1.14)+L*2.6)+L*.018;c+=vec3(.36,.25,.13)*smoothstep(450.,1300.,d)*' + (cl === 2 ? '.42' : '.85') + ';c+=vec3(.03,.08,.19)*arena();c=mix(c,cd,dia);gl_FragColor=vec4(nevoa(c),1.);}';
  }
  var CALC = LUZVIA + 'void main(){float d=length(vW-cameraPosition),b=abs(vU.z)*.5,per=1.-smoothstep(80.,320.,d);vec3 c=vec3(.155,.155,.16)*(.84+.3*ns(vW.xz*.7));vec2 f=abs(fract(vec2(vU.x,vU.y)/1.2)-.5);c*=1.-.28*per*smoothstep(.455,.49,max(f.x,f.y));vec3 L=poste(34.,b,.9,d);vec3 cd=c*3.2*luzDia(vec3(0.,1.,0.),1.);c=c*(vec3(.58,.70,.98)+L*2.2);c+=vec3(.03,.08,.19)*arena();c=mix(c,cd,dia);gl_FragColor=vec4(nevoa(c),1.);}';
  var SERV = 'void main(){float d=length(vW-cameraPosition),b=abs(vU.z)*.5,a=abs(vU.y);vec3 c=vec3(.088,.096,.112)*(.78+.3*ns(vW.xz*.2)+.18*ns(vW.xz*2.1));c=mix(c,c*1.5,smoothstep(b-.25,b-.2,a)*(1.-smoothstep(300.,700.,d)));vec3 cd=c*3.7*luzDia(vec3(0.,1.,0.),1.);c*=vec3(.72,.84,1.1);c+=vec3(.10,.07,.04)*(.25+.5*ns(vW.xz*.03));c+=vec3(.04,.10,.22)*arena();c=mix(c,cd,dia);gl_FragColor=vec4(nevoa(c),1.);}';
  var PASSEIO = 'void main(){vec3 c=vec3(.125,.125,.13)*(.85+.3*ns(vW.xz*.8));vec3 cd=c*3.7*luzDia(vec3(0.,1.,0.),1.);c*=vec3(.8,.9,1.1);c+=vec3(.05,.035,.02);c+=vec3(.04,.10,.22)*arena();c=mix(c,cd,dia);gl_FragColor=vec4(nevoa(c),1.);}';
  var TRILHO = 'void main(){float d=length(vW-cameraPosition),per=1.-smoothstep(200.,800.,d),a=abs(vU.y),f=fwidth(vU.y)+.01;vec3 c=vec3(.10,.096,.094)*(.7+.6*h1(floor(vW.xz*4.))*per+.3*(1.-per));c=mix(c,vec3(.17,.16,.15),per*step(a,1.25)*step(.62,fract(vU.x/.65))*(1.-smoothstep(60.,160.,d)));c=mix(c,vec3(.42,.45,.50),(1.-smoothstep(.05,.05+f,abs(a-.75)))*min(1.,.12/f));c=mix(c,min(vec3(.8),c*3.2)*luzDia(vec3(0.,1.,0.),1.),dia);gl_FragColor=vec4(nevoa(c),1.);}';
  function chao4(fs, o, ex) { return mat('attribute vec4 uvw;varying vec3 vW;varying vec4 vU;void main(){vU=uvw;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', 'varying vec4 vU;\n' + fs, Object.assign({ depthWrite: false, side: T.DoubleSide }, ex || {})); }
  [['c', CALC, -36], [4, PASSEIO, -35], [3, SERV, -34], [2, via(2, '.75'), -33], [1, via(1, '1.'), -32], [0, via(0, '1.'), -31], [5, TRILHO, -30], ['v2', via(2, '.8'), 1], ['v1', via(1, '1.'), 1], ['v0', via(0, '1.'), 1]].forEach(function (k) { var g_ = G[k[0]]; if (!g_) return; if (k[2] > 0) { var gv = new T.BufferGeometry(); gv.setAttribute('position', new T.BufferAttribute(new Float32Array(g_.p), 3)); gv.setIndex(g_.i); g.add(CL.sombra(gv, '', .045, 0)); } var m = chao4(k[1], 0, k[2] > 0 ? { depthWrite: true } : null); m.userData.o = k[2]; malha(g_.p, g_.u, g_.i, m); });

  // viadutos: mureta com espessura (some onde outra pista se junta), laje, pilar e travessa
  var ladP = [], ladI = [];
  function junta(x, z, y, id) { var cx = Math.floor(x / 24), cz = Math.floor(z / 24); for (var i = -1; i < 2; i++) for (var j = -1; j < 2; j++) { var l = tab[(cx + i) + ',' + (cz + j)]; if (l) for (var m = 0; m < l.length; m++) { if (l[m][0] === id) continue; var e = elev[l[m][0]], k = l[m][1], x0 = e.c[k * 2 - 2], z0 = e.c[k * 2 - 1], dx = e.c[k * 2] - x0, dz = e.c[k * 2 + 1] - z0, L2 = dx * dx + dz * dz || 1, f = ((x - x0) * dx + (z - z0) * dz) / L2; if (f < -.02 || f > 1.02) continue; if (Math.hypot(x - x0 - dx * f, z - z0 - dz * f) < e.w / 2 - .15 && Math.abs(e.alt[k - 1] + (e.alt[k] - e.alt[k - 1]) * f - y) < 1.8) return true; } } return false; }
  function naRua(x, z) { var cx = Math.floor(x / 12), cz = Math.floor(z / 12); for (var i = -1; i < 2; i++) for (var j = -1; j < 2; j++) { var l = tabG[(cx + i) + ',' + (cz + j)]; if (l) for (var m = 0; m < l.length; m++) if (Math.hypot(l[m][0] - x, l[m][1] - z) < l[m][2]) return true; } return false; }
  function bloco(x, z, r, hx, hz, y0, y1) { var o = ladP.length / 3, u = [r[0], r[1]], v = [-r[1], r[0]]; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { var a = x + u[0] * hx * q[0] + v[0] * hz * q[1], b = z + u[1] * hx * q[0] + v[1] * hz * q[1]; ladP.push(a, y0, b, a, y1, b); }); for (var f = 0; f < 4; f++) { var g_ = (f + 1) % 4; ladI.push(o + f * 2, o + f * 2 + 1, o + g_ * 2, o + g_ * 2, o + f * 2 + 1, o + g_ * 2 + 1); } ladI.push(o, o + 2, o + 4, o, o + 4, o + 6); }
  elev.forEach(function (e, id) { var c = e.c, n = c.length / 2; [1, -1, 0].forEach(function (s) { var ant = null, dp = 18; for (var k = 0; k < n; k++) { var r = rumo(c, k), y = e.alt[k] + .14, h = e.w / 2 * r[2], o = ladP.length / 3, x = c[k * 2], z = c[k * 2 + 1];
      if (!s) { var yb = Math.max(.02, y - 1.3); ladP.push(x + r[1] * h, yb, z - r[0] * h, x - r[1] * h, yb, z + r[0] * h); if (k) ladI.push(o - 2, o - 1, o, o, o - 1, o + 1); dp += k ? Math.hypot(x - c[k * 2 - 2], z - c[k * 2 - 1]) : 0; if (dp > 27 && y > 3.2 && !naRua(x, z)) { dp = 0; bloco(x, z, r, .75, Math.min(2.2, e.w * .2), 0, y - 2); bloco(x, z, r, .95, e.w * .40, y - 2.1, y - 1.25); } continue; }
      var px = function (d) { return [x + r[1] * (h + d) * s, z - r[0] * (h + d) * s]; }, a = px(0), b = px(.28), m = px(-.08), some = junta(a[0], a[1], e.alt[k], id);
      ladP.push(b[0], Math.max(0, y - 1.35), b[1], b[0], y + .86, b[1], a[0], y + .86, a[1], m[0], y, m[1]); if (k && !some && !ant) [0, 1, 2].forEach(function (q) { ladI.push(o - 4 + q, o - 3 + q, o + q, o + q, o - 3 + q, o + 1 + q); }); ant = some; } }); });
  if (ladP.length) malha(ladP, null, ladI, mat('varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', 'void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(n,cameraPosition-vW)<0.)n=-n;vec3 cd=vec3(.60,.59,.56)*(.80+.26*ns(vec2(vW.x+vW.z,vW.y*.35)*.9))*luzDia(n,1.);vec3 c=vec3(.30,.305,.315)*(.42+.34*max(0.,n.y)+.20*abs(n.x));c*=.74+.3*ns(vec2(vW.x+vW.z,vW.y*.35)*.9);c*=.55+.45*smoothstep(0.,5.,vW.y);c*=1.-.35*step(n.y,-.5);c+=vec3(.05,.036,.02)*smoothstep(1.,8.,vW.y);c+=vec3(.03,.08,.18)*arena();c=mix(c,cd,dia);gl_FragColor=vec4(nevoa(c),1.);}', { side: T.DoubleSide }));

  // ---- áreas (verde, mata, água, estacionamento, quadra, banhado, urbano)
  var A = [0, 1, 2, 3, 4, 5, 6].map(function () { return { p: [], i: [] }; }), nA = D[p++];
  for (q = 0; q < nA; q++) {
    var tipo = D[p++], na = D[p++], an = []; for (k = 0; k < na; k++) { var nn = D[p++], r = anel(nn), l2 = []; for (m = 0; m < nn; m++) l2.push(new T.Vector2(r[m * 2], r[m * 2 + 1])); an.push(l2); }
    var fs = T.ShapeUtils.triangulateShape(an[0], an.slice(1)), ob = A[tipo], s1 = ob.p.length / 3; an.forEach(function (l) { l.forEach(function (v) { ob.p.push(v.x, 0, v.y); }); });
    fs.forEach(function (f) { ob.i.push(s1 + f[0], s1 + f[1], s1 + f[2]); });
  }
  var FA = function (c1, c2, d1, d2, e) { return 'void main(){float n=ns(vW.xz*' + (e || '.12') + ')*.6+ns(vW.xz*.9)*.4;vec3 c=mix(' + c1 + ',' + c2 + ',n);c+=vec3(.05,.12,.26)*arena();c=mix(c,mix(' + d1 + ',' + d2 + ',n)*(.92+.16*ns(vW.xz*2.3))*luzDia(vec3(0.,1.,0.),1.),dia);gl_FragColor=vec4(nevoa(c),1.);}'; };
  var AGUA = 'void main(){vec3 vd=normalize(cameraPosition-vW);float fr=pow(1.-max(vd.y,0.),3.);vec2 w=vW.xz;float n=ns(w*vec2(.05,.16)+vec2(t*.10,t*.25))+.5*ns(w*vec2(.16,.5)-vec2(t*.22,-t*.4));' +
    'vec3 c=mix(vec3(.016,.055,.115),vec3(.055,.15,.28),fr*.8+n*.14);float d=length(vW-cameraPosition);float br=smoothstep(1.08,1.42,n)*(1.-smoothstep(900.,2600.,d));c+=vec3(.16,.30,.48)*br*(.35+fr);' +
    'vec2 pa=normalize(w),pc=normalize(w-cameraPosition.xz);float rf=pow(max(0.,dot(pc,normalize(-cameraPosition.xz))),60.);c+=vec3(.10,.30,.62)*rf*(.4+.6*n)*fr;vec3 rs=reflect(-vd,normalize(vec3((n-.8)*.12,1.,(n-.7)*.10)));vec3 cd=mix(vec3(.27,.33,.30),mix(nevC,alto,.45),.25+.65*fr)*(.82+.16*n)*(ambC+solC*.5)+solC*pow(max(0.,dot(rs,solD)),90.)*.9;c=mix(c,cd,dia);gl_FragColor=vec4(nevoa(c),1.);}';
  [[6, FA('vec3(.085,.100,.118)', 'vec3(.115,.130,.142)', 'vec3(.47,.45,.41)', 'vec3(.56,.54,.49)'), -55], [5, FA('vec3(.030,.072,.066)', 'vec3(.050,.105,.080)', 'vec3(.25,.33,.18)', 'vec3(.36,.42,.24)'), -54], [0, FA('vec3(.038,.105,.070)', 'vec3(.060,.150,.085)', 'vec3(.26,.41,.15)', 'vec3(.37,.50,.21)'), -53], [1, FA('vec3(.018,.056,.046)', 'vec3(.030,.080,.055)', 'vec3(.15,.25,.10)', 'vec3(.22,.33,.14)'), -52],
    [3, 'void main(){float d=length(vW-cameraPosition);vec3 c=vec3(.118,.126,.142)*(.80+.26*ns(vW.xz*.14)+.16*ns(vW.xz*2.2));c*=1.+.3*(ns(vW.xz*12.)-.5)*(1.-smoothstep(25.,90.,d));vec3 cd=c*3.1*luzDia(vec3(0.,1.,0.),1.);c+=vec3(.085,.062,.036)*(.35+.65*ns(vW.xz*.035+7.));c+=vec3(.03,.08,.19)*arena();c=mix(c,cd,dia);gl_FragColor=vec4(nevoa(c),1.);}', -51], [4, FA('vec3(.07,.22,.11)', 'vec3(.09,.27,.13)', 'vec3(.24,.48,.20)', 'vec3(.30,.55,.24)'), -50], [2, AGUA, -56]].forEach(function (k) { if (A[k[0]].p.length) malha(A[k[0]].p, A[k[0]].p.map(function () { return 0; }), A[k[0]].i, chao(k[1], k[2])); });

  // ---- árvores
  var nT = D[p++], arv = []; for (q = 0; q < nT; q++) arv.push([D[p++] / 10, D[p++] / 10, D[p++] / 100]);
  if (celular) arv = arv.filter(function (a, i) { return Math.hypot(a[0], a[1]) < 420 || i % 3 === 0; });
  var copa = new T.IcosahedronGeometry(1, celular ? 1 : 2), cpA = copa.attributes.position; for (k = 0; k < cpA.count; k++) { var f2 = 1 + .16 * Math.sin(cpA.getX(k) * 9 + cpA.getY(k) * 7) * Math.cos(cpA.getZ(k) * 8); cpA.setXYZ(k, cpA.getX(k) * f2, cpA.getY(k) * f2, cpA.getZ(k) * f2); }
  var ig = new T.InstancedBufferGeometry(); ig.index = copa.index; ig.setAttribute('position', cpA); ig.setAttribute('normal', cpA);
  var ia = new Float32Array(arv.length * 4); arv.forEach(function (a, i) { ia[i * 4] = a[0]; ia[i * 4 + 1] = a[1]; ia[i * 4 + 2] = a[2]; ia[i * 4 + 3] = R(); }); ig.setAttribute('ins', new T.InstancedBufferAttribute(ia, 4)); ig.instanceCount = arv.length;
  var MA = mat('attribute vec4 ins;varying vec3 vW;varying vec3 vN;varying float vS;varying float vY;void main(){vN=normalize(normal);vS=ins.w;vY=position.y;float e=ins.z*2.5;vec3 q=position*vec3(e,e*(1.+.35*ins.w),e);q.y+=e*1.45;vW=q+vec3(ins.x,0.,ins.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    'varying vec3 vN;varying float vS;varying float vY;void main(){float l=.36+.5*max(0.,vN.y)+.22*max(0.,dot(vN,vec3(-.6,.2,-.6)));vec3 c=mix(vec3(.06,.16,.11),vec3(.13,.24,.11),vS)*l*1.3*(.72+.5*ns(vW.xz*1.7+vW.y*1.3));c+=vec3(.04,.12,.30)*arena()*(.3+max(0.,dot(normalize(vec3(-vW.x,30.,-vW.z)),vN)));c+=vec3(.12,.07,.02)*max(0.,-vY)*.5;float nt=ns(vW.xz*1.7+vW.y*1.3),nf=ns(vW.xz*5.+vW.y*4.);vec3 cd=mix(vec3(.17,.30,.09),vec3(.36,.44,.15),vS*.7+nt*.3)*(.62+.30*nt+.34*nf)*(.72+.28*smoothstep(-1.,.4,vY))*luzDia(normalize(vN+vec3(nf-.5,nt-.5,nf-.5)*.7),1.15);c=mix(c,cd,dia);gl_FragColor=vec4(nevoa(c),1.);}');
  var mt = new T.Mesh(ig, MA); mt.frustumCulled = false; g.add(mt); g.add(CL.sombra(ig, 'float e=ins.z*2.5;p*=vec3(e,e*(1.+.35*ins.w),e);p.y+=e*1.45;p.xz+=ins.xy;', .03, 0, 'attribute vec4 ins;'));

  // ---- carros parados e andando
  var VE = window.CriarVeiculos(T, celular), nC = D[p++], paint = [0xe3e6ea, 0xc9ced6, 0x8d949e, 0x4a4f58, 0x15181d, 0x0c0e12, 0x8f1f1c, 0x1d3f78, 0xf2f3f5, 0x5b1a1a, 0x31506b];
  var MC = mat('attribute vec3 tinta;attribute float pt;attribute float anda;varying vec3 vW;varying vec3 vC;varying vec3 vN;varying float vP;varying float vA;void main(){vC=tinta;vP=pt;vA=anda;vN=mat3(instanceMatrix)*normal;vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    'varying vec3 vC;varying vec3 vN;varying float vP;varying float vA;void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);if(dot(n,v)<0.)n=-n;vec3 r=reflect(-v,n);float fr=pow(1.-max(0.,dot(n,v)),4.);' +
      'vec3 amb=vec3(.30,.36,.50)*(.55+.45*n.y)+vec3(.42,.32,.20)*max(0.,n.y)*(.55+.45*vA);vec3 ceu=mix(vec3(.05,.07,.12),vec3(.16,.24,.42),max(0.,r.y))+vec3(1.,.80,.54)*(pow(max(0.,r.y),26.)*.9+pow(max(0.,dot(r,normalize(vec3(.5,.7,.5)))),40.)*.5);' +
      'vec3 c=vC;int k=int(vP+.5);float br=.10+.6*fr;if(k==1){c=vec3(.018,.022,.03);br=.62+.6*fr;}else if(k==2){c=vec3(.03);br=.03;}else if(k==7){c=vec3(.022);br=.02;}else if(k==5){c=vec3(.42,.44,.47);br=.18;}else if(k==6){c=vec3(.62,.63,.64);br=.04;}' +
      'c=c*amb*1.25+ceu*br;if(k==3)c=mix(vec3(.45,.48,.52),vec3(1.6,1.5,1.3),vA);if(k==4)c=mix(vec3(.24,.02,.02),vec3(1.2,.08,.05),vA);c+=vC*vec3(.03,.08,.18)*arena();if(dia>0.){vec3 b=vC*.92+.02;float rf=.07+.55*fr;if(k==1){b=vec3(.05,.07,.09);rf=.42+.5*fr;}else if(k==2){b=vec3(.06);rf=.03;}else if(k==7){b=vec3(.05);rf=.02;}else if(k==5){b=vec3(.58,.60,.62);rf=.2;}else if(k==6){b=vec3(.86);rf=.04;}else if(k==3)b=vec3(.80,.84,.88);else if(k==4)b=vec3(.55,.04,.03);vec3 sk=mix(nevC*.8,alto*1.1,smoothstep(0.,.7,r.y));sk=mix(ambC*.35,sk,smoothstep(-.05,.1,r.y))+solC*pow(max(0.,dot(r,solD)),70.)*1.6;vec3 cd=b*luzDia(n,1.05)+sk*rf;if(k==3)cd+=vec3(.9,.85,.7)*acesa*vA;if(k==4)cd+=vec3(.7,.03,.02)*acesa*vA;c=mix(c,cd,dia);}gl_FragColor=vec4(nevoa(c),1.);}', { side: T.DoubleSide });
  function frota(tipo, n, anda) { var ge = VE[tipo].clone(), cr = new Float32Array(n * 3), an = new Float32Array(n).fill(anda ? 1 : 0), cc = new T.Color(); ge.userData = VE[tipo].userData; for (var i = 0; i < n; i++) { cc.setHex(tipo === 'onibus' ? [0x1f5fae, 0xe8ebee, 0xb6352d][i % 3] : paint[Math.floor(R() * paint.length)]); cc.toArray(cr, i * 3); } ge.setAttribute('tinta', new T.InstancedBufferAttribute(cr, 3)); ge.setAttribute('anda', new T.InstancedBufferAttribute(an, 1)); var o = new T.InstancedMesh(ge, MC, n); o.frustumCulled = false; g.add(o); return o; }
  var O = new T.Object3D(); O.rotation.order = 'YXZ'; var LEV = ['hatch', 'seda', 'suv'], park = [[], [], []];
  for (q = 0; q < nC; q++) { var pc = [D[p++] / 10, D[p++] / 10, D[p++] / 1000 + (R() < .5 ? Math.PI : 0)]; if (!celular || q % 3 === 0) park[Math.floor(R() * 3)].push(pc); }
  // sombra de contato e clarão dos faróis no chão
  var PL = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), MS = mat('varying vec3 vW;varying vec2 vQ;void main(){vQ=uv-.5;vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', 'varying vec2 vQ;void main(){vec2 a=abs(vQ)*2.;float r=(1.-smoothstep(.55,1.,a.x))*(1.-smoothstep(.45,1.,a.y));gl_FragColor=vec4(0.,0.,.01,r*.72);}', { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    MF = mat('varying vec3 vW;varying vec2 vQ;void main(){vQ=uv;vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', 'varying vec2 vQ;void main(){float x=vQ.x,y=(vQ.y-.5)*2.;float ab=.28+.72*x;float f=smoothstep(0.,.10,x)*pow(1.-x,1.5)*(exp(-pow((y-.30*ab)/(.34*ab),2.))+exp(-pow((y+.30*ab)/(.34*ab),2.)));float d=length(vW-cameraPosition);gl_FragColor=vec4(vec3(1.,.93,.76)*f*.42*(1.-smoothstep(900.,1800.,d))*(1.-dia*(1.-acesa*.35)),1.);}', { transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  function planos(n, m, o) { var i = new T.InstancedMesh(PL, m, Math.max(1, n)); i.frustumCulled = false; i.renderOrder = o; g.add(i); return i; }
  var nPk = park[0].length + park[1].length + park[2].length, sp = planos(nPk, MS, 2), is = 0, vg = planos(nPk, mat('varying vec3 vW;varying vec2 vQ;void main(){vQ=uv;vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', 'varying vec2 vQ;void main(){float z=vQ.y*3.,f=fwidth(z)+.01,d=length(vW-cameraPosition);float a=(1.-smoothstep(.022,.022+f,abs(z-floor(z+.5))))*min(1.,.05/f)*(1.-smoothstep(250.,700.,d));gl_FragColor=vec4(.44,.45,.46,a*(.5+.4*ns(vW.xz*1.6)));}', { transparent: true, depthWrite: false }), -49);
  park.forEach(function (l, t) { if (!l.length) return; var o = frota(LEV[t], l.length, false), u = VE[LEV[t]].userData; l.forEach(function (c, i) { O.position.set(c[0], 0, c[1]); O.rotation.set(0, -c[2], 0); O.scale.set(1, 1, 1); O.updateMatrix(); o.setMatrixAt(i, O.matrix); O.position.y = .04; O.scale.set(u.comp * 1.12, 1, u.larg * 1.3); O.updateMatrix(); sp.setMatrixAt(is, O.matrix); O.position.y = 0; O.scale.set(4.9, 1, 8.7); O.updateMatrix(); vg.setMatrixAt(is++, O.matrix); }); });
  // rotas: cada faixa tem velocidade própria e carros espaçados, para ninguém atravessar ninguém
  function rota(v) { var ac = [0], c = v.c; for (var i = 1; i < c.length / 2; i++) ac.push(ac[i - 1] + Math.hypot(c[i * 2] - c[i * 2 - 2], c[i * 2 + 1] - c[i * 2 - 1])); return { c: c, ac: ac, L: ac[ac.length - 1], w: v.w, cl: v.cl, mao: v.mao, alt: v.alt }; }
  var rotas = cam.filter(function (v) { return v.cl <= 1; }).map(rota).filter(function (r) { return r.L > 70 && Math.hypot(r.c[0], r.c[1]) < 2300; }), peso = function (r) { return r.L * (r.cl ? .55 : 1.6); }, tot = rotas.reduce(function (s, r) { return s + peso(r); }, 0);
  var NA = celular ? 260 : 760, anda = [], TIP = LEV.concat(['onibus', 'caminhao']), conta = [0, 0, 0, 0, 0];
  rotas.forEach(function (r) { var dup = !r.mao && r.cl > 0, fa = faixas(r.w, r.cl, dup), tt = NA * peso(r) / tot; for (var k = 0; k < fa.n; k++) { var nq = Math.floor(tt / fa.n + R()), v = (r.cl ? 11 : 21) * (.82 + .36 * k / Math.max(1, fa.n - 1)) * (.94 + R() * .12); nq = Math.min(nq, Math.floor(r.L / 24)); for (var i = 0; i < nq; i++) { var fx = (k + .5) * fa.l - r.w / 2 + fa.a, x = R(), t = x < .34 ? 0 : x < .64 ? 1 : x < .9 ? 2 : x < .95 ? 3 : 4; anda.push({ r: r, d: (i + .2 + R() * .45) / nq * r.L, v: v, inv: dup && fx < 0, fx: fx, t: t, i: conta[t]++ }); } } });
  var mv = TIP.map(function (t, i) { return frota(t, Math.max(1, conta[i]), true); }), sv = planos(anda.length, MS, 2), fv = planos(anda.length, MF, 4);
  function ponto(r, d, o) { var a = 0, b = r.ac.length - 1; while (b - a > 1) { var m = (a + b) >> 1; if (r.ac[m] <= d) a = m; else b = m; } var f = (d - r.ac[a]) / Math.max(.01, r.ac[b] - r.ac[a]), c = r.c; o.dx = c[b * 2] - c[a * 2]; o.dz = c[b * 2 + 1] - c[a * 2 + 1]; var l = Math.hypot(o.dx, o.dz) || 1; o.dx /= l; o.dz /= l; o.x = c[a * 2] + (c[b * 2] - c[a * 2]) * f; o.z = c[a * 2 + 1] + (c[b * 2 + 1] - c[a * 2 + 1]) * f; o.sl = r.alt ? Math.atan2(r.alt[b] - r.alt[a], r.ac[b] - r.ac[a]) : 0; o.y = r.alt ? r.alt[a] + (r.alt[b] - r.alt[a]) * f : 0; return o; }

  // ---- luzes em ponto (postes, faróis, lanternas)
  function luzes(n, din) {
    var ge = new T.BufferGeometry(), a = new T.BufferAttribute(new Float32Array(n * 3), 3), c = new T.BufferAttribute(new Float32Array(n * 4), 4); if (din) a.setUsage(T.DynamicDrawUsage);
    ge.setAttribute('position', a); ge.setAttribute('cor', c);
    var m = mat('attribute vec4 cor;varying vec3 vW;varying vec3 vC;uniform float esc;void main(){vW=position;vec4 v=viewMatrix*vec4(position,1.);vC=cor.rgb;float s=cor.a*esc/-v.z;gl_PointSize=clamp(s,1.6,90.);vC*=min(1.,s/1.6+.25);gl_Position=projectionMatrix*v;}',
      'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-r),2.4)+.9*smoothstep(.28,.10,r);float d=length(vW-cameraPosition);a*=1.-smoothstep(nevN*1.1,nevF*1.15,d);gl_FragColor=vec4(vC*a*acesa,1.);}',
      { transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    m.uniforms.esc = U.esc = U.esc || { value: 900 };
    var o = new T.Points(ge, m); o.frustumCulled = false; o.renderOrder = 5; g.add(o); return o;
  }
  var w2 = {}, lp = [];
  postes.forEach(function (q) { var r = rota({ c: q[0], w: q[2], cl: q[3], alt: q[4] }); if (q[1] > r.L) return; ponto(r, q[1], w2); var sd = q[5] % 2 ? 1 : -1; if (Math.hypot(w2.x, w2.z) > (celular ? 1300 : 2500)) return; var H = q[3] ? 8 : 11, e = q[2] * .5 + (q[4] ? .15 : q[3] ? .7 : .5), nx = -w2.dz * sd, nz = w2.dx * sd; lp.push([w2.x + nx * e, w2.y, w2.z + nz * e, q[3], H, nx, nz]); });
  // poste com braço e luminária; só perto da Arena, longe fica o ponto de luz
  var pert = lp.filter(function (l) { return Math.hypot(l[0], l[2]) < (celular ? 450 : 1100); }), gpo = (function () { var P = [], I = [], cx = function (x0, x1, y0, y1, z) { var o = P.length / 3; [[x0, y0, -z], [x1, y0, -z], [x1, y0, z], [x0, y0, z], [x0, y1, -z], [x1, y1, -z], [x1, y1, z], [x0, y1, z]].forEach(function (v) { P.push(v[0], v[1], v[2]); }); [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [0, 3, 2, 1]].forEach(function (f) { I.push(o + f[0], o + f[1], o + f[2], o + f[0], o + f[2], o + f[3]); }); }; cx(-.10, .10, 0, .965, .10); cx(0, 1.9, .955, .97, .05); cx(1.7, 2.6, .945, .965, .17); var ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); ge.setIndex(I); return ge; })();
  var mp = new T.InstancedMesh(gpo, mat('varying vec3 vW;varying vec3 vL;void main(){vL=position;vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', 'varying vec3 vL;void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));vec3 c=vec3(.17,.18,.20)*(.6+.4*abs(n.x));c+=vec3(.30,.22,.12)*smoothstep(.7,1.,vL.y)*.5;float lm=step(1.69,vL.x)*step(vL.y,.9475);c=mix(c,vec3(1.,.90,.68),lm);c=mix(c,mix(vec3(.46,.48,.50)*luzDia(vec3(0.,.6,0.),1.)*(.8+.2*abs(n.x)),vec3(1.,.92,.75),lm*acesa),dia);gl_FragColor=vec4(nevoa(c),1.);}', { side: T.DoubleSide }), Math.max(1, pert.length)); mp.frustumCulled = false; g.add(mp);
  pert.forEach(function (l, i) { O.position.set(l[0], l[1], l[2]); O.rotation.set(0, -Math.atan2(-l[6], -l[5]), 0); O.scale.set(1, l[4], 1); O.updateMatrix(); mp.setMatrixAt(i, O.matrix); });
  var Lp = luzes(lp.length); lp.forEach(function (l, i) { Lp.geometry.attributes.position.setXYZ(i, l[0] - l[5] * 2.2, l[1] + l[4] * .93, l[2] - l[6] * 2.2); if (l[3]) Lp.geometry.attributes.cor.setXYZW(i, .80, .60, .36, 2.7); else Lp.geometry.attributes.cor.setXYZW(i, .85, .70, .48, 3.4); });
  var Lc = luzes(anda.length * 4, true); anda.forEach(function (a, i) { for (var k = 0; k < 4; k++) if (k < 2) Lc.geometry.attributes.cor.setXYZW(i * 4 + k, .80, .76, .64, 1.5); else Lc.geometry.attributes.cor.setXYZW(i * 4 + k, .80, .07, .04, 1.15); });

  // ---- trem (Trensurb) no trilho real
  var tr = cam.filter(function (v) { return v.cl === 5; }).map(rota).sort(function (a, b) { return b.L - a.L; })[0], trem = null, vag = 6;
  if (tr && tr.L > 160) { trem = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), mat('varying vec3 vW;varying vec3 vP;varying vec3 vN;void main(){vP=position;vN=normal;vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    'varying vec3 vP;varying vec3 vN;void main(){vec3 c=vec3(.20,.25,.33);float j=step(.45,vP.y)*step(vP.y,.78)*step(.18,fract(vP.x*7.));if(abs(vN.z)>.5){c=mix(c,vec3(1.,.86,.60),j);c=mix(c,vec3(.10,.40,.85),step(.14,vP.y)*step(vP.y,.30));}c=mix(c,c*1.9+.08,dia);gl_FragColor=vec4(nevoa(c),1.);}'), vag); trem.frustumCulled = false; g.add(trem); }

  var T0 = 0;
  return {
    grupo: g, uniformes: U, carros: { parados: nPk, andando: anda.length, perto: function (x, z, t) { var m = null, b = 1e9; anda.forEach(function (a, i) { if (t !== undefined && a.t !== t) return; var q = Lc.geometry.attributes.position, d = Math.hypot(q.getX(i * 4) - x, q.getZ(i * 4) - z); if (d < b && q.getY(i * 4) > -1) { b = d; m = [q.getX(i * 4), q.getY(i * 4), q.getZ(i * 4), q.getX(i * 4 + 2), q.getZ(i * 4 + 2)]; } }); return m; }, postes: pert.length }, prediosTotal: nP,
    tamanho: function (h, fov) { U.esc.value = h / (2 * Math.tan(fov * Math.PI / 360)); },
    quadro: function (dt, cam3, parado) {
      ceu.position.copy(cam3.position); U.t.value += dt; Lp.visible = Lc.visible = CL.U.acesa.value > .01; fv.visible = CL.U.acesa.value > .01;
      if (parado && T0) return; T0 += dt || .001;
      var P = Lc.geometry.attributes.position;
      for (var i = 0; i < anda.length; i++) {
        var a = anda[i], r = a.r; a.d = (a.d + a.v * dt) % r.L; ponto(r, a.inv ? r.L - a.d : a.d, w2); var sg = a.inv ? -1 : 1, x = w2.x - w2.dz * a.fx, z = w2.z + w2.dx * a.fx, dx = w2.dx * sg, dz = w2.dz * sg;
        var f = Math.max(.01, Math.min(1, a.d / 9, (r.L - a.d) / 9)), u = mv[a.t].geometry.userData, cs = Math.cos(w2.sl), y = w2.y + (r.alt ? .16 : 0), sob = Math.sin(w2.sl) * sg;
        O.position.set(x, y, z); O.rotation.set(0, -Math.atan2(dz, dx), w2.sl * sg); if (f < .3) f = .0001; O.scale.set(f, f, f); O.updateMatrix(); mv[a.t].setMatrixAt(a.i, O.matrix);
        O.position.y = y + .07; O.scale.set(u.comp * 1.1 * f, 1, u.larg * 1.28 * f); O.updateMatrix(); sv.setMatrixAt(i, O.matrix);
        var m = u.frente + 7.2; O.position.set(x + dx * m, y + .12 + sob * m, z + dz * m); O.scale.set(14 * f, 1, 6.4 * f); O.updateMatrix(); fv.setMatrixAt(i, O.matrix);
        for (var k = 0; k < 4; k++) { var tr_ = k > 1, lo = tr_ ? u.tras - .1 : u.frente + .1, la = (k % 2 ? 1 : -1) * (tr_ ? u.zr : u.z); P.setXYZ(i * 4 + k, x + dx * lo - dz * la, f > .6 ? y + sob * lo + (tr_ ? u.lant : u.farol) : -50, z + dz * lo + dx * la); }
      }
      mv.forEach(function (o) { o.instanceMatrix.needsUpdate = true; }); sv.instanceMatrix.needsUpdate = fv.instanceMatrix.needsUpdate = P.needsUpdate = true;
      if (trem) { var cic = (T0 * 17) % (tr.L * 1.25); for (i = 0; i < vag; i++) { var d = cic - i * 22.5, vis = d > 0 && d < tr.L; ponto(tr, Math.max(0, Math.min(tr.L, d)), w2); O.position.set(w2.x, .6, w2.z); O.rotation.set(0, -Math.atan2(w2.dz, w2.dx), 0); O.scale.set(vis ? 21.5 : .01, vis ? 3.7 : .01, vis ? 3 : .01); O.updateMatrix(); trem.setMatrixAt(i, O.matrix); } trem.instanceMatrix.needsUpdate = true; }
    }
  };
};
