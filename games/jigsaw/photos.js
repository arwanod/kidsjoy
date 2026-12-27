// Foto keluarga untuk Jigsaw. Disimpan di perangkat (IndexedDB), tidak pernah dikirim ke mana pun.
const STORE = 'photos';
let opening = null;

function db() {
  opening ??= new Promise((ok, fail) => {
    const req = indexedDB.open('kidsjoy', 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
    req.onsuccess = () => ok(req.result);
    req.onerror = () => { opening = null; fail(req.error); };
  });
  return opening;
}
async function run(mode, action) {
  const tx = (await db()).transaction(STORE, mode);
  const req = action(tx.objectStore(STORE));
  return new Promise((ok, fail) => {
    tx.oncomplete = () => ok(req.result);
    tx.onerror = tx.onabort = () => fail(tx.error);
  });
}

export const listPhotos = () => run('readonly', (s) => s.getAll());
export const deletePhoto = (id) => run('readwrite', (s) => s.delete(id));

/** Kecilkan foto dan potong menjadi 4:3; wajah biasanya di bagian atas, jadi potongannya condong ke atas. */
export async function addPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 900;
    const k = Math.max(1200 / img.naturalWidth, 900 / img.naturalHeight);
    const w = img.naturalWidth * k;
    const h = img.naturalHeight * k;
    canvas.getContext('2d').drawImage(img, (1200 - w) / 2, (900 - h) * 0.3, w, h);
    const data = canvas.toDataURL('image/jpeg', 0.82);
    canvas.width = canvas.height = 0;
    await run('readwrite', (s) => s.add({ data }));
  } finally {
    URL.revokeObjectURL(url);
  }
}
