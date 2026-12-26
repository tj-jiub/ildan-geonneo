// 강물. 물결은 물리(sim.js)와 같은 식을 쓴다. 하늘 비침, 햇빛 반짝임, 거품을 직접 계산한다.
import * as T from 'three'; import { WAVES } from './sim.js'; import { NOISE } from './gfx.js';
export const RINGS = 14;
// 맵마다 물빛: [깊은 색 배율, 반짝임, 거품 밝기, 얼음, 도시 불빛]
const TINT = { han: [1, 1, 1, 1, 0, 0, 1], ice: [.75, .8, .85, .5, 1, 0, .95], port: [.22, .24, .34, .16, 0, 1, .42] };
export function water(st) { const { sky, rot, SUN: sunDir, bg: bgK } = st;
  const f = v => v.toFixed(4), W = WAVES.map(([a, b, k, w, h]) => `{float c=(p.x*${f(a)}+p.y*${f(b)})*${f(k)}+t*${f(w)};h+=sin(c)*${f(h)};g+=vec2(${f(a)},${f(b)})*cos(c)*${f(k * h)};}`).join('\n');
  const u = { ...T.UniformsUtils.clone(T.UniformsLib.fog), t: { value: 0 }, tN: { value: NOISE }, tS: { value: sky }, rot: { value: rot }, sun: { value: sunDir }, bk: { value: bgK }, wc: { value: new T.Vector3(1, 1, 1) }, gl: { value: 1 }, fl: { value: 1 }, ice: { value: 0 }, city: { value: 0 }, ring: { value: Array.from({ length: RINGS }, () => new T.Vector4(0, 0, 0, 0)) } };
  const m = new T.ShaderMaterial({ uniforms: u, fog: true, vertexShader: `uniform float t;varying vec3 w;varying float far;
    #include <fog_pars_vertex>
    void main(){vec4 q=modelMatrix*vec4(position,1.);vec2 p=q.xz,g=vec2(0.);float h=0.;${W}
    far=smoothstep(60.,130.,distance(p,cameraPosition.xz));q.y+=h*(1.-far);w=q.xyz;vec4 mvPosition=viewMatrix*q;gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`, fragmentShader: `uniform float t,rot,bk,gl,fl,ice,city;uniform vec3 wc;uniform sampler2D tN,tS;uniform vec3 sun;uniform vec4 ring[${RINGS}];varying vec3 w;varying float far;
    #include <common>
    #include <fog_pars_fragment>
    vec3 skyAt(vec3 d,float l){float c=cos(rot),s=sin(rot);d=vec3(c*d.x-s*d.z,d.y,s*d.x+c*d.z);return textureLod(tS,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),l).rgb*bk;}
    vec2 gN(vec2 p){return texture2D(tN,p).rg-.5;}
    void main(){vec2 p=w.xz,g=vec2(0.);float h=0.;${W}
      float D=distance(w,cameraPosition),fa=1./(1.+D*.028);vec2 r=gN(p*.027+t*vec2(.009,.006))*.22+gN(p*vec2(.11,.16)+t*vec2(-.016,.021))*.4+gN(p*vec2(.33,.47)+t*vec2(.031,-.026))*.55*mix(.55,1.,fa)+gN(p*vec2(.9,1.25)+t*vec2(-.055,.05))*.5*fa+gN(p*vec2(2.3,3.1)+t*vec2(.09,.11))*.3*fa*fa;
      vec3 N=normalize(vec3(-g.x*(1.-far)-r.x*.42*mix(1.,.5,far),1.,-g.y*(1.-far)-r.y*.42*mix(1.,.5,far))),V=normalize(cameraPosition-w);float nv=max(dot(N,V),.02),F=.02+.98*pow(1.-nv,5.);F=mix(F,min(F,.62),.7);
      vec3 R=reflect(-V,N);R.y=abs(R.y)+.015;vec3 rf=min(skyAt(normalize(R),3.6),vec3(4.));
      if(city>0.){vec3 q=normalize(R);float a=atan(q.x,q.z),b=texture2D(tN,vec2(a*2.1,.37)).r,e=texture2D(tN,vec2(a*9.7,.61)).g;rf+=mix(vec3(1.,.55,.2),vec3(.45,.75,1.),step(.62,texture2D(tN,vec2(a*3.3,.9)).b))*pow(b,2.)*pow(e,5.)*9.*smoothstep(.34,.03,q.y);}
      vec3 deep=mix(vec3(.006,.07,.105),vec3(.01,.15,.175),clamp(h*2.2+.4+r.x*.35,0.,1.));float sc=pow(max(dot(V,-normalize(sun*vec3(1.,.2,1.))),0.),3.)*max(h+.1,0.);deep+=vec3(.02,.3,.24)*sc;
      deep*=wc;vec3 c=mix(deep*1.5,rf,F);vec3 H=normalize(V+sun);float sp=pow(max(dot(N,H),0.),520.)*11.+pow(max(dot(N,H),0.),90.)*.25;c+=vec3(1.,.93,.8)*sp*gl;
      float n1=texture2D(tN,p*.32+t*vec2(.02,-.015)).b,n2=texture2D(tN,p*.9-t*vec2(.03,.01)).a,fo=smoothstep(.15,.22,h+(n1-.5)*.1)*smoothstep(.56,.74,n2)*.35*fa;
      for(int i=0;i<${RINGS};i++){vec4 q=ring[i];if(q.w<=0.)continue;float d=distance(p,q.xy)-q.z;d+=(n1-.5)*.7;float e=smoothstep(.75,0.,abs(d))+smoothstep(.12,.0,abs(d-.75-.25*sin(t*2.+float(i))))*.5;if(q.w>1.)e+=smoothstep(q.z,0.,distance(p,q.xy))*(q.w-1.);fo=max(fo,e*min(q.w,1.)*smoothstep(.28,.62,n2*.6+n1*.4));}
      if(ice>0.){float a=texture2D(tN,p*.05).g+texture2D(tN,p*.21).r*.3,b=texture2D(tN,p*.013).b,e=abs(p.x)+(a-.6)*3.4,k=max(smoothstep(.93,.965,a)*.9,smoothstep(9.6,9.75,e)),ed=smoothstep(9.45,9.6,e)*smoothstep(10.2,9.7,e);vec4 cr=texture2D(tN,p*.09);float cl=smoothstep(.018,.0,abs(cr.r-cr.g))*.5+smoothstep(.01,.0,abs(cr.b-cr.a))*.4;
        float sn=smoothstep(.38,.62,b*.7+cr.g*.45+smoothstep(11.,30.,abs(p.x))*.35);vec3 ic=mix(vec3(.2,.34,.42)+rf*.28+cl*.35,vec3(.74,.8,.87)*(.86+.2*n1),sn);c=mix(c,ic+ed*.18,k);fo*=1.-k;}
      c=mix(c,vec3(.92,.97,1.)*(.72+.3*n2)*fl,clamp(fo,0.,.93));gl_FragColor=vec4(c,1.);
      #include <fog_fragment>
    }` });
  // 가까운 곳은 촘촘하게, 먼 곳은 넓게
  const near = new T.PlaneGeometry(150, 190, 150, 190).rotateX(-Math.PI / 2), g = new T.Group, a = new T.Mesh(near, m); a.frustumCulled = false; g.add(a); const R = 900, s = new T.Shape([[-R, -R], [R, -R], [R, R], [-R, R]].map(p => new T.Vector2(...p))); s.holes.push(new T.Path([[-74.5, -94.5], [-74.5, 94.5], [74.5, 94.5], [74.5, -94.5]].map(p => new T.Vector2(...p)))); const b = new T.Mesh(new T.ShapeGeometry(s).rotateX(-Math.PI / 2), m); b.position.y = -.02; b.frustumCulled = false; g.add(b); let k = 0;
  const look = () => { const a = TINT[st.map]; u.tS.value = st.sky; u.rot.value = st.rot; u.bk.value = st.bg; u.wc.value.set(a[0], a[1], a[2]); u.gl.value = a[3]; u.ice.value = a[4]; u.city.value = a[5]; u.fl.value = a[6] }; look();
  return { mesh: g, u, look, at(x, z, t) { g.position.set(Math.round(x), 0, Math.round(z)); u.t.value = t }, rings(list) { for (let i = 0; i < RINGS; i++) { const r = list[i], v = u.ring.value[i]; r ? v.set(...r) : v.w = 0 } } } }
