// Daftar game. Menambah game baru:
// 1. buat folder games/<id>/ berisi game.js, style.css, dan thumb.svg
// 2. tambahkan satu baris di sini
// 3. tambahkan ketiga file itu ke daftar FILES di sw.js supaya bisa dimainkan offline
// 4. buat klip suara untuk kalimat dan kata barunya (lihat README)
// `music`: suasana musik latar (lihat assets/musik/index.json). Suara Huruf sengaja hening supaya bunyinya jelas.
export const GAMES = [
  { id: 'tracing', music: 'tenang', color: '#ffd45c', title: { id: 'Jejak Huruf', en: 'Letter Trace' } },
  { id: 'shapes', music: 'tenang', color: '#8fe0c8', title: { id: 'Jejak Bentuk', en: 'Shape Trace' } },
  { id: 'dots', music: 'petualangan', color: '#a9c8ff', title: { id: 'Sambung Titik', en: 'Dot to Dot' } },
  { id: 'coloring', music: 'tenang', color: '#ffb3cc', title: { id: 'Mewarnai', en: 'Coloring' }, noLevel: true },
  { id: 'maze', music: 'petualangan', color: '#b5e08a', title: { id: 'Labirin', en: 'Maze' } },
  { id: 'jigsaw', music: 'tenang', color: '#ffc58a', title: { id: 'Jigsaw', en: 'Jigsaw' } },
  { id: 'canvas', music: 'tenang', color: '#ff9fb2', title: { id: 'Kanvas Ajaib', en: 'Magic Canvas' }, noLevel: true },
  { id: 'letters', color: '#7fd4ff', title: { id: 'Suara Huruf', en: 'Letter Sounds' } },
  { id: 'counting', music: 'menu', color: '#9be08a', title: { id: 'Hitung Buah', en: 'Count the Fruit' } },
  { id: 'balloons', music: 'menu', color: '#ffb27a', title: { id: 'Pop Balon', en: 'Balloon Pop' } },
  { id: 'memory', music: 'menu', color: '#c9b0ff', title: { id: 'Kartu Memori', en: 'Memory Cards' } },
];
