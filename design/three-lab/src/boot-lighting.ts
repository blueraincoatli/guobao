import * as T from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

type Station = [number,number,number];

// Distances along the housings are also the shader coordinates. A travelling
// emitter therefore stays in step with the rectangular light on the hardware.
export function serviceLights(scene:T.Scene) {
  RectAreaLightUniformsLib.init();
  const chase={value:0};
  const body=new T.MeshStandardMaterial({color:0x242529,metalness:.88,roughness:.32});
  const box=new T.BoxGeometry(1,1,1);
  const panel=new T.PlaneGeometry(1,1);
  const origin=new T.Vector3();
  const worldUp=new T.Vector3(0,1,0);
  const towardLens=new T.Vector3(.06,.06,1).normalize();
  const target=new T.Vector3();
  const orientation=new T.Matrix4();
  const updates:((time:number)=>void)[]=[];
  const tangent=new T.Vector3(),normal=new T.Vector3(),up=new T.Vector3();
  function track(points:Station[],tint:number,width:number,speed:number,offset:number,power:number) {
    const path=new T.CurvePath<T.Vector3>();
    const vertices=points.map(p=>new T.Vector3(...p));
    for(let i=1;i<vertices.length;i++)path.add(new T.LineCurve3(vertices[i-1],vertices[i]));
    const length=path.getLength();
    const color=new T.Color(tint);
    let distance=0;
    for(const line of path.curves){
      const delta=line.getLength();
      line.getTangent(.5,tangent);
      normal.copy(towardLens).addScaledVector(tangent,-towardLens.dot(tangent)).normalize();
      up.crossVectors(normal,tangent);
      const bracket=new T.Group();
      bracket.position.copy(line.getPoint(.5));
      bracket.quaternion.setFromRotationMatrix(orientation.makeBasis(tangent,up,normal));
      scene.add(bracket);
      const trough=new T.Mesh(box,body);
      trough.position.z=-.074;
      trough.scale.set(delta+.05,width*2.4,.14);
      bracket.add(trough);
      const strip=new T.ShaderMaterial({
        uniforms:{clock:chase,tint:{value:color},start:{value:distance},span:{value:delta},
          run:{value:length},speed:{value:speed},offset:{value:offset}},
        vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float clock,start,span,run,speed,offset;
          void main(){
            float along=start+st.x*span;
            float tail=fract(clock*speed+offset-along/run);
            float pulse=exp(-tail*17.)+exp(-pow((1.-tail)*90.,2.));
            float pitch=along*8.;
            float aa=max(fwidth(pitch),.02);
            float lenses=mix(.52,1.,smoothstep(.03,.09+aa,min(fract(pitch),1.-fract(pitch))));
            float center=1.-smoothstep(.22,.5,abs(st.y-.5));
            gl_FragColor=vec4(tint*(.88+9.*pulse)*lenses*(.37+.63*center)+vec3(.64)*pulse*center,1.);
          }`
      });
      const emitter=new T.Mesh(panel,strip);
      emitter.scale.set(delta,width,1);bracket.add(emitter);
      const scatter=new T.ShaderMaterial({
        uniforms:strip.uniforms,vertexShader:strip.vertexShader,transparent:true,depthWrite:false,
        blending:T.AdditiveBlending,
        fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float clock,start,span,run,speed,offset;
          void main(){
            float t=fract(clock*speed+offset-(start+st.x*span)/run);
            float beam=exp(-t*17.)+exp(-pow((1.-t)*90.,2.));
            float endFade=smoothstep(0.,.42,min(st.x,1.-st.x)*span);
            float haze=exp(-6.*abs(2.*st.y-1.))*endFade*(.055+.26*beam);
            gl_FragColor=vec4(tint,haze);
          }`
      });
      const halo=new T.Mesh(panel,scatter);
      halo.position.z=.02;halo.scale.set(delta,width*14,1);bracket.add(halo);
      // Solid retention clips interrupt the diffuser at mounting intervals.
      for(let x=1.2;x<delta-.25;x+=2.6){
        const clip=new T.Mesh(box,body);
        clip.scale.set(.065,width*2.5,.085);clip.position.set(x-delta*.5,0,.016);
        bracket.add(clip);
      }
      distance+=delta;
    }
    if(!power)return;
    const head=new T.RectAreaLight(tint,power,2.05,width*2.5);
    scene.add(head);
    updates.push((time:number)=>{
      const phase=(time*speed+offset)%1;
      path.getPoint(phase,head.position);
      // CurvePath.getPoint uses arc length. Project the tangent onto the aiming
      // plane so the reflected strip rotates with its physical rail.
      const next=Math.min(phase+.001,1);
      tangent.subVectors(path.getPoint(next,target),head.position).normalize();
      normal.subVectors(head.position,origin).normalize();
      up.crossVectors(normal,tangent);
      if(up.lengthSq()<.0001)up.copy(worldUp);
      up.normalize();tangent.crossVectors(up,normal).normalize();
      head.quaternion.setFromRotationMatrix(orientation.makeBasis(tangent,up,normal));
      head.intensity=power*(.4+.6*T.MathUtils.smoothstep(Math.min(phase,1-phase),0,.075));
    });
  }
  track([[-10,4.8,-6],[-6.15,4.8,-5.1],[-5.25,3.9,-4.7],[-5.25,-1.9,-2.9],[-5.25,-2.5,1.8]],
    0x35d9f3,.092,.31,.43,55);
  track([[9.8,-3.1,-6.3],[6.08,-3.1,-4.4],[5.42,-2.45,-4.0],[5.42,2.68,-2.15],[5.42,3.14,2.25]],
    0xff4054,.079,.26,.11,52);
  track([[-9.5,4.9,-5],[-6.7,4.9,-5],[-5.9,5.65,-5],[5.4,5.65,-5],[7.1,4.15,-5]],
    0x78afde,.065,.19,.51,22);
  track([[-11,3.68,-5.3],[-2.8,3.68,-5.3],[-2.13,3.01,-5.3],[6.7,3.01,-5.3]],
    0x42c9e8,.083,.23,.69,0);
  track([[2.2,-4.37,-4.4],[4.35,-4.37,-4.4],[5.43,-3.29,-4.4],[11.5,-3.29,-4.4]],
    0xff4f61,.06,.26,.25,0);
  // An inspection bar just forward of the camera side puts a travelling
  // white reflection across the bevels, even when the backlights are occluded.
  track([[-7.4,5.4,3.25],[7.4,5.4,3.25]],0xc3e2ff,.12,.23,.18,78);
  const softbox=new T.RectAreaLight(0xd1e8ed,14,1.25,5.4);
  softbox.position.set(-2.9,.75,4.3);softbox.lookAt(-.4,-.5,0);scene.add(softbox);
  return (time:number)=>{
    chase.value=time;updates.forEach(update=>update(time));
  };
}
