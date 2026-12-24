// Deep pixel renderer: PBR + soft shadows at 540x960, then AO, rim, depth of field,
// haze, light shafts, bloom, filmic grade, dithered quantise and ink. Upscaled 2x.
import * as THREE from './lib/three.module.js';
export const W = 540, H = 960;
export const rng = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = x => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const back = x => { x = clamp(x); return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; };

export function createRenderer() {
  const r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(W, H, false);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const RT = (w, h, extra = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, ...extra });
  const main = RT(W, H, { depthTexture: new THREE.DepthTexture(W, H) });
  const bA = RT(W / 4, H / 4), bB = RT(W / 4, H / 4);
  const cam2 = new THREE.Camera(), tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), s2 = new THREE.Scene(); s2.add(tri);
  const vs = `varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}`;
  const pass = (mat, target) => { tri.material = mat; r.setRenderTarget(target); r.render(s2, cam2); };
  const bright = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: vs,
    fragmentShader: `uniform sampler2D t; varying vec2 u; void main(){vec3 c=texture2D(t,u).rgb;
      float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(0.95,1.8,l),1.);}` });
  const blur = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: vs,
    fragmentShader: `uniform sampler2D t; uniform vec2 d; varying vec2 u; void main(){vec3 c=texture2D(t,u).rgb*0.227;
      float w[4]=float[4](0.1945,0.1216,0.054,0.016);
      for(int i=0;i<4;i++){vec2 o=d*float(i+1); c+=(texture2D(t,u+o).rgb+texture2D(t,u-o).rgb)*w[i];} gl_FragColor=vec4(c,1.);}` });
  const fin = new THREE.ShaderMaterial({
    uniforms: { tC: { value: main.texture }, tD: { value: main.depthTexture }, tB: { value: bA.texture },
      near: { value: 1 }, far: { value: 80 }, focus: { value: 12 }, aperture: { value: 1 }, haze: { value: new THREE.Color() },
      shaft: { value: 1 }, ca: { value: 0 }, time: { value: 0 }, flash: { value: 0 } },
    vertexShader: vs,
    fragmentShader: `
    uniform sampler2D tC,tD,tB; uniform float near,far,focus,aperture,shaft,ca,time,flash; uniform vec3 haze; varying vec2 u;
    const vec2 px=vec2(1./${W}.,1./${H}.);
    float Z(vec2 p){float d=texture2D(tD,p).x*2.-1.; return 2.*near*far/(far+near-d*(far-near));}
    float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    float bayer(vec2 p){ivec2 i=ivec2(mod(p,4.0)); int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[i.x+i.y*4])+0.5)/16.0;}
    vec3 aces(vec3 x){return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.,1.);}
    void main(){
      float z=Z(u);
      // depth of field: radius grows away from the focal plane
      float coc=clamp(abs(z-focus)/focus-0.09,0.,1.)*aperture*7.;
      vec3 c=vec3(0.); float wsum=0.;
      for(int i=0;i<16;i++){float a=float(i)*2.39996; float rr=sqrt((float(i)+0.5)/16.)*coc;
        vec2 q=u+vec2(cos(a),sin(a))*rr*px; float zq=Z(q);
        float w=(zq<z-0.6 && abs(zq-focus)<1.0)?0.15:1.;   // keep sharp subject from bleeding outward
        c+=texture2D(tC,q).rgb*w; wsum+=w;}
      c/=wsum;
      if(ca>0.001){vec2 d=(u-0.5)*ca*0.02; c.r=mix(c.r,texture2D(tC,u+d).r,0.8); c.b=mix(c.b,texture2D(tC,u-d).b,0.8);}
      // ambient occlusion: darken creases where neighbours sit in front
      float ao=0.; float rot=hash(floor(u/px))*6.283;
      for(int i=0;i<12;i++){float a=float(i)*2.39996+rot; float rr=(float(i)+1.)/12.*16.;
        vec2 o=vec2(cos(a),sin(a))*rr*px; float d1=z-Z(u+o), d2=z-Z(u-o);
        if(d1>0.02&&d2>-0.02) ao+=smoothstep(0.02,0.25,(d1+d2)*0.5)*(1.-smoothstep(0.8,1.8,d1));}
      float sharp=1.-clamp(coc/3.,0.,1.);
      c*=1.-clamp(ao/12.*1.7,0.,0.65)*sharp;
      // rim from the back-left: a silhouette against something far catches light
      float zr=Z(u+vec2(-3.,2.)*px); c+=vec3(0.10,0.55,0.62)*smoothstep(0.5,2.5,zr-z)*sharp*0.55;
      // ink on real depth breaks only
      float e=0.; e=max(e,Z(u+vec2(px.x,0.))-z); e=max(e,Z(u-vec2(px.x,0.))-z); e=max(e,Z(u+vec2(0.,px.y))-z); e=max(e,Z(u-vec2(0.,px.y))-z);
      c=mix(c,vec3(0.006,0.005,0.02),smoothstep(0.12,0.3,e)*sharp*0.92);
      c=mix(c,haze,smoothstep(focus+2.,focus+22.,z)*0.85);
      // volumetric shaft from upper left
      vec2 s=u-vec2(-0.05,1.05); float ang=atan(s.y,s.x);
      float beam=pow(max(0.,sin(ang*23.+time*0.35)*sin(ang*11.-time*0.2)),2.)+0.25;
      float cone=smoothstep(0.55,0.0,abs(ang+0.95))*smoothstep(1.5,0.2,length(s));
      c+=vec3(1.0,0.72,0.42)*beam*cone*shaft*0.09*smoothstep(focus-4.,focus+6.,z);
      c+=texture2D(tB,u).rgb*0.85;
      c=aces(c*1.08);
      float l=dot(c,vec3(0.299,0.587,0.114));
      c+=vec3(-0.012,0.006,0.035)*(1.-l)+vec3(0.025,0.008,-0.02)*l;   // teal-violet shadows, warm lights
      c=mix(vec3(l),c,1.12);
      c*=1.-0.55*pow(length((u-0.5)*vec2(1.05,0.85)),2.2);
      c=pow(clamp(c,0.,1.),vec3(1./2.2));
      c=floor(c*28.+bayer(gl_FragCoord.xy))/28.;
      gl_FragColor=vec4(mix(c,vec3(1.,0.93,0.82),flash),1.);
    }` });
  return {
    canvas: r.domElement, renderer: r,
    render(scene, cam, o) {
      r.setRenderTarget(main); r.render(scene, cam);
      bright.uniforms.t.value = main.texture; pass(bright, bA);
      for (const k of [1, 2.5]) {
        blur.uniforms.t.value = bA.texture; blur.uniforms.d.value.set(k * 4 / W, 0); pass(blur, bB);
        blur.uniforms.t.value = bB.texture; blur.uniforms.d.value.set(0, k * 4 / H); pass(blur, bA);
      }
      const U = fin.uniforms; U.near.value = cam.near; U.far.value = cam.far;
      for (const k of ['focus', 'aperture', 'shaft', 'ca', 'time', 'flash']) U[k].value = o[k];
      U.haze.value.copy(o.haze); pass(fin, null);
    },
  };
}
