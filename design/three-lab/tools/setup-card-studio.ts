import * as THREE from 'three';
import { CardDeviceFactory } from '../src/card-device';
import { CARD_ART } from '../src/card-art';
import { workshopEnvironment } from '../src/workshop-environment';

export function createStudio() {
  const renderer = new THREE.WebGLRenderer({alpha:true, antialias:true, preserveDrawingBuffer:true});
  renderer.setSize(360,504,false);
  renderer.setClearColor(0,0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  const environment = workshopEnvironment(renderer,true);
  scene.environment = environment.texture;
  scene.environmentIntensity = .95;
  const camera = new THREE.OrthographicCamera(-57,57,79.8,-79.8,.1,1000);
  camera.position.set(-47,24,400);
  camera.lookAt(0,0,0);
  const key = new THREE.DirectionalLight('#ffdfad',2.25);
  key.position.set(-460,540,640);
  const fill = new THREE.DirectionalLight('#9bcce3',.45);
  fill.position.set(400,-80,450);
  scene.add(key,fill,new THREE.HemisphereLight('#d5d0c6','#211c17',.27));
  const factory = new CardDeviceFactory();
  return {
    async render(id:string) {
      const card = window.GuobaoEngine.cards[id];
      const image = new Image();
      image.src = CARD_ART[id] || window.FlowData.cards.find(c=>c.id===id)!.art!;
      await image.decode();
      const device = factory.create({card,image,owner:0,facing:1},false);
      try {
        scene.add(device.root);
        renderer.render(scene,camera);
        return renderer.domElement.toDataURL('image/webp',.96);
      } finally { device.dispose(); }
    },
    dispose() { factory.dispose(); environment.dispose(); renderer.dispose(); }
  };
}
