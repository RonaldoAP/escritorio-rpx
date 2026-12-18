/* Clima: noite, dia e fim de tarde. Um conjunto de uniformes partilhado por cidade, estádio, gramado e estátua. x = norte (sol ao norte), z = leste. */
window.ARENA_CLIMA = (function (T) {
  'use strict';
  var V = function (x, y, z) { return new T.Vector3(x, y, z); };
  var M = {
    noite: { dia: 0, acesa: 1, solD: V(.52, .74, -.42), solC: V(.70, .64, .54), ambC: V(.46, .54, .66), nev: V(.043, .114, .227), alto: V(.16, .36, .66) },
    dia: { dia: 1, acesa: 0, solD: V(.52, .74, -.42), solC: V(.86, .79, .66), ambC: V(.50, .57, .68), nev: V(.74, .85, .95), alto: V(.17, .42, .78) },
    tarde: { dia: 1, acesa: .75, solD: V(.30, .36, -.88), solC: V(1.05, .60, .30), ambC: V(.44, .42, .53), nev: V(.90, .66, .50), alto: V(.26, .34, .56) }
  };
  Object.keys(M).forEach(function (k) { M[k].solD.normalize(); });
  var U = {}, a = M.noite, de = null, para = null, t = 1, nome = 'noite', ouve = [];
  ['dia', 'acesa'].forEach(function (k) { U[k] = { value: a[k] }; }); ['solD', 'solC', 'ambC', 'nev', 'alto'].forEach(function (k) { U[k] = { value: a[k].clone() }; });
  U.olho = { value: V(0, 0, 0) };
  var GLSL = 'uniform float dia,acesa;uniform vec3 solD,solC,ambC,alto,olho;\n' +
    'vec3 luzDia(vec3 n,float s){return ambC*(.80+.20*n.y)+solC*max(0.,dot(n,solD))*s;}\n' +
    // ponto do estádio (coordenadas do grupo) que o sol alcança pela abertura da cobertura
    'float solNaBoca(vec3 p){vec2 q=p.xz+solD.xz*((42.-p.y)/solD.y);return 1.-smoothstep(17.2,18.8,length(max(abs(q)-vec2(46.,29.),0.)));}\n' +
    // sombra do telhado e da fachada na esplanada
    'float solNaEsplanada(vec3 p){vec2 q=p.xz+solD.xz*((38.-p.y)/solD.y),r=p.xz+solD.xz*((14.-p.y)/solD.y);float s=smoothstep(58.,60.,length(max(abs(q)-vec2(70.,47.),0.)));return min(s,smoothstep(.985,1.01,pow(pow(abs(r.x)/128.,2.5)+pow(abs(r.y)/114.,2.5),.4)));}\n';
  function aplica(k) { ['dia', 'acesa'].forEach(function (c) { U[c].value = de[c] + (para[c] - de[c]) * k; }); ['solD', 'solC', 'ambC', 'nev', 'alto'].forEach(function (c) { U[c].value.lerpVectors(de[c], para[c], k); }); U.solD.value.normalize(); }
  return {
    U: U, GLSL: GLSL, nome: function () { return nome; }, ouvir: function (f) { ouve.push(f); f(nome); },
    // uniformes para juntar a um material
    uni: function (o) { return Object.assign(o || {}, { dia: U.dia, acesa: U.acesa, solD: U.solD, solC: U.solC, ambC: U.ambC, alto: U.alto, olho: U.olho }); },
    mudar: function (n, ja) { if (!M[n]) return; de = { dia: U.dia.value, acesa: U.acesa.value }; ['solD', 'solC', 'ambC', 'nev', 'alto'].forEach(function (c) { de[c] = U[c].value.clone(); }); if (de.dia < .01) de.solD.copy(M[n].solD); para = M[n]; nome = n; t = ja ? 1 : 0; if (ja) aplica(1); ouve.forEach(function (f) { f(n); }); },
    quadro: function (dt, cam) { if (cam) U.olho.value.copy(cam.position); if (t >= 1 || !para) return; t = Math.min(1, t + dt / 1.3); aplica(t * t * (3 - 2 * t)); },
    // sombra projetada no chão: achata a própria malha na direção do sol
    sombra: function (ge, corpo, y, alt, inst) {
      var m = new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: T.NotEqualStencilFunc, stencilZPass: T.ReplaceStencilOp, uniforms: this.uni(), vertexShader: 'uniform vec3 solD;' + (inst || '') + 'varying float d;void main(){vec3 p=position;' + (corpo || '') + 'float h=max(0.,p.y+' + alt.toFixed(1) + ');p.xz-=solD.xz*(h/solD.y);p.y=' + (y - alt).toFixed(3) + ';vec4 w=modelMatrix*vec4(p,1.);d=length(w.xyz-cameraPosition);gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'uniform float dia;varying float d;void main(){gl_FragColor=vec4(.03,.06,.12,.46*dia*(1.-smoothstep(1200.,2600.,d)));}' });
      var o = new T.Mesh(ge, m); o.frustumCulled = false; o.renderOrder = -20; var self = this; o.onBeforeRender = function () { }; ouve.push(function () { o.visible = nome !== 'noite'; }); o.visible = nome !== 'noite'; return o;
    }
  };
})(THREE);
