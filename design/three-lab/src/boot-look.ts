import * as T from 'three';

type Surface = 'case' | 'turned';
export interface BootLook {
  sky:T.DataTexture | null;
  backplate:T.Texture | null;
  finish:(material:T.MeshStandardMaterial, surface:Surface, relief:number)=>void;
  dispose:()=>void;
}

// Black conversion coating keeps a neutral body colour. The polished top
// layer reflects the bright inspection bars at grazing angles.
export function gunmetal(look:BootLook,color:number,roughness:number,relief:number,surface:Surface='case') {
  const metal=new T.MeshPhysicalMaterial({color,metalness:.9,roughness,clearcoat:.24,clearcoatRoughness:.22});
  look.finish(metal,surface,relief);
  return metal;
}

async function asset(name:string,signal:AbortSignal) {
  const response=await fetch('three-lab/assets/boot/'+name,{signal});
  if(!response.ok) throw Error('无法读取开场材质');
  return createImageBitmap(await response.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none',
    imageOrientation:name.endsWith('.jpg')?'flipY':'none'});
}

function radiance(image:ImageBitmap) {
  const canvas=document.createElement('canvas');
  canvas.width=image.width;canvas.height=image.height;
  const ctx=canvas.getContext('2d')!;
  ctx.drawImage(image,0,0);
  const bytes=ctx.getImageData(0,0,image.width,image.height).data;
  const linear=new Uint16Array(bytes.length);
  const lut=Uint16Array.from({length:256},(_,i)=>T.DataUtils.toHalfFloat((2**(16*i/255)-1)/32));
  for(let i=0;i<bytes.length;i+=4){
    linear[i]=lut[bytes[i]];linear[i+1]=lut[bytes[i+1]];linear[i+2]=lut[bytes[i+2]];linear[i+3]=0x3c00;
  }
  const map=new T.DataTexture(linear,image.width,image.height,T.RGBAFormat,T.HalfFloatType);
  map.mapping=T.EquirectangularReflectionMapping;map.colorSpace=T.LinearSRGBColorSpace;
  map.minFilter=map.magFilter=T.LinearFilter;map.flipY=true;map.needsUpdate=true;
  return map;
}

export async function loadBootLook(signal:AbortSignal,onAsset?:()=>void):Promise<BootLook> {
  const images=await Promise.all(['foundry-radiance.webp','enclosure.webp','machining.webp','service-bay.jpg']
    .map(name=>asset(name,signal).catch(()=>null).finally(onAsset)));
  const sky=images[0] && radiance(images[0]);
  function texture(image:ImageBitmap|null) {
    if(!image)return null;
    const map=new T.Texture(image);
    map.wrapS=map.wrapT=T.MirroredRepeatWrapping;map.anisotropy=4;map.needsUpdate=true;
    return map;
  }
  const casing=texture(images[1]),turned=texture(images[2]);
  const backplate=texture(images[3]);if(backplate)backplate.colorSpace=T.SRGBColorSpace;
  return {
    sky,backplate,
    finish(material,surface,relief) {
      const map=surface==='case'?casing:turned;
      if(!map)return;
      material.map=map;material.roughnessMap=map;material.bumpMap=map;material.bumpScale=relief;
      material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
          'float finishTone=texture2D(map,vMapUv).r; diffuseColor.rgb *= mix(.84,finishTone,.72);');
        shader.fragmentShader=shader.fragmentShader.replace('#include <bumpmap_pars_fragment>',
          T.ShaderChunk.bumpmap_pars_fragment.replaceAll(').x',').b'));
      };
    },
    dispose() {
      sky?.dispose();casing?.dispose();turned?.dispose();backplate?.dispose();images.forEach(i=>i?.close());
    }
  };
}
