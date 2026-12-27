// Penyimpanan di perangkat (localStorage). Tidak ada data yang dikirim ke luar.
const PREFIX = 'kidsjoy.';

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false; // penyimpanan penuh atau mode privat: app tetap jalan
  }
}
