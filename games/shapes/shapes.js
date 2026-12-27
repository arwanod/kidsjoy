// Garis, bentuk, dan benda untuk dijejak. Kotak 100 x 100, urut sesuai cara menggambar.
// strokes: jalur, atau [jalur, warna isi setelah selesai]; extra: hiasan yang muncul setelah selesai.
const circle = (x, y, r) => {
  const k = r * 0.552;
  return `M${x} ${y - r}C${x - k} ${y - r} ${x - r} ${y - k} ${x - r} ${y}C${x - r} ${y + k} ${x - k} ${y + r} ${x} ${y + r}`
    + `C${x + k} ${y + r} ${x + r} ${y + k} ${x + r} ${y}C${x + r} ${y - k} ${x + k} ${y - r} ${x} ${y - r}`;
};
const face = (x, y) => `<g fill="#2b2a4c"><circle cx="${x - 9}" cy="${y}" r="3"/><circle cx="${x + 9}" cy="${y}" r="3"/></g>`
  + `<path d="M${x - 8} ${y + 8}q8 9 16 0" style="stroke:#2b2a4c;stroke-width:2.6"/>`;
const wave = (y) => `M8 ${y}C15 ${y - 20} 22 ${y - 20} 29 ${y}C36 ${y + 20} 43 ${y + 20} 50 ${y}C57 ${y - 20} 64 ${y - 20} 71 ${y}C78 ${y + 20} 85 ${y + 20} 92 ${y}`;

export const LINES = [
  { id: 'garis tegak', en: 'standing lines', strokes: ['M22 14L22 86', 'M50 14L50 86', 'M78 14L78 86'] },
  { id: 'garis tidur', en: 'sleeping lines', strokes: ['M12 24L88 24', 'M12 50L88 50', 'M12 76L88 76'] },
  { id: 'garis miring', en: 'slanted lines', strokes: ['M36 14L12 86', 'M62 14L38 86', 'M88 14L64 86'] },
  { id: 'zigzag', en: 'zigzag', strokes: ['M8 44L22 18L36 44L50 18L64 44L78 18L92 44', 'M8 82L22 56L36 82L50 56L64 82L78 56L92 82'] },
  { id: 'ombak', en: 'waves', strokes: [wave(32), wave(70)] },
  { id: 'tangga', en: 'stairs', strokes: ['M10 88L10 68L30 68L30 48L50 48L50 28L70 28L70 10L90 10'] },
  { id: 'garis ikal', en: 'curly line', strokes: ['M6 64C28 64 38 52 38 40C38 24 18 24 18 40C18 56 40 64 52 60C66 56 72 48 72 38C72 24 52 24 52 40C52 56 72 66 94 62'] },
  { id: 'spiral', en: 'spiral', strokes: ['M50 50C50 42 62 42 62 52C62 66 38 66 38 50C38 30 74 30 74 52C74 80 26 80 26 50C26 16 86 16 86 52C86 78 66 92 46 90'] },
];

export const SHAPES = [
  { id: 'lingkaran', en: 'circle', strokes: [[circle(50, 50, 38), '#ffd45c']], extra: face(50, 46) },
  { id: 'persegi', en: 'square', strokes: [['M16 16L16 84L84 84L84 16L16 16', '#8fd0ff']], extra: face(50, 46) },
  { id: 'segitiga', en: 'triangle', strokes: [['M50 12L10 84L90 84L50 12', '#9be08a']], extra: face(50, 60) },
  { id: 'persegi panjang', en: 'rectangle', strokes: [['M8 26L8 74L92 74L92 26L8 26', '#ffb27a']], extra: face(50, 46) },
  { id: 'oval', en: 'oval', strokes: [['M50 22C22 22 6 34 6 50C6 66 22 78 50 78C78 78 94 66 94 50C94 34 78 22 50 22', '#c9b0ff']], extra: face(50, 46) },
  { id: 'belah ketupat', en: 'diamond', strokes: [['M50 8L14 50L50 92L86 50L50 8', '#7fe0d0']], extra: face(50, 47) },
  { id: 'hati', en: 'heart', strokes: [['M50 30C38 4 6 16 12 44C16 62 36 76 50 90C64 76 84 62 88 44C94 16 62 4 50 30', '#ff9fb2']], extra: face(50, 46) },
  { id: 'bintang', en: 'star', strokes: [['M50 8L38 38L8 40L31 60L23 90L50 73L77 90L69 60L92 40L62 38L50 8', '#ffd45c']], extra: face(50, 48) },
];

export const THINGS = [
  { id: 'rumah', en: 'house', emoji: '🏠', strokes: [['M22 46L22 90L78 90L78 46', '#ffe08a'], ['M10 46L50 10L90 46L10 46', '#ff8a7a'], ['M41 90L41 62L59 62L59 90', '#b8794a']] },
  { id: 'balon', en: 'balloon', emoji: '🎈', strokes: [['M50 64C14 52 18 8 50 8C82 8 86 52 50 64', '#ff8fa3'], 'M50 64C40 74 60 82 50 94'] },
  { id: 'matahari', en: 'sun', emoji: '☀️', strokes: [[circle(50, 50, 20), '#ffd45c'], 'M50 20L50 6', 'M76 35L88 28', 'M76 65L88 72', 'M50 80L50 94', 'M24 65L12 72', 'M24 35L12 28'], extra: face(50, 47) },
  { id: 'ikan', en: 'fish', emoji: '🐟', strokes: [['M12 50C28 16 60 20 72 50C60 80 28 84 12 50', '#ffb27a'], ['M72 50L92 26L92 74L72 50', '#ff8a5c']], extra: '<circle cx="31" cy="45" r="3.4" fill="#2b2a4c"/>' },
  { id: 'es krim', en: 'ice cream', emoji: '🍦', strokes: [['M24 44C16 4 84 4 76 44L24 44', '#ffb3cc'], ['M24 44L50 94L76 44', '#e8b06a']] },
  { id: 'payung', en: 'umbrella', emoji: '☂️', strokes: [['M10 50C12 0 88 0 90 50L10 50', '#c9b0ff'], 'M50 50L50 80C50 96 30 96 30 80'] },
  { id: 'apel', en: 'apple', emoji: '🍎', strokes: [['M50 32C36 18 12 26 14 54C16 82 36 98 50 88C64 98 84 82 86 54C88 26 64 18 50 32', '#ff7a7a'], 'M50 32C50 22 53 14 60 8'] },
  { id: 'perahu', en: 'boat', emoji: '⛵', strokes: [['M10 64L90 64L74 90L26 90L10 64', '#ffb27a'], 'M46 64L46 8', ['M46 10L82 54L46 54', '#fff']] },
  { id: 'pohon', en: 'tree', emoji: '🌳', strokes: [['M40 62L40 92L60 92L60 62', '#b8794a'], ['M30 64C6 60 8 34 26 32C30 4 70 4 74 32C92 34 94 60 70 64L30 64', '#8fd67a']] },
  { id: 'mobil', en: 'car', emoji: '🚗', strokes: [['M8 70L8 52L26 46L38 26L66 26L78 46L92 54L92 70L8 70', '#8fd0ff'], [circle(30, 72, 12), '#8d8aa8'], [circle(70, 72, 12), '#8d8aa8']] },
  { id: 'bunga', en: 'flower', emoji: '🌸', strokes: [['M50 34C26 0 74 0 50 34C84 10 84 58 50 34C74 68 26 68 50 34C16 58 16 10 50 34', '#ffb3cc'], 'M50 58L50 94', ['M50 84C56 66 74 64 82 68C76 84 62 90 50 84', '#8fd67a']], extra: '<circle cx="50" cy="34" r="7" fill="#ffd02e"/>' },
  { id: 'kupu-kupu', en: 'butterfly', emoji: '🦋', strokes: [['M50 46C42 4 4 8 10 36C13 50 36 54 50 50', '#8fd0ff'], ['M50 46C58 4 96 8 90 36C87 50 64 54 50 50', '#8fd0ff'], ['M50 52C28 54 14 68 24 82C34 94 48 76 50 60', '#c9b0ff'], ['M50 52C72 54 86 68 76 82C66 94 52 76 50 60', '#c9b0ff'], 'M50 34L50 78'] },
];
