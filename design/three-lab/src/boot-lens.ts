import * as T from 'three';

// Keep the aperture, occlusion radius and bloom threshold in scene units/linear light.
export function bootLens(renderer:T.WebGLRenderer) {
  const hdr=renderer.extensions.has('EXT_color_buffer_float');
  const frame=new T.WebGLRenderTarget(1,1,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,samples:Math.min(2,renderer.capabilities.maxSamples),
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
  });
  const glow=new T.WebGLRenderTarget(1,1,{type:frame.texture.type,depthBuffer:false});
  glow.texture.generateMipmaps=true;glow.texture.minFilter=T.LinearMipmapLinearFilter;
  frame.texture.generateMipmaps=true;frame.texture.minFilter=T.LinearMipmapLinearFilter;
  const triangle=new T.BufferGeometry();
  triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const vertexShader='varying vec2 st; void main(){st=position.xy*.5+.5;gl_Position=vec4(position,1.0);}';
  const brightPass=new T.ShaderMaterial({
    vertexShader,depthTest:false,depthWrite:false,toneMapped:false,
    uniforms:{source:{value:frame.texture},pixel:{value:new T.Vector2()}},
    fragmentShader:`varying vec2 st;uniform sampler2D source;uniform vec2 pixel;
      void main(){vec3 sum=vec3(0.);
        for(int i=0;i<9;i++){
          vec2 p=vec2(float(i%3)-1.,float(i/3)-1.);
          vec3 c=texture2D(source,st+pixel*p*1.7).rgb;
          sum+=c*smoothstep(.78,2.8,max(c.r,max(c.g,c.b)));
        }
        gl_FragColor=vec4(sum/9.,1.);
      }`
  });
  const grade=new T.ShaderMaterial({
    vertexShader,depthWrite:false,depthTest:false,
    uniforms:{source:{value:frame.texture},depthMap:{value:frame.depthTexture},bloom:{value:glow.texture},
      pixel:{value:new T.Vector2()},projection:{value:new T.Vector2()},clip:{value:new T.Vector2()},
      focus:{value:5},aperture:{value:12},eyeFault:{value:0},time:{value:0}},
    fragmentShader:`varying vec2 st;
      uniform sampler2D source,depthMap,bloom;uniform vec2 pixel,projection,clip;
      uniform float focus,aperture,eyeFault,time;
      float depthAt(vec2 uv){
        float d=texture2D(depthMap,uv).r;
        return clip.x*clip.y/(clip.y-d*(clip.y-clip.x));
      }
      vec3 pointAt(vec2 uv,float z){return vec3((uv*2.-1.)*projection*z,-z);}
      void main(){
        // Lose horizontal sync in just a few scan bands. The optical axis
        // stays comparatively steady while the periphery slips out of register.
        vec2 eccentric=(st-.5)*2.;
        float periphery=smoothstep(.17,1.,length(eccentric));
        float moment=floor(time*19.);
        float row=floor(st.y*32.);
        float jitter=fract(sin(dot(vec2(row,moment),vec2(73.1,29.7)))*17263.23);
        float tear=(jitter-.5)*smoothstep(.62,.94,jitter)*.047;
        vec2 uv=st;
        uv.x+=eyeFault*(tear+sin(time*28.+st.y*4.)*.0023)*(periphery*.8+.27);
        uv=clamp(uv,pixel*.5,1.-pixel*.5);
        float z=depthAt(uv);
        vec3 p=pointAt(uv,z), n=normalize(cross(dFdx(p),dFdy(p))+vec3(0.,0.,1e-7));
        float coc=clamp(abs(z-focus)/z*aperture,0.,8.);
        vec3 base=texture2D(source,uv).rgb, color=base*2., halo=vec3(0.);
        float occ=0.,weight=2.;
        vec2 dir=vec2(.83,.56);
        for(int i=0;i<12;i++){
          dir=mat2(-.737,-.675,.675,-.737)*dir;
          float r=sqrt((float(i)+.5)/12.);
          vec2 tap=uv+dir*r*coc*pixel;
          float tz=depthAt(tap);
          float w=1.-smoothstep(.12,.58,abs(tz-z)/max(1.,z*.3));
          color+=textureLod(source,tap,max(0.,log2(max(coc,1.))-1.8)).rgb*w;weight+=w;
          vec2 sampleUV=uv+dir*(.043+.29*r*r)/(2.*projection*z);
          vec3 delta=pointAt(sampleUV,depthAt(sampleUV))-p;
          float len=length(delta);
          occ+=max(0.,dot(n,delta)/max(.001,len)-.095)*(1.-smoothstep(.04,.48,len));
          halo+=textureLod(bloom,uv+dir*r*pixel*10.,1.15).rgb;
        }
        color/=weight;
        if(eyeFault>.001){
          vec2 split=vec2(.003+.007*periphery,.0015*eccentric.y)*eyeFault;
          vec3 red=texture2D(source,uv+split).rgb;
          vec3 cyan=texture2D(source,uv-split*.75).rgb;
          color=mix(color,vec3(red.r,cyan.g,cyan.b),eyeFault*(.44+.52*periphery));
        }
        color*=1.-clamp(occ*.24,0.,.58);
        float luminance=dot(color,vec3(.2126,.7152,.0722));
        color*=mix(.72,1.07,smoothstep(.008,.27,luminance));
        color+=halo*(.23/12.)+textureLod(bloom,uv,3.5).rgb*.105;
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const scene=new T.Scene(),quad=new T.Mesh(triangle,brightPass),cam=new T.Camera();
  quad.frustumCulled=false;scene.add(quad);
  const size=new T.Vector2();
  return {
    draw(world:T.Scene,camera:T.PerspectiveCamera,distance:number,progress:number,time:number,eyeFault:number){
      renderer.getDrawingBufferSize(size);
      if(frame.width!==size.x || frame.height!==size.y){
        frame.setSize(size.x,size.y);glow.setSize(Math.max(1,size.x>>2),Math.max(1,size.y>>2));
        grade.uniforms.pixel.value.set(1/size.x,1/size.y);
        brightPass.uniforms.pixel.value.copy(grade.uniforms.pixel.value);
      }
      grade.uniforms.projection.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]);
      grade.uniforms.clip.value.set(camera.near,camera.far);grade.uniforms.focus.value=distance;
      grade.uniforms.time.value=time;grade.uniforms.eyeFault.value=eyeFault;
      grade.uniforms.aperture.value=T.MathUtils.lerp(14,7,progress)*Math.min(size.y/680,1.5);
      renderer.setRenderTarget(frame);renderer.render(world,camera);
      quad.material=brightPass;renderer.setRenderTarget(glow);renderer.render(scene,cam);
      quad.material=grade;renderer.setRenderTarget(null);renderer.render(scene,cam);
    },
    dispose(){triangle.dispose();grade.dispose();brightPass.dispose();glow.dispose();frame.dispose();}
  };
}
