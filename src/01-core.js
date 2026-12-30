/* ================= constants ================= */
const $ = id => document.getElementById(id);
const TAU = Math.PI * 2, MM = 96 / 25.4;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const tick = () => new Promise(r => setTimeout(r, 0));

const CDN = {
  mathjax: 'https://cdnjs.cloudflare.com/ajax/libs/mathjax/3.2.2/es5/tex-svg.js',
  jspdf: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  pdfjs: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  pdfworker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
  tesseract: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
  peerjs: 'https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.4/peerjs.min.js',
  pptx: 'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js',
  docx: 'https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.iife.js'
};
// "Sign in with GitHub" settings. Both values are public (they are shown on the GitHub App's page).
const GH_APP = { slug: 'notepad-studio-notes', clientId: 'Iv23liCocvxcffcberwC' };
// The app lives on GitHub Pages; only the small sign-in helper runs on Netlify.
const AUTH_URL = 'https://notepadstudio.netlify.app/.netlify/functions/gh-auth';
const NEW_HOME = 'https://notepad.techarcanist.com/'; // the app's home; older addresses show a notice pointing here
const OLD_HOMES = ['notepadstudio.netlify.app', 'techarcanist.com']; // earlier addresses
const SIGNIN_HOSTS = ['notepad.techarcanist.com', 'notepadstudio.netlify.app']; // addresses the sign-in helper and the GitHub App accept
const signinReady = () => !!(GH_APP.slug && GH_APP.clientId) && location.protocol === 'https:' && SIGNIN_HOSTS.includes(location.hostname);
// Integrity hashes: the browser refuses a library file if even one byte differs from the version checked here.
const SRI = {
  [CDN.mathjax]: 'sha384-KKWa9jJ1MZvssLeOoXG6FiOAZfAgmzsIIfw8BXwI9+kYm0lPCbC6yTQPBC00F1/L',
  [CDN.jspdf]: 'sha384-JcnsjUPPylna1s1fvi1u12X5qjY5OL56iySh75FdtrwhO/SWXgMjoVqcKyIIWOLk',
  [CDN.pdfjs]: 'sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e',
  [CDN.tesseract]: 'sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F',
  [CDN.peerjs]: 'sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR',
  [CDN.pptx]: 'sha384-Cck14aA9cifjYolcnjebXRfWGkz5ltHMBiG4px/j8GS+xQcb7OhNQWZYyWjQ+UwQ',
  [CDN.docx]: 'sha384-v5JwXHXYQQRi5zRcJWDssEQsr2vhTpf4uXXDq+4OV6/mtd8zOakGLqBxLpmumXKr',
  'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js': 'sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG'
};
CDN.jszip = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
const SIZES = { a5: ['A5', 148, 210], a4: ['A4', 210, 297], a3: ['A3', 297, 420], letter: ['US Letter', 215.9, 279.4], legal: ['US Legal', 215.9, 355.6], slide: ['Slide 16:9', 142.9, 254], board: ['Whiteboard', 420, 594], bigboard: ['Big whiteboard', 594, 841] };
const INF_W = 3200, INF_H = 2400;
const PAPERS = { grid: 'Graph paper (5 mm)', fine: 'Fine graph (2 mm)', dots: 'Dot grid', lined: 'Lined', narrow: 'Narrow lined', cornell: 'Cornell notes', iso: 'Isometric', music: 'Music staff', plain: 'Plain' };
const PCOLORS = { white: ['White', '#ffffff', 0], cream: ['Cream', '#fbf6e6', 0], mint: ['Mint', '#edf7f0', 0], sky: ['Sky blue', '#eef5fd', 0], chalk: ['Chalkboard', '#1f3a2f', 1], dark: ['Dark', '#17191e', 1] };
const INK = [['#111827', 'Black'], ['#1d4ed8', 'Blue'], ['#dc2626', 'Red'], ['#15803d', 'Green'], ['#ea580c', 'Orange'], ['#7c3aed', 'Purple'], ['#db2777', 'Pink'], ['#0891b2', 'Teal'], ['#facc15', 'Yellow'], ['#ffffff', 'White']];
const FONTS = { sans: ['Sans', 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'], serif: ['Serif', 'Georgia,"Times New Roman",serif'], mono: ['Mono', 'ui-monospace,Consolas,"Courier New",monospace'], hand: ['Handwriting', 'Caveat,"Segoe Print","Comic Sans MS",cursive'] };
const STICKY = { none: ['None', ''], yellow: ['Yellow', '#fff3a3'], pink: ['Pink', '#ffd6e5'], blue: ['Blue', '#d6e8ff'], green: ['Green', '#d4f5d9'], purple: ['Purple', '#e8dcff'], white: ['White card', '#ffffff'] };
const SHAPES = { rect: 'Rectangle', round: 'Rounded box', ellipse: 'Ellipse / circle', tri: 'Triangle', rtri: 'Right triangle', diamond: 'Diamond', star: 'Star', line: 'Line', arrow: 'Arrow', darrow: 'Double arrow', axes: 'X–Y axes' };
const LINEY = { line: 1, arrow: 1, darrow: 1 };
const FX0 = { bright: 100, contrast: 100, sat: 100, hue: 0, blur: 0, gray: 0, sepia: 0, invert: 0, knock: 0, opacity: 100 };
const PRESETS = {
  original: ['Original', {}], doc: ['Scanned page (black & white)', { gray: 100, contrast: 175, bright: 115 }],
  doccolor: ['Scanned page (colour)', { contrast: 150, bright: 110, sat: 115 }], board: ['Whiteboard / notes clean-up', { contrast: 160, bright: 115, knock: 45 }],
  vivid: ['Vivid', { sat: 165, contrast: 112 }], bw: ['Black & white', { gray: 100, contrast: 120 }], sepia: ['Old photo', { sepia: 85, contrast: 105 }],
  warm: ['Warm', { sepia: 25, sat: 120, bright: 104 }], cool: ['Cool', { hue: 190, sat: 80 }], invert: ['Invert (dark screenshot to light)', { invert: 100, hue: 180 }]
};
const RUNTIME = { lines: 1, live: 1, pad: 1, cl: 1, rh: 1, editCell: 1 };

const I = {
  select: '<path d="M5 3l13 7.5-5.8 1.6L9.5 18z"/><path d="M12.6 12.4l4.4 5.6"/>',
  lasso: '<path d="M8.5 15.6C5.2 14.7 3 12.4 3 9.7 3 6 7 3 12 3s9 3 9 6.7-4 6.7-9 6.7c-.9 0-1.8-.1-2.6-.3"/><circle cx="8" cy="17" r="1.9"/><path d="M8.6 18.8c.3 1.4-.4 2.4-1.9 2.7"/>',
  hand: '<path d="M8 12.5V5.5a1.5 1.5 0 013 0V11m0-.5V4a1.5 1.5 0 013 0v7m0-5a1.5 1.5 0 013 0v7c0 4.5-2.7 7-6.5 7-3 0-4.4-1.6-5.6-3.8L3.6 13a1.5 1.5 0 012.6-1.5L8 14.5"/>',
  pen: '<path d="M4 20l4.2-1L19 8.2a2 2 0 000-2.8l-.4-.4a2 2 0 00-2.8 0L5 15.8z"/><path d="M14 7l3 3"/>',
  brush: '<path d="M12 2.8l5 6.2-3 10.5h-4L7 9z"/><path d="M12 2.8V12"/><circle cx="12" cy="12.6" r="1.3"/><path d="M9.5 21.5h5"/>',
  hl: '<path d="M9.3 13.7l-4.3 4.3v2h5.2l3-3"/><path d="M9.3 13.7l8.5-8.5 3 3-8.5 8.5z"/>',
  erase: '<path d="M8 20h12"/><path d="M4.7 15.3l9-9a2 2 0 012.8 0l3.2 3.2a2 2 0 010 2.8L13 19H8.3z"/><path d="M9 11l5 5"/>',
  laser: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3.5M12 18v3.5M2.5 12H6M18 12h3.5M5.3 5.3l2.4 2.4M16.3 16.3l2.4 2.4M5.3 18.7l2.4-2.4M16.3 7.7l2.4-2.4"/>',
  shape: '<rect x="3" y="11" width="9" height="9" rx="1.2"/><circle cx="16.5" cy="7.5" r="4.5"/>',
  text: '<path d="M5 7V4.5h14V7M12 4.5v15M9 19.5h6"/>',
  sticky: '<path d="M4 4h16v10.5L14.5 20H4z"/><path d="M14 20v-6h6"/><path d="M8 9h8M8 12.5h4"/>',
  table: '<rect x="3.5" y="4.5" width="17" height="15" rx="1.5"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 4.5v15M15 4.5v15"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9.5" r="2"/><path d="M21 15.5l-5-5-9.5 9.5"/>',
  camera: '<path d="M3.5 8h3.3l2-3h6.4l2 3h3.3v11.5h-17z"/><circle cx="12" cy="13.3" r="3.6"/>',
  paste: '<rect x="5.5" y="4.5" width="13" height="16.5" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 13.5h6M9 17h3"/>',
  formula: '<path d="M18 5H6.5l6 7-6 7H18"/>',
  graph: '<path d="M4 3.5V20h16.5"/><path d="M6.5 16c2.5-8 4.8-8.5 6.8-3.5s4 4 6.2-6.5"/>',
  audio: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M8.5 21h7"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 000 11H13"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
  pages: '<rect x="4" y="3" width="11.5" height="15" rx="1.5"/><path d="M8.5 21h10a1.5 1.5 0 001.5-1.5V7.5"/>',
  book: '<path d="M4 4.5A1.5 1.5 0 015.5 3H19v15H5.5A1.5 1.5 0 004 19.5z"/><path d="M4 19.5A1.5 1.5 0 005.5 21H19v-3"/><path d="M8.5 7.5h6"/>',
  paper: '<path d="M6 3h8.5L19 7.5V21H6z"/><path d="M14 3v5h5M9 12h7M9 15.5h7"/>',
  play: '<rect x="3" y="4" width="18" height="13" rx="1.5"/><path d="M10 8l5 2.5-5 2.5zM8 21h8M12 17v4"/>',
  playa: '<path d="M7.5 4.8v14.4L19 12z"/>', pause: '<path d="M8.5 5v14M15.5 5v14"/>', rec: '<circle cx="12" cy="12" r="5.5" fill="currentColor"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
  moon: '<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  auto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17A8.5 8.5 0 0012 3.5z" fill="currentColor"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 015 .9c0 1.8-2.5 2.3-2.5 4"/><circle cx="12" cy="17.2" r=".6" fill="currentColor"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0014.5 4h-9A1.5 1.5 0 004 5.5v9A1.5 1.5 0 005.5 16H8"/>',
  trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>', drop: '<path d="M12 3.5s6 6.4 6 10.5a6 6 0 01-12 0c0-4.1 6-10.5 6-10.5z"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
  template: '<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="1"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="1"/><path d="M16.75 13.5v7M13.25 17h7"/>',
  ruler: '<path d="M3 16.5L16.5 3 21 7.5 7.5 21z"/><path d="M7 12.5l2 2M9.8 9.7l1.4 1.4M12.6 6.9l2 2M15.4 4.1l1.4 1.4"/>',
  prot: '<path d="M2.5 18.5a9.5 9.5 0 0119 0z"/><path d="M12 18.5l5-6.5M6.2 13.5l1.2 1M12 9v1.6M17.8 13.5l-1.2 1"/>',
  cloud: '<path d="M7 18.5h10.5a4 4 0 00.6-7.95A6 6 0 006.4 9.1 4.75 4.75 0 007 18.5z"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.6-3.3 3-5.2 6-5.2s5.4 1.9 6 5.2"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.4c2.4.2 4 1.8 4.5 4.6"/>',
  star: '<path d="M12 3.5l2.6 5.5 6 .7-4.4 4.1 1.2 6-5.4-3-5.4 3 1.2-6L3.4 9.7l6-.7z"/>',
  tape: '<rect x="3" y="8" width="18" height="8" rx="1.5"/><path d="M7 8l-2 8M11 8l-2 8M15 8l-2 8M19 8l-2 8"/>',
  sticker: '<path d="M4 4h16v9l-7 7H4z"/><path d="M13 20v-5a2 2 0 012-2h5"/><circle cx="9" cy="10" r="1" fill="currentColor"/><circle cx="14" cy="10" r="1" fill="currentColor"/>',
  dictate: '<rect x="9" y="3" width="6" height="10" rx="3"/><path d="M6 11a6 6 0 0012 0M12 17v3"/><path d="M4 21h4M16 21h4" opacity=".5"/>',
  speak: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/>',
  zoombox: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M8 10.5h5M10.5 8v5"/>',
  study: '<rect x="3" y="6" width="14" height="11" rx="1.5"/><path d="M7 4h12.5A1.5 1.5 0 0121 5.5V15"/><path d="M7 11.5h6"/>',
  scan: '<path d="M4 8V5.5A1.5 1.5 0 015.5 4H8M16 4h2.5A1.5 1.5 0 0120 5.5V8M20 16v2.5a1.5 1.5 0 01-1.5 1.5H16M8 20H5.5A1.5 1.5 0 014 18.5V16"/><path d="M4 12h16"/>',
  timer: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2.5M9.5 3h5"/>',
  tag: '<path d="M3.5 12.5V4.5a1 1 0 011-1h8l8 8-9 9z"/><circle cx="8" cy="8" r="1.4"/>',
  history: '<path d="M4 12a8 8 0 102.3-5.6L4 8.7"/><path d="M4 4v4.7h4.7M12 8v4l3 2"/>',
  command: '<path d="M9 6H7.5A2.5 2.5 0 1110 3.5V20.5A2.5 2.5 0 117.5 18H16.5A2.5 2.5 0 1114 20.5V3.5A2.5 2.5 0 1116.5 6H7.5"/>',
  more: '<circle cx="5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="19" cy="12" r="1.7" fill="currentColor"/>',
  stamp: '<circle cx="12" cy="12" r="8.5"/><path d="M10.4 9.2l2.1-1.6v9M10 16.6h5"/>',
  snip: '<path d="M4 8V5.5A1.5 1.5 0 015.5 4H8M16 4h2.5A1.5 1.5 0 0120 5.5V8M20 16v2.5a1.5 1.5 0 01-1.5 1.5H16M8 20H5.5A1.5 1.5 0 014 18.5V16"/><rect x="8" y="8" width="8" height="8" rx="1" stroke-dasharray="2 2"/>',
  screen: '<rect x="3" y="4.5" width="18" height="12" rx="1.5"/><path d="M8.5 20h7M12 16.5V20"/><circle cx="12" cy="10.5" r="2.4"/>',
  rect: '<rect x="4" y="6" width="16" height="12" rx="1"/>', round: '<rect x="4" y="6" width="16" height="12" rx="4"/>',
  ellipse: '<ellipse cx="12" cy="12" rx="8.5" ry="6.5"/>', tri: '<path d="M12 4.5l8.5 15h-17z"/>', rtri: '<path d="M5 4.5v15h15z"/><path d="M5 16h3v3.5"/>',
  diamond: '<path d="M12 3.5l8.5 8.5-8.5 8.5L3.5 12z"/>', star: '<path d="M12 3.5l2.6 5.5 6 .7-4.4 4.1 1.2 6-5.4-3-5.4 3 1.2-6L3.4 9.7l6-.7z"/>',
  line: '<path d="M5 19L19 5"/>', arrow: '<path d="M5 19L19 5M10.5 5H19v8.5"/>', darrow: '<path d="M5 19L19 5M10.5 5H19v8.5M13.5 19H5v-8.5"/>',
  axes: '<path d="M12 3v18M3 12h18M9.5 5.5L12 3l2.5 2.5M18.5 9.5L21 12l-2.5 2.5"/>'
};
const icon = n => '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + (I[n] || '') + '</svg>';

/* ================= languages ================= */
const LANG = (() => { try { return localStorage.getItem('np-lang') || ((navigator.language || '').toLowerCase().startsWith('hi') ? 'hi' : 'en'); } catch (_) { return 'en'; } })();
const HI = {
  'Select, move, resize, rotate': 'चुनें, खिसकाएँ, आकार बदलें, घुमाएँ', 'Lasso: draw around things to select them': 'लैसो: चुनने के लिए चीज़ों के चारों ओर घेरा बनाएँ', 'Pan the page': 'पेज खिसकाएँ',
  'Pen': 'पेन', 'Fountain pen: thicker when slow': 'फ़ाउंटेन पेन: धीरे लिखने पर मोटा', 'Highlighter': 'हाइलाइटर', 'Eraser': 'रबर', 'Shapes and lines': 'आकृतियाँ और रेखाएँ',
  'Text: click and type': 'टेक्स्ट: क्लिक करें और टाइप करें', 'Sticky note': 'स्टिकी नोट', 'Insert': 'डालें', 'Study': 'पढ़ाई', 'Voice': 'आवाज़',
  'Insert: pictures, camera, paste, table, stickers, formula, graph': 'डालें: चित्र, कैमरा, पेस्ट, तालिका, स्टिकर, सूत्र, ग्राफ़',
  'Study: tape, flashcards, zoom writing box, laser pointer': 'पढ़ाई: टेप, फ़्लैशकार्ड, ज़ूम लेखन बॉक्स, लेज़र पॉइंटर', 'Voice: record audio, voice typing, read aloud': 'आवाज़: ऑडियो रिकॉर्ड, बोलकर टाइपिंग, पढ़कर सुनाना',
  'Pictures from your device': 'आपके डिवाइस से चित्र', 'Take a photo (straightens like a scanner)': 'फ़ोटो लें (स्कैनर की तरह सीधा करता है)', 'Paste': 'पेस्ट करें', 'Table': 'तालिका',
  'Stickers and symbols': 'स्टिकर और चिह्न', 'Formula / equation': 'सूत्र / समीकरण', 'Graph plotter': 'ग्राफ़ बनाएँ', 'Study tape: cover and reveal': 'स्टडी टेप: ढकें और दिखाएँ',
  'Quiz me with flashcards': 'फ़्लैशकार्ड से अभ्यास', 'Zoom writing box': 'ज़ूम लेखन बॉक्स', 'Laser pointer': 'लेज़र पॉइंटर', 'Record audio notes': 'ऑडियो नोट रिकॉर्ड करें',
  'Voice typing': 'बोलकर टाइपिंग', 'Read typed text aloud': 'टाइप किया पाठ पढ़कर सुनाएँ',
  'Notebooks': 'नोटबुक', 'Page': 'पेज', 'Present': 'प्रस्तुत करें', 'Save / Export': 'सेव / एक्सपोर्ट', 'Focus': 'फ़ोकस', 'Cloud': 'क्लाउड', 'Sign in': 'साइन इन',
  'Synced': 'सिंक हो गया', 'Syncing…': 'सिंक हो रहा है…', 'Live': 'लाइव', 'Saved': 'सेव हो गया', 'Saving…': 'सेव हो रहा है…',
  'Your notebooks, folders and tags': 'आपकी नोटबुक, फ़ोल्डर और टैग', 'Search all notes': 'सभी नोट्स खोजें', 'Show or hide page list': 'पेज सूची दिखाएँ या छिपाएँ',
  'Previous page': 'पिछला पेज', 'Next page': 'अगला पेज', 'Add a blank page after this one': 'इसके बाद खाली पेज जोड़ें', 'Undo': 'पूर्ववत करें', 'Redo': 'फिर से करें',
  'Zoom out': 'ज़ूम घटाएँ', 'Zoom in': 'ज़ूम बढ़ाएँ', 'Fit to window': 'विंडो में फ़िट करें', 'Help and shortcuts': 'मदद और शॉर्टकट', 'Find any command': 'कोई भी कमांड खोजें',
  'Focus timer': 'फ़ोकस टाइमर', 'Present full screen': 'पूरी स्क्रीन पर प्रस्तुत करें',
  'Save this page as PDF': 'यह पेज PDF में सेव करें', 'Save all pages as PDF': 'सभी पेज PDF में सेव करें', 'Save this page as picture (PNG)': 'यह पेज चित्र (PNG) में सेव करें', 'Print…': 'प्रिंट करें…',
  'Share a view-only link…': 'केवल-देखने वाला लिंक साझा करें…', 'Export as PowerPoint (.pptx)': 'PowerPoint (.pptx) में एक्सपोर्ट करें', 'Export as Word (.docx)': 'Word (.docx) में एक्सपोर्ट करें',
  'Export as Markdown with pictures (.zip)': 'चित्रों सहित Markdown (.zip) में एक्सपोर्ट करें', 'Export all pages as pictures (.zip)': 'सभी पेज चित्रों (.zip) में एक्सपोर्ट करें',
  'Download notebook file (to share or back up)': 'नोटबुक फ़ाइल डाउनलोड करें (साझा या बैकअप के लिए)', 'Open notebook file…': 'नोटबुक फ़ाइल खोलें…', 'Import a PDF to write on…': 'लिखने के लिए PDF आयात करें…', 'Import pictures as pages…': 'चित्रों को पेज के रूप में आयात करें…',
  'Size': 'आकार', 'Opacity': 'पारदर्शिता', 'Fill': 'भराव', 'None': 'कोई नहीं', 'Light': 'हल्का', 'Solid': 'ठोस', 'Dashed': 'डैश वाली', 'Snap to grid': 'ग्रिड पर चिपकाएँ',
  'Whole strokes': 'पूरी लकीरें', 'Partial (rub out)': 'आंशिक (रगड़कर मिटाएँ)', 'Auto-shapes': 'ऑटो-आकृतियाँ', 'Ruler': 'रूलर', 'Protractor': 'चाँदा', 'Stylus only': 'केवल स्टाइलस',
  'Note': 'नोट', 'Left': 'बाएँ', 'Centre': 'बीच', 'Right': 'दाएँ', 'Pages': 'पेज', '★ Bookmarks': '★ बुकमार्क', '★ Bookmarked pages': '★ बुकमार्क किए पेज',
  'Arrange': 'व्यवस्थित करें', 'To front': 'सबसे आगे', 'Forward': 'आगे', 'Backward': 'पीछे', 'To back': 'सबसे पीछे', 'Duplicate': 'दोहराएँ', 'Lock': 'लॉक', 'Unlock': 'अनलॉक',
  'Delete': 'हटाएँ', 'Group': 'समूह बनाएँ', 'Ungroup': 'समूह तोड़ें', 'Rotate': 'घुमाएँ', 'Flip ↔': 'उलटें ↔', 'Flip ↕': 'उलटें ↕', 'Align and space': 'संरेखण और दूरी',
  'Colour': 'रंग', 'Line': 'रेखा', 'Thickness': 'मोटाई', 'Shape': 'आकृति', 'Dashed outline': 'डैश वाली रूपरेखा', 'Text': 'टेक्स्ट', 'Edit text': 'टेक्स्ट बदलें',
  'Picture': 'चित्र', 'Crop…': 'क्रॉप करें…', 'Reset all': 'सब रीसेट करें', 'Fit page width': 'पेज की चौड़ाई में फ़िट', 'Fill page': 'पूरा पेज भरें', 'Quick looks': 'झटपट रूप',
  'Adjust': 'समायोजन', 'Brightness': 'चमक', 'Contrast': 'कंट्रास्ट', 'Saturation': 'रंग गहराई', 'Hue': 'रंगत', 'Black & white': 'श्वेत-श्याम', 'Sepia': 'सीपिया', 'Invert': 'उलटे रंग',
  'Blur': 'धुंधला', 'Remove white': 'सफ़ेद हटाएँ', 'Frame': 'फ़्रेम', 'Border': 'किनारा', 'Border colour': 'किनारे का रंग', 'Round corners': 'गोल कोने', 'Drop shadow': 'परछाईं',
  'Save picture as PNG': 'चित्र PNG में सेव करें', 'Handwriting': 'लिखावट', 'Convert to text…': 'टेक्स्ट में बदलें…', 'Tidy handwriting': 'लिखावट साफ़ करें',
  'Works best with neat, printed handwriting.': 'साफ़, अलग-अलग अक्षरों वाली लिखावट पर सबसे अच्छा काम करता है।', 'Link': 'लिंक', 'No link': 'कोई लिंक नहीं', 'A web address…': 'वेब पता…',
  'Open link': 'लिंक खोलें', 'Study tape': 'स्टडी टेप', 'Reveal': 'दिखाएँ', 'Cover again': 'फिर ढकें', 'Reveal all on page': 'पेज पर सब दिखाएँ', 'Cover all on page': 'पेज पर सब ढकें',
  'Straighten (scan)…': 'सीधा करें (स्कैन)…', 'Remove background (AI)': 'बैकग्राउंड हटाएँ (AI)', 'Read text in picture': 'चित्र में लिखा पढ़ें', 'Show text in picture': 'चित्र का टेक्स्ट दिखाएँ',
  'Audio': 'ऑडियो', 'Formula': 'सूत्र', 'Edit formula…': 'सूत्र बदलें…', 'Graph': 'ग्राफ़', 'Edit graph…': 'ग्राफ़ बदलें…', 'Sticker': 'स्टिकर', 'Handwriting ': 'लिखावट',
  'Add a formula': 'सूत्र जोड़ें', 'Cancel': 'रद्द करें', 'Close': 'बंद करें', 'Done': 'हो गया', 'Plot a graph': 'ग्राफ़ बनाएँ', 'Insert graph': 'ग्राफ़ डालें', 'Crop picture': 'चित्र क्रॉप करें',
  'Apply crop': 'क्रॉप लागू करें', 'Page settings': 'पेज सेटिंग', 'Paper size': 'कागज़ का आकार', 'Orientation': 'दिशा', 'Paper style': 'कागज़ की शैली', 'Paper colour': 'कागज़ का रंग',
  'Clear this page': 'यह पेज साफ़ करें', 'Use for all pages': 'सभी पेजों पर लागू करें', 'Your notebooks': 'आपकी नोटबुक', 'New notebook': 'नई नोटबुक', 'Open': 'खोलें', 'Rename': 'नाम बदलें',
  'Folder': 'फ़ोल्डर', 'Tags': 'टैग', 'History': 'इतिहास', 'Set password': 'पासवर्ड लगाएँ', 'Search your notes': 'अपने नोट्स खोजें', 'Search all notebooks': 'सभी नोटबुक में खोजें',
  'Start a page from a template': 'टेम्पलेट से पेज शुरू करें', 'Got it': 'समझ गया', 'NotePad Studio: quick guide': 'NotePad Studio: त्वरित गाइड', 'Take the 1-minute tour': '1 मिनट का टूर लें',
  'Language': 'भाषा', 'Live session': 'लाइव सत्र', 'Start a live session': 'लाइव सत्र शुरू करें', 'Your name': 'आपका नाम', 'Study flashcards': 'फ़्लैशकार्ड से पढ़ाई', 'Start': 'शुरू करें',
  'Show answer': 'उत्तर दिखाएँ', 'Knew it': 'आता था', "Didn't know it, ask again": 'नहीं आता था, फिर पूछें', 'Study again': 'फिर से पढ़ें', 'Add a flashcard table page': 'फ़्लैशकार्ड तालिका वाला पेज जोड़ें',
  'Shuffle': 'मिलाएँ', 'Cards from': 'कार्ड यहाँ से', 'This page': 'यह पेज', 'The whole notebook': 'पूरी नोटबुक', 'Version history': 'संस्करण इतिहास',
  'Straighten a photo of a page': 'पेज की फ़ोटो सीधी करें', 'Straighten': 'सीधा करें', 'Reset corners': 'कोने रीसेट करें', 'Look': 'रूप', 'Transcript': 'प्रतिलेख', 'Transcribe': 'लिखित में बदलें',
  'Copy text': 'टेक्स्ट कॉपी करें', 'Add to page as text': 'पेज पर टेक्स्ट के रूप में जोड़ें', 'Handwriting to text': 'लिखावट से टेक्स्ट', 'Add as text below': 'नीचे टेक्स्ट के रूप में जोड़ें',
  'Replace handwriting': 'लिखावट बदलें', 'Record': 'रिकॉर्ड करें', 'Sign in to save your notes': 'अपने नोट्स सेव करने के लिए साइन इन करें', 'Already connected on another device?': 'दूसरे डिवाइस पर पहले से जुड़े हैं?',
  'Sync now': 'अभी सिंक करें', 'Disconnect': 'डिस्कनेक्ट करें', 'Open repository': 'रिपॉज़िटरी खोलें', 'Share a view-only link': 'केवल-देखने वाला लिंक साझा करें', 'Copy quick link': 'त्वरित लिंक कॉपी करें',
  'Create link with GitHub': 'GitHub से लिंक बनाएँ', 'Someone wants to join': 'कोई जुड़ना चाहता है', 'Let them in': 'आने दें', "Don't allow": 'अनुमति न दें', 'Stop timer': 'टाइमर रोकें',
  'Custom': 'अपना', 'min': 'मिनट', 'Choose rows × columns': 'पंक्तियाँ × कॉलम चुनें', 'Skip tour': 'टूर छोड़ें', 'Back': 'पीछे', 'Next': 'आगे', 'Finish': 'समाप्त', 'Step': 'चरण',
  'Nothing found': 'कुछ नहीं मिला', '1 · Create my notes repository': '1 · मेरी नोट्स रिपॉज़िटरी बनाएँ', '2 · Connect with GitHub': '2 · GitHub से जोड़ें',
  'Welcome to NotePad Studio! Want a 1-minute tour?': 'NotePad Studio में आपका स्वागत है! 1 मिनट का टूर लें?', 'Take the tour': 'टूर लें',
  'Sign in with GitHub to add more pages. It’s free, and your notes are saved privately on your own GitHub.': 'और पेज जोड़ने के लिए GitHub से साइन इन करें। यह मुफ़्त है, और आपके नोट्स आपके अपने GitHub पर निजी रूप से सेव होते हैं।',
  'Your tools': 'आपके टूल', 'Pen, fountain pen, highlighter, eraser, shapes, text and sticky notes. The three buttons at the bottom open more: Insert, Study and Voice.': 'पेन, फ़ाउंटेन पेन, हाइलाइटर, रबर, आकृतियाँ, टेक्स्ट और स्टिकी नोट। नीचे के तीन बटन और टूल खोलते हैं: डालें, पढ़ाई और आवाज़।',
  'Colours and sizes': 'रंग और आकार', 'Pick a colour and thickness here. The small round buttons are pen presets: click + to save your favourite pen.': 'यहाँ रंग और मोटाई चुनें। छोटे गोल बटन पेन प्रीसेट हैं: अपना पसंदीदा पेन सेव करने के लिए + दबाएँ।',
  'Your page': 'आपका पेज', 'Write or draw anywhere. Paste screenshots, photos or LaTeX formulas straight onto it with Ctrl+V.': 'कहीं भी लिखें या बनाएँ। Ctrl+V से स्क्रीनशॉट, फ़ोटो या LaTeX सूत्र सीधे पेस्ट करें।',
  'Pictures, camera (it straightens photos of pages), tables, stickers, formulas and graphs.': 'चित्र, कैमरा (पेज की फ़ोटो सीधी करता है), तालिका, स्टिकर, सूत्र और ग्राफ़।',
  'Study tools': 'पढ़ाई के टूल', 'Cover answers with study tape, quiz yourself with flashcards, or use the zoom box to write neatly.': 'उत्तरों को स्टडी टेप से ढकें, फ़्लैशकार्ड से अभ्यास करें, या साफ़ लिखने के लिए ज़ूम बॉक्स का उपयोग करें।',
  'Save and share': 'सेव और साझा करें', 'Everything saves by itself. From here you can export PDF, Word or PowerPoint, print, or share a view-only link.': 'सब कुछ अपने आप सेव होता है। यहाँ से PDF, Word या PowerPoint एक्सपोर्ट करें, प्रिंट करें, या केवल-देखने वाला लिंक साझा करें।',
  'Your notes everywhere': 'आपके नोट्स हर जगह', 'Sign in with GitHub (free) to save notebooks privately on your own GitHub and open them on any device.': 'नोटबुक को अपने GitHub पर निजी रूप से सेव करने और किसी भी डिवाइस पर खोलने के लिए GitHub से (मुफ़्त) साइन इन करें।',
  'Convert maths to formula…': 'गणित को सूत्र में बदलें…', 'Check the formula': 'सूत्र जाँचें',
  'Send feedback or report a bug': 'सुझाव भेजें या समस्या बताएँ', 'About': 'जानकारी', 'About NotePad Studio': 'NotePad Studio के बारे में',
  'More options': 'और विकल्प', 'Page settings (size, lines, infinite whiteboard)': 'पेज सेटिंग (आकार, लाइनें, असीमित व्हाइटबोर्ड)', 'Present full screen': 'पूरी स्क्रीन पर दिखाएँ',
  'Focus timer': 'फोकस टाइमर', 'Live session': 'लाइव सत्र', 'Find any command': 'कोई भी कमांड खोजें', 'Help, tour and shortcuts': 'मदद, टूर और शॉर्टकट',
  'Theme: Automatic': 'थीम: अपने-आप', 'Theme: Light': 'थीम: हल्की', 'Theme: Dark': 'थीम: गहरी',
  'Page settings, present, focus timer, live sessions, theme and help live here. Tip: press Ctrl+K and type what you want, like “table” or “PDF”.': 'पेज सेटिंग, प्रस्तुति, फोकस टाइमर, लाइव सत्र, थीम और मदद यहाँ हैं। सुझाव: Ctrl+K दबाएँ और जो चाहिए वह लिखें, जैसे “table” या “PDF”।',
  'Numbering: tap to place 1, 2, 3…': 'नंबरिंग: टैप करके 1, 2, 3… लगाएँ', 'Numbering': 'नंबरिंग', 'Number': 'नंबर', 'Number shape': 'नंबर का आकार', 'Next': 'अगला',
  'Uploads a copy to a secret Gist on your GitHub. Only people with the link can find it. Delete the Gist on github.com to stop sharing.': 'आपके GitHub पर एक गुप्त Gist में कॉपी अपलोड करता है। इसे सिर्फ़ लिंक वाले लोग ढूँढ सकते हैं। शेयर बंद करने के लिए github.com पर Gist हटाएँ।',
  'GitHub needs your OK before NotePad Studio can make share links. Sign in again and approve the new permission, then try once more.': 'शेयर लिंक बनाने से पहले GitHub को आपकी अनुमति चाहिए। फिर से साइन इन करें और नई अनुमति स्वीकार करें, फिर दोबारा कोशिश करें।',
  'Sign in again to allow share links': 'शेयर लिंक की अनुमति देने के लिए फिर से साइन इन करें',
  'Link ready. Copy the link above.': 'लिंक तैयार है। ऊपर से लिंक कॉपी करें।',
  'NotePad Studio has moved to notepad.techarcanist.com. To bring your notebooks: sync them with Cloud and sign in there, or download each one (Save / Export → Download notebook file) and open it there.': 'NotePad Studio अब notepad.techarcanist.com पर है। अपनी नोटबुक साथ लाने के लिए: Cloud से सिंक करें और वहाँ साइन इन करें, या हर नोटबुक डाउनलोड करें (सेव / एक्सपोर्ट → नोटबुक फ़ाइल डाउनलोड करें) और वहाँ खोलें।',
  'Go to new address': 'नए पते पर जाएँ',
  'Table added': 'तालिका जोड़ी गई', 'Only the first 500 rows and 30 columns were pasted.': 'सिर्फ़ पहली 500 पंक्तियाँ और 30 कॉलम पेस्ट हुए।',
  'The table is longer than the page. Make the text smaller, or use an infinite whiteboard.': 'तालिका पेज से लंबी है। टेक्स्ट छोटा करें, या असीमित व्हाइटबोर्ड इस्तेमाल करें।',
  'Fit': 'पूरा दिखाएँ', 'Real size': 'असली आकार', 'Zoom to box': 'बॉक्स पर ज़ूम', 'Move view': 'व्यू खिसकाएँ', 'Zoom in': 'ज़ूम इन', 'Zoom out': 'ज़ूम आउट',
  'Show the whole picture (0)': 'पूरी तस्वीर दिखाएँ (0)', 'Show the picture at its real size': 'तस्वीर को असली आकार में दिखाएँ', 'Zoom in on the crop box': 'क्रॉप बॉक्स पर ज़ूम करें',
  'Drag to move the view (or hold Space)': 'व्यू खिसकाने के लिए खींचें (या Space दबाए रखें)',
  'Top': 'ऊपर', 'Width': 'चौड़ाई', 'Height': 'ऊँचाई', 'pixels in the original picture': 'मूल तस्वीर के पिक्सेल में',
  'Drag the corners, edges or the box. Drag outside the box to draw a new one. Scroll to zoom in for precise edges; hold Space and drag to move the view. Arrow keys nudge the box one pixel (Shift: ten; Alt: resize).': 'कोनों, किनारों या बॉक्स को खींचें। नया बॉक्स बनाने के लिए बाहर खींचें। सटीक किनारों के लिए स्क्रॉल से ज़ूम करें; व्यू खिसकाने के लिए Space दबाकर खींचें। तीर कुंजियाँ बॉक्स को एक पिक्सेल खिसकाती हैं (Shift: दस; Alt: आकार बदलें)।',
  'Circle': 'गोला', 'Square': 'चौकोर', 'Just the number': 'सिर्फ़ नंबर', 'Start again from 1': 'फिर से 1 से शुरू करें', 'The next tap places number 1.': 'अगला टैप नंबर 1 लगाएगा।',
  'Shows': 'दिखाता है', 'Pick the Numbering tool (I) and tap to place the next number.': 'नंबरिंग टूल (I) चुनें और अगला नंबर लगाने के लिए टैप करें।',
  'Screenshot part of the page': 'पेज के हिस्से का स्क्रीनशॉट', 'Capture your screen or a window': 'अपनी स्क्रीन या विंडो कैप्चर करें', 'Screenshot': 'स्क्रीनशॉट',
  'Screenshot of part of the page': 'पेज के हिस्से का स्क्रीनशॉट', 'Screen capture': 'स्क्रीन कैप्चर', 'Drag a box around the part you want to capture.': 'जिस हिस्से को कैप्चर करना है, उसके चारों ओर बॉक्स खींचें।',
  'Copy': 'कॉपी करें', 'Save as picture (PNG)': 'तस्वीर के रूप में सहेजें (PNG)', 'Add to this page': 'इस पेज में जोड़ें', 'Close': 'बंद करें',
  'Copied. Paste it anywhere with Ctrl+V.': 'कॉपी हो गया। Ctrl+V से कहीं भी चिपकाएँ।', 'Copying was blocked by the browser. Use Save as picture instead.': 'ब्राउज़र ने कॉपी रोक दी। इसके बजाय तस्वीर के रूप में सहेजें।',
  'This browser cannot capture the screen. Try Chrome or Edge on a computer.': 'यह ब्राउज़र स्क्रीन कैप्चर नहीं कर सकता। कंप्यूटर पर Chrome या Edge आज़माएँ।', 'The screen could not be captured.': 'स्क्रीन कैप्चर नहीं हो सकी।',
  'Find anything': 'कुछ भी खोजें', 'Press Ctrl+K and type what you want: “table”, “PDF”, “timer”… Press ? any time for help.': 'Ctrl+K दबाएँ और जो चाहिए वह टाइप करें: “table”, “PDF”, “timer”… मदद के लिए कभी भी ? दबाएँ।'
};
const t = s => (LANG === 'hi' && HI[s]) || s;
function trStr(s) { // translate a whole string, keeping a trailing "(shortcut)" if there is one
  if (LANG !== 'hi' || !s) return s;
  const k = s.trim(); if (HI[k]) return s.replace(k, HI[k]);
  const m = k.match(/^(.*?)(\s*\([^()]*\))$/); if (m && HI[m[1]]) return HI[m[1]] + m[2];
  return s;
}
function translateTree(root) {
  if (LANG !== 'hi' || !root) return;
  if (root.nodeType === 3) { const v = trStr(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; return; }
  if (root.nodeType !== 1) return;
  ['title', 'placeholder', 'aria-label'].forEach(a => { const v = root.getAttribute && root.getAttribute(a); if (v) { const n = trStr(v); if (n !== v) root.setAttribute(a, n); } });
  root.childNodes.forEach(translateTree);
}
function startTranslation() {
  if (LANG !== 'hi') return;
  document.documentElement.lang = 'hi'; translateTree(document.body);
  new MutationObserver(ms => ms.forEach(m => {
    if (m.type === 'childList') m.addedNodes.forEach(translateTree);
    else if (m.type === 'attributes') translateTree(m.target);
  })).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['title', 'placeholder', 'aria-label'] });
}
function setLang(l) { try { localStorage.setItem('np-lang', l); } catch (_) { /* private mode */ } location.reload(); }

/* ================= helpers ================= */
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-5);
function lsGet(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* private mode */ } }
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const k in attrs || {}) {
    const v = attrs[k];
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = !!v;
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  kids.flat().forEach(c => { if (c != null && c !== false) el.append(c); });
  return el;
}
const scripts = {};
function loadScript(src) {
  if (!scripts[src]) scripts[src] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.async = true;
    if (SRI[src]) { s.integrity = SRI[src]; s.crossOrigin = 'anonymous'; }
    s.onload = res; s.onerror = () => { delete scripts[src]; rej(new Error('Could not load ' + src.split('/').pop() + '. Check your internet connection.')); };
    document.head.appendChild(s);
  });
  return scripts[src];
}
let toastT = 0;
function toast(msg, action, fn, ms) {
  $('toastt').textContent = t(msg); const b = $('toastb');
  if (action) { b.hidden = false; b.textContent = t(action); b.onclick = () => { $('toast').hidden = true; fn(); }; } else b.hidden = true;
  $('toast').hidden = false; clearTimeout(toastT);
  toastT = setTimeout(() => { $('toast').hidden = true; }, ms || (action ? 7000 : 3500));
}
function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function safeName(s) { return (s || 'notes').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 60) || 'notes'; }
function readAsDataURL(f) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(f); }); }
function loadImage(src) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('That picture could not be read.')); im.src = src; }); }
const fmtT = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* ================= storage (IndexedDB) ================= */
const DB = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('no IndexedDB'));
      const r = indexedDB.open('notepad-studio', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('books', { keyPath: 'id' });
      r.onsuccess = () => { this.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  req(mode, fn) {
    return new Promise((res, rej) => {
      if (!this.db) return rej(new Error('Storage is not available'));
      const q = fn(this.db.transaction('books', mode).objectStore('books'));
      q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
    });
  },
  put(b) { return this.req('readwrite', s => s.put(b)); },
  get(id) { return this.req('readonly', s => s.get(id)); },
  all() { return this.req('readonly', s => s.getAll()); },
  del(id) { return this.req('readwrite', s => s.delete(id)); }
};

/* ================= state ================= */
let book = null, pages = [], cur = 0;
let tool = 'pen', sel = [], drag = null, zoom = 1, fit = true, rs = 1, dpr = 1, spaceDown = false, present = false;
let view = { x: 0, y: 0, w: 1, h: 1 };
const st = {
  color: INK[0][0], alpha: 100, fill: 'none', dash: false, snap: false, emode: 'object', stylus: false, smart: false, shape: 'rect',
  tfont: lsGet('np-font') || 'sans', tsize: 22, tbold: false, tital: false, talign: 'left', textBg: 'none', stickyBg: 'yellow',
  stampN: 1, stampStyle: lsGet('np-stmstyle') || '1', stampShape: lsGet('np-stmshape') || 'circle'
};
const sizes = { pen: 3, brush: 4, hl: 18, erase: 24, shape: 3, stamp: 30 };
const SIZEKEY = { pen: 'pen', brush: 'brush', hl: 'hl', erase: 'erase', shape: 'shape', stamp: 'stamp' };
const cv = $('c'), ctx = cv.getContext('2d'), desk = $('desk'), sheet = $('sheet');
const layerScreen = document.createElement('canvas'), fastCanvas = document.createElement('canvas');
const mctx = document.createElement('canvas').getContext('2d');
const FILTER_OK = typeof document.createElement('canvas').getContext('2d').filter === 'string';
let fast = null, laser = [], laserRaf = 0, clip = null, clipN = 0;
let ed = null, hideItem = null, aMul = 1;
const inst = { ruler: null, prot: null };
let rec = null, recTimer = 0, player = null, replay = null, playTimer = 0;

const P = () => pages[cur];
function newPage(from) {
  const f = from || { w: SIZES.a4[1] * MM, h: SIZES.a4[2] * MM, paper: 'grid', pcolor: 'white' };
  const p = { id: uid(), w: f.w, h: f.h, paper: f.paper, pcolor: f.pcolor, items: [], undo: [], redo: [] };
  if (f.inf) { p.inf = true; p.w = INF_W; p.h = INF_H; }
  return p;
}
function newBook(name) {
  const now = Date.now();
  return { id: uid(), name: name || 'My notes', created: now, updated: now, folder: '', tags: [], audio: [], pages: [serPage(newPage())] };
}

/* ================= geometry ================= */
const center = it => [it.x + it.w / 2, it.y + it.h / 2];
function rotPt(p, c, a) { const s = Math.sin(a), co = Math.cos(a), dx = p[0] - c[0], dy = p[1] - c[1]; return [c[0] + dx * co - dy * s, c[1] + dx * s + dy * co]; }
const toLocal = (it, p) => it.rot ? rotPt(p, center(it), -it.rot) : p;
function corners(it) {
  const c = center(it);
  return [[it.x, it.y], [it.x + it.w, it.y], [it.x + it.w, it.y + it.h], [it.x, it.y + it.h]].map(q => it.rot ? rotPt(q, c, it.rot) : q);
}
function aabb(it) {
  const cs = corners(it), xs = cs.map(c => c[0]), ys = cs.map(c => c[1]);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}
function groupBox(list) {
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  list.forEach(it => { const a = aabb(it); b.x0 = Math.min(b.x0, a.x0); b.y0 = Math.min(b.y0, a.y0); b.x1 = Math.max(b.x1, a.x1); b.y1 = Math.max(b.y1, a.y1); });
  return b;
}
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  let t = l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0; t = clamp(t, 0, 1);
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
function inPoly(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}
function spts(it) {
  if (it.live) return it.pts;
  const sx = it.ow ? it.w / it.ow : 1, sy = it.oh ? it.h / it.oh : 1;
  return it.pts.map(q => [it.x + q[0] * sx, it.y + q[1] * sy, q[2]]);
}
function lineEnds(it) {
  const l = it.ln || [0, 0, 1, 1];
  const a = [l[0], l[1]], b = [l[2], l[3]];
  if (it.flipH) { a[0] = 1 - a[0]; b[0] = 1 - b[0]; }
  if (it.flipV) { a[1] = 1 - a[1]; b[1] = 1 - b[1]; }
  return [[it.x + a[0] * it.w, it.y + a[1] * it.h], [it.x + b[0] * it.w, it.y + b[1] * it.h]];
}
function finalizeStroke(it) {
  const pad = it.size * (it.var ? 0.9 : 0.5) + 1;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const q of it.pts) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
  x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
  it.x = x0; it.y = y0; it.w = it.ow = Math.max(1, x1 - x0); it.h = it.oh = Math.max(1, y1 - y0); it.rot = 0;
  it.pts = it.pts.map(q => it.var ? [r1(q[0] - x0), r1(q[1] - y0), Math.round((q[2] || 1) * 100) / 100] : [r1(q[0] - x0), r1(q[1] - y0)]);
  delete it.live;
}
