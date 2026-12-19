import * as THREE from 'three';

export type LightPoint = [x: number, y: number, power: number];
export interface LightCue {
  sprite: HTMLElement;
  animation: Animation;
  kind: 'attack' | 'hit';
  source: string;
  facing: number;
  first: number;
  points: LightPoint[];
  frameMs: number;
}

const directions: Record<string, number> = {linjin:-9, baici:203, youzhun:-5, lishan:182, hongling:184, linghao:192};
const colors: Record<string, number[]> = {
  linjin:[1,.37,.065], lishan:[1,.55,.12], baici:[.19,.57,1], youzhun:[.08,.86,.82], hongling:[1,.23,.14], linghao:[.47,.87,1],
};

const material = () => new THREE.ShaderMaterial({
  depthTest:false, depthWrite:false, transparent:true, blending:THREE.CustomBlending,
  blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor,
  uniforms:{uColor:{value:new THREE.Vector3()}, uDir:{value:new THREE.Vector2()},
    uAge:{value:0}, uPower:{value:0}, uHit:{value:0}},
  vertexShader:`
    varying vec2 local;
    void main() { local = (uv - .5) * vec2(2., -2.); gl_Position = vec4(position.xy, 0., 1.); }
  `,
  fragmentShader:`
    varying vec2 local;
    uniform vec3 uColor;
    uniform vec2 uDir;
    uniform float uAge, uPower, uHit;
    float hash(vec2 p) {
      vec3 h = fract(p.xyx * .1031);
      h += dot(h, h.yzx + 33.33);
      return fract((h.x + h.y) * h.z);
    }
    float noise2(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
                 mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
    }
    float flow(vec2 p) {
      return .56*noise2(p) + .29*noise2(p*2.07+11.) + .15*noise2(p*4.31-7.);
    }
    float embers(vec2 p, float t) {
      float sum = 0.;
      for (int i=0; i<8; i++) {
        vec2 seed = vec2(float(i)+1., 17.);
        float born = .32*hash(seed);
        float life = (t-born)*1.4;
        float angle = (hash(seed+2.)-.5)*mix(1.,6.28,uHit);
        vec2 travel = vec2(cos(angle),sin(angle));
        vec2 delta = p-travel*(.05+life*(.43+.42*hash(seed+4.)));
        vec2 along = vec2(dot(delta,travel)/.035, dot(delta,vec2(-travel.y,travel.x))/.009);
        sum += exp(-dot(along,along))*smoothstep(0.,.10,life)*(1.-smoothstep(.45,1.,life));
      }
      return sum;
    }
    void main() {
      vec2 p = vec2(dot(local,uDir), dot(local,vec2(-uDir.y,uDir.x)));
      float t = uAge, r = length(p), haze, threads, core;
      if (uHit < .5) {
        float x = max(0.,p.x);
        float end = smoothstep(-.19,.03,p.x)*(1.-smoothstep(.30,.97,p.x));
        vec2 advect = vec2(p.x*4.8-t*3.4,p.y*8.5+t*.7);
        float n = flow(advect);
        float bend = (flow(vec2(p.x*4.-t*2.6,2.+t))-.5)*(.13+.43*x);
        float y = p.y-bend;
        float w = .075+.16*x;
        float plume = exp(-y*y/(w*w))*end;
        float folds = abs(y/w + (n-.52)*2.7 + .34*sin(p.x*13.-t*4.));
        float second = abs(y/w-.72 + (flow(advect*1.3+5.)-.5)*3.3);
        threads = (exp(-5.5*folds)+.58*exp(-6.*second))*end*(.25+1.1*n);
        haze = .64*plume*(.16+.94*n) + .27*exp(-12.*r*r);
        core = .88*exp(-p.x*p.x/.013-p.y*p.y/.0032);
      } else {
        float n = flow(p*4.3 + vec2(-t*1.8,t*.8));
        float radius = .13+.56*t;
        float shell = r-radius-(n-.5)*.26;
        float arc = smoothstep(.23,.64,flow(p*3.2 + vec2(.8,-t)));
        float curl = shell+.08+.09*sin(p.y*11.+n*4.-t*5.);
        threads = arc*(1.18*exp(-abs(shell)*38.)+.38*exp(-abs(curl)*35.));
        float wake = exp(-shell*shell/.025)*(.15+.85*arc);
        haze = .49*wake + exp(-r*r/(.055+.038*t))*(.14+.7*n);
        core = .60*exp(-r*r/.006)*(1.-smoothstep(.1,.77,t));
      }
      // 发射光与宽光晕分开累计。仅峰值中心稍偏白，其余区域保留底图的明暗细节。
      float edge = 1.-smoothstep(.86,1.,r);
      vec3 radiance = uColor*(1.24*haze + 1.52*threads)
                    + mix(uColor,vec3(1.),.60)*(core+.93*embers(p,t));
      vec3 emission = 1.-exp(-radiance*uPower*edge*1.24);
      float alpha = max(emission.r,max(emission.g,emission.b));
      gl_FragColor = vec4(emission,alpha);
    }
  `,
});

export class FighterLight {
  private gpu?: THREE.WebGLRenderer;
  private failed = false;
  private readonly field = material();
  private readonly mesh = new THREE.Mesh(new THREE.PlaneGeometry(2,2), this.field);
  private readonly camera = new THREE.Camera();
  private readonly cues = new Map<HTMLElement,LightCue>();
  private frame = 0;
  private lastDraw = 0;
  private strength = .7;

  constructor(private viewport: HTMLElement) { this.mesh.frustumCulled = false; }

  setViewport(viewport: HTMLElement) {
    this.cues.clear();
    this.viewport = viewport;
    if (this.gpu) {
      this.gpu.domElement.hidden = true;
      viewport.after(this.gpu.domElement);
    }
  }

  play(cue: LightCue) {
    this.cues.set(cue.sprite,cue);
    this.wake();
  }

  setStrength(value: number) {
    this.strength = value;
    if (!value && this.gpu) this.gpu.domElement.hidden = true;
    this.wake();
  }

  wake() {
    if (!this.failed && !this.frame && !document.hidden && this.strength && this.cues.size) {
      this.frame = requestAnimationFrame(this.draw);
    }
  }

  private draw = (now: number) => {
    this.frame = 0;
    for (const [sprite,cue] of this.cues) {
      if (cue.animation.playState === 'idle' || cue.animation.playState === 'finished') this.cues.delete(sprite);
    }
    if (document.hidden || !this.strength || !this.cues.size) {
      if (this.gpu) this.gpu.domElement.hidden = true;
      return;
    }
    if (now-this.lastDraw < 1000/32) { this.wake(); return; }
    this.lastDraw = now;
    if (!this.gpu) {
      try {
        this.gpu = new THREE.WebGLRenderer({alpha:true, premultipliedAlpha:true, antialias:false, depth:false, stencil:false});
      } catch { this.failed = true; return; }
      this.gpu.autoClear = false;
      this.gpu.setClearColor(0,0);
      this.gpu.domElement.className = 'fighter-light-field';
      this.gpu.domElement.setAttribute('aria-hidden','true');
      this.viewport.after(this.gpu.domElement);
    }
    const gpu = this.gpu, canvas = gpu.domElement, bounds = this.viewport.getBoundingClientRect();
    const scale = Math.min(1,1152/Math.max(1,bounds.width));
    const w = Math.max(1,Math.round(bounds.width*scale)), h = Math.max(1,Math.round(bounds.height*scale));
    if (canvas.width !== w || canvas.height !== h) gpu.setSize(w,h,false);
    canvas.style.height = bounds.height+'px';
    gpu.clear();
    let visible = false;
    for (const cue of this.cues.values()) {
      const sample = Number(cue.animation.currentTime)/cue.frameMs-cue.first, i = Math.floor(sample);
      const point = cue.points[i];
      if (!point) continue;
      const rect = cue.sprite.getBoundingClientRect();
      if (!rect.width) continue;
      const size = rect.width*(cue.kind === 'hit' ? .63 : .94);
      const x = rect.left-bounds.left + rect.width*(cue.facing < 0 ? 100-point[0] : point[0])/100;
      const y = rect.top-bounds.top + rect.height*point[1]/100;
      const angle = (directions[cue.source] ?? 0)*Math.PI/180;
      const uniforms = this.field.uniforms;
      uniforms.uDir.value.set(Math.cos(angle)*cue.facing, Math.sin(angle));
      uniforms.uColor.value.fromArray(colors[cue.source] ?? colors.linjin);
      uniforms.uAge.value = sample/cue.points.length;
      uniforms.uPower.value = this.strength*THREE.MathUtils.lerp(point[2],cue.points[i+1]?.[2] ?? 0,sample-i);
      uniforms.uHit.value = cue.kind === 'hit' ? 1 : 0;
      gpu.setViewport((x-size/2)*scale,(bounds.height-y-size/2)*scale,size*scale,size*scale);
      gpu.render(this.mesh,this.camera);
      visible = true;
    }
    canvas.hidden = !visible;
    this.wake();
  };

  dispose() {
    cancelAnimationFrame(this.frame);
    this.cues.clear();
    this.mesh.geometry.dispose();
    this.field.dispose();
    this.gpu?.dispose();
    this.gpu?.domElement.remove();
  }
}
