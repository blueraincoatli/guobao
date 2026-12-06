import * as THREE from 'three';
export class ParticlePool {
  readonly points: THREE.Points;
  private geometry = new THREE.BufferGeometry();
  private positions: Float32Array;
  private colors: Float32Array;
  private velocity: Float32Array;
  private life: Float32Array;
  private initial: Float32Array;
  private head = 0;
  private texture: THREE.CanvasTexture;
  private material: THREE.PointsMaterial;
  constructor(private capacity = 640) {
    this.positions = new Float32Array(capacity * 3); this.colors = new Float32Array(capacity * 3);
    this.velocity = new Float32Array(capacity * 3); this.life = new Float32Array(capacity); this.initial = new Float32Array(capacity);
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 32;
    const ctx = canvas.getContext('2d')!, gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, 'white'); gradient.addColorStop(.22, '#ffffffcc'); gradient.addColorStop(1, '#ffffff00');
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 32, 32); this.texture = new THREE.CanvasTexture(canvas);
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3)); this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    this.material = new THREE.PointsMaterial({ size: .115, map: this.texture, transparent: true, opacity: .9, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false });
    this.points = new THREE.Points(this.geometry, this.material); this.points.frustumCulled = false;
  }
  emit(origin: THREE.Vector3, color: THREE.Color, count: number, seed: number, gentle = false) {
    let value = seed >>> 0;
    const random = () => { value = (Math.imul(value, 1664525) + 1013904223) >>> 0; return value / 4294967296; };
    for (let n = 0; n < count; n++) {
      const i = this.head++ % this.capacity, a = random() * Math.PI * 2, speed = (gentle ? .35 : 1.3) * (.25 + random());
      this.positions.set([origin.x, origin.y + .15, origin.z], i * 3);
      this.velocity.set([Math.cos(a) * speed, (gentle ? .5 : 1.8) + random(), Math.sin(a) * speed], i * 3);
      this.life[i] = this.initial[i] = .35 + random() * .75;
      this.colors.set([color.r, color.g, color.b], i * 3);
    }
  }
  update(dt: number) {
    let active = 0;
    for (let i = 0; i < this.capacity; i++) {
      if (this.life[i] > 0) {
        this.life[i] -= dt; active++;
        for (let axis = 0; axis < 3; axis++) this.positions[i * 3 + axis] += this.velocity[i * 3 + axis] * dt;
        this.velocity[i * 3 + 1] -= dt * 2.1;
        const fade = Math.max(0, this.life[i] / this.initial[i]);
        for (let axis = 0; axis < 3; axis++) this.colors[i * 3 + axis] *= Math.pow(fade, dt * 3);
      } else { this.positions[i * 3 + 1] = -100; }
    }
    this.geometry.attributes.position.needsUpdate = true; this.geometry.attributes.color.needsUpdate = true;
    return active;
  }
  clear() { this.life.fill(0); this.update(0); }
  dispose() { this.geometry.dispose(); this.material.dispose(); this.texture.dispose(); }
}
