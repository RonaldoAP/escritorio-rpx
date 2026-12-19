/* Efeitos de imagem: brilho que vaza dos refletores, névoa de luz e cor de transmissão. A cena é desenhada na tela, copiada e somada aos borrões. */
window.CriarEfeitos = function (T, ren, celular) {
  'use strict';
  var W = 0, H = 0, orig = null, rts = [], ligado = true, zero = new T.Vector2(0, 0), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), ce = new T.Scene(), VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
  var mat = function (un, fs) { return new T.ShaderMaterial({ uniforms: un, vertexShader: VS, fragmentShader: 'varying vec2 u;' + fs, depthTest: false, depthWrite: false, toneMapped: false }); };
  var mClaro = mat({ t: { value: null }, p: { value: new T.Vector2() }, dia: window.ARENA_CLIMA.U.dia }, 'uniform sampler2D t;uniform vec2 p;uniform float dia;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i-(i/2)*2)*2.-1.,float(i/2)*2.-1.);vec3 q=texture2D(t,u+o*p).rgb;float l=max(q.r,max(q.g,q.b));c+=q*smoothstep(mix(.80,.93,dia),1.05,l);}gl_FragColor=vec4(c*.25,1.);}');
  var mBorra = mat({ t: { value: null }, d: { value: new T.Vector2() } }, 'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.1964;c+=(texture2D(t,u+d*1.41).rgb+texture2D(t,u-d*1.41).rgb)*.2969;c+=(texture2D(t,u+d*3.29).rgb+texture2D(t,u-d*3.29).rgb)*.0945;c+=(texture2D(t,u+d*5.18).rgb+texture2D(t,u-d*5.18).rgb)*.0104;gl_FragColor=vec4(c,1.);}');
  var mFim = mat({ t: { value: null }, a: { value: null }, b: { value: null }, dia: window.ARENA_CLIMA.U.dia, p: { value: new T.Vector2() }, k: { value: 1 } }, 'uniform sampler2D t,a,b;uniform float dia,k;uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb;vec3 v=(texture2D(t,u+vec2(p.x,0.)).rgb+texture2D(t,u-vec2(p.x,0.)).rgb+texture2D(t,u+vec2(0.,p.y)).rgb+texture2D(t,u-vec2(0.,p.y)).rgb)*.25;c=max(vec3(0.),c+(c-v)*.28);' +
    'vec3 A=texture2D(a,u).rgb,B=texture2D(b,u).rgb;vec3 l=A*.34+B*vec3(.62,.72,.92);c=1.-(1.-min(c,1.))*(1.-min(l*mix(1.,.45,dia)*k,vec3(.92)));float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,1.07);c=mix(c,c*c*(3.-2.*c),.20);c*=mix(vec3(.985,1.,1.03),vec3(1.02,1.,.975),smoothstep(.15,.85,g));vec2 q=u-.5;c*=1.-.34*dot(q,q);c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.;gl_FragColor=vec4(c,1.);}');
  var quad = new T.Mesh(new T.PlaneGeometry(2, 2), mClaro); quad.frustumCulled = false; ce.add(quad);
  function passa(m, alvo) { quad.material = m; ren.setRenderTarget(alvo); ren.render(ce, cam); }
  function mede() {
    var v = ren.getDrawingBufferSize(new T.Vector2()); if (v.x === W && v.y === H) return; W = v.x; H = v.y; if (orig) orig.dispose(); rts.forEach(function (r) { r.dispose(); });
    orig = new T.FramebufferTexture(W, H, T.RGBAFormat); orig.minFilter = orig.magFilter = T.LinearFilter; var n = celular ? 5 : 4, o = { depthBuffer: false }, f = function (d) { return new T.WebGLRenderTarget(Math.max(2, W / d | 0), Math.max(2, H / d | 0), o); }; rts = [f(n), f(n), f(n * 5), f(n * 5)];
  }
  function borra(a, b, n) { for (var i = 0; i < n; i++) { mBorra.uniforms.t.value = a.texture; mBorra.uniforms.d.value.set(1 / a.width, 0); passa(mBorra, b); mBorra.uniforms.t.value = b.texture; mBorra.uniforms.d.value.set(0, 1 / a.height); passa(mBorra, a); } }
  function aplica() {
    if (!ligado) return; mede(); var ac = ren.autoClear; ren.autoClear = false; ren.copyFramebufferToTexture(zero, orig);
    mClaro.uniforms.t.value = orig; mClaro.uniforms.p.value.set(1 / W, 1 / H); passa(mClaro, rts[0]); borra(rts[0], rts[1], 1); mBorra.uniforms.t.value = rts[0].texture; mBorra.uniforms.d.value.set(1 / rts[0].width, 1 / rts[0].height); passa(mBorra, rts[2]); borra(rts[2], rts[3], 2);
    mFim.uniforms.t.value = orig; mFim.uniforms.a.value = rts[0].texture; mFim.uniforms.b.value = rts[2].texture; mFim.uniforms.p.value.set(1 / W, 1 / H); passa(mFim, null); ren.autoClear = ac;
  }
  return { aplica: aplica, ligar: function (v) { ligado = v; }, ligado: function () { return ligado; } };
};
