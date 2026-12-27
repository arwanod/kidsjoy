// Buah 3D dari geometri sederhana. Jari-jari sekitar 0.4 satuan.
import { THREE, mat, mesh } from '../../shared/stage3d.js';

const v2 = (pts) => pts.map(([x, y]) => new THREE.Vector2(x, y));
const smooth = (pts, n = 28) => new THREE.SplineCurve(v2(pts)).getPoints(n).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));

function leaf(color = 0x2f9e57) {
  const m = mesh(new THREE.SphereGeometry(0.13, 16, 12), mat(color), 0.13, 0.43, 0);
  m.scale.set(1.2, 0.3, 0.6);
  m.rotation.z = 0.5;
  return m;
}
const stem = () => mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.2, 8), mat(0x7a4a24), 0, 0.4, 0);

const MAKE = {
  apple() {
    const g = new THREE.Group();
    const profile = smooth([[0, -0.32], [0.14, -0.37], [0.32, -0.2], [0.41, 0.06], [0.33, 0.29], [0.15, 0.34], [0, 0.25]]);
    g.add(mesh(new THREE.LatheGeometry(profile, 32), mat(0xe5304a, { roughness: 0.3, side: THREE.DoubleSide })), stem(), leaf());
    return g;
  },
  orange() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.SphereGeometry(0.39, 32, 24), mat(0xff9417, { roughness: 0.6 })), leaf());
    return g;
  },
  strawberry() {
    const g = new THREE.Group();
    const pts = [[0, -0.42], [0.1, -0.38], [0.27, -0.1], [0.35, 0.14], [0.26, 0.29], [0, 0.31]];
    const curve = new THREE.SplineCurve(v2(pts));
    g.add(mesh(new THREE.LatheGeometry(smooth(pts), 32), mat(0xf0385c, { roughness: 0.35, side: THREE.DoubleSide })));
    const seed = new THREE.SphereGeometry(0.024, 8, 6);
    const yellow = mat(0xffe07a);
    for (let r = 0; r < 4; r++) {
      const p = curve.getPoint(0.28 + r * 0.14);
      for (let i = 0; i < 9; i++) {
        const a = ((i + (r % 2) / 2) / 9) * Math.PI * 2;
        g.add(mesh(seed, yellow, Math.sin(a) * p.x, p.y, Math.cos(a) * p.x));
      }
    }
    const green = mat(0x2f9e57);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const l = mesh(new THREE.SphereGeometry(0.12, 12, 8), green, Math.sin(a) * 0.14, 0.31, Math.cos(a) * 0.14);
      l.scale.set(0.6, 0.3, 1.35);
      l.rotation.y = a;
      g.add(l);
    }
    return g;
  },
  banana() {
    const g = new THREE.Group();
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.36, 0.22, 0), new THREE.Vector3(0, -0.42, 0), new THREE.Vector3(0.36, 0.22, 0));
    const yellow = mat(0xffd21f, { roughness: 0.5 });
    const brown = mat(0x7a5520);
    g.add(mesh(new THREE.TubeGeometry(curve, 24, 0.13, 16), yellow));
    g.add(mesh(new THREE.SphereGeometry(0.13, 16, 12), yellow, -0.36, 0.22, 0), mesh(new THREE.SphereGeometry(0.13, 16, 12), yellow, 0.36, 0.22, 0));
    g.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), brown, -0.43, 0.32, 0), mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.16, 10), brown, 0.43, 0.35, 0));
    g.children.at(-1).rotation.z = -0.6;
    g.children.forEach((c) => { c.position.multiplyScalar(0.84); c.scale.setScalar(0.84); });
    return g;
  },
};

export const FRUITS = {
  apple: { emoji: '🍎', id: 'apel', en: 'apple', many: 'apples' },
  orange: { emoji: '🍊', id: 'jeruk', en: 'orange', many: 'oranges' },
  strawberry: { emoji: '🍓', id: 'stroberi', en: 'strawberry', many: 'strawberries' },
  banana: { emoji: '🍌', id: 'pisang', en: 'banana', many: 'bananas' },
};

const cache = {};
export function makeFruit(kind) {
  cache[kind] ||= MAKE[kind]();
  return cache[kind].clone(); // bentuk dan bahan dipakai bersama
}
