import * as THREE from 'three';

/** 共享的细磨砂与加工纹；纹理保留CPU源，图形上下文恢复后可重新上传。 */
export class GunmetalMaterials {
  readonly textures: THREE.DataTexture[] = [];
  private roughness: THREE.DataTexture;
  private normal: THREE.DataTexture;

  private static pixels: {rough:Uint8Array; normals:Uint8Array}|undefined;
  constructor(){
    const size=256;
    const pixels=GunmetalMaterials.pixels ??= GunmetalMaterials.generatePixels(size);
    this.roughness=this.texture(pixels.rough,size);
    this.normal=this.texture(pixels.normals,size);
  }
  private static generatePixels(size:number) {
    const height = new Float32Array(size * size), rough = new Uint8Array(size * size * 4);
    let seed = 7319;
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = y * size + x, grain = random();
      height[i] = grain * .35 + Math.sin(y * 1.6) * .12 + Math.sin(x * .07 + y * .2) * .03;
      const value = Math.round(184 + grain * 36 + Math.sin(y * 1.6) * 5);
      rough.set([value, value, value, 255], i * 4);
    }
    const normals = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const dx = height[y * size + (x + 1) % size] - height[y * size + (x + size - 1) % size];
      const dy = height[((y + 1) % size) * size + x] - height[((y + size - 1) % size) * size + x];
      const n = new THREE.Vector3(-dx, -dy, 1).normalize();
      normals.set([Math.round(n.x * 127 + 128), Math.round(n.y * 127 + 128), Math.round(n.z * 127 + 128), 255], (y * size + x) * 4);
    }
    return {rough,normals};
  }
  private texture(data: Uint8Array, size: number) {
    const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(5, 5);
    texture.magFilter = THREE.LinearFilter; texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true; texture.needsUpdate = true; this.textures.push(texture); return texture;
  }
  make(color = '#303234', roughness = .83, metalness?:number) {
    const exposed=metalness===undefined&&roughness<.65;
    const base=new THREE.Color(color);if(exposed)base.lerp(new THREE.Color('#8c9297'),.65);
    return new THREE.MeshStandardMaterial({ color:base, metalness:metalness??(exposed?.87:.12), roughness, roughnessMap: this.roughness, normalMap: this.normal, normalScale: new THREE.Vector2(.085, .085) });
  }
  dispose() { this.textures.forEach(texture => texture.dispose()); }
}
