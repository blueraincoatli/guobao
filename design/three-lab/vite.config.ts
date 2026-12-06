import { defineConfig } from 'vite';
export default defineConfig({
  build: {
    outDir: '../flow-v1/three-lab/runtime', emptyOutDir: true,
    lib: { entry: 'src/main.ts', name: 'GuobaoThreeLab', formats: ['iife'], fileName: () => 'scene.js' },
    sourcemap: false, minify: true
  }
});
