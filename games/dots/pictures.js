// Gambar untuk Sambung Titik. points: titik berurutan di kotak 100 x 100; extra: hiasan setelah selesai.
const eye = (x, y, r = 3.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2b2a4c"/>`;
const smile = (x, y, w = 14) => `<path d="M${x - w / 2} ${y}q${w / 2} ${w * 0.6} ${w} 0" class="dt-line"/>`;
const star = Array.from({ length: 10 }, (_, i) => {
  const a = (i * Math.PI) / 5 - Math.PI / 2;
  const r = i % 2 ? 19 : 44;
  return [Math.round(50 + r * Math.cos(a)), Math.round(52 + r * Math.sin(a))];
});

export const PICTURES = [
  // Level 1: sampai 9 titik
  [
    { id: 'rumah', en: 'house', color: '#ffd45c', points: [[20, 90], [20, 46], [50, 12], [80, 46], [80, 90]], extra: '<path d="M20 46L50 12L80 46Z" fill="#ff7a6b"/><path d="M42 90V64h16v26z" fill="#b8794a"/><circle cx="54" cy="78" r="2" fill="#ffd45c"/>' },
    { id: 'es krim', en: 'ice cream', color: '#ffb3cc', points: [[50, 94], [26, 48], [28, 24], [50, 8], [72, 24], [74, 48]], extra: `<path d="M26 48L50 94L74 48Z" fill="#e8b06a"/><path d="M38 71L62 48M62 71L38 48" class="dt-line" style="stroke:#c98a45"/>${eye(42, 30)}${eye(58, 30)}${smile(50, 37)}` },
    { id: 'perahu', en: 'boat', color: '#ffb27a', points: [[24, 90], [10, 64], [46, 64], [46, 10], [84, 64], [92, 64], [78, 90]], extra: '<path d="M46 10L84 64H46Z" fill="#fff"/><path d="M4 92q8-7 16 0t16 0 16 0 16 0 16 0 12 0" class="dt-line" style="stroke:#1f8fe0"/>' },
    { id: 'mahkota', en: 'crown', color: '#ffd02e', points: [[16, 84], [8, 28], [31, 54], [50, 14], [69, 54], [92, 28], [84, 84]], extra: '<g fill="#ff5d73"><circle cx="50" cy="68" r="6"/><circle cx="29" cy="70" r="4"/><circle cx="71" cy="70" r="4"/></g>' },
    { id: 'mobil', en: 'car', color: '#8fd0ff', points: [[8, 72], [8, 52], [26, 48], [38, 24], [66, 24], [78, 48], [92, 54], [92, 72]], extra: '<path d="M34 47L42 31H63L71 47Z" fill="#fff"/><g fill="#2b2a4c"><circle cx="28" cy="74" r="11"/><circle cx="72" cy="74" r="11"/></g><g fill="#c8c5da"><circle cx="28" cy="74" r="4.5"/><circle cx="72" cy="74" r="4.5"/></g>' },
    { id: 'ikan', en: 'fish', color: '#ffb27a', points: [[8, 50], [26, 26], [52, 26], [70, 44], [92, 24], [92, 76], [70, 56], [52, 74], [26, 74]], extra: `${eye(26, 44)}<path d="M42 36q9 14 0 28" class="dt-line"/><path d="M12 56q6 4 11 1" class="dt-line"/>` },
    { id: 'roket', en: 'rocket', color: '#c9b0ff', points: [[36, 72], [18, 86], [34, 48], [34, 28], [50, 6], [66, 28], [66, 48], [82, 86], [64, 72]], extra: '<circle cx="50" cy="38" r="9" fill="#8fd0ff" stroke="#fff" stroke-width="3"/><path d="M40 74L50 97L60 74Z" fill="#ff8a1f"/>' },
  ],
  // Level 2: 10-14 titik
  [
    { id: 'bintang', en: 'star', color: '#ffd02e', points: star, extra: `${eye(42, 49)}${eye(58, 49)}${smile(50, 56)}` },
    { id: 'hati', en: 'heart', color: '#ff8fa3', points: [[50, 92], [22, 66], [8, 44], [12, 22], [30, 12], [50, 28], [70, 12], [88, 22], [92, 44], [78, 66]], extra: `${eye(40, 46)}${eye(60, 46)}${smile(50, 54)}` },
    { id: 'kucing', en: 'cat', color: '#ffb84d', points: [[50, 92], [26, 84], [13, 62], [15, 36], [13, 8], [36, 24], [64, 24], [87, 8], [85, 36], [87, 62], [74, 84]], extra: `${eye(35, 50, 4)}${eye(65, 50, 4)}<path d="M46 60h8l-4 5z" fill="#ff5d73"/><path d="M50 65q-5 8-11 3M50 65q5 8 11 3M24 60L8 57M24 67L9 70M76 60L92 57M76 67L91 70" class="dt-line"/>` },
    { id: 'kelinci', en: 'rabbit', color: '#e9e4f7', points: [[50, 94], [29, 86], [20, 66], [28, 46], [20, 10], [36, 7], [46, 40], [54, 40], [64, 7], [80, 10], [72, 46], [80, 66], [71, 86]], extra: `${eye(39, 62)}${eye(61, 62)}<path d="M46 70h8l-4 5z" fill="#ff8fa3"/><path d="M50 75q-4 7-9 3M50 75q4 7 9 3" class="dt-line"/>` },
    { id: 'pesawat', en: 'airplane', color: '#8fd0ff', points: [[50, 6], [58, 38], [94, 62], [94, 72], [58, 60], [56, 82], [68, 94], [32, 94], [44, 82], [42, 60], [6, 72], [6, 62], [42, 38]], extra: '<path d="M45 20q5-7 10 0v5H45z" fill="#2b2a4c"/><path d="M50 34V74" class="dt-line" style="stroke:#fff;stroke-dasharray:.1 7"/>' },
  ],
  // Level 3: 15 titik atau lebih
  [
    { id: 'pohon', en: 'tree', color: '#8fd67a', points: [[42, 94], [42, 76], [12, 76], [32, 54], [20, 54], [38, 32], [29, 32], [50, 6], [71, 32], [62, 32], [80, 54], [68, 54], [88, 76], [58, 76], [58, 94]], extra: '<path d="M42 76h16v18H42z" fill="#b8794a"/><g fill="#ff5d73"><circle cx="44" cy="62" r="4"/><circle cx="60" cy="46" r="4"/><circle cx="48" cy="28" r="4"/></g>' },
    { id: 'kupu-kupu', en: 'butterfly', color: '#8fd0ff', points: [[50, 30], [64, 10], [88, 8], [94, 32], [76, 50], [90, 66], [82, 90], [62, 86], [50, 68], [38, 86], [18, 90], [10, 66], [24, 50], [6, 32], [12, 8], [36, 10]], extra: `<g fill="#c9b0ff"><circle cx="76" cy="28" r="8"/><circle cx="24" cy="28" r="8"/><circle cx="74" cy="72" r="6"/><circle cx="26" cy="72" r="6"/></g><rect x="46" y="28" width="8" height="42" rx="4" fill="#2b2a4c"/><path d="M50 30Q46 16 40 16M50 30Q54 16 60 16" class="dt-line"/>` },
    { id: 'dinosaurus', en: 'dinosaur', color: '#8fd67a', points: [[30, 92], [28, 72], [6, 62], [28, 58], [44, 44], [56, 38], [58, 14], [74, 6], [92, 14], [94, 28], [76, 32], [74, 56], [70, 72], [70, 92], [58, 92], [56, 76], [42, 76], [42, 92]], extra: `${eye(76, 17)}<path d="M82 25q5 2 9-1" class="dt-line"/><g fill="#2fae6b"><circle cx="44" cy="56" r="4"/><circle cx="58" cy="52" r="4"/><circle cx="55" cy="66" r="4"/></g>` },
    { id: 'kastel', en: 'castle', color: '#c9b0ff', points: [[10, 92], [10, 24], [20, 24], [20, 34], [30, 34], [30, 24], [36, 24], [36, 50], [44, 50], [44, 42], [56, 42], [56, 50], [64, 50], [64, 24], [70, 24], [70, 34], [80, 34], [80, 24], [90, 24], [90, 92]], extra: '<path d="M40 92V74a10 10 0 0 1 20 0v18z" fill="#6b3fd4"/><g fill="#ffd45c"><rect x="19" y="48" width="8" height="12" rx="4"/><rect x="73" y="48" width="8" height="12" rx="4"/></g>' },
  ],
];
