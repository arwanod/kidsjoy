// Panggung three.js: ukuran, cahaya, putaran animasi, dan pembersihan memori.
import * as THREE from './vendor/three.module.min.js';
export { THREE };

export function createStage(host, { fov = 40, onFrame, onResize }) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const canvas = renderer.domElement;
  canvas.className = 'stage3d';
  host.append(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  camera.position.z = 10;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9c8ff, 2.3));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.2);
  sun.position.set(-3, 6, 7);
  scene.add(sun);

  const size = { w: 1, h: 1 };
  function resize() {
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    size.w = r.width;
    size.h = r.height;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    onResize?.({ camera, ...size });
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  let raf = 0;
  let last = performance.now();
  let time = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += dt;
    onFrame?.(dt, time);
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);

  const v = new THREE.Vector3();
  return {
    scene, camera, canvas, size,
    // Posisi objek dalam piksel, relatif ke kanvas.
    toScreen(object) {
      object.getWorldPosition(v).project(camera);
      return { x: (v.x + 1) / 2 * size.w, y: (1 - v.y) / 2 * size.h };
    },
    // Panjang satu satuan dunia (di z tertentu) dalam piksel.
    unitPx(z = 0) {
      return size.h / (2 * Math.tan((camera.fov * Math.PI) / 360) * (camera.position.z - z));
    },
    destroy() {
      cancelAnimationFrame(raf);
      observer.disconnect();
      disposeTree(scene);
      renderer.dispose();
      renderer.forceContextLoss(); // iPad membatasi jumlah konteks WebGL
      canvas.remove();
    },
  };
}

export function disposeTree(root) {
  root.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.dispose(); }
  });
}

export const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...extra });
export function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  return m;
}
