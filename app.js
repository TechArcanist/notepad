/* NotePad Studio: free notes and whiteboard. MIT licence. */
/* Built from src/ by build.mjs. Edit the files in src/, then run: npm run build */
(function () {
'use strict';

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

/* ================= drawing items ================= */
function rrPath(g, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function drawItem(g, it) {
  g.save();
  if (it.rot) { const c = center(it); g.translate(c[0], c[1]); g.rotate(it.rot); g.translate(-c[0], -c[1]); }
  if ((it.flipH || it.flipV) && (it.k === 'image' || (it.k === 'shape' && !LINEY[it.shape]))) {
    const c = center(it); g.translate(c[0], c[1]); g.scale(it.flipH ? -1 : 1, it.flipV ? -1 : 1); g.translate(-c[0], -c[1]);
  }
  if (it.k === 'stroke') drawStroke(g, it);
  else if (it.k === 'shape') drawShape(g, it);
  else if (it.k === 'text') drawText(g, it);
  else if (it.k === 'image') drawImg(g, it);
  else if (it.k === 'table') drawTable(g, it);
  else if (it.k === 'tape') drawTape(g, it);
  else if (it.k === 'badge') drawBadge(g, it);
  g.restore();
}
/* numbering markers: 1, 2, 3 / A, B, C / i, ii, iii … */
function numLabel(style, n) {
  n = Math.max(1, Math.floor(n) || 1);
  if (style === 'A' || style === 'a') { let s = '', k = n; while (k > 0) { k--; s = String.fromCharCode(65 + k % 26) + s; k = Math.floor(k / 26); } return style === 'a' ? s.toLowerCase() : s; }
  if (style === 'i') { const R = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]; let s = '', k = n; for (const [v, r] of R) while (k >= v) { s += r; k -= v; } return s; }
  if (style === 'q') return 'Q' + n;
  if (style === 'step') return 'Step ' + n;
  return String(n);
}
const badgeMeasure = document.createElement('canvas').getContext('2d');
function badgeFont(it) { return '700 ' + Math.round(it.h * (it.bs === 'plain' ? 0.78 : 0.56)) + 'px system-ui,sans-serif'; }
function sizeBadge(it, d) { // keep the centre, set height d and fit the width to the label
  const cx = it.x + it.w / 2, cy = it.y + it.h / 2; it.h = d;
  badgeMeasure.font = badgeFont(it);
  const tw = badgeMeasure.measureText(it.label || '').width;
  it.w = Math.max(d, tw + d * (it.bs === 'plain' ? 0.2 : 0.62));
  it.x = cx - it.w / 2; it.y = cy - it.h / 2;
}
function lightColor(c) { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return false; const v = parseInt(m[1], 16); return (0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) > 170; }
function drawBadge(g, it) {
  const { x, y, w, h } = it, c = it.color || '#2563eb';
  g.globalAlpha = aMul; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = badgeFont(it);
  if (it.bs === 'plain') { g.fillStyle = c; g.fillText(it.label, x + w / 2, y + h / 2 + h * 0.04); g.textAlign = 'left'; return; }
  g.fillStyle = c; g.beginPath();
  if (it.bs === 'square') rrPath(g, x, y, w, h, h * 0.18); else rrPath(g, x, y, w, h, h / 2);
  g.fill();
  g.fillStyle = lightColor(c) ? '#111827' : '#ffffff';
  g.fillText(it.label, x + w / 2, y + h / 2 + h * 0.04); g.textAlign = 'left';
}
function drawTape(g, it) {
  const { x, y, w, h } = it, c = it.color || '#f59e0b';
  g.globalAlpha = aMul;
  if (it.open) { // revealed: just a faint outline so you know where it was
    g.fillStyle = c; g.globalAlpha = 0.08 * aMul; g.fillRect(x, y, w, h);
    g.globalAlpha = aMul; g.strokeStyle = c; g.lineWidth = 1.5; g.setLineDash([6, 4]); g.strokeRect(x, y, w, h); g.setLineDash([]);
    return;
  }
  g.fillStyle = c; g.beginPath(); rrPath(g, x, y, w, h, 3); g.fill();
  g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 6; g.beginPath();
  for (let d = -h; d < w; d += 16) { g.moveTo(x + d, y + h); g.lineTo(x + d + h, y); }
  g.stroke(); g.restore();
  if (w > 70 && h > 18) { g.fillStyle = 'rgba(255,255,255,.9)'; g.font = '600 ' + Math.min(14, h * 0.5) + 'px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('tap to reveal', x + w / 2, y + h / 2); g.textAlign = 'left'; }
}
function drawStroke(g, it) {
  const p = spts(it); if (!p.length) return;
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (it.erase) { g.globalCompositeOperation = 'destination-out'; g.strokeStyle = g.fillStyle = '#000'; }
  else {
    g.strokeStyle = g.fillStyle = it.color;
    if (it.hl) { g.globalAlpha = 0.38 * aMul; g.globalCompositeOperation = 'multiply'; }
    else g.globalAlpha = (it.alpha == null ? 100 : it.alpha) / 100 * aMul;
  }
  const w = it.size;
  if (p.length === 1 || (p.length === 2 && dist(p[0], p[1]) < 0.5)) {
    g.beginPath(); g.arc(p[0][0], p[0][1], w * (it.var ? (p[0][2] || 1) : 1) / 2, 0, TAU); g.fill(); return;
  }
  if (it.var) {
    for (let i = 1; i < p.length; i++) {
      g.lineWidth = Math.max(0.3, w * ((p[i - 1][2] || 1) + (p[i][2] || 1)) / 2);
      g.beginPath(); g.moveTo(p[i - 1][0], p[i - 1][1]); g.lineTo(p[i][0], p[i][1]); g.stroke();
    }
    return;
  }
  g.lineWidth = w; g.beginPath(); g.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
  g.lineTo(p[p.length - 1][0], p[p.length - 1][1]); g.stroke();
}
function arrowHead(g, a, b, size) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.max(9, size * 3.6);
  g.beginPath(); g.moveTo(b[0], b[1]);
  g.lineTo(b[0] - L * Math.cos(ang - 0.42), b[1] - L * Math.sin(ang - 0.42));
  g.lineTo(b[0] - L * Math.cos(ang + 0.42), b[1] - L * Math.sin(ang + 0.42));
  g.closePath(); g.fill();
}
function drawShape(g, it) {
  const { x, y, w, h } = it, s = it.shape;
  g.lineWidth = it.size; g.strokeStyle = g.fillStyle = it.color; g.lineJoin = 'round'; g.lineCap = 'round';
  g.globalAlpha = (it.alpha == null ? 100 : it.alpha) / 100 * aMul;
  if (it.dash) g.setLineDash([it.size * 3 + 2, it.size * 2 + 3]);
  if (LINEY[s]) {
    const [a, b] = lineEnds(it); const L = Math.max(9, it.size * 3.6) * 0.8;
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), len = dist(a, b);
    const tr = s !== 'line' && len > L ? L : 0, tl = s === 'darrow' && len > 2 * L ? L : 0;
    g.beginPath(); g.moveTo(a[0] + Math.cos(ang) * tl, a[1] + Math.sin(ang) * tl); g.lineTo(b[0] - Math.cos(ang) * tr, b[1] - Math.sin(ang) * tr); g.stroke();
    g.setLineDash([]);
    if (s !== 'line') arrowHead(g, a, b, it.size);
    if (s === 'darrow') arrowHead(g, b, a, it.size);
    return;
  }
  if (s === 'axes') {
    g.setLineDash([]);
    const cx = x + w / 2, cy = y + h / 2, L = Math.max(8, it.size * 3.5);
    g.beginPath(); g.moveTo(x, cy); g.lineTo(x + w - L * 0.7, cy); g.moveTo(cx, y + h); g.lineTo(cx, y + L * 0.7); g.stroke();
    arrowHead(g, [x, cy], [x + w, cy], it.size); arrowHead(g, [cx, y + h], [cx, y], it.size);
    const step = 5 * MM, tk = Math.max(3, it.size * 1.5);
    g.lineWidth = Math.max(1, it.size * 0.6); g.beginPath();
    for (let v = cx + step; v < x + w - L; v += step) { g.moveTo(v, cy - tk); g.lineTo(v, cy + tk); }
    for (let v = cx - step; v > x + 2; v -= step) { g.moveTo(v, cy - tk); g.lineTo(v, cy + tk); }
    for (let v = cy - step; v > y + L; v -= step) { g.moveTo(cx - tk, v); g.lineTo(cx + tk, v); }
    for (let v = cy + step; v < y + h - 2; v += step) { g.moveTo(cx - tk, v); g.lineTo(cx + tk, v); }
    g.stroke();
    g.font = 'italic ' + Math.max(12, it.size * 4 + 8) + 'px Georgia,serif'; g.textBaseline = 'alphabetic';
    g.fillText('x', x + w - 10, cy + tk + 18); g.fillText('y', cx + tk + 6, y + 14); g.fillText('0', cx - tk - 14, cy + tk + 16);
    return;
  }
  g.beginPath();
  if (s === 'rect') g.rect(x, y, w, h);
  else if (s === 'round') rrPath(g, x, y, w, h, Math.min(w, h) * 0.18);
  else if (s === 'ellipse') g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, TAU);
  else if (s === 'tri') { g.moveTo(x + w / 2, y); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); }
  else if (s === 'rtri') { g.moveTo(x, y); g.lineTo(x, y + h); g.lineTo(x + w, y + h); g.closePath(); }
  else if (s === 'diamond') { g.moveTo(x + w / 2, y); g.lineTo(x + w, y + h / 2); g.lineTo(x + w / 2, y + h); g.lineTo(x, y + h / 2); g.closePath(); }
  else if (s === 'star') {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.42 : 1;
      const px = x + w / 2 + Math.cos(a) * w / 2 * rr, py = y + h / 2 + Math.sin(a) * h / 2 * rr + h * 0.06;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath();
  }
  if (it.fill && it.fill !== 'none') { g.save(); if (it.fill === 'light') g.globalAlpha *= 0.2; g.fill(); g.restore(); }
  g.stroke();
  if (s === 'rtri') { g.setLineDash([]); const m = Math.min(w, h, 60) * 0.18; g.lineWidth = Math.max(1, it.size * 0.7); g.beginPath(); g.moveTo(x, y + h - m); g.lineTo(x + m, y + h - m); g.lineTo(x + m, y + h); g.stroke(); }
}

/* text layout shared by text boxes and table cells */
function wrapLines(text, maxw) {
  const out = [];
  String(text).split('\n').forEach(par => {
    let line = '';
    par.split(' ').forEach(word => {
      while (mctx.measureText(word).width > maxw && word.length > 1) {
        let n = word.length; while (n > 1 && mctx.measureText((line ? line + ' ' : '') + word.slice(0, n)).width > maxw) n--;
        if (n <= 1 && line) { out.push(line); line = ''; continue; }
        out.push((line ? line + ' ' : '') + word.slice(0, n)); line = ''; word = word.slice(n);
      }
      const t = line ? line + ' ' + word : word;
      if (line && mctx.measureText(t).width > maxw) { out.push(line); line = word; } else line = t;
    });
    out.push(line);
  });
  return out;
}
function fontOf(it) { return (it.italic ? 'italic ' : '') + (it.bold ? '700 ' : '400 ') + it.size + 'px ' + (FONTS[it.font] || FONTS.sans)[1]; }
function hasBg(it) { return it.bg && it.bg !== 'none' && STICKY[it.bg]; }
function layText(it) {
  mctx.font = fontOf(it);
  const pad = hasBg(it) ? Math.round(it.size * 0.55) : 0;
  it.lines = wrapLines(it.text, Math.max(10, it.w - pad * 2)); it.pad = pad;
  it.h = it.lines.length * it.size * 1.3 + pad * 2;
}
function drawText(g, it) {
  layText(it); g.globalAlpha = aMul;
  if (hasBg(it)) {
    g.save(); g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = 10; g.shadowOffsetY = 3;
    g.fillStyle = STICKY[it.bg][1]; g.beginPath(); rrPath(g, it.x, it.y, it.w, it.h, 4); g.fill(); g.restore();
  }
  g.fillStyle = it.color; g.font = fontOf(it); g.textBaseline = 'top';
  const lh = it.size * 1.3, pad = it.pad;
  g.textAlign = it.align || 'left';
  const tx = it.align === 'center' ? it.x + it.w / 2 : it.align === 'right' ? it.x + it.w - pad : it.x + pad;
  it.lines.forEach((l, i) => g.fillText(l, tx, it.y + pad + i * lh + it.size * 0.12));
  if (it.link || autoLink(it)) {
    g.strokeStyle = it.color; g.lineWidth = Math.max(1, it.size / 14); g.beginPath();
    it.lines.forEach((l, i) => {
      const lw = g.measureText(l).width, y = it.y + pad + i * lh + it.size * 1.12;
      const x0 = it.align === 'center' ? tx - lw / 2 : it.align === 'right' ? tx - lw : tx;
      g.moveTo(x0, y); g.lineTo(x0 + lw, y);
    });
    g.stroke();
  }
  g.textAlign = 'left';
}

/* tables */
function tableFont(it, head) { return (head ? '700 ' : '400 ') + it.size + 'px ' + (FONTS[it.font] || FONTS.sans)[1]; }
function layTable(it) {
  const pad = it.size * 0.45, lh = it.size * 1.3; let H = 0;
  it.cl = []; it.rh = []; it.pad = pad;
  for (let r = 0; r < it.rows; r++) {
    mctx.font = tableFont(it, r === 0 && it.head);
    const row = []; let mh = 1;
    for (let c = 0; c < it.cols; c++) {
      const lines = wrapLines(String((it.cells[r] && it.cells[r][c]) || ''), Math.max(4, it.cw[c] * it.w - 2 * pad));
      row.push(lines); mh = Math.max(mh, lines.length);
    }
    it.cl.push(row);
    const rh = Math.max(mh * lh + 2 * pad, it.minRow || 0); it.rh.push(rh); H += rh;
  }
  it.h = H;
}
function cellRect(it, r, c) {
  let x = it.x, y = it.y;
  for (let i = 0; i < c; i++) x += it.cw[i] * it.w;
  for (let i = 0; i < r; i++) y += it.rh[i];
  return { x, y, w: it.cw[c] * it.w, h: it.rh[r] };
}
function cellAt(it, p) {
  layTable(it); const q = toLocal(it, p);
  if (q[0] < it.x || q[0] > it.x + it.w || q[1] < it.y || q[1] > it.y + it.h) return null;
  let x = it.x, c = 0; while (c < it.cols - 1 && q[0] > x + it.cw[c] * it.w) { x += it.cw[c] * it.w; c++; }
  let y = it.y, r = 0; while (r < it.rows - 1 && q[1] > y + it.rh[r]) { y += it.rh[r]; r++; }
  return [r, c];
}
function drawTable(g, it) {
  layTable(it); g.globalAlpha = aMul;
  const lh = it.size * 1.3, pad = it.pad;
  g.fillStyle = '#ffffff'; g.fillRect(it.x, it.y, it.w, it.h);
  if (it.head && it.rh.length) { g.fillStyle = it.hbg || '#e6edfb'; g.fillRect(it.x, it.y, it.w, it.rh[0]); }
  g.textBaseline = 'top'; g.fillStyle = it.color;
  let y = it.y;
  for (let r = 0; r < it.rows; r++) {
    g.font = tableFont(it, r === 0 && it.head);
    let x = it.x;
    for (let c = 0; c < it.cols; c++) {
      if (!(it.editCell && it.editCell[0] === r && it.editCell[1] === c))
        it.cl[r][c].forEach((l, i) => g.fillText(l, x + pad, y + pad + i * lh + it.size * 0.12));
      x += it.cw[c] * it.w;
    }
    y += it.rh[r];
  }
  g.strokeStyle = it.bcolor || '#64748b'; g.lineWidth = 1; g.beginPath();
  y = it.y; for (let r = 1; r < it.rows; r++) { y += it.rh[r - 1]; g.moveTo(it.x, y); g.lineTo(it.x + it.w, y); }
  let x = it.x; for (let c = 1; c < it.cols; c++) { x += it.cw[c - 1] * it.w; g.moveTo(x, it.y); g.lineTo(x, it.y + it.h); }
  g.stroke(); g.lineWidth = 1.6; g.strokeRect(it.x, it.y, it.w, it.h);
}
function lay(it) { if (it.k === 'text') layText(it); else if (it.k === 'table') layTable(it); }

/* images: cache of decoded images and of cropped + filtered versions */
const imgCache = new Map(), procCache = new Map(), srcIds = new Map();
let srcN = 0;
function getImg(src) {
  let im = imgCache.get(src);
  if (!im) { im = new Image(); im.onload = () => { endFast(); redraw(); thumbSoon(); }; im.src = src; imgCache.set(src, im); }
  return im.complete && im.naturalWidth ? im : null;
}
function filterStr(fx) {
  if (!fx) return '';
  const a = [];
  if (fx.bright !== 100) a.push('brightness(' + fx.bright + '%)');
  if (fx.contrast !== 100) a.push('contrast(' + fx.contrast + '%)');
  if (fx.sat !== 100) a.push('saturate(' + fx.sat + '%)');
  if (fx.hue) a.push('hue-rotate(' + fx.hue + 'deg)');
  if (fx.gray) a.push('grayscale(' + fx.gray + '%)');
  if (fx.sepia) a.push('sepia(' + fx.sepia + '%)');
  if (fx.invert) a.push('invert(' + fx.invert + '%)');
  if (fx.blur) a.push('blur(' + fx.blur + 'px)');
  return a.join(' ');
}
function processed(it) {
  const im = getImg(it.src); if (!im) return null;
  const fx = it.fx ? Object.assign({}, FX0, it.fx) : null, cr = it.crop;
  const f = filterStr(fx), knock = fx && fx.knock > 0;
  if (!f && !knock && !cr) return im;
  if (!srcIds.has(it.src)) srcIds.set(it.src, ++srcN);
  const key = srcIds.get(it.src) + '|' + f + '|' + (knock ? fx.knock : 0) + '|' + (cr ? [cr.x, cr.y, cr.w, cr.h].join(',') : '');
  let c = procCache.get(key); if (c) return c;
  const sx = cr ? cr.x : 0, sy = cr ? cr.y : 0, sw = cr ? cr.w : im.naturalWidth, sh = cr ? cr.h : im.naturalHeight;
  c = document.createElement('canvas'); c.width = Math.max(1, Math.round(sw)); c.height = Math.max(1, Math.round(sh));
  const g = c.getContext('2d', { willReadFrequently: knock || (!FILTER_OK && !!f) });
  if (f && FILTER_OK) g.filter = f;
  g.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
  g.filter = 'none';
  if ((f && !FILTER_OK) || knock) pixelOps(g, c, fx, f && !FILTER_OK, knock);
  if (procCache.size > 60) procCache.delete(procCache.keys().next().value);
  procCache.set(key, c); return c;
}
function pixelOps(g, c, fx, manual, knock) {
  let d; try { d = g.getImageData(0, 0, c.width, c.height); } catch (_) { return; }
  const a = d.data, br = fx.bright / 100, ct = fx.contrast / 100, sa = fx.sat / 100, gr = fx.gray / 100, se = fx.sepia / 100, iv = fx.invert / 100;
  const thr = 255 - fx.knock * 1.6, soft = 28;
  for (let i = 0; i < a.length; i += 4) {
    let r = a[i], gg = a[i + 1], b = a[i + 2];
    if (manual) {
      r *= br; gg *= br; b *= br;
      r = (r - 128) * ct + 128; gg = (gg - 128) * ct + 128; b = (b - 128) * ct + 128;
      let l = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
      r = l + (r - l) * sa; gg = l + (gg - l) * sa; b = l + (b - l) * sa;
      l = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
      r += (l - r) * gr; gg += (l - gg) * gr; b += (l - b) * gr;
      if (se) { const sr = r * .393 + gg * .769 + b * .189, sg = r * .349 + gg * .686 + b * .168, sb = r * .272 + gg * .534 + b * .131; r += (sr - r) * se; gg += (sg - gg) * se; b += (sb - b) * se; }
      if (iv) { r += (255 - 2 * r) * iv; gg += (255 - 2 * gg) * iv; b += (255 - 2 * b) * iv; }
      a[i] = r; a[i + 1] = gg; a[i + 2] = b;
    }
    if (knock) {
      const l = (a[i] + a[i + 1] + a[i + 2]) / 3;
      if (l >= thr) a[i + 3] = 0; else if (l > thr - soft) a[i + 3] = a[i + 3] * (thr - l) / soft;
    }
  }
  g.putImageData(d, 0, 0);
}
function drawImg(g, it) {
  const c = processed(it), { x, y, w, h } = it, rad = it.radius ? Math.min(w, h) * it.radius / 200 : 0;
  if (!c) { g.fillStyle = '#e5e7eb'; g.fillRect(x, y, w, h); return; }
  g.globalAlpha = ((it.fx && it.fx.opacity != null) ? it.fx.opacity : 100) / 100 * aMul;
  if (it.shadow) {
    g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 16; g.shadowOffsetY = 5; g.fillStyle = '#fff';
    g.beginPath(); rrPath(g, x, y, w, h, rad); g.fill(); g.restore();
  }
  if (rad) { g.save(); g.beginPath(); rrPath(g, x, y, w, h, rad); g.clip(); g.drawImage(c, x, y, w, h); g.restore(); }
  else g.drawImage(c, x, y, w, h);
  if (it.border) { g.lineWidth = it.border; g.strokeStyle = it.bcolor || '#111827'; g.beginPath(); rrPath(g, x, y, w, h, rad); g.stroke(); }
}

/* ================= paper (only the visible part is drawn) ================= */
function paintPaper(g, pg, k, v) {
  const pc = PCOLORS[pg.pcolor] || PCOLORS.white, dark = pc[2], W = pg.w, H = pg.h;
  const X0 = Math.max(0, v.x), Y0 = Math.max(0, v.y), X1 = Math.min(W, v.x + v.w), Y1 = Math.min(H, v.y + v.h);
  g.fillStyle = pc[1]; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  const minor = dark ? 'rgba(255,255,255,.10)' : '#dbe6f6', major = dark ? 'rgba(255,255,255,.22)' : '#a9c3e8';
  const red = dark ? 'rgba(255,120,120,.45)' : '#f0a3a3', hair = Math.max(0.6, 1 / k);
  const lines = (color, width, fn) => { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); fn(); g.stroke(); };
  const vl = (s, e, maj) => { for (let i = Math.max(0, Math.floor(X0 / s)); i * s <= X1; i++) if (!e || (i % e === 0) === maj) { g.moveTo(i * s, Y0); g.lineTo(i * s, Y1); } };
  const hl = (s, e, maj) => { for (let i = Math.max(0, Math.floor(Y0 / s)); i * s <= Y1; i++) if (!e || (i % e === 0) === maj) { g.moveTo(X0, i * s); g.lineTo(X1, i * s); } };
  const p = pg.paper;
  if (p === 'grid' || p === 'fine') {
    const s = p === 'grid' ? 5 * MM : 2 * MM, e = p === 'grid' ? 2 : 5;
    lines(minor, hair, () => { vl(s, e, false); hl(s, e, false); });
    lines(major, hair * 1.2, () => { vl(s, e, true); hl(s, e, true); });
  } else if (p === 'dots') {
    g.fillStyle = major; const s = 5 * MM, r = Math.max(0.9, 1.3 / Math.sqrt(k));
    for (let x = Math.max(1, Math.ceil(X0 / s)) * s; x < W && x <= X1 + s; x += s)
      for (let y = Math.max(1, Math.ceil(Y0 / s)) * s; y < H && y <= Y1 + s; y += s) g.fillRect(x - r, y - r, r * 2, r * 2);
  } else if (p === 'lined' || p === 'narrow' || p === 'cornell') {
    const s = (p === 'narrow' ? 6.5 : p === 'cornell' ? 7.5 : 8) * MM, top = (p === 'cornell' ? 30 : 25) * MM;
    const bottom = p === 'cornell' ? H - 50 * MM : H - 10 * MM;
    lines(major, hair * 1.1, () => { for (let i = Math.max(0, Math.floor((Y0 - top) / s)), y = top + i * s; y <= Math.min(bottom, Y1); i++, y = top + i * s) { g.moveTo(X0, y); g.lineTo(X1, y); } });
    if (p === 'cornell') {
      lines(red, Math.max(1, 1.4 / k), () => { const cx = W * 0.3; g.moveTo(cx, top - s); g.lineTo(cx, bottom); g.moveTo(0, top - s); g.lineTo(W, top - s); g.moveTo(0, bottom + s * 0.6); g.lineTo(W, bottom + s * 0.6); });
      g.fillStyle = dark ? 'rgba(255,255,255,.35)' : '#8aa2c4'; g.font = '600 ' + (3.4 * MM) + 'px system-ui,sans-serif'; g.textBaseline = 'alphabetic';
      g.fillText('Cues / questions', 6 * MM, top - s - 2 * MM); g.fillText('Notes', W * 0.3 + 5 * MM, top - s - 2 * MM); g.fillText('Summary', 6 * MM, bottom + s * 0.6 + 6 * MM);
    } else lines(red, Math.max(1, 1.4 / k), () => { g.moveTo(25 * MM, Y0); g.lineTo(25 * MM, Y1); });
  } else if (p === 'iso') {
    const s = 5 * MM, t = Math.tan(Math.PI / 6), dy = s / Math.cos(Math.PI / 6);
    lines(minor, hair, () => {
      vl(s, 0, false);
      const span = X1 - X0;
      for (let c = Y0 - span * t - ((Y0 - span * t) % dy) - dy; c <= Y1 + dy; c += dy) { g.moveTo(X0, c); g.lineTo(X1, c + span * t); g.moveTo(X0, c + span * t); g.lineTo(X1, c); }
    });
  } else if (p === 'music') {
    const gap = 2.2 * MM, staff = gap * 4, between = 13 * MM; let y = 22 * MM;
    lines(major, hair * 1.2, () => { while (y + staff < H - 12 * MM) { if (y + staff >= Y0 && y <= Y1) for (let i = 0; i < 5; i++) { g.moveTo(Math.max(X0, 12 * MM), y + i * gap); g.lineTo(Math.min(X1, W - 12 * MM), y + i * gap); } y += staff + between; } });
  }
}
const fullView = pg => ({ x: 0, y: 0, w: pg.w, h: pg.h });
function paintPage(g, pg, k, opt) {
  opt = opt || {};
  const v = opt.view || fullView(pg), W = g.canvas.width, H = g.canvas.height, layer = opt.layer || document.createElement('canvas');
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
  const T = [k, 0, 0, k, -v.x * k, -v.y * k];
  g.setTransform(...T); paintPaper(g, pg, k, v);
  if (layer.width !== W || layer.height !== H) { layer.width = W; layer.height = H; }
  const lg = layer.getContext('2d'); lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(0, 0, W, H); lg.setTransform(...T);
  const vx1 = v.x + v.w, vy1 = v.y + v.h;
  for (const it of pg.items) {
    if (it === opt.skip || (opt.screen && it === hideItem) || (opt.noText && it.k === 'text')) continue;
    const b = aabb(it), m = (it.size || 0) + 20;
    if (b.x1 < v.x - m || b.x0 > vx1 + m || b.y1 < v.y - m || b.y0 > vy1 + m) continue;
    aMul = (replay && it.rec === replay.rec && it.rt > replay.t) ? 0.12 : 1;
    drawItem(lg, it);
  }
  aMul = 1;
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(layer, 0, 0);
}
function pageView(pg) {
  if (!pg.inf) return fullView(pg);
  if (!pg.items.length) return { x: 0, y: 0, w: Math.min(pg.w, 1123), h: Math.min(pg.h, 794) };
  const b = groupBox(pg.items), pad = 40, x = Math.max(0, b.x0 - pad), y = Math.max(0, b.y0 - pad);
  return { x, y, w: Math.min(pg.w, b.x1 + pad) - x, h: Math.min(pg.h, b.y1 + pad) - y };
}
function renderPage(pg, k, v) {
  v = v || pageView(pg);
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(v.w * k)); c.height = Math.max(1, Math.round(v.h * k));
  paintPage(c.getContext('2d'), pg, k, { view: v }); return c;
}

/* ================= screen drawing ================= */
let rq = 0;
function redraw() { if (!rq) rq = requestAnimationFrame(() => { rq = 0; draw(); }); }
function worldT(g) { g.setTransform(rs, 0, 0, rs, -view.x * rs, -view.y * rs); }
function draw() {
  if (!P()) return;
  if (fast) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(fast, 0, 0);
    worldT(ctx); if (fast.live) drawItem(ctx, fast.live);
  } else paintPage(ctx, P(), rs, { layer: layerScreen, view, screen: true });
  worldT(ctx); drawOverlay(ctx); ui(); drawZoom();
}
function beginFast(live) {
  fastCanvas.width = cv.width; fastCanvas.height = cv.height;
  paintPage(fastCanvas.getContext('2d'), P(), rs, { skip: live, layer: layerScreen, view, screen: true });
  fast = fastCanvas; fast.live = live;
}
function endFast() { fast = null; }
function updateView() {
  const s = sheet.getBoundingClientRect(), d = desk.getBoundingClientRect();
  const left = Math.max(s.left, d.left), top = Math.max(s.top, d.top);
  const right = Math.min(s.right, d.left + desk.clientWidth), bottom = Math.min(s.bottom, d.top + desk.clientHeight);
  const cw = Math.max(1, Math.ceil(right - left)), ch = Math.max(1, Math.ceil(bottom - top));
  const ox = Math.max(0, Math.floor(left - s.left)), oy = Math.max(0, Math.floor(top - s.top));
  view = { x: ox / zoom, y: oy / zoom, w: cw / zoom, h: ch / zoom };
  cv.style.left = ox + 'px'; cv.style.top = oy + 'px'; cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  const W = Math.round(cw * dpr), H = Math.round(ch * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  rs = W / (view.w || 1);
}
function drawOverlay(g) {
  const k = 1 / zoom;
  g.save(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (sel.length) {
    g.lineWidth = 1.5 * k;
    for (const it of sel) {
      if (P().items.indexOf(it) < 0) continue;
      const cs = corners(it); g.strokeStyle = it.lock ? '#8a94a6' : '#2f5bea'; g.setLineDash([5 * k, 4 * k]);
      g.beginPath(); g.moveTo(cs[0][0], cs[0][1]); for (let i = 1; i < 4; i++) g.lineTo(cs[i][0], cs[i][1]); g.closePath(); g.stroke();
    }
    g.setLineDash([]);
    if (sel.length === 1 && !sel[0].lock) {
      const it = sel[0], cs = corners(it), hs = 10 * k, rh = rotHandle(it), tm = rotPt([it.x + it.w / 2, it.y], center(it), it.rot || 0);
      g.strokeStyle = '#2f5bea'; g.beginPath(); g.moveTo(tm[0], tm[1]); g.lineTo(rh[0], rh[1]); g.stroke();
      g.fillStyle = '#fff';
      for (const c of cs) { g.fillRect(c[0] - hs / 2, c[1] - hs / 2, hs, hs); g.strokeRect(c[0] - hs / 2, c[1] - hs / 2, hs, hs); }
      g.beginPath(); g.arc(rh[0], rh[1], 6 * k, 0, TAU); g.fill(); g.stroke();
    } else if (sel.length > 1) {
      const b = groupBox(sel), grouped = sel.every(i => i.gid && i.gid === sel[0].gid);
      g.strokeStyle = '#2f5bea'; g.lineWidth = (grouped ? 2 : 1) * k; if (!grouped) g.setLineDash([3 * k, 3 * k]);
      g.strokeRect(b.x0 - 4 * k, b.y0 - 4 * k, b.x1 - b.x0 + 8 * k, b.y1 - b.y0 + 8 * k); g.setLineDash([]);
      if (!sel.some(i => i.lock)) { const hs = 11 * k; g.fillStyle = '#fff'; g.lineWidth = 1.5 * k; g.fillRect(b.x1 + 4 * k - hs / 2, b.y1 + 4 * k - hs / 2, hs, hs); g.strokeRect(b.x1 + 4 * k - hs / 2, b.y1 + 4 * k - hs / 2, hs, hs); }
    }
  }
  if (drag && drag.m === 'band') {
    const a = drag.a, b = drag.b; g.fillStyle = 'rgba(47,91,234,.08)'; g.strokeStyle = '#2f5bea'; g.lineWidth = k;
    g.fillRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
    g.strokeRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
  }
  if (drag && drag.m === 'snip') {
    const a = drag.a, b = drag.b, x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(b[0] - a[0]), hh = Math.abs(b[1] - a[1]);
    g.fillStyle = 'rgba(15,23,42,.06)'; g.fillRect(x, y, w, hh);
    g.strokeStyle = '#2f5bea'; g.lineWidth = 2 * k; g.setLineDash([8 * k, 5 * k]); g.strokeRect(x, y, w, hh); g.setLineDash([]);
  }
  if (drag && drag.m === 'lasso' && drag.pts.length > 1) {
    g.fillStyle = 'rgba(47,91,234,.08)'; g.strokeStyle = '#2f5bea'; g.lineWidth = 1.5 * k; g.setLineDash([6 * k, 4 * k]);
    g.beginPath(); drag.pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); g.stroke(); g.setLineDash([]);
  }
  drawInstruments(g, k);
  if (ZB.on) { // where the zoom writing box writes
    g.fillStyle = 'rgba(47,91,234,.07)'; g.strokeStyle = '#2f5bea'; g.lineWidth = 1.5 * k;
    g.fillRect(ZB.x, ZB.y, ZB.w, ZB.h); g.strokeRect(ZB.x, ZB.y, ZB.w, ZB.h);
    g.fillStyle = '#2f5bea'; g.fillRect(ZB.x, ZB.y - 18 * k, 64 * k, 18 * k);
    g.fillStyle = '#fff'; g.font = '600 ' + 11 * k + 'px system-ui,sans-serif'; g.textBaseline = 'middle'; g.fillText('⠿ drag', ZB.x + 8 * k, ZB.y - 9 * k);
  }
  // link badges
  for (const it of P().items) {
    if (!(it.link || autoLink(it)) || it === hideItem) continue;
    const c = corners(it)[1], r = 8 * k;
    if (c[0] < view.x - 20 || c[0] > view.x + view.w + 20 || c[1] < view.y - 20 || c[1] > view.y + view.h + 20) continue;
    g.fillStyle = '#2f5bea'; g.beginPath(); g.arc(c[0], c[1], r, 0, TAU); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 1.6 * k; g.beginPath(); g.moveTo(c[0] - 3 * k, c[1] + 3 * k); g.lineTo(c[0] + 3.5 * k, c[1] - 3.5 * k); g.moveTo(c[0] - 0.5 * k, c[1] - 3.5 * k); g.lineTo(c[0] + 3.5 * k, c[1] - 3.5 * k); g.lineTo(c[0] + 3.5 * k, c[1] + 0.5 * k); g.stroke();
  }
  // other people's cursors in a live session
  const now = performance.now();
  for (const cu of LV.cursors.values()) {
    if (cu.page !== P().id || now - cu.at > 8000) continue;
    g.fillStyle = cu.color || '#e11d48'; g.strokeStyle = '#fff'; g.lineWidth = 1.2 * k;
    g.beginPath(); g.moveTo(cu.x, cu.y); g.lineTo(cu.x + 4 * k, cu.y + 15 * k); g.lineTo(cu.x + 7.5 * k, cu.y + 9.5 * k); g.lineTo(cu.x + 14 * k, cu.y + 8.5 * k); g.closePath(); g.fill(); g.stroke();
    g.font = '600 ' + 11 * k + 'px system-ui,sans-serif'; g.textBaseline = 'top';
    const tw = g.measureText(cu.name || 'Guest').width;
    g.fillRect(cu.x + 12 * k, cu.y + 14 * k, tw + 10 * k, 17 * k); g.fillStyle = '#fff'; g.fillText(cu.name || 'Guest', cu.x + 17 * k, cu.y + 17 * k);
  }
  if (laser.length) {
    const now = performance.now(); g.lineCap = 'round'; g.lineJoin = 'round';
    g.shadowColor = '#ff2d2d'; g.shadowBlur = 12 * k;
    for (let i = 1; i < laser.length; i++) {
      const a = laser[i - 1], b = laser[i], age = (now - b.t) / 900;
      if (age >= 1) continue;
      g.strokeStyle = 'rgba(255,45,45,' + (1 - age).toFixed(3) + ')'; g.lineWidth = (6 * (1 - age) + 1.5) * k;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
    const last = laser[laser.length - 1];
    if (now - last.t < 900) { g.fillStyle = '#ff2d2d'; g.beginPath(); g.arc(last.x, last.y, 5 * k, 0, TAU); g.fill(); }
  }
  g.restore();
}
function rotHandle(it) {
  const rot = it.rot || 0, tm = rotPt([it.x + it.w / 2, it.y], center(it), rot), d = 26 / zoom;
  return [tm[0] + Math.sin(rot) * d, tm[1] - Math.cos(rot) * d];
}
function laserLoop() {
  const now = performance.now();
  while (laser.length && now - laser[0].t > 900) laser.shift();
  redraw();
  if (laser.length) laserRaf = requestAnimationFrame(laserLoop);
  else { laserRaf = 0; if (!drag) { endFast(); redraw(); } }
}

/* ================= ruler and protractor ================= */
function rulerFrame(R) { const d = [Math.cos(R.rot), Math.sin(R.rot)]; return { o: [R.x, R.y], d, n: [-d[1], d[0]] }; }
function rulerLocal(R, p) { const f = rulerFrame(R), q = [p[0] - f.o[0], p[1] - f.o[1]]; return [q[0] * f.d[0] + q[1] * f.d[1], q[0] * f.n[0] + q[1] * f.n[1]]; }
function rulerKnob(R) { const f = rulerFrame(R), u = R.len - 26, v = R.w / 2; return [f.o[0] + f.d[0] * u + f.n[0] * v, f.o[1] + f.d[1] * u + f.n[1] * v]; }
function protKnob(Pr) { return [Pr.x + Math.cos(Pr.rot) * (Pr.r + 20), Pr.y + Math.sin(Pr.rot) * (Pr.r + 20)]; }
function instHit(p) {
  const kr = Math.max(13, 16 / zoom);
  const R = inst.ruler, Pr = inst.prot;
  if (Pr) {
    if (dist(p, protKnob(Pr)) < kr) return { which: 'prot', part: 'rot' };
    const q = rotPt(p, [Pr.x, Pr.y], -Pr.rot);
    if (dist(q, [Pr.x, Pr.y]) <= Pr.r && q[1] <= Pr.y + 4) return { which: 'prot', part: 'body' };
  }
  if (R) {
    if (dist(p, rulerKnob(R)) < kr) return { which: 'ruler', part: 'rot' };
    const [u, v] = rulerLocal(R, p);
    if (u >= 0 && u <= R.len && v >= 0 && v <= R.w) return { which: 'ruler', part: 'body' };
  }
  return null;
}
function rulerSnap(p) {
  const R = inst.ruler; if (!R) return false;
  const [u, v] = rulerLocal(R, p);
  return v >= -Math.max(22, 26 / zoom) && v <= 1 && u >= -10 && u <= R.len + 10;
}
function projectRuler(p, size) {
  const R = inst.ruler, f = rulerFrame(R), u = clamp(rulerLocal(R, p)[0], 0, R.len), off = size / 2 + 0.5;
  return [f.o[0] + f.d[0] * u - f.n[0] * off, f.o[1] + f.d[1] * u - f.n[1] * off, p[2]];
}
function degLabel(rot) { let d = Math.round(rot * 180 / Math.PI) % 360; if (d < 0) d += 360; return d + '°'; }
function drawInstruments(g, k) {
  const R = inst.ruler, Pr = inst.prot;
  g.save(); g.shadowColor = 'transparent';
  if (R) {
    g.save(); g.translate(R.x, R.y); g.rotate(R.rot);
    g.fillStyle = 'rgba(232,240,255,.82)'; g.strokeStyle = '#5b7bd6'; g.lineWidth = 1.2 * k;
    g.fillRect(0, 0, R.len, R.w); g.strokeRect(0, 0, R.len, R.w);
    g.strokeStyle = '#1f2a44'; g.fillStyle = '#1f2a44'; g.lineWidth = Math.max(0.6, 1 * k); g.beginPath();
    for (let i = 0; i * MM <= R.len; i++) { const x = i * MM, L = i % 10 === 0 ? 15 : i % 5 === 0 ? 10 : 6; g.moveTo(x, 0); g.lineTo(x, L); }
    g.stroke(); g.font = '600 10px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
    for (let cm = 0; cm * 10 * MM <= R.len; cm++) g.fillText(String(cm), cm * 10 * MM, 17);
    g.font = '700 13px system-ui,sans-serif'; g.fillStyle = '#2f5bea'; g.fillText(degLabel(R.rot), R.len / 2, R.w - 22);
    g.fillStyle = '#fff'; g.strokeStyle = '#2f5bea'; g.lineWidth = 1.5 * k; g.beginPath(); g.arc(R.len - 26, R.w / 2, 10, 0, TAU); g.fill(); g.stroke();
    g.beginPath(); g.arc(R.len - 26, R.w / 2, 5, -2.4, 1.6); g.stroke();
    g.restore();
  }
  if (Pr) {
    g.save(); g.translate(Pr.x, Pr.y); g.rotate(Pr.rot);
    g.fillStyle = 'rgba(232,240,255,.78)'; g.strokeStyle = '#5b7bd6'; g.lineWidth = 1.2 * k;
    g.beginPath(); g.arc(0, 0, Pr.r, Math.PI, TAU); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#1f2a44'; g.lineWidth = Math.max(0.6, 1 * k); g.beginPath();
    for (let d = 0; d <= 180; d++) {
      const a = -d * Math.PI / 180, L = d % 10 === 0 ? 16 : d % 5 === 0 ? 10 : 5, c = Math.cos(a), s = Math.sin(a);
      g.moveTo(c * Pr.r, s * Pr.r); g.lineTo(c * (Pr.r - L), s * (Pr.r - L));
    }
    g.moveTo(-Pr.r, 0); g.lineTo(Pr.r, 0); g.moveTo(0, 0); g.lineTo(0, -12); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let d = 0; d <= 180; d += 10) {
      const a = -d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      g.save(); g.translate(c * (Pr.r - 26), s * (Pr.r - 26)); g.rotate(a + Math.PI / 2); g.font = '600 10px system-ui,sans-serif'; g.fillStyle = '#1f2a44'; g.fillText(String(d), 0, 0); g.restore();
      g.save(); g.translate(c * (Pr.r - 40), s * (Pr.r - 40)); g.rotate(a + Math.PI / 2); g.font = '9px system-ui,sans-serif'; g.fillStyle = '#7a869c'; g.fillText(String(180 - d), 0, 0); g.restore();
    }
    g.fillStyle = '#2f5bea'; g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fill();
    g.font = '700 12px system-ui,sans-serif'; g.fillText(degLabel(Pr.rot), 0, -Pr.r * 0.42);
    g.fillStyle = '#fff'; g.strokeStyle = '#2f5bea'; g.lineWidth = 1.5 * k; g.beginPath(); g.arc(Pr.r + 20, 0, 10, 0, TAU); g.fill(); g.stroke();
    g.beginPath(); g.arc(Pr.r + 20, 0, 5, -2.4, 1.6); g.stroke();
    g.restore();
  }
  g.restore();
}
function toggleInst(which) {
  if (inst[which]) inst[which] = null;
  else {
    const c = viewCenter();
    inst[which] = which === 'ruler' ? { x: c[0] - 280, y: c[1] - 30, len: 560, w: 64, rot: 0 } : { x: c[0], y: c[1] + 90, r: 170, rot: 0 };
  }
  $(which === 'ruler' ? 'bRuler' : 'bProt').setAttribute('aria-pressed', !!inst[which]);
  if (inst[which] && which === 'ruler') toast('Draw along the ruler\'s top edge for a straight line. Drag it to move; use the round knob to turn it.');
  endFast(); redraw();
}
function snapAngle(rot) {
  let d = rot * 180 / Math.PI; const r15 = Math.round(d / 15) * 15;
  d = Math.abs(d - r15) < 1.5 ? r15 : Math.round(d);
  return d * Math.PI / 180;
}

/* ================= layout, scrolling and zoom ================= */
function setup() {
  const pg = P(); if (!pg) return; endFast();
  if (fit) {
    if (pg.inf) zoom = clamp((desk.clientWidth - 40) / 1100, 0.3, 1);
    else {
      zoom = clamp((desk.clientWidth - (innerWidth < 760 ? 18 : 42)) / pg.w, 0.1, present ? 4 : 2);
      if (present) zoom = Math.min(zoom, (desk.clientHeight - 30) / pg.h);
    }
  }
  dpr = window.devicePixelRatio || 1;
  sheet.style.width = pg.w * zoom + 'px'; sheet.style.height = pg.h * zoom + 'px';
  sheet.style.background = (PCOLORS[pg.pcolor] || PCOLORS.white)[1];
  $('zlabel').textContent = Math.round(zoom * 100) + '%';
  updateView(); styleEditor(); updCursor(); draw();
}
function setZoom(z, cx, cy) {
  const r = sheet.getBoundingClientRect(), d = desk.getBoundingClientRect();
  if (cx == null) { cx = d.left + desk.clientWidth / 2; cy = d.top + desk.clientHeight / 2; }
  const wx = (cx - r.left) / zoom, wy = (cy - r.top) / zoom;
  fit = false; zoom = clamp(z, 0.1, 6); setup();
  const r2 = sheet.getBoundingClientRect();
  desk.scrollLeft += (r2.left + wx * zoom) - cx; desk.scrollTop += (r2.top + wy * zoom) - cy;
  updateView(); draw();
}
function fitZoom() { fit = true; setup(); if (P().inf) focusContent(); }
let zoomInput = false; // true while handling input from the zoom writing box
function pos(e) {
  if (zoomInput) { const r = $('zcv').getBoundingClientRect(); return [ZB.x + (e.clientX - r.left) / ZB.s, ZB.y + (e.clientY - r.top) / ZB.s]; }
  const r = sheet.getBoundingClientRect(); return [(e.clientX - r.left) / zoom, (e.clientY - r.top) / zoom];
}
function viewCenter() { return [view.x + view.w / 2, view.y + view.h / 2]; }
function placeBox(w, h, at) {
  const pg = P(), c = at || viewCenter();
  let x = clamp(c[0] - w / 2, 0, Math.max(0, pg.w - w)), y = clamp(c[1] - h / 2, 0, Math.max(0, pg.h - h));
  for (let n = 0; n < 12 && pg.items.some(i => Math.abs(i.x - x) < 6 && Math.abs(i.y - y) < 6); n++) {
    x = clamp(x + 24, 0, Math.max(0, pg.w - w)); y = clamp(y + 24, 0, Math.max(0, pg.h - h));
  }
  return { x, y };
}
function scrollToWorld(x, y) { desk.scrollLeft = sheet.offsetLeft + x * zoom - desk.clientWidth / 2; desk.scrollTop = sheet.offsetTop + y * zoom - desk.clientHeight / 3; updateView(); redraw(); }
function focusContent() {
  const pg = P(); if (!pg.inf) return;
  if (!pg.items.length) scrollToWorld(pg.w / 2, pg.h / 3);
  else { const b = groupBox(pg.items); scrollToWorld((b.x0 + Math.min(b.x1, b.x0 + 900)) / 2, b.y0 + 200); }
}
/* infinite whiteboard: grow (and shift content) whenever work gets near an edge */
function growInf() {
  const pg = P(); if (!pg || !pg.inf || drag || ed || !pg.items.length) return;
  const M = 700, CH = 800, b = groupBox(pg.items);
  const dx = b.x0 < M ? Math.ceil((M - b.x0) / CH) * CH : 0, dy = b.y0 < M ? Math.ceil((M - b.y0) / CH) * CH : 0;
  const w = Math.max(pg.w + dx, Math.ceil((b.x1 + dx + M) / CH) * CH), hh = Math.max(pg.h + dy, Math.ceil((b.y1 + dy + M) / CH) * CH);
  if (!dx && !dy && w === pg.w && hh === pg.h) return;
  if (dx || dy) { const sh = i => { i.x += dx; i.y += dy; }; pg.items.forEach(sh); pg.undo.forEach(s => s.forEach(sh)); pg.redo.forEach(s => s.forEach(sh)); }
  const sl = desk.scrollLeft, stp = desk.scrollTop;
  pg.w = w; pg.h = hh; setup();
  desk.scrollLeft = sl + dx * zoom; desk.scrollTop = stp + dy * zoom; updateView(); draw();
}

/* ================= history and saving ================= */
function snapItem(i) { const c = Object.assign({}, i); if (i.k === 'table') { c.cells = i.cells.map(r => r.slice()); c.cw = i.cw.slice(); } return c; }
function snap() { return P().items.map(snapItem); }
function pushUndo(s) { const p = P(); p.undo.push(s); if (p.undo.length > 150) p.undo.shift(); p.redo = []; dirty(); }
function commit() { pushUndo(snap()); }
function undo() { finishEdit(); const p = P(); if (!p.undo.length) return; p.redo.push(snap()); p.items = p.undo.pop(); sel = []; buildProps(); endFast(); redraw(); dirty(); }
function redo() { finishEdit(); const p = P(); if (!p.redo.length) return; p.undo.push(snap()); p.items = p.redo.pop(); sel = []; buildProps(); endFast(); redraw(); dirty(); }
function serItem(i) { const o = {}; for (const k in i) if (!RUNTIME[k]) o[k] = i[k]; return o; }
function serPage(p) {
  const o = { id: p.id, w: p.w, h: p.h, paper: p.paper, pcolor: p.pcolor, items: p.items.map(serItem) };
  if (p.inf) o.inf = true; if (p.pt) o.pt = p.pt; if (p.ptext) o.ptext = p.ptext;
  if (p.title) o.title = p.title; if (p.mark) o.mark = true; if (p.htext) o.htext = p.htext; if (p.tags && p.tags.length) o.tags = p.tags;
  return o;
}
let saveT = 0, saving = false, unsaved = false;
function dirty() { unsaved = true; $('saved').textContent = viewOnly ? 'View only' : 'Saving…'; clearTimeout(saveT); saveT = setTimeout(saveNow, 700); thumbSoon(); lvChanged(); }
async function saveNow() {
  clearTimeout(saveT); if (!book) return;
  if (viewOnly) { $('saved').textContent = 'View only'; return; }
  growInf();
  if (unsaved || !book.updated) { book.updated = Date.now(); unsaved = false; }
  book.pages = pages.map(serPage); book.name = $('bookname').value.trim() || 'Untitled notebook';
  if (!DB.db) { $('saved').textContent = 'Not saved'; return; }
  if (saving) { saveT = setTimeout(saveNow, 300); return; }
  saving = true;
  try {
    const rec = keys[book.id] ? await sealBook(book, keys[book.id]) : book;
    await DB.put(rec); $('saved').textContent = keys[book.id] ? 'Saved 🔒' : 'Saved'; lsSet('np-last', book.id); ghSoon();
  }
  catch (e) { $('saved').textContent = 'Not saved'; toast('Could not save: ' + (e && e.name === 'QuotaExceededError' ? 'this browser is out of space. Download a notebook file to keep your work.' : (e && e.message || 'unknown error'))); }
  saving = false;
}
function loadBook(b) {
  finishEdit(); stopRec(); stopPlay();
  if (LV.peer && !LV.loading) lvStop();
  delete b.lock; unsaved = false;
  book = b; cur = 0; sel = []; drag = null; endFast();
  book.audio = book.audio || []; book.tags = book.tags || []; book.folder = book.folder || '';
  pages = (b.pages && b.pages.length ? b.pages : [serPage(newPage())]).map(p => Object.assign({}, p, { items: cleanItems(p.items), undo: [], redo: [] }));
  $('bookname').value = b.name || 'My notes';
  document.title = (b.name || 'Notes') + ' · NotePad Studio';
  fit = true; buildProps(); setup(); buildPages(); desk.scrollTop = 0; desk.scrollLeft = 0; focusContent();
  if (!$('abar').hidden) refreshAudio();
  lsSet('np-last', b.id);
}

/* Notebooks can come from other people (share links, live sessions, files, GitHub).
   Only keep pictures that are embedded in the notebook itself, so opening one never contacts
   another server, and only keep safe link types. */
function cleanItems(list) {
  return (Array.isArray(list) ? list : []).map(i => (i && typeof i === 'object') ? Object.assign({}, i) : null).filter(it => {
    if (!it || typeof it.k !== 'string') return false;
    if (it.k === 'image' && !(typeof it.src === 'string' && /^data:image\//i.test(it.src))) return false;
    if (it.link && !(typeof it.link === 'string' && /^(https?:|mailto:|page:)/i.test(it.link))) delete it.link;
    return true;
  });
}

/* ================= tools ================= */
// The left toolbar: everyday tools stay visible; the rest live in three groups so it isn't crowded.
const TOOLS = [['select', 'Select, move, resize, rotate (V)'], ['lasso', 'Lasso: draw around things to select them (Q)'], ['hand', 'Pan the page (H, or hold Space)'], '|',
  ['pen', 'Pen (P)'], ['brush', 'Fountain pen: thicker when slow (B)'], ['hl', 'Highlighter (M)'], ['erase', 'Eraser (E)'], '|',
  ['shape', 'Shapes and lines (S)'], ['text', 'Text: click and type (T)'], ['sticky', 'Sticky note (N)'], '|',
  { group: 'insert', icon: 'image', label: 'Insert', title: 'Insert: pictures, camera, paste, table, stickers, formula, graph', items: [['@image', 'Pictures from your device'], ['@camera', 'Take a photo (straightens like a scanner)'], ['@paste', 'Paste', 'Ctrl+V'], ['@table', 'Table'], ['@sticker', 'Stickers and symbols'], ['stamp', 'Numbering: tap to place 1, 2, 3…', 'I'], ['@formula', 'Formula / equation', 'F'], ['@graph', 'Graph plotter', 'G'], ['snip', 'Screenshot part of the page', 'X'], ['@screen', 'Capture your screen or a window']] },
  { group: 'study', icon: 'study', label: 'Study', title: 'Study: tape, flashcards, zoom writing box, laser pointer', items: [['tape', 'Study tape: cover and reveal', 'U'], ['@study', 'Quiz me with flashcards'], ['@zoombox', 'Zoom writing box'], ['laser', 'Laser pointer', 'K']] },
  { group: 'voice', icon: 'audio', label: 'Voice', title: 'Voice: record audio, voice typing, read aloud', items: [['@audio', 'Record audio notes'], ['@dictate', 'Voice typing'], ['@speak', 'Read typed text aloud']] }];
const GROUP_OF = {};
function railAction(name, act, anchor) { if (act) ACTIONS[name](anchor); else if (name === 'shape') toggleShapeMenu(anchor); else setTool(name); }
function buildRail() {
  const rail = $('rail'), pop = $('railPop');
  TOOLS.forEach(t => {
    if (t === '|') { rail.append(h('hr')); return; }
    if (t.group) {
      const gb = h('button', { class: 'ib grp-btn', id: 'g-' + t.group, title: t.title, 'aria-label': t.title, 'aria-haspopup': 'true', 'aria-pressed': 'false', html: icon(t.icon) });
      const box = h('div', { 'data-group': t.group, hidden: true }, h('h5', { text: t.label }));
      t.items.forEach(([id, label, key]) => {
        const act = id[0] === '@', name = act ? id.slice(1) : id;
        GROUP_OF[name] = t.group;
        const b = h('button', { type: 'button', id: 't-' + name, 'data-tool': act ? null : name, role: 'menuitem', html: icon(name) + '<span>' + label + '</span>' + (key ? '<kbd>' + key + '</kbd>' : '') });
        b.onclick = () => { pop.hidden = true; railAction(name, act, gb); };
        box.append(b);
      });
      pop.append(box);
      gb.onclick = () => {
        if (!pop.hidden && pop.dataset.open === t.group) { pop.hidden = true; return; }
        [...pop.children].forEach(c => { c.hidden = c.dataset.group !== t.group; }); pop.dataset.open = t.group; popNear(pop, gb);
      };
      rail.append(gb);
      return;
    }
    const [id, title] = t, act = id[0] === '@', name = act ? id.slice(1) : id;
    const b = h('button', { class: 'ib', id: 't-' + name, title, 'aria-label': title, html: icon(name), 'data-tool': act ? null : name });
    if (!act) b.setAttribute('aria-pressed', 'false');
    b.onclick = () => railAction(name, act, b);
    rail.append(b);
  });
  // show a red dot on a group while something inside it is recording or switched on
  new MutationObserver(() => {
    TOOLS.filter(t => t.group).forEach(t => { $('g-' + t.group).classList.toggle('rec', !!pop.querySelector('[data-group="' + t.group + '"] .recording, [data-group="' + t.group + '"] .on')); });
  }).observe(pop, { subtree: true, attributes: true, attributeFilter: ['class'] });
  document.addEventListener('pointerdown', e => { if (!pop.hidden && !e.target.closest('#railPop,.grp-btn')) pop.hidden = true; });
  const menu = $('shapeMenu');
  Object.keys(SHAPES).forEach(s => {
    menu.append(h('button', { 'data-s': s, role: 'menuitem', html: icon(s) + '<span>' + SHAPES[s] + '</span>', onclick: () => { menu.hidden = true; setShape(s); } }));
  });
  const grid = $('tgrid');
  for (let r = 1; r <= 8; r++) for (let c = 1; c <= 8; c++) {
    const s = h('span', { 'data-r': r, 'data-c': c, role: 'button', 'aria-label': r + ' by ' + c + ' table' });
    s.onmouseenter = () => { [...grid.children].forEach(x => x.classList.toggle('on', +x.dataset.r <= r && +x.dataset.c <= c)); $('tglabel').textContent = r + ' rows × ' + c + ' columns'; };
    s.onclick = () => { $('tableMenu').hidden = true; insertTable(r, c); };
    grid.append(s);
  }
}
function popNear(m, b) {
  const r = b.getBoundingClientRect(); m.hidden = false;
  m.style.left = Math.min(r.right + 6, innerWidth - m.offsetWidth - 8) + 'px'; m.style.top = Math.max(8, Math.min(r.top, innerHeight - m.offsetHeight - 10)) + 'px';
}
function toggleShapeMenu(b) {
  const m = $('shapeMenu'); if (!m.hidden) { m.hidden = true; return; }
  popNear(m, b); [...m.children].forEach(x => x.setAttribute('aria-pressed', x.dataset.s === st.shape));
}
function nextStampN() { // carry on after the highest number already on this page
  let m = 0; for (const i of P().items) if (i.k === 'badge' && i.ns === st.stampStyle) m = Math.max(m, i.n || 0);
  return m + 1;
}
function setStampN(n) { st.stampN = clamp(Math.floor(n) || 1, 1, 999); $('stmNext').value = st.stampN; $('stmNext').title = 'Next: ' + numLabel(st.stampStyle, st.stampN); }
function setShape(s) { st.shape = s; $('t-shape').innerHTML = icon(s); setTool('shape'); }
function setTool(t) {
  finishEdit();
  tool = t;
  document.body.className = document.body.className.replace(/\bt-\w+/g, '').trim() + ' t-' + t;
  document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === t));
  document.querySelectorAll('.grp-btn').forEach(b => b.setAttribute('aria-pressed', 'g-' + GROUP_OF[t] === b.id));
  if (t !== 'select' && t !== 'lasso' && sel.length) { sel = []; buildProps(); }
  const sk = SIZEKEY[t]; if (sk) { $('size').max = t === 'erase' || t === 'hl' || t === 'stamp' ? 80 : 40; $('size').value = sizes[sk]; $('sizev').textContent = sizes[sk]; }
  if (t === 'text' || t === 'sticky') syncTextBar(null);
  if (t === 'stamp') setStampN(nextStampN());
  $('shapeMenu').hidden = true; $('tableMenu').hidden = true;
  updCursor(); redraw();
}
function cursorFor() {
  if (spaceDown || tool === 'hand') return drag && drag.m === 'pan' ? 'grabbing' : 'grab';
  if (tool === 'select') return 'default';
  if (tool === 'text' || tool === 'sticky') return 'text';
  if (tool === 'erase' || tool === 'pen' || tool === 'brush' || tool === 'hl') {
    const d = clamp(Math.round(sizes[SIZEKEY[tool]] * zoom), 4, 120), r = d / 2 + 1, s = d + 4;
    const fill = tool === 'erase' ? 'rgba(255,255,255,.6)' : tool === 'hl' ? st.color + '66' : st.color;
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + s + '"><circle cx="' + (s / 2) + '" cy="' + (s / 2) + '" r="' + (r - 1) + '" fill="' + fill + '" stroke="' + (tool === 'erase' ? '#333' : '#fff') + '" stroke-width="1"/></svg>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") ' + Math.round(s / 2) + ' ' + Math.round(s / 2) + ', crosshair';
  }
  return 'crosshair';
}
function updCursor(p) {
  if (p && tool !== 'hand' && !spaceDown) {
    const ih = instHit(p); if (ih) { cv.style.cursor = ih.part === 'rot' ? 'grab' : 'move'; return; }
  }
  if ((tool === 'select' || tool === 'lasso') && p && sel.length) {
    if (sel.length === 1 && !sel[0].lock) {
      const hd = handleAt(sel[0], p);
      if (hd) { cv.style.cursor = hd.m === 'rot' ? 'grab' : (hd.hx === hd.hy ? 'nwse-resize' : 'nesw-resize'); return; }
    }
    if (sel.length > 1 && groupHandleAt(p)) { cv.style.cursor = 'nwse-resize'; return; }
    if (sel.some(i => !i.lock && hitItem(i, p, 4 / zoom))) { cv.style.cursor = 'move'; return; }
  }
  cv.style.cursor = cursorFor();
}

/* ================= hit testing ================= */
function hitItem(it, p, t, outline) {
  const q = toLocal(it, p);
  if (q[0] < it.x - t || q[0] > it.x + it.w + t || q[1] < it.y - t || q[1] > it.y + it.h + t) return false;
  if (it.k === 'stroke') {
    if (it.erase) return false;
    const pts = spts(it), r = it.size * 0.55 + t;
    if (pts.length === 1) return dist(pts[0], q) <= r;
    for (let i = 1; i < pts.length; i++) if (segDist(q, pts[i - 1], pts[i]) <= r) return true;
    return false;
  }
  if (it.k === 'shape') {
    if (LINEY[it.shape]) { const [a, b] = lineEnds(it); return segDist(q, a, b) <= it.size / 2 + t + 2; }
    if (outline && (!it.fill || it.fill === 'none')) { const e = it.size / 2 + t; return q[0] < it.x + e || q[0] > it.x + it.w - e || q[1] < it.y + e || q[1] > it.y + it.h - e; }
  }
  return true;
}
function hitTest(p) {
  const items = P().items, t = 5 / zoom;
  for (let pass = 0; pass < 2; pass++)
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      if (!!it.lock !== (pass === 1)) continue;
      if (hitItem(it, p, t)) return it;
    }
  return null;
}
function handleAt(it, p) {
  const r = 11 / zoom;
  if (dist(rotHandle(it), p) < r) return { m: 'rot' };
  const cs = corners(it), HX = [0, 1, 1, 0], HY = [0, 0, 1, 1];
  for (let i = 0; i < 4; i++) if (dist(cs[i], p) < r) return { m: 'resize', hx: HX[i], hy: HY[i] };
  return null;
}
function groupHandleAt(p) { if (sel.length < 2 || sel.some(i => i.lock)) return false; const b = groupBox(sel), k = 1 / zoom; return dist(p, [b.x1 + 4 * k, b.y1 + 4 * k]) < 11 * k; }
function expand(list) {
  const gids = new Set(list.filter(i => i.gid).map(i => i.gid));
  if (!gids.size) return list.slice();
  return P().items.filter(i => list.includes(i) || (i.gid && gids.has(i.gid)));
}
function onSelection(p) {
  if (!sel.length) return false;
  if (sel.length === 1 && !sel[0].lock && handleAt(sel[0], p)) return true;
  if (groupHandleAt(p)) return true;
  return sel.some(i => hitItem(i, p, 5 / zoom));
}

/* ================= smart shapes ================= */
function recognize(it) {
  const p = it.pts; if (p.length < 6) return null;
  let L = 0; for (let i = 1; i < p.length; i++) L += dist(p[i - 1], p[i]);
  const a = p[0], b = p[p.length - 1], chord = dist(a, b);
  const base = { k: 'shape', color: it.color, size: it.size, alpha: it.alpha, fill: 'none', dash: false, rot: 0, rec: it.rec, rt: it.rt };
  if (chord > 25 && chord / L > 0.93) {
    let dev = 0; for (const q of p) dev = Math.max(dev, segDist(q, a, b));
    if (dev < Math.max(5, chord * 0.06)) {
      const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.max(1, Math.abs(b[0] - a[0])), hh = Math.max(1, Math.abs(b[1] - a[1]));
      return Object.assign(base, { shape: 'line', x, y, w, h: hh, ln: [(a[0] - x) / w, (a[1] - y) / hh, (b[0] - x) / w, (b[1] - y) / hh] });
    }
  }
  if (chord < Math.max(22, L * 0.18) && L > 60) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const q of p) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
    const rx = (x1 - x0) / 2, ry = (y1 - y0) / 2; if (rx < 8 || ry < 8) return null;
    const cx = x0 + rx, cy = y0 + ry, m = Math.min(rx, ry);
    let eE = 0, eR = 0;
    for (const q of p) {
      eE += Math.abs(Math.hypot((q[0] - cx) / rx, (q[1] - cy) / ry) - 1);
      eR += Math.min(Math.abs(q[0] - x0), Math.abs(q[0] - x1), Math.abs(q[1] - y0), Math.abs(q[1] - y1)) / m;
    }
    eE /= p.length; eR /= p.length;
    if (eR < 0.07 && eR < eE) return Object.assign(base, { shape: 'rect', x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
    if (eE < 0.11) return Object.assign(base, { shape: 'ellipse', x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
  }
  return null;
}

/* ================= pointer input ================= */
const touches = new Map(); let pinch = null;
function startPan(e) {
  drag = { m: 'pan', x: e.clientX, y: e.clientY, sl: desk.scrollLeft, st: desk.scrollTop };
  try { (e.currentTarget || cv).setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
  updCursor();
}
function cancelDrag() {
  if (drag && (drag.m === 'draw' || drag.m === 'shape')) { const p = P(); if (p.undo.length) p.items = p.undo.pop(); }
  drag = null; endFast(); redraw();
}
function snapPt(p) { if (!st.snap) return p; const s = 5 * MM; return [Math.round(p[0] / s) * s, Math.round(p[1] / s) * s]; }
function penFactor(e) { return e.pointerType === 'pen' && e.pressure > 0 ? clamp(0.25 + e.pressure * 1.35, 0.25, 1.6) : 1; }
function stamp(it) { if (rec) { it.rec = rec.id; it.rt = Math.round(performance.now() - rec.t0); } return it; }

function selectDown(e, p) {
  if (sel.length === 1 && !sel[0].lock) {
    const hd = handleAt(sel[0], p), it = sel[0];
    if (hd) { drag = { m: hd.m, hx: hd.hx, hy: hd.hy, it, o: { x: it.x, y: it.y, w: it.w, h: it.h, rot: it.rot || 0 }, c: false }; return; }
  }
  if (groupHandleAt(p)) {
    drag = { m: 'gscale', b: groupBox(sel), o: sel.map(i => ({ i, c: center(i), w: i.w, h: i.h, size: i.size })), c: false }; return;
  }
  const hit = hitTest(p);
  if (hit) {
    const grp = expand([hit]);
    if (e.shiftKey) { sel = sel.includes(hit) ? sel.filter(i => !grp.includes(i)) : sel.concat(grp.filter(i => !sel.includes(i))); buildProps(); redraw(); return; }
    if (!sel.includes(hit)) { sel = grp; buildProps(); }
    const movable = sel.filter(i => !i.lock);
    drag = movable.length ? { m: 'move', p, o: movable.map(i => [i, i.x, i.y]), c: false } : null;
  } else {
    drag = { m: 'band', a: p, b: p, base: e.shiftKey ? sel.slice() : [] };
    if (!e.shiftKey && sel.length) { sel = []; buildProps(); }
  }
  redraw();
}
function tapeHit(p) { const items = P().items; for (let i = items.length - 1; i >= 0; i--) { const it = items[i]; if (it.k === 'tape' && hitItem(it, p, 3 / zoom)) return it; } return null; }
function toggleTape(it) { it.open = !it.open; endFast(); redraw(); if (!viewOnly) { unsaved = true; dirty(); } }
function onDown(e) {
  $('shapeMenu').hidden = true; $('tableMenu').hidden = true; $('stickerMenu').hidden = true;
  // on small screens the page list covers the page, so touching the page closes it
  if (innerWidth < 760 && document.body.classList.contains('show-pages')) { document.body.classList.remove('show-pages'); $('togglePages').setAttribute('aria-pressed', 'false'); return; }
  if (ed) { finishEdit(); return; }
  const inZoom = e.currentTarget === $('zcv');
  if (e.pointerType === 'touch') {
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size === 2) { cancelDrag(); const [a, b] = [...touches.values()]; pinch = { d: dist(a, b) || 1, z: zoom, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; return; }
    if (touches.size > 2) return;
    if (st.stylus) { startPan(e); return; }
  }
  if (e.button === 0 && (e.ctrlKey || e.metaKey || tool === 'hand' || tool === 'laser' || tool === 'tape' || present || viewOnly)) {
    const q = pos(e), tp = tapeHit(q);
    if (tp && (tool !== 'tape' || !e.shiftKey)) { toggleTape(tp); return; }
    const lk = linkHit(q); if (lk && followLink(lk)) return;
  }
  if (e.button === 1 || (e.button === 0 && !inZoom && (spaceDown || tool === 'hand' || viewOnly))) { e.preventDefault(); startPan(e); return; }
  if (e.button !== 0 || (viewOnly && inZoom)) return;
  try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
  const p = pos(e), items = P().items;
  if (ZB.on && !inZoom) { // drag the zoom box's handle on the page
    const k = 1 / zoom;
    if (p[0] >= ZB.x && p[0] <= ZB.x + 64 * k && p[1] >= ZB.y - 18 * k && p[1] <= ZB.y) { drag = { m: 'zb-move', p, o: { x: ZB.x, y: ZB.y } }; return; }
  }
  if (tool === 'stamp') {
    commit();
    const it = stamp({ k: 'badge', n: st.stampN, ns: st.stampStyle, label: numLabel(st.stampStyle, st.stampN), bs: st.stampShape, color: st.color === '#ffffff' ? '#2563eb' : st.color, x: p[0], y: p[1], w: 1, h: 1, rot: 0 });
    sizeBadge(it, sizes.stamp); it.x = p[0] - it.w / 2; it.y = p[1] - it.h / 2;
    items.push(it); setStampN(st.stampN + 1); endFast(); redraw(); dirty(); return;
  }
  if (tool === 'snip') { drag = { m: 'snip', a: p, b: p }; return; }
  if (tool === 'tape') {
    commit(); const a = p;
    const it = stamp({ k: 'tape', x: a[0], y: a[1], w: 1, h: 1, rot: 0, color: st.color === '#111827' || st.color === '#ffffff' ? '#f59e0b' : st.color, open: false });
    items.push(it); drag = { m: 'shape', a, it, tape: true }; return;
  }

  const ih = instHit(p);
  if (ih) {
    const o = inst[ih.which];
    if (ih.part === 'body') drag = { m: 'inst-move', which: ih.which, p, o: { x: o.x, y: o.y } };
    else {
      const c = ih.which === 'ruler' ? (() => { const f = rulerFrame(o); return [o.x + f.d[0] * o.len / 2 + f.n[0] * o.w / 2, o.y + f.d[1] * o.len / 2 + f.n[1] * o.w / 2]; })() : [o.x, o.y];
      drag = { m: 'inst-rot', which: ih.which, c, a0: Math.atan2(p[1] - c[1], p[0] - c[0]), r0: o.rot, o0: [o.x, o.y] };
    }
    return;
  }
  if (tool === 'select' || (tool === 'lasso' && onSelection(p))) { selectDown(e, p); return; }
  if (tool === 'lasso') { if (sel.length) { sel = []; buildProps(); } drag = { m: 'lasso', pts: [p] }; redraw(); return; }
  if (tool === 'pen' || tool === 'brush' || tool === 'hl' || (tool === 'erase' && st.emode === 'pixel')) {
    commit();
    const size = sizes[SIZEKEY[tool]], snapR = tool !== 'erase' && rulerSnap(p);
    const p0 = snapR ? projectRuler([p[0], p[1], penFactor(e)], size) : [p[0], p[1], penFactor(e)];
    const it = stamp({ k: 'stroke', live: true, pts: [p0], color: st.color, size, alpha: tool === 'hl' ? 100 : st.alpha, rot: 0, x: 0, y: 0, w: 0, h: 0 });
    if (tool === 'hl') it.hl = true;
    if (tool === 'erase') it.erase = true;
    if (tool === 'brush' || e.pointerType === 'pen') it.var = true;
    if (tool === 'brush' && e.pointerType !== 'pen') it.pts[0][2] = 1.2;
    items.push(it); drag = { m: 'draw', it, t: e.timeStamp, f: 1.2, ruler: snapR, inZoom };
    if (!it.erase) beginFast(it);
    redraw(); return;
  }
  if (tool === 'erase') { drag = { m: 'erase', c: false }; eraseAt(p); return; }
  if (tool === 'laser') { drag = { m: 'laser' }; if (!fast) beginFast(null); laser.push({ x: p[0], y: p[1], t: performance.now() }); if (!laserRaf) laserRaf = requestAnimationFrame(laserLoop); return; }
  if (tool === 'shape') {
    commit(); const a = snapPt(p);
    const it = stamp({ k: 'shape', shape: st.shape, x: a[0], y: a[1], w: 1, h: 1, rot: 0, color: st.color, size: sizes.shape, alpha: st.alpha, fill: st.fill, dash: st.dash, ln: [0, 0, 1, 1] });
    items.push(it); drag = { m: 'shape', a, it }; beginFast(it); return;
  }
  if (tool === 'text' || tool === 'sticky') {
    const hit = hitTest(p);
    if (hit && hit.k === 'text') { openText({ item: hit }); return; }
    if (hit && hit.k === 'table') { const c = cellAt(hit, p); if (c) { openCell(hit, c[0], c[1]); return; } }
    openText({ at: p, sticky: tool === 'sticky' });
  }
}
cv.addEventListener('pointerdown', onDown);

function onMove(e) {
  if (e.pointerType === 'touch' && touches.has(e.pointerId)) {
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && touches.size === 2) {
      const [a, b] = [...touches.values()], d = dist(a, b), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      setZoom(pinch.z * d / pinch.d, m[0], m[1]);
      desk.scrollLeft -= m[0] - pinch.m[0]; desk.scrollTop -= m[1] - pinch.m[1]; pinch.m = m;
      return;
    }
  }
  const p = pos(e);
  if (LV.conns.length) lvPtr(p);
  if (!drag) { updCursor(p); if (e.ctrlKey || e.metaKey || tool === 'hand' || viewOnly) { if (linkHit(p)) cv.style.cursor = 'pointer'; } return; }
  const it = drag.it;
  switch (drag.m) {
    case 'pan':
      desk.scrollLeft = drag.sl - (e.clientX - drag.x); desk.scrollTop = drag.st - (e.clientY - drag.y); return;
    case 'draw': {
      const evs = (e.getCoalescedEvents && e.getCoalescedEvents().length) ? e.getCoalescedEvents() : [e];
      for (const ev of evs) {
        let q = pos(ev); const last = it.pts[it.pts.length - 1];
        if (drag.ruler) q = projectRuler(q, it.size);
        if (dist(q, last) < 0.6 / zoom) continue;
        let f = 1;
        if (it.var) {
          if (ev.pointerType === 'pen') f = penFactor(ev);
          else { const dt = Math.max(1, ev.timeStamp - drag.t), v = dist(q, last) * zoom / dt; f = clamp(1.7 - v * 0.55, 0.35, 1.7); drag.f = drag.f * 0.75 + f * 0.25; f = drag.f; }
        }
        drag.t = ev.timeStamp; it.pts.push([q[0], q[1], f]);
      }
      if (it.erase) endFast();
      redraw(); return;
    }
    case 'erase': eraseAt(p); return;
    case 'laser': laser.push({ x: p[0], y: p[1], t: performance.now() }); if (!laserRaf) laserRaf = requestAnimationFrame(laserLoop); return;
    case 'lasso': { const l = drag.pts[drag.pts.length - 1]; if (dist(l, p) * zoom > 3) { drag.pts.push(p); redraw(); } return; }
    case 'inst-move': { const o = inst[drag.which]; o.x = drag.o.x + p[0] - drag.p[0]; o.y = drag.o.y + p[1] - drag.p[1]; endFast(); redraw(); return; }
    case 'inst-rot': {
      const o = inst[drag.which], a = Math.atan2(p[1] - drag.c[1], p[0] - drag.c[0]);
      const rot = snapAngle(drag.r0 + a - drag.a0), delta = rot - drag.r0; o.rot = rot;
      if (drag.which === 'ruler') { const q = rotPt(drag.o0, drag.c, delta); o.x = q[0]; o.y = q[1]; }
      endFast(); redraw(); return;
    }
    case 'shape': {
      let b = snapPt(p); const a = drag.a;
      if (LINEY[it.shape]) {
        if (e.shiftKey) { const ang = Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) / (Math.PI / 12)) * (Math.PI / 12), L = dist(a, b); b = [a[0] + Math.cos(ang) * L, a[1] + Math.sin(ang) * L]; }
        const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.max(1, Math.abs(b[0] - a[0])), hh = Math.max(1, Math.abs(b[1] - a[1]));
        Object.assign(it, { x, y, w, h: hh, ln: [(a[0] - x) / w, (a[1] - y) / hh, (b[0] - x) / w, (b[1] - y) / hh] });
      } else {
        let dx = b[0] - a[0], dy = b[1] - a[1];
        if (e.shiftKey) { const s = Math.max(Math.abs(dx), Math.abs(dy)); dx = Math.sign(dx || 1) * s; dy = Math.sign(dy || 1) * s; }
        if (e.altKey) Object.assign(it, { x: a[0] - Math.abs(dx), y: a[1] - Math.abs(dy), w: Math.max(1, Math.abs(dx) * 2), h: Math.max(1, Math.abs(dy) * 2) });
        else Object.assign(it, { x: Math.min(a[0], a[0] + dx), y: Math.min(a[1], a[1] + dy), w: Math.max(1, Math.abs(dx)), h: Math.max(1, Math.abs(dy)) });
      }
      redraw(); return;
    }
    case 'move': {
      let dx = p[0] - drag.p[0], dy = p[1] - drag.p[1];
      if (!drag.c) { if (Math.hypot(dx, dy) * zoom < 3) return; commit(); drag.c = true; }
      if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      drag.o.forEach(([i, x, y]) => { i.x = x + dx; i.y = y + dy; });
      redraw(); return;
    }
    case 'resize': {
      if (!drag.c) { commit(); drag.c = true; }
      const o = drag.o, c0 = [o.x + o.w / 2, o.y + o.h / 2], q = o.rot ? rotPt(p, c0, -o.rot) : p;
      const hx = drag.hx, hy = drag.hy, A0 = [o.x + (1 - hx) * o.w, o.y + (1 - hy) * o.h];
      let w = hx ? q[0] - A0[0] : A0[0] - q[0], hh = hy ? q[1] - A0[1] : A0[1] - q[1];
      const flowing = it.k === 'text' || it.k === 'table';
      const keep = (it.k === 'image' || it.k === 'stroke') !== e.shiftKey;
      if (keep && !flowing) { let s = Math.max(w / o.w, hh / o.h); s = Math.max(s, 6 / Math.min(o.w, o.h)); w = o.w * s; hh = o.h * s; }
      w = Math.max(6, w); hh = Math.max(6, hh);
      if (flowing) { it.w = Math.max(it.k === 'table' ? 40 * it.cols : 30, w); lay(it); hh = it.h; w = it.w; }
      const Aw = o.rot ? rotPt(A0, c0, o.rot) : A0, off = rotPt([(hx ? 1 : -1) * w / 2, (hy ? 1 : -1) * hh / 2], [0, 0], o.rot);
      it.w = w; it.h = hh; it.x = Aw[0] + off[0] - w / 2; it.y = Aw[1] + off[1] - hh / 2;
      redraw(); return;
    }
    case 'gscale': {
      if (!drag.c) { commit(); drag.c = true; }
      const b = drag.b, bw = Math.max(1, b.x1 - b.x0), bh = Math.max(1, b.y1 - b.y0);
      const s = Math.max(0.05, Math.max((p[0] - b.x0) / bw, (p[1] - b.y0) / bh));
      drag.o.forEach(o => {
        const i = o.i, cx = b.x0 + (o.c[0] - b.x0) * s, cy = b.y0 + (o.c[1] - b.y0) * s;
        i.w = o.w * s; i.h = o.h * s; if (o.size != null) i.size = Math.max(0.5, o.size * s);
        lay(i); i.x = cx - i.w / 2; i.y = cy - i.h / 2;
      });
      redraw(); return;
    }
    case 'rot': {
      if (!drag.c) { commit(); drag.c = true; }
      const c = center(it); let a = Math.atan2(p[1] - c[1], p[0] - c[0]) + Math.PI / 2;
      const step = Math.PI / 12, near = Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
      if (e.shiftKey) a = Math.round(a / step) * step; else if (Math.abs(a - near) < 0.06) a = near;
      it.rot = ((a % TAU) + TAU) % TAU; if (Math.abs(it.rot - TAU) < 1e-6) it.rot = 0;
      redraw(); buildPropsSoon(); return;
    }
    case 'band': drag.b = p; redraw(); return;
    case 'snip': drag.b = p; endFast(); redraw(); return;
    case 'zb-move': ZB.x = clamp(drag.o.x + p[0] - drag.p[0], 0, P().w - ZB.w); ZB.y = clamp(drag.o.y + p[1] - drag.p[1], 0, P().h - ZB.h); endFast(); redraw(); return;
  }
}
cv.addEventListener('pointermove', onMove);
function endPointer(e) {
  if (e.pointerType === 'touch') { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; }
  if (!drag) return;
  const d = drag; drag = null;
  if (d.m === 'pan' || d.m === 'inst-move' || d.m === 'inst-rot' || d.m === 'zb-move') { updCursor(); return; }
  if (d.m === 'draw') {
    const it = d.it, items = P().items;
    if (st.smart && !it.erase && !it.hl && !d.ruler) { const sh = recognize(it); if (sh) items[items.indexOf(it)] = sh; }
    if (it.live) finalizeStroke(it);
    if (d.inZoom && it.x + it.w > ZB.x + ZB.w * 0.78) zbStep(ZB.w * 0.55); // writing reached the right side: slide along
    endFast(); redraw(); dirty(); return;
  }
  if (d.m === 'shape') {
    const it = d.it; endFast();
    const tiny = LINEY[it.shape] ? Math.hypot(it.w, it.h) < 4 : (it.w < 4 && it.h < 4);
    if (tiny) { const p = P(); p.items = p.undo.pop() || p.items; }
    redraw(); dirty(); return;
  }
  if (d.m === 'erase' || d.m === 'move' || d.m === 'resize' || d.m === 'rot' || d.m === 'gscale') { if (d.c) dirty(); buildProps(); redraw(); return; }
  if (d.m === 'snip') {
    redraw();
    const x0 = Math.min(d.a[0], d.b[0]), y0 = Math.min(d.a[1], d.b[1]), w = Math.abs(d.b[0] - d.a[0]), hh = Math.abs(d.b[1] - d.a[1]);
    if (w * zoom < 8 || hh * zoom < 8) { toast(t('Drag a box around the part you want to capture.')); return; }
    openSnip(renderPage(P(), 2, { x: x0, y: y0, w, h: hh }), t('Screenshot of part of the page'));
    return;
  }
  if (d.m === 'band') {
    const x0 = Math.min(d.a[0], d.b[0]), x1 = Math.max(d.a[0], d.b[0]), y0 = Math.min(d.a[1], d.b[1]), y1 = Math.max(d.a[1], d.b[1]);
    if ((x1 - x0) * zoom > 3 || (y1 - y0) * zoom > 3) {
      const got = P().items.filter(it => { if (it.lock || (it.k === 'stroke' && it.erase)) return false; const b = aabb(it); return b.x1 >= x0 && b.x0 <= x1 && b.y1 >= y0 && b.y0 <= y1; });
      const ex = expand(got); sel = d.base.concat(ex.filter(i => !d.base.includes(i)));
    }
    buildProps(); redraw(); return;
  }
  if (d.m === 'lasso') {
    const poly = d.pts;
    if (poly.length > 2) {
      const got = P().items.filter(it => {
        if (it.lock || (it.k === 'stroke' && it.erase)) return false;
        const c = center(it), rot = q => it.rot ? rotPt(q, c, it.rot) : q;
        if (it.k === 'stroke') { const pts = spts(it); let n = 0; for (const q of pts) if (inPoly(rot(q), poly)) n++; return n >= pts.length * 0.5; }
        if (it.k === 'shape' && LINEY[it.shape]) { const [a, b] = lineEnds(it); return inPoly(rot(a), poly) && inPoly(rot(b), poly); }
        return inPoly(c, poly);
      });
      sel = expand(got);
    }
    buildProps(); redraw();
  }
}
cv.addEventListener('pointerup', endPointer);
cv.addEventListener('pointercancel', endPointer);
cv.addEventListener('dblclick', e => {
  const p = pos(e), it = hitTest(p); if (!it) return;
  if (it.k === 'text') openText({ item: it });
  else if (it.k === 'table') { const c = cellAt(it, p); if (c) openCell(it, c[0], c[1]); }
  else if (it.k === 'image' && it.kind === 'math') openMath(it);
  else if (it.k === 'image' && it.kind === 'graph') openGraph(it);
  else if (it.k === 'image' && !it.lock) openCrop(it);
});
desk.addEventListener('wheel', e => {
  if (e.ctrlKey || e.metaKey) { e.preventDefault(); setZoom(zoom * Math.exp(-e.deltaY * 0.0022), e.clientX, e.clientY); }
}, { passive: false });
desk.addEventListener('scroll', () => { endFast(); updateView(); redraw(); }, { passive: true });
desk.addEventListener('pointerdown', e => {
  if (e.target !== desk && e.target !== $('wrap') && e.target !== sheet) return;
  if (ed) finishEdit();
  if (sel.length && (tool === 'select' || tool === 'lasso')) { sel = []; buildProps(); redraw(); }
});

function eraseAt(p) {
  const r = sizes.erase / 2, hits = [];
  for (const it of P().items) {
    if (it.lock || (it.k !== 'stroke' && it.k !== 'shape') || it.erase) continue;
    if (hitItem(it, p, r, true)) hits.push(it);
  }
  if (!hits.length) return;
  if (!drag.c) { commit(); drag.c = true; }
  P().items = P().items.filter(i => !hits.includes(i)); endFast(); redraw();
}

/* ================= typing directly on the page ================= */
function openText(o) {
  finishEdit();
  let it = o.item; const isNew = !it;
  if (isNew) {
    const sticky = o.sticky, bg = sticky ? (st.stickyBg !== 'none' ? st.stickyBg : 'yellow') : st.textBg;
    it = stamp({ k: 'text', text: '', font: st.tfont, size: sticky ? Math.max(14, st.tsize - 2) : st.tsize, color: bg !== 'none' ? '#111827' : st.color, bold: st.tbold, italic: st.tital, align: st.talign, bg, rot: 0, x: o.at[0], y: o.at[1], w: bg !== 'none' ? 220 : 40 });
    if (sticky) { it.x -= 24; it.y -= 18; }
    it.y -= it.size * 0.65;
    layText(it);
  }
  if (sel.length) { sel = []; buildProps(); }
  ed = { kind: 'text', it, isNew, snap: snap(), orig: JSON.stringify(serItem(it)), auto: isNew && !hasBg(it) };
  hideItem = it; syncTextBar(it);
  const ta = $('ted'); ta.value = it.text; ta.hidden = false; styleEditor(); endFast(); redraw();
  setTimeout(() => { if (ed && ed.it === it) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } }, 0);
}
function openCell(it, r, c) {
  finishEdit();
  if (sel.length) { sel = []; buildProps(); }
  ed = { kind: 'cell', it, r, c, snap: snap(), orig: JSON.stringify(it.cells) };
  it.editCell = [r, c];
  const ta = $('ted'); ta.value = it.cells[r][c] || ''; ta.hidden = false; styleEditor(); endFast(); redraw();
  setTimeout(() => { if (ed && ed.it === it) { ta.focus(); ta.select(); } }, 0);
}
function styleEditor() {
  if (!ed) return;
  const ta = $('ted'), it = ed.it, z = zoom;
  if (ed.kind === 'text') {
    layText(it);
    const pad = it.pad, fam = (FONTS[it.font] || FONTS.sans)[1];
    Object.assign(ta.style, {
      left: it.x * z + 'px', top: it.y * z + 'px', width: Math.max(20, it.w * z) + 'px',
      font: (it.italic ? 'italic ' : '') + (it.bold ? '700 ' : '400 ') + (it.size * z) + 'px ' + fam,
      lineHeight: it.size * 1.3 * z + 'px', padding: pad * z + 'px', color: it.color,
      background: hasBg(it) ? STICKY[it.bg][1] : 'transparent', textAlign: it.align || 'left',
      transform: it.rot ? 'rotate(' + it.rot + 'rad)' : '', transformOrigin: 'center center'
    });
    ta.className = 'ted' + (hasBg(it) ? ' sticky' : '');
    ta.style.height = '0px'; ta.style.height = Math.max(it.h * z, ta.scrollHeight) + 'px';
  } else {
    layTable(it);
    const r = cellRect(it, ed.r, ed.c), head = it.head && ed.r === 0, c = center(it);
    Object.assign(ta.style, {
      left: r.x * z + 'px', top: r.y * z + 'px', width: r.w * z + 'px',
      font: (head ? '700 ' : '400 ') + (it.size * z) + 'px ' + (FONTS[it.font] || FONTS.sans)[1],
      lineHeight: it.size * 1.3 * z + 'px', padding: it.pad * z + 'px', color: it.color,
      background: head ? (it.hbg || '#e6edfb') : '#ffffff', textAlign: 'left',
      transform: it.rot ? 'rotate(' + it.rot + 'rad)' : '', transformOrigin: ((c[0] - r.x) * z) + 'px ' + ((c[1] - r.y) * z) + 'px'
    });
    ta.className = 'ted cell';
    ta.style.height = '0px'; ta.style.height = Math.max(r.h * z, ta.scrollHeight) + 'px';
  }
}
function edInput() {
  if (!ed) return;
  const ta = $('ted'), it = ed.it;
  if (ed.kind === 'text') {
    it.text = ta.value;
    if (ed.auto) {
      mctx.font = fontOf(it); let wd = 0;
      it.text.split('\n').forEach(l => { wd = Math.max(wd, mctx.measureText(l).width); });
      it.w = clamp(Math.ceil(wd) + it.size * 0.6 + 6, 40, Math.max(160, Math.min(700, P().w - it.x - 10)));
    }
  } else { it.cells[ed.r][ed.c] = ta.value; redraw(); }
  styleEditor();
}
function moveCell(dir) {
  const it = ed.it; let r = ed.r, c = ed.c + dir;
  if (c >= it.cols) { c = 0; r++; } if (c < 0) { c = it.cols - 1; r--; }
  if (r < 0) return;
  if (r >= it.rows) { it.cells.push(Array(it.cols).fill('')); it.rows++; }
  ed.r = r; ed.c = c; it.editCell = [r, c];
  const ta = $('ted'); ta.value = it.cells[r][c] || ''; styleEditor(); redraw(); ta.select();
}
function finishEdit() {
  if (!ed) return;
  if (dict) { try { dict.stop(); } catch (_) { /* already stopped */ } }
  const e2 = ed; ed = null; hideItem = null;
  const ta = $('ted'); ta.hidden = true; if (document.activeElement === ta) ta.blur();
  const it = e2.it, p = P();
  if (e2.kind === 'text') {
    it.text = it.text.replace(/\s+$/, '');
    if (e2.isNew) { if (it.text.trim()) { pushUndo(e2.snap); p.items.push(it); layText(it); } }
    else if (!it.text.trim()) { pushUndo(e2.snap); p.items = p.items.filter(i => i !== it); }
    else if (JSON.stringify(serItem(it)) !== e2.orig) pushUndo(e2.snap);
  } else {
    delete it.editCell; layTable(it);
    if (JSON.stringify(it.cells) !== e2.orig) pushUndo(e2.snap);
  }
  endFast(); redraw(); ui();
  if (LV.queue.length) { const q = LV.queue; LV.queue = []; q.forEach(lvApply); }
}
$('ted').addEventListener('input', edInput);
$('ted').addEventListener('keydown', e => {
  if (!ed) return;
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (e.key === 'Escape' || (e.key === 'Enter' && mod)) { e.preventDefault(); finishEdit(); return; }
  if (ed.kind === 'cell' && e.key === 'Tab') { e.preventDefault(); moveCell(e.shiftKey ? -1 : 1); return; }
  if (ed.kind === 'text' && mod && (k === 'b' || k === 'i')) { e.preventDefault(); applyTextProp(k === 'b' ? 'bold' : 'italic', !ed.it[k === 'b' ? 'bold' : 'italic']); }
});
function syncTextBar(it) {
  $('tfont').value = it ? it.font || 'sans' : st.tfont;
  $('tsize').value = it ? it.size : st.tsize;
  $('tbold').setAttribute('aria-pressed', !!(it ? it.bold : st.tbold));
  $('tital').setAttribute('aria-pressed', !!(it ? it.italic : st.tital));
  $('talign').value = it ? it.align || 'left' : st.talign;
  $('tbg').value = it ? it.bg || 'none' : (tool === 'sticky' ? st.stickyBg : st.textBg);
}
function applyTextProp(key, val) {
  if (ed && ed.kind === 'text') {
    ed.it[key] = val;
    if (key === 'bg' && val !== 'none') { ed.auto = false; if (ed.it.w < 160) ed.it.w = 220; if (ed.it.color === '#ffffff') ed.it.color = '#111827'; }
    edInput(); syncTextBar(ed.it); setTimeout(() => $('ted').focus(), 0); return;
  }
  const map = { font: 'tfont', size: 'tsize', bold: 'tbold', italic: 'tital', align: 'talign' };
  if (key === 'bg') st[tool === 'sticky' ? 'stickyBg' : 'textBg'] = val; else st[map[key]] = val;
  if (key === 'font') lsSet('np-font', val);
  syncTextBar(null);
}

/* ================= selection actions ================= */
let bpT = 0;
function buildPropsSoon() { clearTimeout(bpT); bpT = setTimeout(buildProps, 120); }
function delSel() { if (!sel.length) return; commit(); P().items = P().items.filter(i => !sel.includes(i)); sel = []; buildProps(); endFast(); redraw(); }
function clone(i) {
  const c = snapItem(i); if (c.fx) c.fx = Object.assign({}, c.fx); if (c.crop) c.crop = Object.assign({}, c.crop);
  delete c.editCell; c.id = uid(); return c;
}
function regroup(copies) { const m = {}; copies.forEach(c => { if (c.gid) c.gid = m[c.gid] || (m[c.gid] = uid()); }); return copies; }
function duplicate() {
  if (!sel.length) return; commit();
  const copies = regroup(sel.map(i => { const c = clone(i); c.x += 18; c.y += 18; c.lock = false; return c; }));
  P().items.push(...copies); sel = copies; buildProps(); redraw();
}
function order(dir) {
  if (!sel.length) return; commit();
  let items = P().items;
  if (dir === 'front') items = items.filter(i => !sel.includes(i)).concat(items.filter(i => sel.includes(i)));
  else if (dir === 'back') items = items.filter(i => sel.includes(i)).concat(items.filter(i => !sel.includes(i)));
  else if (dir === 'fwd') { for (let i = items.length - 2; i >= 0; i--) if (sel.includes(items[i]) && !sel.includes(items[i + 1])) [items[i], items[i + 1]] = [items[i + 1], items[i]]; }
  else if (dir === 'bwd') { for (let i = 1; i < items.length; i++) if (sel.includes(items[i]) && !sel.includes(items[i - 1])) [items[i], items[i - 1]] = [items[i - 1], items[i]]; }
  P().items = items; endFast(); redraw();
}
function toggleLock() { commit(); const lock = !sel.every(i => i.lock); sel.forEach(i => { i.lock = lock; }); buildProps(); redraw(); }
function selectAll() { setTool('select'); sel = P().items.filter(i => !i.lock && !(i.k === 'stroke' && i.erase)); buildProps(); redraw(); }
function group() { if (sel.length < 2) return toast('Select two or more things to group them.'); commit(); const g = uid(); sel.forEach(i => { i.gid = g; }); buildProps(); redraw(); toast('Grouped. Click any part to select the whole group.'); }
function ungroup() { if (!sel.some(i => i.gid)) return; commit(); sel.forEach(i => { delete i.gid; }); buildProps(); redraw(); toast('Ungrouped'); }
function units(list) {
  const m = new Map();
  list.forEach(i => { const k = i.gid || i; if (!m.has(k)) m.set(k, []); m.get(k).push(i); });
  return [...m.values()].map(items => ({ items, b: groupBox(items) }));
}
function align(how) {
  const us = units(sel.filter(i => !i.lock)); if (us.length < 2) return toast('Select two or more separate things to align them.');
  commit(); const B = groupBox(us.flatMap(u => u.items));
  us.forEach(u => {
    const b = u.b; let dx = 0, dy = 0;
    if (how === 'l') dx = B.x0 - b.x0; if (how === 'r') dx = B.x1 - b.x1; if (how === 'c') dx = (B.x0 + B.x1 - b.x0 - b.x1) / 2;
    if (how === 't') dy = B.y0 - b.y0; if (how === 'b') dy = B.y1 - b.y1; if (how === 'm') dy = (B.y0 + B.y1 - b.y0 - b.y1) / 2;
    u.items.forEach(i => { i.x += dx; i.y += dy; });
  });
  endFast(); redraw();
}
function distribute(axis) {
  const us = units(sel.filter(i => !i.lock)); if (us.length < 3) return toast('Select at least three separate things to space them evenly.');
  commit(); const a0 = axis === 'h' ? 'x0' : 'y0', a1 = axis === 'h' ? 'x1' : 'y1';
  us.sort((p, q) => p.b[a0] - q.b[a0]);
  const total = us[us.length - 1].b[a1] - us[0].b[a0], sum = us.reduce((s, u) => s + u.b[a1] - u.b[a0], 0), gap = (total - sum) / (us.length - 1);
  let at = us[0].b[a0];
  us.forEach(u => { const d = at - u.b[a0]; u.items.forEach(i => { if (axis === 'h') i.x += d; else i.y += d; }); at += u.b[a1] - u.b[a0] + gap; });
  endFast(); redraw();
}
function flip(axis) {
  commit();
  sel.forEach(it => {
    if (it.k === 'stroke') it.pts = it.pts.map(q => { const n = axis === 'h' ? [r1(it.ow - q[0]), q[1]] : [q[0], r1(it.oh - q[1])]; if (q[2] != null) n.push(q[2]); return n; });
    else if (it.k === 'text' || it.k === 'table') return;
    else if (axis === 'h') it.flipH = !it.flipH; else it.flipV = !it.flipV;
  });
  endFast(); redraw();
}
function nudge(dx, dy) { commit(); sel.forEach(i => { if (!i.lock) { i.x += dx; i.y += dy; } }); endFast(); redraw(); }
function applyColor(c) {
  const list = sel.filter(i => i.k === 'stroke' || i.k === 'shape' || i.k === 'text' || i.k === 'table' || i.k === 'badge' || (i.k === 'image' && i.kind === 'math'));
  if (!list.length) return false;
  commit();
  list.forEach(i => { if (i.k === 'image') recolorMath(i, c); else i.color = c; });
  endFast(); redraw(); buildProps(); return true;
}

/* ================= inserting ================= */
function addItem(it) { stamp(it); commit(); P().items.push(it); setTool('select'); sel = [it]; buildProps(); endFast(); redraw(); }
async function prepImage(src, maxSide) {
  const im = await loadImage(src), m = maxSide || 3600; // keep enough detail to crop a small part later
  let w = im.naturalWidth, hh = im.naturalHeight;
  const big = Math.max(w, hh) > m, heavy = src.length > 5e6;
  if (!big && !heavy) return { src, w, h: hh };
  const s = Math.min(1, m / Math.max(w, hh)); w = Math.round(w * s); hh = Math.round(hh * s);
  const c = document.createElement('canvas'); c.width = w; c.height = hh; c.getContext('2d').drawImage(im, 0, 0, w, hh);
  const png = /^data:image\/(png|gif|webp)/.test(src) && !heavy;
  return { src: png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.92), w, h: hh };
}
async function addImageSrc(src, at, kind) {
  try {
    const r = await prepImage(src), pg = P(), vw = pg.inf ? Math.min(view.w, 1100) : pg.w;
    let w = Math.min(r.w, vw * 0.7), hh = w * r.h / r.w;
    const vh = pg.inf ? view.h : pg.h;
    if (hh > vh * 0.75) { hh = vh * 0.75; w = hh * r.w / r.h; }
    const b = placeBox(w, hh, at);
    addItem({ k: 'image', kind: kind || 'photo', src: r.src, x: b.x, y: b.y, w, h: hh, rot: 0, nw: r.w });
  } catch (e) { toast(e.message || 'That picture could not be added.'); }
}
async function addImageFile(f, at) { if (!f) return; try { await addImageSrc(await readAsDataURL(f), at); } catch (_) { toast('That picture could not be read.'); } }
function fitTextWidth(it, max) {
  max = max || Math.min(600, P().w - 40);
  mctx.font = fontOf(it); let wd = 0;
  String(it.text).split('\n').forEach(l => { wd = Math.max(wd, mctx.measureText(l).width); });
  const pad = hasBg(it) ? Math.round(it.size * 0.55) * 2 : 0;
  it.w = clamp(Math.ceil(wd) + pad + 4, hasBg(it) ? 160 : 30, max); layText(it);
}
function addPlainText(t, at) {
  const it = { k: 'text', text: t, font: st.tfont, size: 22, color: st.color, bold: false, italic: false, align: 'left', bg: 'none', rot: 0, x: 0, y: 0, w: 600 };
  fitTextWidth(it); const b = placeBox(it.w, it.h, at); it.x = b.x; it.y = b.y; addItem(it);
}
function looksMath(t) { return /^\$\$?[\s\S]+\$\$?$/.test(t) || /^\\\[[\s\S]+\\\]$/.test(t) || /^\\\([\s\S]+\\\)$/.test(t) || (/\\(frac|sqrt|sum|int|alpha|beta|gamma|theta|pi|cdot|times|left|begin|lim|infty|vec|hat|over|partial|Delta|sigma|mu|lambda)\b/.test(t) && t.length < 600); }
function stripMath(t) { return t.trim().replace(/^\$\$?|\$\$?$/g, '').replace(/^\\\[|\\\]$/g, '').replace(/^\\\(|\\\)$/g, '').trim(); }
async function addTextOrMath(t, at) {
  if (looksMath(t)) {
    try { const r = await texToImage(stripMath(t), 26, st.color, true); const b = placeBox(r.w, r.h, at); addItem(Object.assign({ k: 'image', kind: 'math', x: b.x, y: b.y, rot: 0 }, r)); }
    catch (e) { toast(e.message); addPlainText(t, at); }
  } else addPlainText(t, at);
}
function insertTable(rows, cols) {
  const pg = P(), w = Math.min(cols * 120, (pg.inf ? view.w : pg.w) - 60);
  const it = { k: 'table', rows, cols, cells: Array.from({ length: rows }, () => Array(cols).fill('')), cw: Array(cols).fill(1 / cols), size: 16, color: '#111827', bcolor: '#64748b', head: true, hbg: '#e6edfb', font: 'sans', rot: 0, x: 0, y: 0, w };
  layTable(it); const b = placeBox(it.w, it.h); it.x = b.x; it.y = b.y;
  addItem(it); openCell(it, 0, 0);
}
/* ---- spreadsheet data (Google Sheets, Excel, any tab-separated text) becomes table cells ---- */
const GRID_MAXR = 500, GRID_MAXC = 30;
function parseTSV(t) {
  const rows = []; let row = [], cell = '', quoted = false;
  t = t.replace(/\r\n?/g, '\n').replace(/\n+$/, '');
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (quoted) { if (ch !== '"') cell += ch; else if (t[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (ch === '"' && cell === '') quoted = true;
    else if (ch === '\t') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  row.push(cell); rows.push(row); return rows;
}
function htmlGrid(html) { // only when the copied thing is a table and nothing else; DOMParser runs no scripts and loads nothing
  const doc = new DOMParser().parseFromString(html, 'text/html'), tables = doc.querySelectorAll('table');
  if (tables.length !== 1) return null;
  doc.querySelectorAll('style,script,meta,title').forEach(n => n.remove());
  const rest = doc.body.cloneNode(true); rest.querySelector('table')?.remove(); if (rest.textContent.trim()) return null;
  const grid = [];
  [...tables[0].rows].slice(0, GRID_MAXR + 1).forEach((tr, r) => {
    let c = 0; grid[r] = grid[r] || [];
    for (const td of tr.cells) {
      while (grid[r][c] !== undefined) c++;
      td.querySelectorAll('br').forEach(b => b.replaceWith('\u0001'));
      const text = td.textContent.replace(/\s+/g, ' ').replace(/ ?\u0001 ?/g, '\n').trim();
      for (let i = 0; i < Math.min(td.rowSpan || 1, 100); i++) for (let j = 0; j < Math.min(td.colSpan || 1, GRID_MAXC); j++) (grid[r + i] = grid[r + i] || [])[c + j] = i || j ? '' : text; // merged cells: text in the first one
      c += td.colSpan || 1;
    }
  });
  return grid;
}
function getGrid(html, text) {
  let g = html && /<table/i.test(html) ? htmlGrid(html) : null;
  if (!g && text && text.includes('\t')) { g = parseTSV(text); if (g.every(r => r[0] === '')) g = null; } // indented text is not a table
  if (!g) return null;
  while (g.length && !(g[g.length - 1] || []).some(v => v)) g.pop();
  if (!g.length) return null;
  const cols = Math.max(...g.map(r => (r ? r.length : 0)));
  return Array.from(g, r => Array.from({ length: cols }, (_, i) => String((r && r[i]) || '')));
}
const manyCells = g => !!g && g.length * g[0].length > 1;
function trimGrid(g) {
  if (g.length > GRID_MAXR || g[0].length > GRID_MAXC) toast(t('Only the first 500 rows and 30 columns were pasted.'));
  return g.slice(0, GRID_MAXR).map(r => r.slice(0, GRID_MAXC));
}
function insertGrid(grid, at) { // a new table, with columns sized to their contents
  const g = trimGrid(grid), pg = P(), rows = g.length, cols = g[0].length, base = 16;
  mctx.font = '400 ' + base + 'px ' + FONTS.sans[1];
  const widths = Array.from({ length: cols }, (_, c) => clamp(Math.max(...g.slice(0, 200).map(r => Math.max(...r[c].split('\n').map(l => mctx.measureText(l).width)))) + base * 1.3, 44, 320));
  const total = widths.reduce((a, b) => a + b, 0), room = Math.max(200, (pg.inf ? Math.max(view.w, 900) : pg.w) - 40);
  const size = total > room ? Math.max(10, Math.floor(base * room / total)) : base;
  const it = { k: 'table', rows, cols, cells: g, cw: widths.map(w => w / total), size, color: '#111827', bcolor: '#64748b', head: rows > 1, hbg: '#e6edfb', font: 'sans', rot: 0, x: 0, y: 0, w: Math.min(total * size / base, room) };
  layTable(it);
  const b = at ? { x: clamp(at[0], 0, Math.max(0, pg.w - it.w)), y: clamp(at[1], 0, Math.max(0, pg.h - it.h)) } : placeBox(it.w, it.h);
  it.x = b.x; it.y = b.y; addItem(it);
  toast(!pg.inf && it.h > pg.h ? t('The table is longer than the page. Make the text smaller, or use an infinite whiteboard.') : t('Table added') + ' (' + rows + ' × ' + cols + ')');
}
function fillGrid(it, r0, c0, grid) { // fill cells from (r0, c0), adding rows and columns as needed
  const g = trimGrid(grid);
  change(() => {
    const rows = Math.min(GRID_MAXR, r0 + g.length), cols = Math.min(GRID_MAXC, c0 + g[0].length);
    while (it.cols < cols) { it.cells.forEach(r => r.push('')); it.cols++; it.cw = it.cw.map(f => f * (it.cols - 1) / it.cols).concat(1 / it.cols); it.w += it.w / (it.cols - 1); }
    while (it.rows < rows) { it.cells.push(Array(it.cols).fill('')); it.rows++; }
    const room = P().w - it.x - 10; if (it.w > room && room > 200) it.w = room;
    g.forEach((row, i) => row.forEach((v, j) => { if (r0 + i < it.rows && c0 + j < it.cols) it.cells[r0 + i][c0 + j] = v; }));
    layTable(it);
  }, true);
}
let lastCell = null; // the cell last clicked in a selected table: pasting starts there
cv.addEventListener('pointerup', e => { if (sel.length === 1 && sel[0].k === 'table') { const c = cellAt(sel[0], pos(e)); if (c) lastCell = { it: sel[0], r: c[0], c: c[1] }; } });
function pasteGrid(html, text) { // true if the clipboard was used as table data
  let g = getGrid(html, text);
  const it = sel.length === 1 && sel[0].k === 'table' && !sel[0].lock ? sel[0] : null;
  if (it) {
    const one = String(text || '').trim();
    if (!g && one && !one.includes('\n') && one.length < 500) g = [[one]];
    if (g) { const at = lastCell && lastCell.it === it ? lastCell : { r: 0, c: 0 }; fillGrid(it, at.r, at.c, g); return true; }
  }
  if (!manyCells(g)) return false;
  insertGrid(g); return true;
}
$('ted').addEventListener('paste', e => { // pasting several cells while typing in a cell, or into an empty new text box
  const cd = e.clipboardData; if (!ed || !cd) return;
  const g = getGrid(cd.getData('text/html'), cd.getData('text/plain')); if (!manyCells(g)) return;
  if (ed.kind === 'cell') { e.preventDefault(); const { it, r, c } = ed; finishEdit(); setTool('select'); sel = [it]; fillGrid(it, r, c, g); }
  else if (!ed.it.text) { e.preventDefault(); const at = [ed.it.x, ed.it.y]; finishEdit(); insertGrid(g, at); }
});
const CLIPMARK = '⁣notepad-studio-clip:';
document.addEventListener('copy', e => {
  if (isTyping(e.target) || !sel.length) return;
  e.preventDefault(); clip = sel.map(clone); clipN = 0; e.clipboardData.setData('text/plain', CLIPMARK + Date.now());
  toast(sel.length + (sel.length === 1 ? ' item' : ' items') + ' copied');
});
document.addEventListener('cut', e => {
  if (isTyping(e.target) || !sel.length) return;
  e.preventDefault(); clip = sel.map(clone); clipN = 0; e.clipboardData.setData('text/plain', CLIPMARK + Date.now()); delSel();
});
function pasteClip() {
  if (!clip) return; clipN++; commit();
  const copies = regroup(clip.map(i => { const c = clone(i); c.x += 18 * clipN; c.y += 18 * clipN; return c; }));
  P().items.push(...copies); setTool('select'); sel = copies; buildProps(); redraw();
}
document.addEventListener('paste', e => {
  if (viewOnly || isTyping(e.target) || document.querySelector('dialog[open]')) return;
  const cd = e.clipboardData; if (!cd) return;
  const files = [...cd.files || []];
  const img = files.find(f => f.type.startsWith('image/')) || [...cd.items].filter(i => i.type.startsWith('image/')).map(i => i.getAsFile())[0];
  // table data first: Excel also puts a picture of the cells on the clipboard
  const t0 = cd.getData('text/plain');
  if (!(t0 && t0.startsWith(CLIPMARK)) && pasteGrid(cd.getData('text/html'), t0)) { e.preventDefault(); return; }
  if (img) { e.preventDefault(); addImageFile(img); return; }
  const pdf = files.find(f => f.type === 'application/pdf'); if (pdf) { e.preventDefault(); importPdf(pdf); return; }
  const t = cd.getData('text/plain');
  if (t && t.startsWith(CLIPMARK)) { e.preventDefault(); pasteClip(); return; }
  const html = cd.getData('text/html'), m = html && html.match(/<img[^>]+src="(data:image\/[^"]+)"/i);
  if (m && !(t && t.trim())) { e.preventDefault(); addImageSrc(m[1]); return; }
  if (t && t.trim()) { e.preventDefault(); addTextOrMath(t.trim()); }
});
async function pasteButton() {
  const hint = 'Press Ctrl+V (Cmd+V on Mac) to paste.';
  if (!navigator.clipboard || !navigator.clipboard.read) { if (clip) pasteClip(); else toast(hint); return; }
  try {
    const list = await navigator.clipboard.read();
    let html = '', plain = '';
    for (const it of list) {
      if (it.types.includes('text/html')) html = await (await it.getType('text/html')).text();
      if (it.types.includes('text/plain')) plain = await (await it.getType('text/plain')).text();
    }
    if (!plain.startsWith(CLIPMARK) && pasteGrid(html, plain)) return;
    for (const it of list) { const ty = it.types.find(t => t.startsWith('image/')); if (ty) { await addImageFile(await it.getType(ty)); return; } }
    for (const it of list) if (it.types.includes('text/plain')) {
      const t = (await (await it.getType('text/plain')).text()).trim();
      if (t.startsWith(CLIPMARK)) { pasteClip(); return; }
      if (t) { addTextOrMath(t); return; }
    }
    if (clip) pasteClip(); else toast('The clipboard is empty.');
  } catch (_) { if (clip) pasteClip(); else toast(hint); }
}
function isTyping(t) { return t && t.closest && !!t.closest('input,textarea,select,[contenteditable="true"]'); }

desk.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); desk.classList.add('drop'); } });
desk.addEventListener('dragleave', e => { if (e.target === desk) desk.classList.remove('drop'); });
desk.addEventListener('drop', async e => {
  desk.classList.remove('drop'); if (!e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault();
  if (viewOnly) return toast('This shared notebook is view-only. Save a copy first.');
  const at = pos(e);
  for (const f of e.dataTransfer.files) {
    if (f.type.startsWith('image/')) await addImageFile(f, at);
    else if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) await importPdf(f);
    else if (/\.json$/i.test(f.name)) await openBookFile(f);
    else if (f.type.startsWith('text/')) addPlainText((await f.text()).slice(0, 20000), at);
  }
});

/* ================= formulas ================= */
const SNIPS = [['a/b', '\\frac{}{}'], ['√', '\\sqrt{}'], ['ⁿ√', '\\sqrt[n]{}'], ['x²', '^{2}'], ['xₙ', '_{n}'], ['±', '\\pm '], ['×', '\\times '], ['÷', '\\div '], ['·', '\\cdot '], ['≠', '\\neq '], ['≤', '\\le '], ['≥', '\\ge '], ['≈', '\\approx '], ['∞', '\\infty '],
  ['π', '\\pi '], ['θ', '\\theta '], ['α', '\\alpha '], ['β', '\\beta '], ['λ', '\\lambda '], ['μ', '\\mu '], ['σ', '\\sigma '], ['Δ', '\\Delta '], ['Σ', '\\sum_{i=1}^{n} '], ['∫', '\\int_{a}^{b} '], ['lim', '\\lim_{x \\to 0} '], ['d/dx', '\\frac{d}{dx}'], ['∂', '\\partial '],
  ['→', '\\to '], ['⇒', '\\Rightarrow '], ['∈', '\\in '], ['ℝ', '\\mathbb{R}'], ['°', '^{\\circ}'], ['∠', '\\angle '], ['vec', '\\vec{}'], ['( )', '\\left( \\right)'], ['matrix', '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}'],
  ['cases', 'f(x)=\\begin{cases} x & x \\ge 0 \\\\ -x & x < 0 \\end{cases}'], ['sin', '\\sin '], ['log', '\\log '], ['quadratic', 'x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}']];
let mathCtx = null, mathT = 0;
async function ensureMathJax() {
  if (!window.MathJax || !window.MathJax.startup) window.MathJax = { startup: { typeset: false }, svg: { fontCache: 'none' }, tex: { packages: { '[+]': ['ams'] } } };
  if (!window.MathJax.tex2svgPromise) await loadScript(CDN.mathjax);
  await window.MathJax.startup.promise;
}
async function texToImage(tex, px, color, display) {
  await ensureMathJax();
  const node = await MathJax.tex2svgPromise(tex, { display: !!display });
  const svg = node.querySelector('svg');
  const err = svg && svg.querySelector('[data-mml-node="merror"]');
  if (!svg || err) throw new Error('Formula problem: ' + ((err && (err.getAttribute('data-mjx-error') || err.textContent)) || 'check the LaTeX'));
  const ex = px * 0.45, w = parseFloat(svg.getAttribute('width')) * ex, hh = parseFloat(svg.getAttribute('height')) * ex;
  svg.setAttribute('width', w * 3); svg.setAttribute('height', hh * 3); svg.setAttribute('style', 'color:' + color);
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await loadImage(src);
  return { src, w, h: hh, nw: w, tex, fpx: px, color, display: !!display };
}
async function recolorMath(it, color) {
  try { const r = await texToImage(it.tex, it.fpx || 26, color, it.display); const s = it.w / (it.nw || it.w); it.src = r.src; it.color = color; it.nw = r.w; it.w = r.w * s; it.h = r.h * s; endFast(); redraw(); dirty(); }
  catch (e) { toast(e.message); }
}
function openMath(it) {
  mathCtx = { item: it || null };
  $('dMathT').textContent = it ? 'Edit formula' : 'Add a formula';
  $('fx').value = it ? it.tex : ''; $('fsize').value = it ? String(it.fpx || 26) : '26';
  if (![...$('fsize').options].some(o => o.value === $('fsize').value)) $('fsize').value = '26';
  $('fcolor').value = it ? (it.color || '#111827') : st.color; $('fdisp').checked = it ? it.display !== false : true;
  $('dMath').showModal(); $('fx').focus(); mathPreview();
  ensureMathJax().then(mathPreview).catch(e => { $('fprev').innerHTML = ''; $('fprev').append(h('span', { class: 'bad', text: e.message })); });
}
function mathPreview() {
  clearTimeout(mathT);
  mathT = setTimeout(() => {
    const t = $('fx').value.trim(), box = $('fprev');
    if (!t) { box.innerHTML = '<span class="muted">Preview appears here</span>'; return; }
    if (!window.MathJax || !MathJax.tex2svg) { box.innerHTML = '<span class="muted">Loading the formula engine…</span>'; return; }
    try {
      const n = MathJax.tex2svg(stripMath(t), { display: $('fdisp').checked }), err = n.querySelector('[data-mml-node="merror"]');
      box.innerHTML = '';
      if (err) box.append(h('span', { class: 'bad', text: 'Problem: ' + (err.getAttribute('data-mjx-error') || err.textContent) }));
      else { const s = n.querySelector('svg'); s.style.fontSize = (+$('fsize').value) + 'px'; s.style.color = $('fcolor').value; box.append(s); }
    } catch (e) { box.textContent = e.message; }
  }, 160);
}
['fx', 'fsize', 'fcolor', 'fdisp'].forEach(id => $(id).addEventListener('input', mathPreview));
$('fdisp').addEventListener('change', mathPreview);
function insertAtCursor(ta, s) {
  const a = ta.selectionStart, b = ta.selectionEnd, v = ta.value;
  ta.value = v.slice(0, a) + s + v.slice(b);
  const i = s.indexOf('{}'), c = a + (i >= 0 ? i + 1 : s.length);
  ta.focus(); ta.setSelectionRange(c, c); ta.dispatchEvent(new Event('input'));
}
$('fx').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $('dMath').close('ok'); } });
$('dMath').addEventListener('close', async () => {
  const o = mathCtx; mathCtx = null; if ($('dMath').returnValue !== 'ok' || !o) return;
  const t = stripMath($('fx').value); if (!t) return;
  try {
    const r = await texToImage(t, +$('fsize').value, $('fcolor').value, $('fdisp').checked);
    if (o.item) {
      const it = o.item, c = center(it), s = (it.w / (it.nw || it.w)) || 1; commit();
      Object.assign(it, r, { w: r.w * s, h: r.h * s }); it.x = c[0] - it.w / 2; it.y = c[1] - it.h / 2; buildProps(); endFast(); redraw();
    } else if (o.replace) { // a formula read from handwriting takes the handwriting's place
      const b = groupBox(o.replace), it = stamp(Object.assign({ k: 'image', kind: 'math', x: b.x0, y: b.y0, rot: 0 }, r));
      commit(); P().items = P().items.filter(i => !o.replace.includes(i)); P().items.push(it);
      setTool('select'); sel = [it]; buildProps(); endFast(); redraw();
    } else { const b = placeBox(r.w, r.h); addItem(Object.assign({ k: 'image', kind: 'math', x: b.x, y: b.y, rot: 0 }, r)); }
  } catch (e) { toast(e.message); }
});

/* ================= graph plotter ================= */
const MATHS = {};
Object.getOwnPropertyNames(Math).forEach(k => { MATHS[k] = Math[k]; });
Object.assign(MATHS, { pi: Math.PI, e: Math.E, ln: Math.log, log: Math.log10, sec: x => 1 / Math.cos(x), csc: x => 1 / Math.sin(x), cot: x => 1 / Math.tan(x), arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan });
const CONSTS = { x: 1, pi: 1, e: 1, PI: 1, E: 1 };
function compileFn(src) {
  const e = src.trim();
  if (!/^[\w\s.+\-*/^(),]*$/.test(e)) throw new Error('Only numbers, x, + - * / ^ ( ) and maths functions are allowed.');
  const toks = e.match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[A-Za-z_]\w*|\*\*|\S/g) || [];
  let out = '', prev = null;
  for (const t of toks) {
    const isNum = /^[\d.]/.test(t), isId = /^[A-Za-z_]/.test(t);
    if (isId && !Object.prototype.hasOwnProperty.call(MATHS, t) && t !== 'x') throw new Error('Unknown name "' + t + '"');
    const prevVal = prev && (/^[\d.]/.test(prev) || prev === ')' || CONSTS[prev]);
    if (prevVal && (isId || t === '(' || (isNum && prev === ')'))) out += '*';
    out += t === '^' ? '**' : t; out += ' '; prev = t;
  }
  // eslint-disable-next-line no-new-func
  const f = new Function('M', 'x', 'with(M){return (' + out + ');}');
  f(MATHS, 1.234);
  return x => f(MATHS, x);
}
function parseGraph(spec) {
  const items = [], colors = ['#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c', '#0891b2', '#db2777'];
  spec.fns.split('\n').map(s => s.trim()).filter(Boolean).forEach((line, i) => {
    const color = colors[i % colors.length]; let m;
    if ((m = line.match(/^\(\s*([^,]+),([^)]+)\)$/))) { items.push({ type: 'pt', x: compileFn(m[1])(0), y: compileFn(m[2])(0), color, label: line }); return; }
    if ((m = line.match(/^x\s*=\s*(.+)$/i))) { items.push({ type: 'vx', x: compileFn(m[1])(0), color, label: line }); return; }
    const body = line.replace(/^y\s*=\s*/i, '').replace(/^f\s*\(\s*x\s*\)\s*=\s*/i, '');
    items.push({ type: 'fn', f: compileFn(body), color, label: 'y = ' + body });
  });
  return items;
}
function niceStep(r) { const p = Math.pow(10, Math.floor(Math.log10(r))), n = r / p; return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * p; }
function fmtN(v, step) { const d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9)); return (Math.abs(v) < step / 1e6 ? 0 : v).toFixed(d); }
function renderGraph(spec, scale) {
  const W = 640, H = 440, items = parseGraph(spec);
  let x0 = +spec.x0, x1 = +spec.x1; if (!(x1 > x0)) { x0 = -10; x1 = 10; }
  let y0 = spec.y0 === '' || spec.y0 == null ? NaN : +spec.y0, y1 = spec.y1 === '' || spec.y1 == null ? NaN : +spec.y1;
  if (!(y1 > y0)) {
    const vals = [];
    items.forEach(it => {
      if (it.type === 'fn') for (let i = 0; i <= 300; i++) { const v = it.f(x0 + (x1 - x0) * i / 300); if (isFinite(v)) vals.push(v); }
      if (it.type === 'pt') vals.push(it.y);
    });
    vals.sort((a, b) => a - b);
    if (vals.length) { y0 = vals[Math.floor(vals.length * 0.03)]; y1 = vals[Math.ceil(vals.length * 0.97) - 1]; } else { y0 = -10; y1 = 10; }
    if (y1 - y0 < 1e-9) { y0 -= 1; y1 += 1; }
    const pad = (y1 - y0) * 0.12; y0 -= pad; y1 += pad;
    if (y0 > 0 && y0 < (y1 - y0) * 0.3) y0 = -(y1 - y0) * 0.05;
    if (y1 < 0 && -y1 < (y1 - y0) * 0.3) y1 = (y1 - y0) * 0.05;
  }
  const c = document.createElement('canvas'); c.width = W * scale; c.height = H * scale;
  const g = c.getContext('2d'); g.scale(scale, scale);
  const X = v => (v - x0) / (x1 - x0) * W, Y = v => H - (v - y0) / (y1 - y0) * H;
  if (!spec.trans) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); }
  const sx = niceStep((x1 - x0) / 10), sy = niceStep((y1 - y0) / 8);
  const ax = clamp(Y(0), 0, H), ay = clamp(X(0), 0, W);
  if (spec.grid) {
    g.lineWidth = 1; g.strokeStyle = '#e3e8f0'; g.beginPath();
    for (let v = Math.ceil(x0 / sx) * sx; v <= x1; v += sx) { g.moveTo(X(v), 0); g.lineTo(X(v), H); }
    for (let v = Math.ceil(y0 / sy) * sy; v <= y1; v += sy) { g.moveTo(0, Y(v)); g.lineTo(W, Y(v)); }
    g.stroke();
  }
  g.strokeStyle = '#1f2937'; g.fillStyle = '#1f2937'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, ax); g.lineTo(W, ax); g.moveTo(ay, 0); g.lineTo(ay, H); g.stroke();
  arrowHead(g, [W - 10, ax], [W, ax], 2.2); arrowHead(g, [ay, 10], [ay, 0], 2.2);
  g.font = '11px system-ui,sans-serif'; g.textBaseline = 'top'; g.textAlign = 'center';
  for (let v = Math.ceil(x0 / sx) * sx; v <= x1; v += sx) { if (Math.abs(v) < sx / 2) continue; const px = X(v); if (px < 12 || px > W - 12) continue; g.beginPath(); g.moveTo(px, ax - 3); g.lineTo(px, ax + 3); g.stroke(); g.fillText(fmtN(v, sx), px, ax + 5 > H - 14 ? ax - 16 : ax + 5); }
  g.textAlign = 'right'; g.textBaseline = 'middle';
  for (let v = Math.ceil(y0 / sy) * sy; v <= y1; v += sy) { if (Math.abs(v) < sy / 2) continue; const py = Y(v); if (py < 10 || py > H - 10) continue; g.beginPath(); g.moveTo(ay - 3, py); g.lineTo(ay + 3, py); g.stroke(); g.fillText(fmtN(v, sy), ay - 6 < 24 ? ay + 30 : ay - 6, py); }
  g.font = 'italic 15px Georgia,serif'; g.textAlign = 'left'; g.fillText('x', W - 14, ax - 12); g.fillText('y', ay + 8, 10);
  items.forEach(it => {
    g.strokeStyle = g.fillStyle = it.color; g.lineWidth = 2.4; g.lineJoin = 'round';
    if (it.type === 'vx') { g.setLineDash([6, 4]); g.beginPath(); g.moveTo(X(it.x), 0); g.lineTo(X(it.x), H); g.stroke(); g.setLineDash([]); return; }
    if (it.type === 'pt') { g.beginPath(); g.arc(X(it.x), Y(it.y), 4.5, 0, TAU); g.fill(); g.font = '12px system-ui,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText(it.label, X(it.x) + 7, Y(it.y) - 3); return; }
    g.beginPath(); let pen = false, py = 0; const N = W * 2;
    for (let i = 0; i <= N; i++) {
      const x = x0 + (x1 - x0) * i / N, y = it.f(x);
      if (!isFinite(y)) { pen = false; continue; }
      const sxp = X(x), syp = Y(y);
      if (pen && Math.abs(syp - py) > H * 1.2) pen = false;
      if (syp < -H * 3 || syp > H * 4) { pen = false; py = syp; continue; }
      pen ? g.lineTo(sxp, syp) : g.moveTo(sxp, syp); pen = true; py = syp;
    }
    g.stroke();
  });
  if (spec.legend) {
    const fl = items.filter(i => i.type !== 'pt'); if (fl.length) {
      g.font = '13px system-ui,sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
      const wd = Math.max(...fl.map(i => g.measureText(i.label).width)) + 40, hh = fl.length * 20 + 10;
      g.fillStyle = 'rgba(255,255,255,.88)'; g.strokeStyle = '#d0d7e2'; g.lineWidth = 1; g.fillRect(8, 8, wd, hh); g.strokeRect(8, 8, wd, hh);
      fl.forEach((it, i) => { g.strokeStyle = it.color; g.lineWidth = 3; g.setLineDash(it.type === 'vx' ? [6, 4] : []); g.beginPath(); g.moveTo(16, 23 + i * 20); g.lineTo(36, 23 + i * 20); g.stroke(); g.fillStyle = '#1f2937'; g.fillText(it.label, 42, 23 + i * 20); });
      g.setLineDash([]);
    }
  }
  return c;
}
let graphCtx = null, graphT = 0;
function graphSpec() { return { fns: $('gfn').value, x0: $('gx0').value, x1: $('gx1').value, y0: $('gy0').value, y1: $('gy1').value, grid: $('ggrid').checked, trans: $('gtrans').checked, legend: $('gleg').checked }; }
function openGraph(it) {
  graphCtx = { item: it || null }; const s = it && it.spec;
  $('dGraphT').textContent = it ? 'Edit graph' : 'Plot a graph';
  if (s) { $('gfn').value = s.fns; $('gx0').value = s.x0; $('gx1').value = s.x1; $('gy0').value = s.y0; $('gy1').value = s.y1; $('ggrid').checked = s.grid; $('gtrans').checked = s.trans; $('gleg').checked = s.legend !== false; }
  $('dGraph').showModal(); graphPreview();
}
function graphPreview() {
  clearTimeout(graphT);
  graphT = setTimeout(() => {
    const pc = $('gprev'), g = pc.getContext('2d');
    try { const c = renderGraph(graphSpec(), 1); g.clearRect(0, 0, pc.width, pc.height); g.drawImage(c, 0, 0); $('gerr').textContent = ''; $('gok').disabled = false; }
    catch (e) { $('gerr').textContent = e.message; $('gok').disabled = true; }
  }, 150);
}
['gfn', 'gx0', 'gx1', 'gy0', 'gy1', 'ggrid', 'gtrans', 'gleg'].forEach(id => $(id).addEventListener('input', graphPreview));
$('dGraph').addEventListener('close', () => {
  const o = graphCtx; graphCtx = null; if ($('dGraph').returnValue !== 'ok' || !o) return;
  try {
    const spec = graphSpec(), src = renderGraph(spec, 2).toDataURL('image/png'), w = 480, hh = 330;
    if (o.item) { commit(); Object.assign(o.item, { src, spec }); buildProps(); endFast(); redraw(); }
    else { const b = placeBox(w, hh); addItem({ k: 'image', kind: 'graph', src, spec, x: b.x, y: b.y, w, h: hh, rot: 0, nw: w }); }
  } catch (e) { toast(e.message); }
});

/* ================= crop ================= */
// A big, sharp crop view with zoom and pan, eight handles, exact numbers, arrow-key nudging and a magnifier.
let crop = null;
const CROP_MIN = 8, CROP_ZMIN = 0.03, CROP_ZMAX = 24;
const natW = p => p.naturalWidth || p.width, natH = p => p.naturalHeight || p.height;
function cropLayout() { // the canvas has one pixel per screen pixel, so it stays sharp on high-density screens
  const c = $('ccv'), v = $('cview'), dpr = Math.min(3, window.devicePixelRatio || 1);
  crop.cw = Math.max(80, v.clientWidth); crop.ch = Math.max(80, v.clientHeight); crop.dpr = dpr;
  c.width = Math.round(crop.cw * dpr); c.height = Math.round(crop.ch * dpr);
}
function cropClampView() {
  const k = crop, mx = Math.min(80, k.cw / 3), my = Math.min(80, k.ch / 3), w = k.nw * k.z, h = k.nh * k.z;
  k.ox = clamp(k.ox, mx - w, k.cw - mx); k.oy = clamp(k.oy, my - h, k.ch - my);
}
function cropFit(box) { // fit the whole picture, or a region of it, in the view
  const k = crop, r = box || { x: 0, y: 0, w: k.nw, h: k.nh }, pad = box ? 48 : 14;
  let z = Math.min((k.cw - pad * 2) / r.w, (k.ch - pad * 2) / r.h);
  k.z = clamp(box ? z : Math.min(z, 3), CROP_ZMIN, CROP_ZMAX);
  k.ox = k.cw / 2 - (r.x + r.w / 2) * k.z; k.oy = k.ch / 2 - (r.y + r.h / 2) * k.z; cropClampView();
}
function cropZoomAt(z2, sx, sy) { // zoom, keeping the point under (sx, sy) still
  const k = crop; z2 = clamp(z2, CROP_ZMIN, CROP_ZMAX);
  const ix = (sx - k.ox) / k.z, iy = (sy - k.oy) / k.z; k.z = z2; k.ox = sx - ix * z2; k.oy = sy - iy * z2; cropClampView();
}
function cropSource() { // when zoomed out a lot, draw from a pre-shrunk copy so thin lines and text stay crisp
  const k = crop, need = k.z * k.dpr, n = need >= 1 ? 0 : Math.min(6, Math.floor(Math.log2(1 / need)));
  for (let i = k.mips.length; i <= n; i++) {
    const p = k.mips[i - 1], c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(natW(p) / 2)); c.height = Math.max(1, Math.ceil(natH(p) / 2));
    const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(p, 0, 0, c.width, c.height); k.mips[i] = c;
  }
  return k.mips[n];
}
function cropHandles() {
  const k = crop, r = k.r, z = k.z, x0 = k.ox + r.x * z, y0 = k.oy + r.y * z, x1 = x0 + r.w * z, y1 = y0 + r.h * z, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const hs = { tl: [x0, y0], tr: [x1, y0], bl: [x0, y1], br: [x1, y1] };
  if (x1 - x0 > 56) { hs.t = [mx, y0]; hs.b = [mx, y1]; }
  if (y1 - y0 > 56) { hs.l = [x0, my]; hs.r = [x1, my]; }
  return hs;
}
function cropHandleAt(sp) {
  let best = null, bd = crop.touch ? 24 : 14;
  for (const [n, p] of Object.entries(cropHandles())) { const d = Math.hypot(p[0] - sp[0], p[1] - sp[1]); if (d < bd) { bd = d; best = n; } }
  return best;
}
function drawCrop() {
  const c = $('ccv'), g = c.getContext('2d'), k = crop, { z, ox, oy, dpr, r, cw, ch } = k;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#20242c'; g.fillRect(0, 0, c.width, c.height);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.imageSmoothingEnabled = z * dpr < 3; g.imageSmoothingQuality = 'high'; // show real pixels when zoomed right in
  g.drawImage(cropSource(), ox, oy, k.nw * z, k.nh * z);
  const x = ox + r.x * z, y = oy + r.y * z, w = r.w * z, hh = r.h * z;
  g.fillStyle = 'rgba(0,0,0,.58)'; g.beginPath(); g.rect(0, 0, cw, ch); g.rect(x, y, w, hh); g.fill('evenodd');
  g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeRect(x, y, w, hh); g.lineWidth = 1.5; g.strokeStyle = '#fff'; g.strokeRect(x, y, w, hh);
  g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.45)'; g.beginPath();
  for (let i = 1; i < 3; i++) { g.moveTo(x + w * i / 3, y); g.lineTo(x + w * i / 3, y + hh); g.moveTo(x, y + hh * i / 3); g.lineTo(x + w, y + hh * i / 3); }
  g.stroke();
  for (const [, p] of Object.entries(cropHandles())) { g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1; g.beginPath(); g.rect(p[0] - 6, p[1] - 6, 12, 12); g.fill(); g.stroke(); }
  // size label
  const lab = Math.round(r.w) + ' × ' + Math.round(r.h) + ' px'; g.font = '600 12px system-ui,sans-serif';
  const lw = g.measureText(lab).width + 14, lx = clamp(x, 4, cw - lw - 4), ly = y > 30 ? y - 26 : y + hh + 6;
  g.fillStyle = 'rgba(15,23,42,.88)'; g.beginPath(); rrPath(g, lx, clamp(ly, 4, ch - 26), lw, 22, 6); g.fill(); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(lab, lx + 7, clamp(ly, 4, ch - 26) + 11);
  // magnifier while dragging, so the exact pixel being placed is visible
  if (k.d && k.d.focus && k.d.m !== 'pan' && k.d.m !== 'pinch') {
    const S = 140, f = k.d.focus, left = k.d.sp && k.d.sp[0] < cw / 2 && k.d.sp[1] < ch / 2 ? cw - S - 10 : 10, top = 10, span = S / 5; // 5x
    g.save(); g.beginPath(); g.rect(left, top, S, S); g.clip(); g.fillStyle = '#20242c'; g.fillRect(left, top, S, S); g.imageSmoothingEnabled = false;
    g.drawImage(k.im, f[0] - span / 2, f[1] - span / 2, span, span, left, top, S, S);
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1; g.beginPath(); g.moveTo(left + S / 2, top); g.lineTo(left + S / 2, top + S); g.moveTo(left, top + S / 2); g.lineTo(left + S, top + S / 2); g.stroke(); g.restore();
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(left, top, S, S);
  }
  $('cZoomLbl').textContent = Math.round(z * 100) + '%';
}
function cropFields() { const r = crop.r; $('cX').value = Math.round(r.x); $('cY').value = Math.round(r.y); $('cW').value = Math.round(r.w); $('cH').value = Math.round(r.h); }
function cropRedraw() { cropFields(); drawCrop(); }
function openCrop(it) {
  const im = getImg(it.src); if (!im) { toast('The picture is still loading.'); return; }
  const nw = natW(im), nh = natH(im);
  crop = { it, im, nw, nh, r: it.crop ? Object.assign({}, it.crop) : { x: 0, y: 0, w: nw, h: nh }, asp: 0, z: 1, ox: 0, oy: 0, mips: [im], ptrs: new Map(), d: null, space: false, hand: false, touch: false, dpr: 1, cw: 100, ch: 100 };
  $('casp').value = '0'; $('cHand').setAttribute('aria-pressed', 'false');
  $('dCrop').showModal(); cropLayout(); cropFit(); cropRedraw(); $('ccv').focus({ preventScroll: true }); updCropCursor();
}
function cropScreen(e) { const b = $('ccv').getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
function cropImg(sp) { return [(sp[0] - crop.ox) / crop.z, (sp[1] - crop.oy) / crop.z]; }
function fixCrop(r, anchor) {
  const { nw, nh, asp } = crop;
  r.w = Math.max(CROP_MIN, r.w); r.h = Math.max(CROP_MIN, r.h);
  if (asp) { if (r.w / r.h > asp) r.w = r.h * asp; else r.h = r.w / asp; }
  if (anchor) { if (anchor[0] > r.x) r.x = anchor[0] - r.w; if (anchor[1] > r.y) r.y = anchor[1] - r.h; }
  r.w = Math.min(r.w, nw); r.h = Math.min(r.h, nh);
  r.x = clamp(r.x, 0, nw - r.w); r.y = clamp(r.y, 0, nh - r.h);
}
function cropResize(h, p, o) { // drag one of the eight handles; the opposite side stays put
  const k = crop; let x0 = o.x, y0 = o.y, x1 = o.x + o.w, y1 = o.y + o.h;
  const px = clamp(p[0], 0, k.nw), py = clamp(p[1], 0, k.nh);
  if (h.includes('l')) x0 = Math.min(px, x1 - CROP_MIN); if (h.includes('r')) x1 = Math.max(px, x0 + CROP_MIN);
  if (h.includes('t')) y0 = Math.min(py, y1 - CROP_MIN); if (h.includes('b')) y1 = Math.max(py, y0 + CROP_MIN);
  let r = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; const asp = k.asp;
  if (asp) {
    if (h.length === 2) {
      const ax = h.includes('l') ? x1 : x0, ay = h.includes('t') ? y1 : y0; let w = r.w, hh = r.h;
      if (w / hh > asp) w = hh * asp; else hh = w / asp;
      const f = Math.min(1, (h.includes('l') ? ax : k.nw - ax) / w, (h.includes('t') ? ay : k.nh - ay) / hh); w *= f; hh *= f;
      r = { x: h.includes('l') ? ax - w : ax, y: h.includes('t') ? ay - hh : ay, w, h: hh };
    } else if (h === 'l' || h === 'r') {
      const cy = o.y + o.h / 2; let hh = Math.min(r.w / asp, 2 * Math.min(cy, k.nh - cy)); const w = hh * asp;
      r = { x: h === 'l' ? x1 - w : x0, y: cy - hh / 2, w, h: hh };
    } else {
      const cx = o.x + o.w / 2; let w = Math.min(r.h * asp, 2 * Math.min(cx, k.nw - cx)); const hh = w / asp;
      r = { x: cx - w / 2, y: h === 't' ? y1 - hh : y0, w, h: hh };
    }
  }
  return r;
}
const CUR = { tl: 'nwse-resize', br: 'nwse-resize', tr: 'nesw-resize', bl: 'nesw-resize', t: 'ns-resize', b: 'ns-resize', l: 'ew-resize', r: 'ew-resize' };
function updCropCursor(sp) {
  const c = $('ccv'); if (!crop) return;
  if (crop.d && crop.d.m === 'pan') { c.style.cursor = 'grabbing'; return; }
  if (crop.space || crop.hand) { c.style.cursor = 'grab'; return; }
  if (!sp) { c.style.cursor = 'crosshair'; return; }
  const h = cropHandleAt(sp), p = cropImg(sp), r = crop.r;
  c.style.cursor = h ? CUR[h] : (p[0] > r.x && p[0] < r.x + r.w && p[1] > r.y && p[1] < r.y + r.h ? 'move' : 'crosshair');
}
$('ccv').addEventListener('pointerdown', e => {
  if (!crop) return; const c = $('ccv'); c.focus({ preventScroll: true });
  try { c.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
  if (e.pointerType === 'touch') crop.touch = true;
  const sp = cropScreen(e); crop.ptrs.set(e.pointerId, sp);
  if (crop.ptrs.size === 2) { const [a, b] = [...crop.ptrs.values()]; crop.d = { m: 'pinch', dist: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: crop.z, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ox: crop.ox, oy: crop.oy }; return; }
  if (e.button === 1 || crop.space || crop.hand) { e.preventDefault(); crop.d = { m: 'pan', s0: sp, ox: crop.ox, oy: crop.oy }; updCropCursor(); return; }
  const h = cropHandleAt(sp), p = cropImg(sp), r = crop.r;
  if (h) crop.d = { m: 'handle', h, o: Object.assign({}, r), focus: p, sp };
  else if (p[0] > r.x && p[0] < r.x + r.w && p[1] > r.y && p[1] < r.y + r.h) crop.d = { m: 'move', p, o: Object.assign({}, r), sp };
  else { const a = [clamp(p[0], 0, crop.nw), clamp(p[1], 0, crop.nh)]; crop.d = { m: 'new', anchor: a, focus: a, sp }; }
});
$('ccv').addEventListener('pointermove', e => {
  if (!crop) return; const sp = cropScreen(e);
  if (crop.ptrs.has(e.pointerId)) crop.ptrs.set(e.pointerId, sp);
  const d = crop.d;
  if (!d) { updCropCursor(sp); return; }
  if (d.m === 'pinch') {
    if (crop.ptrs.size < 2) return;
    const [a, b] = [...crop.ptrs.values()], dist = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    crop.z = clamp(d.z * dist / d.dist, CROP_ZMIN, CROP_ZMAX);
    const ix = (d.mid[0] - d.ox) / d.z, iy = (d.mid[1] - d.oy) / d.z; crop.ox = mid[0] - ix * crop.z; crop.oy = mid[1] - iy * crop.z; cropClampView(); drawCrop(); return;
  }
  if (d.m === 'pan') { crop.ox = d.ox + sp[0] - d.s0[0]; crop.oy = d.oy + sp[1] - d.s0[1]; cropClampView(); drawCrop(); return; }
  const p = cropImg(sp); d.sp = sp;
  if (d.m === 'move') { crop.r.x = d.o.x + p[0] - d.p[0]; crop.r.y = d.o.y + p[1] - d.p[1]; fixCrop(crop.r); }
  else if (d.m === 'handle') { crop.r = cropResize(d.h, p, d.o); fixCrop(crop.r); d.focus = [clamp(p[0], 0, crop.nw), clamp(p[1], 0, crop.nh)]; }
  else { const a = d.anchor, x = clamp(p[0], 0, crop.nw), y = clamp(p[1], 0, crop.nh); crop.r = { x: Math.min(a[0], x), y: Math.min(a[1], y), w: Math.abs(x - a[0]), h: Math.abs(y - a[1]) }; fixCrop(crop.r, a); d.focus = [x, y]; }
  cropRedraw();
});
const cropEnd = e => { if (!crop) return; crop.ptrs.delete(e.pointerId); if (crop.ptrs.size < 2 && crop.d && crop.d.m === 'pinch') crop.d = null; else if (!crop.ptrs.size) crop.d = null; drawCrop(); updCropCursor(cropScreen(e)); };
$('ccv').addEventListener('pointerup', cropEnd);
$('ccv').addEventListener('pointercancel', cropEnd);
$('ccv').addEventListener('wheel', e => { // scroll to zoom where the pointer is
  if (!crop) return; e.preventDefault();
  const sp = cropScreen(e); cropZoomAt(crop.z * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), sp[0], sp[1]); drawCrop();
}, { passive: false });
const cropStep = f => { cropZoomAt(crop.z * f, crop.cw / 2, crop.ch / 2); drawCrop(); };
$('cZoomIn').onclick = () => cropStep(1.25);
$('cZoomOut').onclick = () => cropStep(0.8);
$('cFit').onclick = () => { cropFit(); drawCrop(); };
$('cActual').onclick = () => { cropZoomAt(1, crop.cw / 2, crop.ch / 2); drawCrop(); };
$('cToSel').onclick = () => { cropFit(crop.r); drawCrop(); };
$('cHand').onclick = () => { crop.hand = !crop.hand; $('cHand').setAttribute('aria-pressed', crop.hand); updCropCursor(); };
['cX', 'cY', 'cW', 'cH'].forEach(id => { $(id).onchange = () => { // type exact numbers
  const r = { x: +$('cX').value || 0, y: +$('cY').value || 0, w: +$('cW').value || CROP_MIN, h: +$('cH').value || CROP_MIN };
  if (crop.asp) { if (id === 'cW') r.h = r.w / crop.asp; else if (id === 'cH') r.w = r.h * crop.asp; }
  fixCrop(r); crop.r = r; cropRedraw();
}; });
$('dCrop').addEventListener('keydown', e => {
  if (!crop) return; const tag = e.target.tagName;
  if (e.key === ' ' && e.target === $('ccv')) { e.preventDefault(); if (!crop.space) { crop.space = true; updCropCursor(); } return; }
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
  if (e.key === '+' || e.key === '=') { e.preventDefault(); cropStep(1.25); return; }
  if (e.key === '-') { e.preventDefault(); cropStep(0.8); return; }
  if (e.key === '0') { e.preventDefault(); cropFit(); drawCrop(); return; }
  if (e.key.startsWith('Arrow')) { // nudge the box one pixel (Shift: ten); Alt changes its size instead
    e.preventDefault(); const st = e.shiftKey ? 10 : 1, dx = e.key === 'ArrowLeft' ? -st : e.key === 'ArrowRight' ? st : 0, dy = e.key === 'ArrowUp' ? -st : e.key === 'ArrowDown' ? st : 0, r = crop.r;
    if (e.altKey) { r.w += dx; r.h += dy; if (crop.asp) { if (dx) r.h = r.w / crop.asp; else r.w = r.h * crop.asp; } fixCrop(r); } else { r.x += dx; r.y += dy; fixCrop(r); }
    cropRedraw();
  }
});
$('dCrop').addEventListener('keyup', e => { if (crop && e.key === ' ') { crop.space = false; updCropCursor(); } });
window.addEventListener('resize', () => { if (crop && $('dCrop').open) { cropLayout(); cropClampView(); drawCrop(); } });
$('casp').onchange = () => { crop.asp = +$('casp').value; const r = crop.r; fixCrop(r, [r.x, r.y]); fixCrop(r); cropRedraw(); };
$('creset').onclick = () => { crop.asp = 0; $('casp').value = '0'; crop.r = { x: 0, y: 0, w: crop.nw, h: crop.nh }; cropFit(); cropRedraw(); };
$('dCrop').addEventListener('close', () => {
  const c = crop; crop = null; if ($('dCrop').returnValue !== 'ok' || !c) return;
  const it = c.it, old = it.crop || { x: 0, y: 0, w: c.nw, h: c.nh }, r = c.r, sc = it.w / old.w;
  commit();
  const full = r.x < 1 && r.y < 1 && r.w > c.nw - 1 && r.h > c.nh - 1;
  it.crop = full ? null : { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) };
  it.x += (r.x - old.x) * sc; it.y += (r.y - old.y) * sc; it.w = r.w * sc; it.h = r.h * sc;
  buildProps(); endFast(); redraw();
});

/* ================= properties panel ================= */
let editing = false;
function live(fn) { if (!editing) { commit(); editing = true; } fn(); endFast(); redraw(); }
function liveEnd() { if (editing) { editing = false; dirty(); } }
function change(fn, rebuild) { commit(); fn(); endFast(); redraw(); if (rebuild) buildProps(); }
const sec = (title, ...kids) => h('div', { class: 'sec' }, title ? h('h4', { text: title }) : null, ...kids);
const row = (...kids) => h('div', { class: 'row' }, ...kids);
const btn = (label, fn, cls, title) => h('button', { class: 'tb sm ' + (cls || ''), type: 'button', text: label, title: title || null, onclick: fn });
function slider(label, min, max, step, val, fmt, on) {
  const out = h('output', { text: fmt(val) });
  const inp = h('input', { type: 'range', min, max, step, value: val, 'aria-label': label });
  inp.addEventListener('input', () => { out.textContent = fmt(+inp.value); live(() => on(+inp.value)); });
  inp.addEventListener('change', liveEnd);
  return h('label', { class: 'sl' }, h('span', { text: label }), inp, out);
}
function select(opts, val, on, label) {
  const s = h('select', { 'aria-label': label || null });
  Object.keys(opts).forEach(k => s.append(h('option', { value: k, text: Array.isArray(opts[k]) ? opts[k][0] : opts[k] })));
  s.value = val; s.onchange = () => on(s.value); return s;
}
function labelOf(it) {
  if (it.k === 'stroke') return it.hl ? 'Highlight' : 'Handwriting';
  if (it.k === 'shape') return SHAPES[it.shape] || 'Shape';
  if (it.k === 'text') return hasBg(it) ? 'Sticky note' : 'Text';
  if (it.k === 'table') return 'Table';
  if (it.k === 'tape') return 'Study tape';
  if (it.k === 'badge') return 'Number';
  if (it.kind === 'sticker') return 'Sticker';
  return { math: 'Formula', graph: 'Graph', pdf: 'PDF page', photo: 'Picture' }[it.kind] || 'Picture';
}
function tableOp(it, op) {
  change(() => {
    if (op === 'addr') { it.cells.push(Array(it.cols).fill('')); it.rows++; }
    if (op === 'delr' && it.rows > 1) { it.cells.pop(); it.rows--; }
    if (op === 'addc') { it.cells.forEach(r => r.push('')); it.cols++; it.cw = it.cw.map(f => f * (it.cols - 1) / it.cols).concat(1 / it.cols); it.w += it.w / (it.cols - 1); }
    if (op === 'delc' && it.cols > 1) { it.cells.forEach(r => r.pop()); it.cols--; const last = it.cw.pop(); it.w -= last * it.w / (1 - last + last); const s = it.cw.reduce((a, b) => a + b, 0); it.cw = it.cw.map(f => f / s); }
    if (op === 'even') it.cw = Array(it.cols).fill(1 / it.cols);
    layTable(it);
  }, true);
}
let propsFor = [];
function placeProps() { // show the panel on whichever side doesn't hide what was just selected
  if (sel.length === propsFor.length && sel.every((v, i) => v === propsFor[i])) return; // same selection: leave it where it is
  propsFor = sel.slice();
  if (!sel.length) { document.body.classList.remove('props-left'); return; }
  const b = groupBox(sel), s = sheet.getBoundingClientRect(), d = desk.getBoundingClientRect(), W = 268;
  const overRight = s.left + b.x1 * zoom - (d.right - W), overLeft = d.left + W - (s.left + b.x0 * zoom);
  document.body.style.setProperty('--desk-left', desk.offsetLeft + 'px');
  document.body.classList.toggle('props-left', overRight > 0 && overLeft < overRight);
}
function buildProps() {
  const box = $('props'); box.innerHTML = '';
  sel = sel.filter(i => P().items.includes(i));
  document.body.classList.toggle('has-sel', sel.length > 0);
  placeProps();
  if (!sel.length) return;
  const one = sel.length === 1 ? sel[0] : null, grouped = sel.length > 1 && sel.every(i => i.gid && i.gid === sel[0].gid);
  box.append(h('div', { class: 'ph' }, h('strong', { text: one ? labelOf(one) + (one.lock ? ' (locked)' : '') : grouped ? 'Group of ' + sel.length : sel.length + ' items selected' }),
    h('button', { class: 'ib sm', type: 'button', title: 'Deselect (Esc)', html: icon('close'), onclick: () => { sel = []; buildProps(); redraw(); } })));

  const allLocked = sel.every(i => i.lock);
  box.append(sec('Arrange',
    row(btn('To front', () => order('front')), btn('Forward', () => order('fwd'), '', ']')),
    row(btn('Backward', () => order('bwd'), '', '['), btn('To back', () => order('back'))),
    row(btn('Duplicate', duplicate, '', 'Ctrl+D'), btn(allLocked ? 'Unlock' : 'Lock', toggleLock, '', 'Locked items cannot be moved or erased'), btn('Delete', delSel, 'danger', 'Delete key')),
    sel.length > 1 ? row(grouped ? btn('Ungroup', ungroup, '', 'Ctrl+Shift+G') : btn('Group', group, '', 'Ctrl+G'), sel.some(i => i.gid) && !grouped ? btn('Ungroup all', ungroup) : null) : (one && one.gid ? row(btn('Ungroup', ungroup, '', 'Ctrl+Shift+G')) : null),
    one && !one.lock ? row(
      h('label', { class: 'chk' }, 'Rotate', (() => { const i = h('input', { type: 'number', min: -360, max: 360, value: Math.round((one.rot || 0) * 180 / Math.PI), 'aria-label': 'Rotation in degrees' }); i.onchange = () => change(() => { one.rot = (+i.value || 0) * Math.PI / 180; }); return i; })(), '°'),
      btn('⟲ 90°', () => change(() => { one.rot = ((one.rot || 0) - Math.PI / 2 + TAU) % TAU; }, true)),
      btn('⟳ 90°', () => change(() => { one.rot = ((one.rot || 0) + Math.PI / 2) % TAU; }, true))) : null,
    sel.some(i => i.k !== 'text' && i.k !== 'table') ? row(btn('Flip ↔', () => flip('h')), btn('Flip ↕', () => flip('v'))) : null));

  if (units(sel).length > 1) {
    box.append(sec('Align and space',
      row(btn('⇤ Left', () => align('l')), btn('↔ Centre', () => align('c')), btn('Right ⇥', () => align('r'))),
      row(btn('⤒ Top', () => align('t')), btn('↕ Middle', () => align('m')), btn('Bottom ⤓', () => align('b'))),
      row(btn('Space evenly ↔', () => distribute('h')), btn('Space evenly ↕', () => distribute('v')))));
  }
  const inks = sel.filter(i => i.k === 'stroke' || i.k === 'shape' || i.k === 'text' || i.k === 'table' || i.k === 'badge' || (i.k === 'image' && i.kind === 'math'));
  if (inks.length) {
    const sw = h('div', { class: 'grp', style: 'flex-wrap:wrap' });
    INK.forEach(c => sw.append(h('button', { class: 'sw', type: 'button', style: 'background:' + c[0], title: c[1], 'aria-label': c[1], 'aria-pressed': inks[0].color === c[0], onclick: () => applyColor(c[0]) })));
    const ci = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(inks[0].color || '') ? inks[0].color : '#111827', 'aria-label': 'Custom colour' });
    ci.onchange = () => applyColor(ci.value);
    sw.append(ci); box.append(sec(one && one.k === 'table' ? 'Text colour' : 'Colour', sw));
  }
  const lines = sel.filter(i => (i.k === 'stroke' && !i.erase) || i.k === 'shape');
  if (lines.length) {
    const f = lines[0];
    box.append(sec('Line',
      slider('Thickness', 1, 60, 1, f.size, v => v, v => lines.forEach(i => { i.size = v; })),
      lines.some(i => !i.hl) ? slider('Opacity', 10, 100, 1, f.alpha == null ? 100 : f.alpha, v => v + '%', v => lines.forEach(i => { if (!i.hl) i.alpha = v; })) : null));
  }
  const shapes = sel.filter(i => i.k === 'shape' && !LINEY[i.shape] && i.shape !== 'axes');
  if (shapes.length) {
    const dash = h('input', { type: 'checkbox', checked: !!shapes[0].dash }); dash.onchange = () => change(() => shapes.forEach(i => { i.dash = dash.checked; }));
    box.append(sec('Shape', row(h('label', { class: 'chk' }, 'Fill'), select({ none: 'None', light: 'Light', solid: 'Solid' }, shapes[0].fill || 'none', v => change(() => shapes.forEach(i => { i.fill = v; })), 'Fill')),
      row(h('label', { class: 'chk' }, dash, 'Dashed outline'))));
  }
  const lns = sel.filter(i => i.k === 'shape' && LINEY[i.shape]);
  if (lns.length) {
    const dash = h('input', { type: 'checkbox', checked: !!lns[0].dash }); dash.onchange = () => change(() => lns.forEach(i => { i.dash = dash.checked; }));
    box.append(sec('Line ends', row(select({ line: 'No arrow', arrow: 'Arrow at end', darrow: 'Arrows at both ends' }, lns[0].shape, v => change(() => lns.forEach(i => { i.shape = v; })), 'Arrow heads')), row(h('label', { class: 'chk' }, dash, 'Dashed'))));
  }
  if (one && one.k === 'text') {
    const t = one;
    const bold = btn('B', () => change(() => { t.bold = !t.bold; }, true)); bold.setAttribute('aria-pressed', !!t.bold); bold.style.fontWeight = '700';
    const ital = btn('I', () => change(() => { t.italic = !t.italic; }, true)); ital.setAttribute('aria-pressed', !!t.italic); ital.style.fontStyle = 'italic';
    box.append(sec('Text',
      row(btn('Edit text', () => openText({ item: t }), 'primary', 'Or double-click the text')),
      row(select(Object.fromEntries(Object.entries(FONTS).map(([k, v]) => [k, v[0]])), t.font || 'sans', v => change(() => { t.font = v; }), 'Font')),
      slider('Size', 8, 120, 1, t.size, v => v + 'px', v => { t.size = v; }),
      row(bold, ital, select({ left: 'Left', center: 'Centre', right: 'Right' }, t.align || 'left', v => change(() => { t.align = v; }), 'Alignment')),
      row(h('span', { class: 'small muted', text: 'Note colour' }), select(STICKY, t.bg || 'none', v => change(() => { t.bg = v; if (v !== 'none' && t.w < 160) t.w = 200; }), 'Note colour'))));
  }
  if (one && one.k === 'table') {
    const t = one, hd = h('input', { type: 'checkbox', checked: !!t.head }); hd.onchange = () => change(() => { t.head = hd.checked; });
    const bc = h('input', { type: 'color', value: t.bcolor || '#64748b', 'aria-label': 'Line colour' }); bc.onchange = () => change(() => { t.bcolor = bc.value; });
    const hc = h('input', { type: 'color', value: t.hbg || '#e6edfb', 'aria-label': 'Header colour' }); hc.onchange = () => change(() => { t.hbg = hc.value; });
    box.append(sec('Table',
      h('p', { class: 'small muted', text: 'Double-click a cell to type. Tab moves to the next cell and adds a row at the end.' }),
      row(btn('+ Row', () => tableOp(t, 'addr')), btn('− Row', () => tableOp(t, 'delr')), btn('+ Column', () => tableOp(t, 'addc')), btn('− Column', () => tableOp(t, 'delc'))),
      row(btn('Even column widths', () => tableOp(t, 'even'))),
      row(h('label', { class: 'chk' }, hd, 'Header row')),
      slider('Text size', 8, 48, 1, t.size, v => v + 'px', v => { t.size = v; }),
      row(select(Object.fromEntries(Object.entries(FONTS).map(([k, v]) => [k, v[0]])), t.font || 'sans', v => change(() => { t.font = v; }), 'Font')),
      row(h('span', { class: 'small muted', text: 'Lines' }), bc, h('span', { class: 'small muted', text: 'Header' }), hc)));
  }
  const inkSel = sel.filter(i => i.k === 'stroke' && !i.erase && !i.hl);
  if (inkSel.length) {
    box.append(sec('Handwriting', row(btn('Convert to text…', convertInk, 'primary', 'Read the selected handwriting and turn it into typed text')),
      row(btn('Tidy handwriting', tidyInk, '', 'Smooth shaky strokes and straighten wobbly lines')),
      row(btn('Convert maths to formula…', convertMathInk, '', 'Read handwritten maths and turn it into a typed LaTeX formula (runs on your device)')),
      h('p', { class: 'small muted', text: 'Works best with neat, printed handwriting.' })));
  }
  const badges = sel.filter(i => i.k === 'badge');
  if (badges.length) {
    const b0 = badges[0], lab = h('input', { type: 'text', value: b0.label, maxlength: 12, 'aria-label': 'Number shown' });
    lab.onchange = () => change(() => badges.forEach(b => { b.label = lab.value.trim() || b.label; sizeBadge(b, b.h); }));
    box.append(sec('Number',
      badges.length === 1 ? row(h('label', { class: 'chk' }, 'Shows', lab)) : null,
      row(select({ circle: 'Circle', square: 'Square', plain: 'Just the number' }, b0.bs || 'circle', v => change(() => badges.forEach(b => { b.bs = v; sizeBadge(b, b.h); })), 'Number shape')),
      slider('Size', 14, 120, 1, Math.round(b0.h), v => v + 'px', v => badges.forEach(b => sizeBadge(b, v))),
      h('p', { class: 'small muted', text: 'Pick the Numbering tool (I) and tap to place the next number.' })));
  }
  const tapes = sel.filter(i => i.k === 'tape');
  if (tapes.length) {
    const sw = h('div', { class: 'grp', style: 'flex-wrap:wrap' });
    ['#f59e0b', '#2563eb', '#16a34a', '#db2777', '#7c3aed', '#475569'].forEach(c => sw.append(h('button', { class: 'sw', type: 'button', style: 'background:' + c, 'aria-label': 'Tape colour', onclick: () => change(() => tapes.forEach(t => { t.color = c; })) })));
    box.append(sec('Study tape', row(btn(tapes.every(t => t.open) ? 'Cover again' : 'Reveal', () => change(() => { const o = !tapes.every(t => t.open); tapes.forEach(t => { t.open = o; }); }, true))),
      row(btn('Reveal all on page', () => setAllTapes(true)), btn('Cover all on page', () => setAllTapes(false))), sw,
      h('p', { class: 'small muted', text: 'Tap a tape with the Tape tool, the Pan tool or while presenting to reveal what is under it.' })));
  }
  if (one) {
    const it = one, cur0 = it.link || '';
    const ls = h('select', { 'aria-label': 'Link to' });
    ls.append(h('option', { value: '', text: 'No link' }), h('option', { value: 'url', text: 'A web address…' }));
    pages.forEach((pg, i) => { if (i !== cur) ls.append(h('option', { value: 'page:' + pg.id, text: 'Page ' + (i + 1) + (pg.title ? ': ' + pg.title : '') })); });
    ls.value = cur0.startsWith('page:') ? ([...ls.options].some(o => o.value === cur0) ? cur0 : '') : cur0 ? 'url' : '';
    const url = h('input', { type: 'url', placeholder: 'https://…', value: cur0.startsWith('page:') ? '' : cur0, 'aria-label': 'Web address' });
    url.hidden = ls.value !== 'url';
    ls.onchange = () => {
      if (ls.value === 'url') { url.hidden = false; url.focus(); return; }
      url.hidden = true; change(() => { if (ls.value) it.link = ls.value; else delete it.link; }, true);
    };
    url.onchange = () => {
      let v = url.value.trim(); if (v && !/^[a-z]+:/i.test(v)) v = 'https://' + v;
      if (v && !/^(https?:|mailto:)/i.test(v)) { toast('Only web (http/https) and email links are allowed.'); return; }
      change(() => { if (v) it.link = v; else delete it.link; }, true);
    };
    box.append(sec('Link', row(ls), row(url), (it.link || autoLink(it)) ? row(btn('Open link', () => followLink(it))) : null,
      h('p', { class: 'small muted', text: 'Ctrl+click a linked item to open it, or click it with the Pan tool or while presenting.' })));
  }
  if (one && one.rec && (book.audio || []).some(a => a.id === one.rec)) {
    box.append(sec('Audio', row(btn('▶ Play from when this was written', () => playFromItem(one), 'primary'))));
  }
  if (one && one.k === 'image') {
    const it = one;
    if (it.kind === 'math') box.append(sec('Formula', row(btn('Edit formula…', () => openMath(it), 'primary'))));
    if (it.kind === 'graph') box.append(sec('Graph', row(btn('Edit graph…', () => openGraph(it), 'primary'))));
    if (it.kind !== 'math' && it.kind !== 'graph') {
      const fx = Object.assign({}, FX0, it.fx || {});
      const setFx = (k, v) => { it.fx = Object.assign({}, FX0, it.fx || {}, { [k]: v }); };
      box.append(sec('Picture',
        it.kind === 'sticker' ? null : row(btn('Straighten (scan)…', () => openScan(it), '', 'Flatten a photo of a page taken at an angle')),
        it.kind === 'sticker' ? null : row(btn('Remove background (AI)', () => removeBackground(it), '', 'Cut out the main subject of a photo. Runs on your device.')),
        it.kind === 'sticker' ? null : row(btn(it.ocr ? 'Show text in picture' : 'Read text in picture', () => readPicture(it), '', 'Find printed text in this picture so you can copy it and search for it')),
        row(btn('Crop…', () => openCrop(it), 'primary'), btn('Reset all', () => change(() => { it.fx = null; it.crop = null; it.flipH = it.flipV = false; it.border = 0; it.radius = 0; it.shadow = false; const im = getImg(it.src); if (im) it.h = it.w * im.naturalHeight / im.naturalWidth; }, true))),
        row(btn('Fit page width', () => change(() => { const r = it.h / it.w, vw = P().inf ? view.w : P().w; it.w = vw - 40; it.h = it.w * r; it.x = (P().inf ? view.x : 0) + 20; it.rot = 0; }, true)), P().inf ? null : btn('Fill page', () => change(() => { it.x = 0; it.y = 0; it.w = P().w; it.h = P().h; it.rot = 0; }, true), '', 'Stretch to cover the whole page'))));
      const ps = select(Object.fromEntries(Object.entries(PRESETS).map(([k, v]) => [k, v[0]])), '', v => change(() => { it.fx = Object.assign({}, FX0, PRESETS[v][1], { opacity: fx.opacity }); }, true), 'Filter preset');
      ps.prepend(h('option', { value: '', text: 'Choose a look…', disabled: true })); ps.value = '';
      box.append(sec('Quick looks', ps));
      box.append(sec('Adjust',
        slider('Brightness', 0, 250, 1, fx.bright, v => v + '%', v => setFx('bright', v)),
        slider('Contrast', 0, 300, 1, fx.contrast, v => v + '%', v => setFx('contrast', v)),
        slider('Saturation', 0, 300, 1, fx.sat, v => v + '%', v => setFx('sat', v)),
        slider('Hue', 0, 360, 1, fx.hue, v => v + '°', v => setFx('hue', v)),
        slider('Black & white', 0, 100, 1, fx.gray, v => v + '%', v => setFx('gray', v)),
        slider('Sepia', 0, 100, 1, fx.sepia, v => v + '%', v => setFx('sepia', v)),
        slider('Invert', 0, 100, 1, fx.invert, v => v + '%', v => setFx('invert', v)),
        slider('Blur', 0, 20, 0.5, fx.blur, v => v + 'px', v => setFx('blur', v)),
        slider('Remove white', 0, 100, 1, fx.knock, v => v + '%', v => setFx('knock', v)),
        slider('Opacity', 5, 100, 1, fx.opacity, v => v + '%', v => setFx('opacity', v)),
        !FILTER_OK ? h('p', { class: 'small muted', text: 'Your browser does not support every effect on canvas; some sliders may have no effect.' }) : null));
      const bc = h('input', { type: 'color', value: it.bcolor || '#111827', 'aria-label': 'Border colour' }); bc.onchange = () => change(() => { it.bcolor = bc.value; });
      const sh = h('input', { type: 'checkbox', checked: !!it.shadow }); sh.onchange = () => change(() => { it.shadow = sh.checked; });
      box.append(sec('Frame',
        slider('Border', 0, 30, 1, it.border || 0, v => v + 'px', v => { it.border = v; }),
        row(h('span', { class: 'small muted', text: 'Border colour' }), bc),
        slider('Round corners', 0, 100, 1, it.radius || 0, v => v + '%', v => { it.radius = v; }),
        row(h('label', { class: 'chk' }, sh, 'Drop shadow'))));
    }
    box.append(sec('', row(btn('Save picture as PNG', () => saveItemImage(it)))));
  }
}
function saveItemImage(it) {
  const c = document.createElement('canvas'), s = it.kind === 'math' ? 3 : Math.max(1, (it.nw || it.w) / it.w);
  c.width = Math.max(1, Math.round(it.w * s)); c.height = Math.max(1, Math.round(it.h * s));
  const g = c.getContext('2d'); g.scale(s, s); g.translate(-it.x, -it.y); drawImg(g, Object.assign({}, it, { rot: 0, shadow: false }));
  c.toBlob(b => b && download(b, safeName(labelOf(it)) + '.png'));
}

/* ================= pages ================= */
const thumbLayer = document.createElement('canvas');
let thT = 0;
function sizeThumb(c, pg) {
  const v = pageView(pg), tw = 132, k = tw / v.w;
  c.width = Math.round(v.w * k * 1.5); c.height = Math.round(v.h * k * 1.5); c.style.width = tw + 'px'; c.style.height = Math.round(v.h * k) + 'px';
  return { v, k };
}
function paintThumb(c, pg) { const { v, k } = sizeThumb(c, pg); paintPage(c.getContext('2d'), pg, k * 1.5, { layer: thumbLayer, view: v }); }
// Big notebooks: only draw a page thumbnail when it scrolls into view.
const thumbIO = window.IntersectionObserver ? new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; const c = e.target; thumbIO.unobserve(c); const pg = pages[+c.dataset.i]; if (pg) paintThumb(c, pg);
}), { root: $('plist'), rootMargin: '400px' }) : null;
function buildPages() {
  ui();
  if (!document.body.classList.contains('show-pages')) return;
  const list = $('plist'); if (thumbIO) thumbIO.disconnect(); list.innerHTML = '';
  const fs = $('pfilter'), fv = fs.value, tags = [...new Set(pages.flatMap(p => p.tags || []))].sort();
  fs.innerHTML = ''; fs.append(h('option', { value: '', text: 'All pages (' + pages.length + ')' }), h('option', { value: '★', text: '★ Bookmarked pages' }));
  tags.forEach(t => fs.append(h('option', { value: '#' + t, text: '#' + t })));
  fs.value = [...fs.options].some(o => o.value === fv) ? fv : '';
  const f = fs.value;
  pages.forEach((pg, i) => {
    if (f === '★' && !pg.mark) return;
    if (f.startsWith('#') && !(pg.tags || []).includes(f.slice(1))) return;
    const c = document.createElement('canvas'); c.dataset.i = i;
    if (thumbIO) { sizeThumb(c, pg); thumbIO.observe(c); } else paintThumb(c, pg);
    const el = h('div', { class: 'thumb' + (i === cur ? ' on' : ''), 'data-i': i, draggable: 'true', tabindex: '0', role: 'button', title: 'Double-click to name this page', 'aria-label': 'Page ' + (i + 1) + (pg.title ? ', ' + pg.title : '') + (i === cur ? ' (current)' : '') }, c, h('span', { text: (pg.mark ? '★ ' : '') + (i + 1) + (pg.inf ? ' ∞' : '') + (pg.title ? ' · ' + pg.title.slice(0, 18) : '') + ((pg.tags || []).length ? ' #' + pg.tags.join(' #') : '') }));
    el.onclick = () => goto(i);
    el.ondblclick = () => { if (viewOnly) return; const t = prompt('Name for page ' + (i + 1) + ' (leave empty for none)', pg.title || ''); if (t === null) return; pg.title = t.trim(); buildPages(); dirty(); };
    el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goto(i); } };
    el.ondragstart = e => { e.dataTransfer.setData('text/x-page', String(i)); e.dataTransfer.effectAllowed = 'move'; };
    el.ondragover = e => { if ([...e.dataTransfer.types].includes('text/x-page')) { e.preventDefault(); el.classList.add('over'); } };
    el.ondragleave = () => el.classList.remove('over');
    el.ondrop = e => { e.preventDefault(); el.classList.remove('over'); const from = +e.dataTransfer.getData('text/x-page'); if (!isNaN(from) && from !== i) movePage(from, i); };
    list.append(el);
  });
  const on = list.querySelector('[data-i="' + cur + '"]'); if (on) on.scrollIntoView({ block: 'nearest' });
}
function thumbSoon() {
  clearTimeout(thT);
  thT = setTimeout(() => {
    if (!document.body.classList.contains('show-pages')) return;
    const el = $('plist').querySelector('[data-i="' + cur + '"]'); if (!el) return;
    paintThumb(el.querySelector('canvas'), P());
  }, 500);
}
function goto(i) {
  if (i < 0 || i >= pages.length) return;
  finishEdit();
  cur = i; sel = []; drag = null; buildProps(); fit = true; setup(); desk.scrollTop = 0; desk.scrollLeft = 0; updateView(); focusContent(); draw();
  [...$('plist').children].forEach(el => el.classList.toggle('on', +el.dataset.i === i));
  const on = $('plist').querySelector('[data-i="' + i + '"]'); if (on) on.scrollIntoView({ block: 'nearest' });
  if (LV.host && LV.classroom) lvSend({ t: 'goto', page: P().id });
}
function addPage() { finishEdit(); if (!allowPages(pages.length + 1)) return; pages.splice(cur + 1, 0, newPage(P())); goto(cur + 1); buildPages(); dirty(); toast('Page ' + (cur + 1) + ' added'); }
function dupPage() {
  finishEdit(); if (!allowPages(pages.length + 1)) return;
  const p = P(), c = newPage(p); c.w = p.w; c.h = p.h; c.items = p.items.map(clone);
  pages.splice(cur + 1, 0, c); goto(cur + 1); buildPages(); dirty(); toast('Page duplicated');
}
function delPage() {
  finishEdit();
  if (pages.length < 2) { if (!P().items.length) return; if (!confirm('Clear the only page? You can undo this.')) return; commit(); P().items = []; sel = []; buildProps(); endFast(); redraw(); return; }
  const idx = cur, removed = pages.splice(idx, 1)[0];
  cur = Math.min(idx, pages.length - 1); goto(cur); buildPages(); dirty();
  toast('Page ' + (idx + 1) + ' deleted', 'Undo', () => { pages.splice(idx, 0, removed); goto(idx); buildPages(); dirty(); });
}
function movePage(from, to) { const [p] = pages.splice(from, 1); pages.splice(to, 0, p); cur = to; buildPages(); setup(); dirty(); }
function ui() {
  if (!P()) return;
  $('plabel').textContent = (cur + 1) + ' / ' + pages.length; $('pnlabel').textContent = (cur + 1) + ' / ' + pages.length;
  $('prev').disabled = cur === 0; $('next').disabled = cur === pages.length - 1;
  $('undo').disabled = !P().undo.length && !ed; $('redo').disabled = !P().redo.length;
  $('pmark').setAttribute('aria-pressed', !!P().mark);
  const marks = pages.map((p, i) => [p, i]).filter(([p]) => p.mark), sig = marks.map(([p, i]) => i + ':' + p.title).join('|') + '#' + cur;
  const bs = $('bmsel');
  if (bs.dataset.sig !== sig) {
    bs.dataset.sig = sig; bs.hidden = !marks.length; bs.innerHTML = '';
    bs.append(h('option', { value: '', text: '★ Bookmarks' }));
    marks.forEach(([p, i]) => bs.append(h('option', { value: i, text: (i + 1) + '. ' + (p.title || 'Page ' + (i + 1)) })));
    bs.value = '';
  }
}
function toggleBookmark() {
  const pg = P();
  if (pg.mark) { pg.mark = false; toast('Bookmark removed'); }
  else { const t = prompt('Name this bookmark', pg.title || 'Page ' + (cur + 1)); if (t === null) return; pg.title = t.trim(); pg.mark = true; toast('Page bookmarked. Jump to it from ★ Bookmarks at the top.'); }
  buildPages(); ui(); dirty();
}

/* ================= page settings ================= */
function pageSizeKey(pg) {
  if (pg.inf) return 'inf';
  const a = Math.min(pg.w, pg.h) / MM, b = Math.max(pg.w, pg.h) / MM;
  return Object.keys(SIZES).find(k => Math.abs(SIZES[k][1] - a) < 1 && Math.abs(SIZES[k][2] - b) < 1) || 'custom';
}
function openPageCfg() {
  finishEdit();
  const pg = P(), k = pageSizeKey(pg), sz = $('psz');
  sz.innerHTML = ''; sz.append(h('option', { value: 'inf', text: '∞ Infinite whiteboard' }));
  Object.keys(SIZES).forEach(s => sz.append(h('option', { value: s, text: SIZES[s][0] })));
  if (k === 'custom') sz.append(h('option', { value: 'custom', text: 'Custom (' + Math.round(pg.w / MM) + ' × ' + Math.round(pg.h / MM) + ' mm)' }));
  sz.value = k; $('por').value = pg.w > pg.h ? 'l' : 'p'; $('por').disabled = k === 'inf'; $('ppaper').value = pg.paper; $('pcol').value = pg.pcolor;
  $('dPage').showModal();
}
function applyPageCfg(pg) {
  const k = $('psz').value, land = $('por').value === 'l';
  if (k === 'inf') {
    if (!pg.inf) {
      pg.inf = true;
      if (pg.items.length) { const dx = 800, dy = 800; pg.items.forEach(i => { i.x += dx; i.y += dy; }); pg.undo = []; pg.redo = []; }
      pg.w = Math.max(pg.w + 1600, INF_W); pg.h = Math.max(pg.h + 1600, INF_H);
    }
  } else {
    if (pg.inf) {
      delete pg.inf;
      if (pg.items.length) { const b = groupBox(pg.items), dx = 40 - b.x0, dy = 40 - b.y0; pg.items.forEach(i => { i.x += dx; i.y += dy; }); pg.undo = []; pg.redo = []; }
    }
    if (k !== 'custom') { const a = SIZES[k][1] * MM, b = SIZES[k][2] * MM; pg.w = land ? b : a; pg.h = land ? a : b; }
    else if ((pg.w > pg.h) !== land) { const t = pg.w; pg.w = pg.h; pg.h = t; }
  }
  pg.paper = $('ppaper').value; pg.pcolor = $('pcol').value;
}
['psz', 'por', 'ppaper', 'pcol'].forEach(id => $(id).addEventListener('change', () => {
  applyPageCfg(P()); $('por').disabled = $('psz').value === 'inf'; fit = true; setup(); growInf(); focusContent(); dirty(); buildPages();
}));
$('pall').onclick = () => { pages.forEach(applyPageCfg); fit = true; setup(); focusContent(); dirty(); buildPages(); toast('Applied to all ' + pages.length + ' pages'); };
$('pclear').onclick = () => { if (!P().items.length) return; commit(); P().items = []; sel = []; buildProps(); endFast(); redraw(); $('dPage').close(); toast('Page cleared', 'Undo', undo); };

/* ================= templates ================= */
const TEMPLATES = {
  daily: ['Daily planner', 'Hour-by-hour schedule, top 3 priorities, to-do list and notes.'],
  weekly: ['Weekly planner', 'One box for each day of the week plus notes.'],
  todo: ['To-do list', 'A full page of tick boxes.'],
  maths: ['Maths worksheet', 'Name / class / date header and numbered questions on graph paper.'],
  cornell: ['Cornell notes', 'Cue column, notes area and summary, with a topic header.'],
  meeting: ['Meeting notes', 'Details, notes, decisions and an action-item table.'],
  graphws: ['Graph worksheet', 'Big X–Y axes on graph paper with a table of values.'],
  mindmap: ['Mind map', 'A central idea with six branches you can move.'],
  kanban: ['Kanban board', 'To do, Doing and Done columns with sticky notes.'],
  flash: ['Flashcards (to cut out)', 'Eight cards to cut out: question on the front.'],
  flashstudy: ['Flashcards (study mode)', 'A question / answer table you can quiz yourself on with the Study button.'],
  habits: ['Habit tracker', 'Track up to ten habits across a month.'],
  timetable: ['Class timetable', 'Monday to Friday, eight periods.'],
  story: ['Storyboard', 'Six frames with space for notes.']
};
function buildTemplate(key) {
  const A = SIZES.a4, land = ['weekly', 'mindmap', 'kanban', 'habits', 'timetable', 'story'].includes(key);
  const W = (land ? A[2] : A[1]) * MM, H = (land ? A[1] : A[2]) * MM, m = 14 * MM, items = [];
  const paper = { maths: 'grid', graphws: 'grid', cornell: 'cornell', daily: 'dots' }[key] || 'plain';
  const T = (text, x, y, o) => { const t = Object.assign({ k: 'text', text, x, y, font: 'sans', size: 15, color: '#1f2937', bold: false, italic: false, align: 'left', bg: 'none', rot: 0, w: 400 }, o || {}); if (o && o.w) layText(t); else fitTextWidth(t, W - x - m); items.push(t); return t; };
  const R = (x, y, w, hh, o) => { const s = Object.assign({ k: 'shape', shape: 'rect', x, y, w, h: hh, rot: 0, color: '#94a3b8', size: 1.4, alpha: 100, fill: 'none', dash: false, ln: [0, 0, 1, 1], lock: true }, o || {}); items.push(s); return s; };
  const L = (x1, y1, x2, y2, o) => { const x = Math.min(x1, x2), y = Math.min(y1, y2), w = Math.max(1, Math.abs(x2 - x1)), hh = Math.max(1, Math.abs(y2 - y1)); items.push(Object.assign({ k: 'shape', shape: 'line', x, y, w, h: hh, rot: 0, color: '#b6c2d4', size: 1.1, alpha: 100, fill: 'none', dash: false, ln: [(x1 - x) / w, (y1 - y) / hh, (x2 - x) / w, (y2 - y) / hh], lock: true }, o || {})); };
  const Tb = (x, y, w, cells, o) => { const t = Object.assign({ k: 'table', x, y, w, rows: cells.length, cols: cells[0].length, cells: cells.map(r => r.slice()), cw: Array(cells[0].length).fill(1 / cells[0].length), size: 13, color: '#1f2937', bcolor: '#94a3b8', head: true, hbg: '#e6edfb', font: 'sans', rot: 0 }, o || {}); layTable(t); items.push(t); return t; };
  const title = (s, sub) => { T(s, m, m, { size: 30, bold: true }); if (sub) T(sub, W - m - 70 * MM, m + 6, { size: 14, color: '#64748b', w: 70 * MM }); };
  const checks = (x, y, w, n, gap) => { for (let i = 0; i < n; i++) { const yy = y + i * gap; R(x, yy - 4.5 * MM, 4.5 * MM, 4.5 * MM, { color: '#64748b', size: 1.4 }); L(x + 8 * MM, yy, x + w, yy); } };
  const blank = (r, c) => Array.from({ length: r }, () => Array(c).fill(''));
  if (key === 'daily') {
    title('Daily plan', 'Date: ____________');
    const lw = (W - 2 * m) * 0.56, top = m + 20 * MM;
    const rows = [['Time', 'Plan']]; for (let hr = 7; hr <= 20; hr++) rows.push([(hr > 12 ? hr - 12 : hr) + (hr < 12 ? ' am' : ' pm'), '']);
    Tb(m, top, lw, rows, { cw: [0.24, 0.76], minRow: 11.5 * MM });
    const x2 = m + lw + 8 * MM, w2 = W - m - x2;
    T('Top 3 priorities', x2, top, { size: 16, bold: true });
    Tb(x2, top + 9 * MM, w2, [['1', ''], ['2', ''], ['3', '']], { head: false, cw: [0.13, 0.87], minRow: 11 * MM });
    T('To do', x2, top + 50 * MM, { size: 16, bold: true });
    checks(x2, top + 64 * MM, w2, 9, 10 * MM);
    T('Notes', x2, top + 160 * MM, { size: 16, bold: true });
    R(x2, top + 169 * MM, w2, H - m - (top + 169 * MM), { shape: 'round' });
  } else if (key === 'weekly') {
    title('Week of ____________');
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Notes'], top = m + 18 * MM;
    const cw = (W - 2 * m - 3 * 5 * MM) / 4, ch = (H - top - m - 5 * MM) / 2;
    days.forEach((d, i) => { const x = m + (i % 4) * (cw + 5 * MM), y = top + Math.floor(i / 4) * (ch + 5 * MM); R(x, y, cw, ch, { shape: 'round', color: '#9db2d6' }); T(d, x + 4 * MM, y + 3 * MM, { size: 15, bold: true, color: d === 'Notes' ? '#7c3aed' : '#1d4ed8' }); });
  } else if (key === 'todo') {
    title('To-do list', 'Date: ____________');
    checks(m, m + 30 * MM, W - 2 * m, 24, 10 * MM);
  } else if (key === 'maths') {
    Tb(m, m, W - 2 * m, [['Name:', '', 'Class:', '', 'Date:', '']], { head: false, cw: [0.1, 0.36, 0.1, 0.16, 0.09, 0.19], minRow: 10 * MM, size: 13 });
    T('Worksheet: ______________________', m, m + 16 * MM, { size: 22, bold: true });
    const top = m + 32 * MM, gap = (H - top - m) / 6;
    for (let i = 0; i < 6; i++) { T((i + 1) + '.', m, top + i * gap, { size: 18, bold: true, color: '#1d4ed8' }); if (i) L(m, top + i * gap - 4 * MM, W - m, top + i * gap - 4 * MM, { color: '#94a3b8', dash: true }); }
  } else if (key === 'cornell') {
    T('Topic: ______________________', 6 * MM, 8 * MM, { size: 18, bold: true });
    T('Date: __________', W - 60 * MM, 9 * MM, { size: 14, color: '#64748b', w: 55 * MM });
  } else if (key === 'meeting') {
    title('Meeting notes');
    const top = m + 18 * MM;
    Tb(m, top, W - 2 * m, [['Date', ''], ['Time', ''], ['Attendees', ''], ['Purpose', '']], { head: false, cw: [0.22, 0.78], minRow: 9 * MM, hbg: '#e6edfb' });
    T('Notes', m, top + 44 * MM, { size: 16, bold: true }); R(m, top + 52 * MM, W - 2 * m, 70 * MM, { shape: 'round' });
    T('Decisions', m, top + 128 * MM, { size: 16, bold: true }); R(m, top + 136 * MM, W - 2 * m, 32 * MM, { shape: 'round' });
    T('Action items', m, top + 174 * MM, { size: 16, bold: true });
    Tb(m, top + 182 * MM, W - 2 * m, [['Task', 'Owner', 'Due']].concat(blank(5, 3)), { cw: [0.6, 0.24, 0.16], minRow: 9 * MM });
  } else if (key === 'graphws') {
    T('Graph of: ______________________', m, m, { size: 20, bold: true });
    const s = W - 2 * m; R(m, m + 14 * MM, s, s, { shape: 'axes', color: '#1f2937', size: 2 });
    Tb(m, m + 20 * MM + s, s, [['x', '−3', '−2', '−1', '0', '1', '2', '3'], ['y', '', '', '', '', '', '', '']], { minRow: 10 * MM, size: 14 });
  } else if (key === 'mindmap') {
    const cx = W / 2, cy = H / 2 + 6 * MM, colors = ['#dc2626', '#ea580c', '#15803d', '#0891b2', '#7c3aed', '#db2777'];
    const nodes = colors.map((c, i) => { const a = -Math.PI / 2 + i * TAU / 6; return [cx + Math.cos(a) * 105 * MM, cy + Math.sin(a) * 62 * MM, c]; });
    nodes.forEach(n => L(cx, cy, n[0], n[1], { color: n[2], size: 2.5, lock: false }));
    R(cx - 36 * MM, cy - 17 * MM, 72 * MM, 34 * MM, { shape: 'ellipse', color: '#1d4ed8', size: 2.5, fill: 'light', lock: false });
    T('Main idea', cx - 34 * MM, cy - 5 * MM, { size: 22, bold: true, align: 'center', w: 68 * MM });
    nodes.forEach(n => { R(n[0] - 25 * MM, n[1] - 11 * MM, 50 * MM, 22 * MM, { shape: 'ellipse', color: n[2], size: 2, fill: 'light', lock: false }); T('Idea', n[0] - 23 * MM, n[1] - 3.5 * MM, { size: 15, align: 'center', w: 46 * MM }); });
    T('Mind map', m, m, { size: 24, bold: true });
  } else if (key === 'kanban') {
    title('Project board');
    const cols = [['To do', 'yellow'], ['Doing', 'blue'], ['Done', 'green']], top = m + 18 * MM, cw = (W - 2 * m - 2 * 6 * MM) / 3;
    cols.forEach((c, i) => { const x = m + i * (cw + 6 * MM); R(x, top, cw, H - top - m, { shape: 'round', color: '#9db2d6', fill: 'light' }); T(c[0], x + 5 * MM, top + 4 * MM, { size: 18, bold: true }); T('Task', x + 6 * MM, top + 18 * MM, { size: 16, bg: c[1], w: cw - 12 * MM }); });
  } else if (key === 'flash') {
    const cw = (W - 2 * m - 6 * MM) / 2, ch = (H - 2 * m - 3 * 6 * MM) / 4;
    for (let i = 0; i < 8; i++) { const x = m + (i % 2) * (cw + 6 * MM), y = m + Math.floor(i / 2) * (ch + 6 * MM); R(x, y, cw, ch, { dash: true, color: '#94a3b8' }); T('Q' + (i + 1), x + 4 * MM, y + 3 * MM, { size: 12, color: '#94a3b8' }); }
  } else if (key === 'flashstudy') {
    T('Flashcards', m, m, { size: 28, bold: true });
    T('Type questions and answers, then press Study (the cards button in the toolbar) to quiz yourself.', m, m + 12 * MM, { size: 12, color: '#64748b', w: W - 2 * m });
    Tb(m, m + 24 * MM, W - 2 * m, [['Question', 'Answer']].concat(blank(14, 2)), { cw: [0.5, 0.5], minRow: 12 * MM, size: 14 });
  } else if (key === 'habits') {
    title('Habit tracker', 'Month: ____________');
    const head = ['Habit']; for (let d = 1; d <= 31; d++) head.push(String(d));
    Tb(m, m + 18 * MM, W - 2 * m, [head].concat(blank(10, 32)), { size: 9, cw: [0.16].concat(Array(31).fill(0.84 / 31)), minRow: 12 * MM });
  } else if (key === 'timetable') {
    title('Timetable');
    const rows = [['Time', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']];
    for (let i = 0; i < 8; i++) rows.push([(8 + i) + ':00', '', '', '', '', '']);
    Tb(m, m + 18 * MM, W - 2 * m, rows, { cw: [0.1, 0.18, 0.18, 0.18, 0.18, 0.18], minRow: 17 * MM, size: 13 });
  } else if (key === 'story') {
    title('Storyboard', 'Project: ____________');
    const top = m + 18 * MM, fw = (W - 2 * m - 2 * 8 * MM) / 3, fh = fw * 9 / 16;
    for (let i = 0; i < 6; i++) { const x = m + (i % 3) * (fw + 8 * MM), y = top + Math.floor(i / 3) * (fh + 30 * MM); R(x, y, fw, fh, { color: '#475569', size: 1.6 }); T('Scene ' + (i + 1), x, y + fh + 2 * MM, { size: 12, bold: true, color: '#475569' }); L(x, y + fh + 14 * MM, x + fw, y + fh + 14 * MM); L(x, y + fh + 22 * MM, x + fw, y + fh + 22 * MM); }
  }
  const pg = newPage({ w: W, h: H, paper, pcolor: 'white' }); pg.items = items;
  return pg;
}
function openTemplates() {
  finishEdit(); const box = $('tpls'); box.innerHTML = '';
  Object.keys(TEMPLATES).forEach(k => box.append(h('button', { type: 'button', onclick: () => { $('dTpl').close('ok'); addTemplatePage(k); } }, h('b', { text: TEMPLATES[k][0] }), h('span', { text: TEMPLATES[k][1] }))));
  $('dTpl').showModal();
}
function addTemplatePage(k) {
  const replace = !P().items.length;
  if (!allowPages(replace ? pages.length : pages.length + 1)) return;
  const pg = buildTemplate(k); pg.title = TEMPLATES[k][0];
  if (replace) pages[cur] = pg; else pages.splice(cur + 1, 0, pg);
  goto(replace ? cur : cur + 1); buildPages(); dirty(); toast(TEMPLATES[k][0] + ' added. Double-click text or table cells to type.');
}

/* ================= search, folders, tags ================= */
function pageTexts(pg) {
  const out = [];
  (pg.items || []).forEach((it, i) => {
    let t = '';
    if (it.k === 'text') t = it.text;
    else if (it.k === 'table') t = it.cells.map(r => r.filter(Boolean).join(' · ')).filter(Boolean).join('\n');
    else if (it.k === 'image' && it.kind === 'math') t = it.tex || '';
    else if (it.k === 'image' && it.kind === 'graph') t = (it.spec && it.spec.fns) || '';
    else if (it.k === 'image' && it.ocr) t = it.ocr;
    if (t && t.trim()) out.push({ t, i });
  });
  if (pg.ptext) out.push({ t: pg.ptext, i: -1 });
  if (pg.title || (pg.tags || []).length) out.push({ t: [pg.title || '', ...(pg.tags || []).map(t => '#' + t)].join(' '), i: -4 });
  return out;
}
function markText(el, text, words) {
  const low = text.toLowerCase(); let i = low.indexOf(words[0]); if (i < 0) i = 0;
  const s = Math.max(0, i - 50), snip = (s ? '…' : '') + text.slice(s, i + 110).replace(/\s+/g, ' ') + (i + 110 < text.length ? '…' : '');
  const re = new RegExp('(' + words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'ig');
  snip.split(re).forEach((part, j) => el.append(j % 2 ? h('mark', { text: part }) : document.createTextNode(part)));
}
let searchT = 0;
async function runSearch() {
  const q = $('sq').value.trim().toLowerCase(), ul = $('sres'); ul.innerHTML = '';
  if (!q) { $('scount').textContent = ''; return; }
  const words = q.split(/\s+/).filter(Boolean);
  let books = [];
  const liveBook = Object.assign({}, book, { name: $('bookname').value, pages });
  if ($('sall').checked) { try { books = (await DB.all()).filter(b => b.id !== book.id); } catch (_) { /* none */ } }
  const lockedN = books.filter(b => b.lock).length; books = books.filter(b => !b.lock);
  books.unshift(liveBook);
  const res = [];
  for (const b of books) {
    const meta = [b.name, b.folder, (b.tags || []).join(' ')].join(' ').toLowerCase();
    if (words.every(w => meta.includes(w))) res.push({ b, page: 0, idx: -2, text: (b.name || 'Untitled') + (b.folder ? ' — folder: ' + b.folder : '') + ((b.tags || []).length ? ' — tags: ' + b.tags.join(', ') : '') });
    (b.pages || []).forEach((pg, pi) => {
      pageTexts(pg).forEach(e => { const low = e.t.toLowerCase(); if (words.every(w => low.includes(w))) res.push({ b, page: pi, idx: e.i, text: e.t }); });
      if (pg.htext && words.every(w => pg.htext.toLowerCase().includes(w))) res.push({ b, page: pi, idx: -3, text: pg.htext });
    });
    (b.audio || []).forEach(a => { if (a.text && words.every(w => a.text.toLowerCase().includes(w))) res.push({ b, page: 0, idx: -5, text: a.text, audio: a.id, aname: a.name }); });
    if (res.length > 300) break;
  }
  $('scount').textContent = (res.length ? res.length + ' result' + (res.length === 1 ? '' : 's') : 'No results') + (lockedN ? ' · ' + lockedN + ' locked notebook' + (lockedN > 1 ? 's' : '') + ' not searched' : '');
  res.slice(0, 200).forEach(r => {
    const where = h('span', { class: 'where', text: (r.b.name || 'Untitled') + (r.idx === -2 ? ' · notebook' : r.idx === -5 ? ' · recording “' + r.aname + '”' : ' › page ' + (r.page + 1) + (r.idx === -1 ? ' (PDF text)' : r.idx === -3 ? ' (handwriting)' : r.idx === -4 ? ' (page name / tags)' : '')) });
    const b = h('button', { type: 'button' }, where); markText(b, r.text, words);
    b.onclick = () => openResult(r);
    ul.append(h('li', null, b));
  });
}
async function openResult(r) {
  $('dSearch').close();
  if (r.b.id !== book.id) { await saveNow(); const fresh = await DB.get(r.b.id).catch(() => null); if (!await openRecord(fresh || r.b)) return; }
  if (r.idx === -5) { const a = (book.audio || []).find(x => x.id === r.audio); if (a) { refreshAudio(a.id); showTranscript(a, $('sq').value.trim().toLowerCase().split(/\s+/)[0]); } return; }
  goto(r.page);
  if (r.idx >= 0) { const it = P().items[r.idx]; if (it) { setTool('select'); sel = [it]; buildProps(); const c = center(it); scrollToWorld(c[0], c[1]); redraw(); } }
}
function openSearch() { finishEdit(); saveNow(); $('dSearch').showModal(); $('sq').focus(); $('sq').select(); if ($('sq').value) runSearch(); }
$('sq').addEventListener('input', () => { clearTimeout(searchT); searchT = setTimeout(runSearch, 200); });
$('sq').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const f = $('sres').querySelector('button'); if (f) f.click(); } });
$('sall').addEventListener('change', runSearch);

async function listBooks() {
  const ul = $('blist'); ul.innerHTML = '';
  let all = []; try { all = await DB.all(); } catch (_) { /* none */ }
  all = all.filter(b => !book || b.id !== book.id);
  if (book) all.push(Object.assign({}, book, { name: $('bookname').value, pages }));
  all.sort((a, b) => b.updated - a.updated);
  const fsel = $('bfold'), fv = fsel.value, folders = [...new Set(all.map(b => b.folder).filter(Boolean))].sort();
  fsel.innerHTML = ''; fsel.append(h('option', { value: '', text: 'All folders' }), h('option', { value: '\u0000', text: 'Not in a folder' }));
  folders.forEach(f => fsel.append(h('option', { value: f, text: f })));
  fsel.value = [...fsel.options].some(o => o.value === fv) ? fv : '';
  const q = $('bq').value.trim().toLowerCase(), f = fsel.value;
  const shown = all.filter(b => (f === '' || (f === '\u0000' ? !b.folder : b.folder === f)) && (!q || [b.name, b.folder, (b.tags || []).join(' ')].join(' ').toLowerCase().includes(q)));
  if (!shown.length) ul.append(h('li', null, h('span', { class: 'muted', text: 'No notebooks match.' })));
  shown.forEach(b => {
    const isCur = book && b.id === book.id, locked = isCur ? !!keys[b.id] : !!b.lock, n = (b.pages || []).length;
    const target = () => isCur ? book : b;
    const save = async () => { if (isCur) { unsaved = true; await saveNow(); } else { b.updated = Date.now(); await DB.put(b); ghSoon(); } listBooks(); };
    ul.append(h('li', { class: isCur ? 'cur' : '' },
      h('div', { class: 'bn' }, h('b', { text: (locked ? '🔒 ' : '') + (b.name || 'Untitled') }),
        h('span', { class: 'small muted', text: (b.lock && !isCur ? 'Password protected' : n + ' page' + (n === 1 ? '' : 's')) + ' · edited ' + new Date(b.updated).toLocaleString() }),
        h('div', null, b.folder ? h('span', { class: 'chip f', text: '📁 ' + b.folder }) : null, (b.tags || []).map(t => h('span', { class: 'chip', text: '#' + t })))),
      h('div', { class: 'acts' },
        isCur ? h('span', { class: 'small muted', text: 'Open now' }) : btn('Open', async () => { await saveNow(); const fresh = await DB.get(b.id); if (await openRecord(fresh || b)) $('dBooks').close(); else listBooks(); }, 'primary'),
        btn('Rename', async () => { const nm = prompt('New name', b.name); if (!nm || !nm.trim()) return; if (isCur) $('bookname').value = nm.trim(); else b.name = nm.trim(); await save(); }),
        btn('Folder', async () => { const nm = prompt('Folder name (leave empty for no folder)', b.folder || ''); if (nm === null) return; target().folder = nm.trim(); await save(); }),
        btn('Tags', async () => { const nm = prompt('Tags, separated by commas', (b.tags || []).join(', ')); if (nm === null) return; target().tags = [...new Set(nm.split(',').map(s => s.trim().replace(/^#/, '')).filter(Boolean))]; await save(); }),
        isCur ? btn('History', () => { $('dBooks').close(); openHistory(); }, '', 'See and restore older versions (needs GitHub sign-in)') : null,
        isCur && !locked ? btn('Set password', setPassword, '', 'Encrypt this notebook with a password') : null,
        isCur && locked ? btn('Change password', setPassword) : null,
        isCur && locked ? btn('Remove password', removePassword) : null,
        isCur && locked ? btn('Lock now', lockNow, '', 'Close this notebook; its password is needed to open it again') : null,
        btn('Delete', async () => {
          if (!confirm('Delete “' + (b.name || 'Untitled') + '” forever? This cannot be undone.' + (GH.token ? ' It will also be removed from your GitHub at the next sync.' : ''))) return;
          await DB.del(b.id).catch(() => { });
          if (GH.token) { const d = new Set(JSON.parse(lsGet('np-gh-deleted') || '[]')); d.add(b.id); lsSet('np-gh-deleted', JSON.stringify([...d])); ghSoon(); }
          if (isCur) { delete keys[b.id]; book = null; await openNewest(); }
          listBooks();
        }, 'danger'))));
  });
}
async function openNewest(exceptId) {
  const rest = (await DB.all().catch(() => [])).filter(r => !r.lock && r.id !== exceptId).sort((a, c) => c.updated - a.updated);
  loadBook(rest[0] || newBook('My notes')); await saveNow();
}
$('bq').addEventListener('input', listBooks);
$('bfold').addEventListener('change', listBooks);
async function newNotebook() {
  await saveNow();
  const nm = prompt('Name for the new notebook', 'Notebook ' + new Date().toLocaleDateString()); if (nm === null) return;
  const b = newBook(nm.trim() || 'Untitled notebook'); b.pages = [serPage(newPage(P()))];
  const f = $('bfold').value; if (f && f !== '\u0000') b.folder = f;
  loadBook(b); await saveNow(); $('dBooks').close(); toast('New notebook created');
}

/* ================= audio notes ================= */
function audioList() { return book.audio || (book.audio = []); }
function curAudio() { return audioList().find(a => a.id === $('asel').value); }
function refreshAudio(selectId) {
  const s = $('asel'), list = audioList(), keep = selectId || s.value; s.innerHTML = '';
  if (!list.length) s.append(h('option', { value: '', text: 'No recordings yet' }));
  list.forEach(a => s.append(h('option', { value: a.id, text: a.name + ' (' + fmtT(a.dur) + ')' })));
  if (list.some(a => a.id === keep)) s.value = keep; else if (list.length) s.value = list[list.length - 1].id;
  const none = !list.length; $('aplay').disabled = none; $('aseek').disabled = none; $('adel').disabled = none;
  const a = curAudio(); $('aseek').max = a ? a.dur : 1000; if (!player) $('aseek').value = 0;
  updAudioTime();
}
function updAudioTime() { const a = curAudio(); const t = player ? player.currentTime * 1000 : +$('aseek').value; $('atime').textContent = fmtT(t) + ' / ' + fmtT(a ? a.dur : 0); if (player) $('aseek').value = t; }
function setRecUI(on) {
  $('arec').setAttribute('aria-pressed', on); $('arecl').textContent = on ? 'Stop 0:00' : 'Record';
  $('t-audio').classList.toggle('recording', on); $('asel').disabled = on;
}
async function toggleRec() {
  if (rec) { rec.mr.stop(); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) return toast('Audio recording is not supported in this browser.');
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (_) { return toast('The microphone could not be used. Check that you allowed microphone access for this site.'); }
  stopPlay();
  const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
  const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined), chunks = [];
  rec = { mr, id: uid(), t0: performance.now() };
  mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  mr.onstop = () => {
    const r = rec; rec = null; stream.getTracks().forEach(t => t.stop()); clearInterval(recTimer); setRecUI(false);
    if (!r || !chunks.length) return;
    const blob = new Blob(chunks, { type: mr.mimeType || mime || 'audio/webm' }), list = audioList();
    const a = { id: r.id, name: 'Recording ' + (list.length + 1) + ' · ' + new Date().toLocaleString(), mime: blob.type, dur: Math.round(performance.now() - r.t0), blob };
    list.push(a); refreshAudio(a.id); dirty(); toast('Recording saved. Press play to watch your notes appear as you wrote them.');
  };
  mr.start(1000); setRecUI(true);
  recTimer = setInterval(() => { if (rec) $('arecl').textContent = 'Stop ' + fmtT(performance.now() - rec.t0); }, 500);
}
function stopRec() { if (rec) { try { rec.mr.stop(); } catch (_) { rec = null; } } }
function playAudio(from) {
  const a = curAudio(); if (!a) return;
  if (rec) return toast('Stop recording first.');
  if (!player || player.dataset.id !== a.id) {
    stopPlay(); player = new Audio(URL.createObjectURL(a.blob)); player.dataset.id = a.id;
    player.onended = () => stopPlay();
  }
  if (from != null) player.currentTime = Math.max(0, from / 1000);
  player.play().then(() => {
    replay = { rec: a.id, t: player.currentTime * 1000 }; $('aplay').innerHTML = icon('pause');
    clearInterval(playTimer);
    playTimer = setInterval(() => { if (!player) return; replay = { rec: a.id, t: player.currentTime * 1000 }; updAudioTime(); endFast(); redraw(); }, 120);
  }).catch(() => toast('Could not play this recording.'));
}
function pauseAudio() { if (player) player.pause(); clearInterval(playTimer); replay = null; $('aplay').innerHTML = icon('playa'); endFast(); redraw(); }
function stopPlay() {
  clearInterval(playTimer);
  if (player) { player.pause(); URL.revokeObjectURL(player.src); player = null; }
  replay = null; $('aplay').innerHTML = icon('playa'); $('aseek').value = 0; updAudioTimeSafe(); endFast(); redraw();
}
function updAudioTimeSafe() { if (book) updAudioTime(); }
function playFromItem(it) { $('abar').hidden = false; refreshAudio(it.rec); $('asel').value = it.rec; stopPlay(); playAudio(Math.max(0, (it.rt || 0) - 2000)); }
function wireAudio() {
  $('arec').onclick = toggleRec;
  $('aplay').onclick = () => { if (player && !player.paused) pauseAudio(); else playAudio(player ? null : +$('aseek').value); };
  $('aseek').addEventListener('input', () => {
    const v = +$('aseek').value, a = curAudio(); if (!a) return;
    if (player) player.currentTime = v / 1000;
    replay = { rec: a.id, t: v }; updAudioTime(); endFast(); redraw();
  });
  $('aseek').addEventListener('change', () => { if (!player || player.paused) { replay = null; endFast(); redraw(); } });
  $('asel').onchange = () => { stopPlay(); refreshAudio(); };
  $('adel').onclick = () => {
    const a = curAudio(); if (!a || !confirm('Delete “' + a.name + '”? This cannot be undone.')) return;
    stopPlay(); book.audio = audioList().filter(x => x !== a); refreshAudio(); dirty();
  };
  $('aclose').onclick = () => { $('abar').hidden = true; };
}
function blobToDataURL(b) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); }); }

/* ================= export / import ================= */
function pdfScale(v) { return Math.min(2.5, 5200 / Math.max(v.w, v.h)); }
function addTextLayer(pdf, pg, v) {
  const mm = px => px / MM;
  const put = (str, x, y, sizePx, bold, targetW, rot, c) => {
    if (!str || !str.trim()) return;
    try {
      pdf.setFont('helvetica', bold ? 'bold' : 'normal'); pdf.setFontSize(Math.max(1, sizePx * 0.75));
      let px = x, py = y, ang = 0;
      if (rot) { const q = rotPt([x, y], c, rot); px = q[0]; py = q[1]; ang = -rot * 180 / Math.PI; }
      const tw = pdf.getTextWidth(str), cs = str.length > 1 ? (mm(targetW) - tw) / (str.length - 1) : 0;
      pdf.text(str, mm(px - v.x), mm(py - v.y), { baseline: 'top', angle: ang, renderingMode: 'invisible', charSpace: isFinite(cs) ? cs : 0 });
    } catch (_) { /* characters the PDF font cannot encode are skipped */ }
  };
  for (const it of pg.items) {
    if (it.k === 'text') {
      layText(it); mctx.font = fontOf(it); const lh = it.size * 1.3, c = center(it);
      it.lines.forEach((l, i) => {
        const lw = mctx.measureText(l).width;
        const x = it.align === 'center' ? it.x + it.w / 2 - lw / 2 : it.align === 'right' ? it.x + it.w - it.pad - lw : it.x + it.pad;
        put(l, x, it.y + it.pad + i * lh + it.size * 0.12, it.size, it.bold, lw, it.rot, c);
      });
    } else if (it.k === 'table') {
      layTable(it); const c = center(it), lh = it.size * 1.3; let y = it.y;
      for (let r = 0; r < it.rows; r++) {
        let x = it.x; const head = r === 0 && it.head; mctx.font = tableFont(it, head);
        for (let cc = 0; cc < it.cols; cc++) { it.cl[r][cc].forEach((l, i) => put(l, x + it.pad, y + it.pad + i * lh + it.size * 0.12, it.size, head, mctx.measureText(l).width, it.rot, c)); x += it.cw[cc] * it.w; }
        y += it.rh[r];
      }
    }
  }
  (pg.pt || []).forEach(t => put(t.s, t.x, t.y, t.h, false, t.w, 0, null));
}
async function exportPdf(all) {
  finishEdit();
  try {
    toast('Preparing PDF…', null, null, 60000);
    await loadScript(CDN.jspdf);
    const { jsPDF } = window.jspdf, list = all ? pages : [P()]; let pdf = null;
    for (let i = 0; i < list.length; i++) {
      const pg = list[i], v = pageView(pg), wmm = v.w / MM, hmm = v.h / MM, o = wmm > hmm ? 'l' : 'p';
      const data = renderPage(pg, pdfScale(v), v).toDataURL('image/jpeg', 0.92);
      if (!pdf) pdf = new jsPDF({ orientation: o, unit: 'mm', format: [wmm, hmm], compress: true }); else pdf.addPage([wmm, hmm], o);
      pdf.addImage(data, 'JPEG', 0, 0, wmm, hmm, undefined, 'FAST');
      addTextLayer(pdf, pg, v);
      if (list.length > 1) toast('Preparing PDF… page ' + (i + 1) + ' of ' + list.length, null, null, 60000);
      await tick();
    }
    pdf.setProperties({ title: book.name || 'Notes', creator: 'NotePad Studio' });
    download(pdf.output('blob'), safeName(book.name) + (all ? '' : '-page-' + (cur + 1)) + '.pdf');
    toast('PDF saved to your downloads. Typed text in it can be selected and searched.');
  } catch (e) { toast(e.message || 'Could not make the PDF.'); }
}
function exportPng() { finishEdit(); renderPage(P(), 2).toBlob(b => { download(b, safeName(book.name) + '-page-' + (cur + 1) + '.png'); toast('Picture saved'); }); }
async function printAll() {
  finishEdit();
  const box = $('print'); box.innerHTML = ''; toast('Preparing to print…');
  for (const pg of pages) { const v = pageView(pg); box.append(h('img', { src: renderPage(pg, Math.min(2, pdfScale(v)), v).toDataURL('image/jpeg', 0.92), alt: '' })); await tick(); }
  await Promise.all([...box.querySelectorAll('img')].map(i => i.decode ? i.decode().catch(() => { }) : null));
  window.print();
}
window.addEventListener('afterprint', () => { $('print').innerHTML = ''; });
async function saveBookFile() {
  finishEdit(); await saveNow();
  let data;
  if (keys[book.id]) { const rec = await sealBook(book, keys[book.id]); data = { app: 'notepad-studio', version: 3, name: book.name, folder: book.folder, tags: book.tags, created: book.created, lock: rec.lock }; }
  else {
    const audio = await audioToData(audioList());
    data = { app: 'notepad-studio', version: 3, name: book.name, folder: book.folder, tags: book.tags, created: book.created, pages: pages.map(serPage), audio };
  }
  download(new Blob([JSON.stringify(data)], { type: 'application/json' }), safeName(book.name) + '.notepad.json');
  toast('Notebook file saved. Open it later with “Open notebook file”.');
}
async function openBookFile(f) {
  try {
    const data = JSON.parse(await f.text());
    if (data && data.lock && data.lock.data) {
      await saveNow();
      const rec = { id: uid(), name: (data.name || 'Notebook').slice(0, 80), folder: data.folder || '', tags: data.tags || [], created: Date.now(), updated: Date.now(), pages: [], audio: [], lock: data.lock };
      if (await openRecord(rec)) { await saveNow(); toast('Opened “' + rec.name + '”'); }
      return;
    }
    if (!data || !Array.isArray(data.pages)) throw new Error('bad');
    const audio = [];
    audio.push(...await audioFromData(data.audio || []));
    const b = { id: uid(), name: (data.name || f.name.replace(/\.notepad\.json$|\.json$/i, '')).slice(0, 80), folder: data.folder || '', tags: Array.isArray(data.tags) ? data.tags : [], created: Date.now(), updated: Date.now(), audio, pages: data.pages.filter(p => p && p.w > 0 && p.h > 0 && Array.isArray(p.items)) };
    if (!b.pages.length) throw new Error('bad');
    if (!allowPages(b.pages.length)) return;
    await saveNow(); loadBook(b); await saveNow(); toast('Opened “' + b.name + '”');
    if ($('dBooks').open) listBooks();
  } catch (_) { toast('That file is not a NotePad Studio notebook.'); }
}
async function importPdf(file) {
  finishEdit();
  try {
    toast('Loading PDF…', null, null, 60000);
    await loadScript(CDN.pdfjs);
    const lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = CDN.pdfworker;
    const pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise, n = pdf.numPages;
    const willReplace = pages.length === 1 && !P().items.length;
    if (!allowPages(willReplace ? n : pages.length + n)) { $('toast').hidden = true; return; }
    if (n > 80 && !confirm('This PDF has ' + n + ' pages. Import them all? It may take a while.')) return;
    const fresh = [], k = 96 / 72;
    for (let i = 1; i <= n; i++) {
      const pg = await pdf.getPage(i), v1 = pg.getViewport({ scale: 1 }), s = Math.min(2.2, 2000 / Math.max(v1.width, v1.height)), vp = pg.getViewport({ scale: s });
      const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      await pg.render({ canvasContext: g, viewport: vp }).promise;
      const w = v1.width * k, hh = v1.height * k, np = newPage({ w, h: hh, paper: 'plain', pcolor: 'white' });
      np.items.push({ k: 'image', kind: 'pdf', src: c.toDataURL('image/jpeg', 0.86), x: 0, y: 0, w, h: hh, rot: 0, lock: true, nw: c.width });
      try {
        const tc = await pg.getTextContent(), pts = [], words = [];
        for (const t of tc.items) {
          if (!t.str || !t.str.trim()) continue;
          const tr = lib.Util.transform(v1.transform, t.transform), fh = Math.hypot(tr[2], tr[3]);
          pts.push({ s: t.str, x: r1(tr[4] * k), y: r1((tr[5] - fh) * k), h: r1(fh * k), w: r1(t.width * k) }); words.push(t.str);
        }
        if (pts.length) { np.pt = pts; np.ptext = words.join(' ').replace(/\s+/g, ' '); }
      } catch (_) { /* scanned PDFs have no text */ }
      fresh.push(np); toast('Importing PDF… page ' + i + ' of ' + n, null, null, 60000); await tick();
    }
    const empty = pages.length === 1 && !P().items.length;
    if (empty) pages = fresh; else pages.splice(cur + 1, 0, ...fresh);
    goto(empty ? 0 : cur + 1); buildPages(); dirty();
    setTool('pen'); toast('PDF imported: ' + n + ' page' + (n > 1 ? 's' : '') + '. It is locked in the background so you can write on it, and its text is searchable.');
  } catch (e) { toast('Could not import that PDF: ' + (e.message || e)); }
}
async function importImagePages(files) {
  if (!allowPages(pages.length + files.length)) return;
  const fresh = [];
  for (const f of files) {
    try {
      const r = await prepImage(await readAsDataURL(f)), land = r.w > r.h, a = SIZES.a4[1] * MM, b = SIZES.a4[2] * MM;
      const np = newPage({ w: land ? b : a, h: land ? a : b, paper: 'plain', pcolor: 'white' });
      let w = np.w - 40, hh = w * r.h / r.w; if (hh > np.h - 40) { hh = np.h - 40; w = hh * r.w / r.h; }
      np.items.push({ k: 'image', kind: 'photo', src: r.src, x: (np.w - w) / 2, y: (np.h - hh) / 2, w, h: hh, rot: 0, nw: r.w });
      fresh.push(np);
    } catch (_) { /* skip unreadable */ }
  }
  if (!fresh.length) return toast('No pictures could be read.');
  pages.splice(cur + 1, 0, ...fresh); goto(cur + 1); buildPages(); dirty(); toast(fresh.length + ' page' + (fresh.length > 1 ? 's' : '') + ' added');
}

/* ================= pen presets ================= */
const DEF_PRESETS = [{ tool: 'pen', color: '#111827', size: 2, alpha: 100 }, { tool: 'pen', color: '#1d4ed8', size: 3, alpha: 100 }, { tool: 'pen', color: '#dc2626', size: 3, alpha: 100 },
  { tool: 'brush', color: '#15803d', size: 5, alpha: 100 }, { tool: 'hl', color: '#facc15', size: 20, alpha: 100 }, { tool: 'hl', color: '#22c55e', size: 20, alpha: 100 }];
let presets = null;
try { presets = JSON.parse(lsGet('np-presets')); } catch (_) { presets = null; }
if (!Array.isArray(presets)) presets = DEF_PRESETS.map(p => Object.assign({}, p));
const TNAME = { pen: 'Pen', brush: 'Fountain pen', hl: 'Highlighter', shape: 'Shapes' };
function markSwatches() { [...$('colors').children].forEach(x => { const ink = INK.find(i => i[1] === x.title); x.setAttribute('aria-pressed', !!ink && ink[0] === st.color); }); }
function buildPresets() {
  const box = $('presets'); box.innerHTML = '';
  presets.forEach((p, i) => {
    const r = clamp(p.size / (p.tool === 'hl' ? 3 : 1), 2, 9);
    const svg = p.tool === 'hl' ? '<svg width="20" height="20" viewBox="0 0 20 20"><rect x="2" y="7" width="16" height="6" rx="2" fill="' + p.color + '" opacity=".65"/></svg>'
      : '<svg width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="' + r + '" fill="' + p.color + '" stroke="#0003"/>' + (p.tool === 'brush' ? '<path d="M14 15l3 3" stroke="#555" stroke-width="1.5"/>' : '') + '</svg>';
    const b = h('button', { class: 'pre', type: 'button', title: TNAME[p.tool] + ' · size ' + p.size + ' (right-click to remove)', 'aria-label': TNAME[p.tool] + ' preset, size ' + p.size, html: svg });
    b.onclick = () => usePreset(p);
    b.oncontextmenu = e => { e.preventDefault(); if (confirm('Remove this pen preset?')) { presets.splice(i, 1); savePresets(); } };
    box.append(b);
  });
  box.append(h('button', { class: 'pre add', type: 'button', title: 'Save the current pen as a preset', 'aria-label': 'Save current pen as a preset', text: '+', onclick: addPreset }));
}
function savePresets() { lsSet('np-presets', JSON.stringify(presets)); buildPresets(); }
function usePreset(p) { st.color = p.color; $('ccolor').value = p.color; st.alpha = p.alpha || 100; $('alpha').value = st.alpha; sizes[SIZEKEY[p.tool]] = p.size; markSwatches(); setTool(p.tool); }
function addPreset() {
  const t = SIZEKEY[tool] && tool !== 'erase' ? tool : 'pen';
  presets.push({ tool: t, color: st.color, size: sizes[SIZEKEY[t]], alpha: st.alpha }); if (presets.length > 12) presets.shift();
  savePresets(); toast('Saved as a preset. Right-click a preset to remove it.');
}

/* ================= links ================= */
function autoLink(it) { if (it.k !== 'text') return null; const m = String(it.text || '').trim().match(/^(https?:\/\/\S+)$/i); return m ? m[1] : null; }
function linkHit(p) { const items = P().items; for (let i = items.length - 1; i >= 0; i--) { const it = items[i]; if ((it.link || autoLink(it)) && hitItem(it, p, 5 / zoom)) return it; } return null; }
function followLink(it) {
  const l = it.link || autoLink(it); if (!l) return false;
  if (l.startsWith('page:')) { const i = pages.findIndex(p => p.id === l.slice(5)); if (i >= 0) goto(i); else toast('That page no longer exists.'); return true; }
  if (/^(https?:|mailto:)/i.test(l)) { window.open(l, '_blank', 'noopener'); return true; }
  return false;
}

/* ================= password-protected notebooks (AES-GCM, key from PBKDF2) ================= */
const keys = {};
function b64e(buf) { let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); }
function b64d(s) { const bin = atob(s), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }
async function deriveKey(pw, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const audioData = new Map();
async function audioToData(list) { return Promise.all(list.map(async a => { let d = audioData.get(a.id); if (!d) { d = await blobToDataURL(a.blob); audioData.set(a.id, d); } return { id: a.id, name: a.name, mime: a.mime, dur: a.dur, data: d, text: a.text, chunks: a.chunks }; })); }
async function audioFromData(list) { const out = []; for (const a of list) { try { out.push({ id: a.id, name: a.name, mime: a.mime, dur: a.dur, text: typeof a.text === 'string' ? a.text : undefined, chunks: Array.isArray(a.chunks) ? a.chunks : undefined, blob: await (await fetch(a.data)).blob() }); audioData.set(a.id, a.data); } catch (_) { /* skip */ } } return out; }
async function sealBook(b, k) {
  const payload = JSON.stringify({ pages: b.pages, audio: await audioToData(b.audio || []) });
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k.key, new TextEncoder().encode(payload));
  return { id: b.id, name: b.name, folder: b.folder, tags: b.tags, created: b.created, updated: b.updated, gh: b.gh, pages: [], audio: [], lock: { v: 1, salt: b64e(k.salt), iv: b64e(iv), data: b64e(ct) } };
}
async function unsealWith(rec, k) {
  let pt;
  try { pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(rec.lock.iv) }, k.key, b64d(rec.lock.data)); } catch (_) { throw new Error('Wrong password'); }
  const p = JSON.parse(new TextDecoder().decode(pt)), audio = await audioFromData(p.audio || []);
  keys[rec.id] = k;
  const out = Object.assign({}, rec, { pages: p.pages, audio }); delete out.lock; return out;
}
async function unsealBook(rec, pw) { const salt = b64d(rec.lock.salt); return unsealWith(rec, { key: await deriveKey(pw, salt), salt }); }
function askPassword(o) {
  return new Promise(res => {
    const d = $('dPass');
    $('pwT').textContent = o.title; $('pwM').textContent = o.msg || ''; $('pw1').value = ''; $('pw2').value = '';
    $('pw2').hidden = !o.confirm; $('pwE').textContent = o.err || ''; $('pwOk').textContent = o.ok || 'OK';
    $('pw1').autocomplete = o.confirm ? 'new-password' : 'current-password';
    const done = () => { d.removeEventListener('close', done); res(d.returnValue === 'ok' ? $('pw1').value : null); $('pw1').value = ''; $('pw2').value = ''; };
    d.addEventListener('close', done); d.returnValue = ''; d.showModal(); $('pw1').focus();
  });
}
async function openRecord(rec) {
  if (!rec.lock) { loadBook(rec); return true; }
  let err = '';
  for (;;) {
    const pw = await askPassword({ title: '🔒 “' + (rec.name || 'Notebook') + '” is locked', msg: 'Enter its password to open it.', err, ok: 'Unlock' });
    if (pw == null) return false;
    try { toast('Unlocking…'); loadBook(await unsealBook(rec, pw)); $('toast').hidden = true; return true; }
    catch (_) { err = 'Wrong password. Try again.'; }
  }
}
async function setPassword() {
  const had = !!keys[book.id];
  const pw = await askPassword({ title: had ? 'Change password' : 'Protect this notebook with a password', confirm: true, ok: had ? 'Change password' : 'Lock notebook',
    msg: 'Pages, pictures and recordings are encrypted in this browser, in downloaded notebook files and in your GitHub copy. If you forget the password the notebook cannot be recovered, and nobody can reset it.' });
  if (!pw) return;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  keys[book.id] = { key: await deriveKey(pw, salt), salt }; unsaved = true; await saveNow();
  toast('🔒 Notebook protected. You will need the password to open it again.'); if ($('dBooks').open) listBooks();
}
async function removePassword() {
  if (!confirm('Remove the password? The notebook will be stored without encryption.')) return;
  delete keys[book.id]; unsaved = true; await saveNow(); toast('Password removed'); if ($('dBooks').open) listBooks();
}
async function lockNow() {
  const id = book.id; await saveNow(); delete keys[id]; await openNewest(id);
  toast('Locked. Open it again from Notebooks with its password.'); if ($('dBooks').open) listBooks();
}

/* ================= handwriting to text ================= */
let ocrWorker = null, ocrCtx = null;
async function getOcr() {
  if (ocrWorker) return ocrWorker;
  toast('Loading the handwriting reader. The first time takes a moment (about 10 MB)…', null, null, 60000);
  await loadScript(CDN.tesseract);
  ocrWorker = await window.Tesseract.createWorker('eng');
  return ocrWorker;
}
function inkCanvas(list) {
  const b = groupBox(list), pad = 16, w = b.x1 - b.x0 + pad * 2, hh = b.y1 - b.y0 + pad * 2, s = Math.min(2.5, 2400 / Math.max(w, 1), 2400 / Math.max(hh, 1));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(hh * s));
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.setTransform(s, 0, 0, s, (pad - b.x0) * s, (pad - b.y0) * s);
  list.forEach(it => drawItem(g, Object.assign({}, it, { color: '#000', alpha: 100 })));
  return c;
}
async function recognizeInk(list) {
  const strokes = list.filter(i => i.k === 'stroke' && !i.erase && !i.hl);
  if (!strokes.length) throw new Error('Select some handwriting first.');
  if ('createHandwritingRecognizer' in navigator && window.HandwritingStroke) {
    try { // built-in recognizer (some Chromebooks and Android): the best quality
      const r = await navigator.createHandwritingRecognizer({ languages: ['en'] }), d = r.startDrawing({ recognitionType: 'text' }); let t = 0;
      strokes.forEach(it => { const s = new window.HandwritingStroke(), c = center(it); spts(it).forEach(q => { const w = it.rot ? rotPt(q, c, it.rot) : q; s.addPoint({ x: w[0], y: w[1], t: t += 8 }); }); d.addStroke(s); });
      const pr = await d.getPrediction(); if (r.finish) r.finish();
      if (pr && pr[0] && pr[0].text) return pr[0].text;
    } catch (_) { /* fall back to OCR */ }
  }
  const w = await getOcr(), res = await w.recognize(inkCanvas(strokes));
  return ((res && res.data && res.data.text) || '').trim();
}
async function convertInk() {
  const list = sel.slice();
  try {
    toast('Reading handwriting…', null, null, 60000);
    const text = await recognizeInk(list); $('toast').hidden = true;
    if (!text) { toast('No words could be read. Try writing a little larger and neater.'); return; }
    ocrCtx = { list }; $('ocrT').value = text; $('ocrReplace').hidden = false; $('dOcr').returnValue = ''; $('dOcr').showModal(); $('ocrT').focus();
  } catch (e) { toast(e.message || 'Could not read the handwriting.'); }
}
$('dOcr').addEventListener('close', () => {
  const o = ocrCtx, v = $('dOcr').returnValue; ocrCtx = null;
  if (!o || (v !== 'add' && v !== 'replace')) return;
  const text = $('ocrT').value.trim(); if (!text) return;
  const strokes = o.list.filter(i => i.k === 'stroke'), b = groupBox(o.picture ? o.list : strokes), lines = text.split('\n').length;
  const it = { k: 'text', text, font: st.tfont, size: o.picture ? 18 : clamp(Math.round((b.y1 - b.y0) / lines / 1.45), 14, 48), color: (strokes[0] && strokes[0].color) || st.color, bold: false, italic: false, align: 'left', bg: 'none', rot: 0, x: b.x0, y: v === 'replace' ? b.y0 : b.y1 + 8, w: 400 };
  fitTextWidth(it, Math.max(b.x1 - b.x0 + 60, 220));
  commit(); if (v === 'replace') P().items = P().items.filter(i => !strokes.includes(i));
  P().items.push(it); setTool('select'); sel = [it]; buildProps(); endFast(); redraw();
});
async function indexHandwriting() {
  finishEdit(); const b = $('sidx'); b.disabled = true; let n = 0;
  try {
    let pics = 0;
    for (let i = 0; i < pages.length; i++) {
      const pg = pages[i], strokes = pg.items.filter(it => it.k === 'stroke' && !it.erase && !it.hl);
      $('sidxMsg').textContent = 'Reading page ' + (i + 1) + ' of ' + pages.length + '…';
      if (strokes.length) {
        const w = await getOcr(); $('toast').hidden = true;
        const res = await w.recognize(inkCanvas(strokes));
        pg.htext = ((res && res.data && res.data.text) || '').replace(/\s+/g, ' ').trim(); n++;
      } else delete pg.htext;
      for (const it of pg.items) { // printed text inside photos and screenshots (not PDF pages: their text is already known)
        if (it.k !== 'image' || it.ocr || ['math', 'graph', 'sticker', 'pdf'].includes(it.kind)) continue;
        const src = processed(it); if (!src) continue;
        const w = await getOcr(); $('toast').hidden = true;
        const c = document.createElement('canvas'), s = Math.min(1, 2400 / Math.max(src.width, src.height)); c.width = Math.round(src.width * s); c.height = Math.round(src.height * s);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
        const res = await w.recognize(c); it.ocr = ((res && res.data && res.data.text) || '').replace(/\s+/g, ' ').trim(); pics++;
      }
    }
    unsaved = true; dirty();
    $('sidxMsg').textContent = (n || pics) ? 'Done: ' + n + ' page' + (n === 1 ? '' : 's') + ' of handwriting and ' + pics + ' picture' + (pics === 1 ? '' : 's') + ' can now be searched. Run this again after adding more.' : 'This notebook has no handwriting or pictures yet.';
    runSearch();
  } catch (e) { $('sidxMsg').textContent = 'Could not read handwriting: ' + (e.message || e); }
  b.disabled = false;
}

/* ================= GitHub storage (each person's own private repository) ================= */
const GH = { token: lsGet('np-gh-token') || '', mode: 'pat', refresh: '', exp: 0, rexp: 0, refreshing: null, repo: lsGet('np-gh-repo') || '', branch: '', busy: false, again: false, timer: 0, last: +(lsGet('np-gh-last') || 0) };
(() => { // a saved "Sign in with GitHub" session takes priority over a personal token
  let a = null; try { a = JSON.parse(lsGet('np-gh-auth') || 'null'); } catch (_) { a = null; }
  if (a && a.token) Object.assign(GH, { mode: 'app', token: a.token, refresh: a.refresh || '', exp: a.exp || 0, rexp: a.rexp || 0 });
})();
function setAuth(j) {
  Object.assign(GH, { mode: 'app', token: j.access_token, refresh: j.refresh_token || '', exp: j.expires_in ? Date.now() + j.expires_in * 1000 : 0, rexp: j.refresh_token_expires_in ? Date.now() + j.refresh_token_expires_in * 1000 : 0 });
  lsSet('np-gh-auth', JSON.stringify({ token: GH.token, refresh: GH.refresh, exp: GH.exp, rexp: GH.rexp }));
}
function signedOut(msg) {
  GH.token = ''; GH.mode = 'pat'; lsSet('np-gh-auth', ''); clearTimeout(GH.timer);
  ghStatus('err', msg); toast(msg, signinReady() ? 'Sign in' : null, () => ghStartSignIn(false), 12000);
}
async function ensureToken() { // sign-in tokens last 8 hours; renew them quietly with the refresh token
  if (GH.mode !== 'app' || !GH.exp || GH.exp - Date.now() > 5 * 60e3) return;
  if (!GH.refresh || (GH.rexp && GH.rexp < Date.now())) { signedOut('Your GitHub sign-in expired. Sign in again to keep syncing.'); throw Object.assign(new Error('Signed out'), { status: 401, quiet: true }); }
  if (!GH.refreshing) GH.refreshing = (async () => {
    const r = await fetch(AUTH_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: GH.refresh }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) { signedOut('Your GitHub sign-in expired. Sign in again to keep syncing.'); throw Object.assign(new Error('Signed out'), { status: 401, quiet: true }); }
    setAuth(j);
  })().finally(() => { GH.refreshing = null; });
  await GH.refreshing;
}
async function ghStartSignIn(install) {
  if (!signinReady()) { openCloud(); return; }
  finishEdit(); await saveNow();
  const s = b64u(crypto.getRandomValues(new Uint8Array(18)));
  lsSet('np-gh-state', s);
  location.href = install ? 'https://github.com/apps/' + GH_APP.slug + '/installations/new?state=' + s
    : 'https://github.com/login/oauth/authorize?client_id=' + encodeURIComponent(GH_APP.clientId) + '&state=' + s + '&redirect_uri=' + encodeURIComponent(location.origin + '/'); // come back to this same address
}
async function ghCallback() { // GitHub sends people back here with ?code=…&state=…
  const q = new URLSearchParams(location.search), code = q.get('code'), state = q.get('state');
  if (!code) return;
  history.replaceState(null, '', location.pathname + location.hash);
  const want = lsGet('np-gh-state'); lsSet('np-gh-state', '');
  if (!state || !want || state !== want) { toast('Sign-in was stopped for your safety because it did not start on this page. Please try again.', null, null, 9000); return; }
  try {
    toast('Signing in…', null, null, 30000);
    const r = await fetch(AUTH_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) throw new Error(j.error || 'GitHub did not complete the sign-in.');
    setAuth(j); GH.repo = ''; GH.branch = ''; lsSet('np-gh-repo', '');
    await ghFindRepo();
  } catch (e) { toast('Sign-in failed: ' + e.message, null, null, 9000); }
}
async function ghFindRepo() {
  const inst = await gh('/user/installations'), mine = (inst.installations || []).filter(i => i.app_slug === GH_APP.slug), repos = [];
  for (const i of mine) { const r = await gh('/user/installations/' + i.id + '/repositories?per_page=100'); repos.push(...(r.repositories || [])); }
  $('toast').hidden = true;
  if (!repos.length) { openCloud('Almost done: click “2 · Connect with GitHub” and give NotePad Studio access to your notes repository.'); return; }
  const pref = repos.find(r => r.name === 'notepad-notes');
  if (repos.length === 1 || pref) { await ghUseRepo(pref || repos[0]); return; }
  openCloud('Which repository should hold your notes?');
  const s = $('ghPickSel'); s.innerHTML = '';
  repos.forEach(r => s.append(h('option', { value: r.full_name, text: r.full_name + (r.private ? '' : ' (public!)') })));
  $('ghPick').hidden = false;
  $('ghPickOk').onclick = () => ghUseRepo(repos.find(r => r.full_name === s.value));
}
async function ghUseRepo(r) {
  if (!r) return;
  if (!r.private && !confirm(r.full_name + ' is PUBLIC, so anyone could read your notes. Use it anyway?')) return;
  GH.repo = r.full_name; GH.branch = r.default_branch || 'main'; lsSet('np-gh-repo', GH.repo);
  $('ghPick').hidden = true; $('ghGate').hidden = true; ghUI();
  toast('Signed in. Your notes now save privately to ' + GH.repo + '.', null, null, 6000);
  await ghSync(true);
}
function openCloud(gateMsg) {
  finishEdit();
  $('ghGate').textContent = gateMsg || ''; $('ghGate').hidden = !gateMsg;
  ghUI(); ghMsg(''); if (!$('dCloud').open) $('dCloud').showModal();
}
/* Free use without signing in is one page per notebook; signing in (free) unlocks more. */
function allowPages(total) {
  if (total <= 1 || !signinReady() || (GH.token && GH.repo) || viewOnly || LV.peer) return true;
  openCloud('Sign in with GitHub to add more pages. It’s free, and your notes are saved privately on your own GitHub.');
  return false;
}
const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/svg+xml': 'svg', 'image/gif': 'gif', 'image/webp': 'webp', 'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/mpeg': 'mp3' };
const MIME = Object.fromEntries(Object.entries(EXT).map(([k, v]) => [v, k]));
async function gh(path, opts) {
  opts = opts || {};
  await ensureToken();
  const headers = { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + GH.token, 'X-GitHub-Api-Version': '2022-11-28' };
  if (opts.body) headers['Content-Type'] = 'application/json';
  const r = await fetch('https://api.github.com' + path, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined, cache: 'no-store' });
  if (r.status === 204) return null;
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && GH.mode === 'app') { signedOut('Your GitHub sign-in has ended. Sign in again to keep syncing.'); throw Object.assign(new Error('Signed out'), { status: 401, quiet: true }); }
  if (!r.ok) { const e = new Error(j.message || ('GitHub error ' + r.status)); e.status = r.status; throw e; }
  return j;
}
async function sha1(s) { const d = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join(''); }
async function dataToB64(d) { const m = d.match(/^data:[^,]*?(;base64)?,/); if (m && m[1]) return d.slice(m[0].length); return b64e(await (await fetch(d)).arrayBuffer()); }
function ghMsg(t) { $('ghMsg').textContent = t || ''; }
function ghStatus(s, msg) {
  const b = $('cloudBtn'); b.classList.remove('ok', 'err', 'busy'); if (s) b.classList.add(s);
  $('cloudLbl').textContent = !(GH.token && GH.repo) ? (signinReady() ? 'Sign in' : 'Cloud') : s === 'busy' ? 'Syncing…' : s === 'err' ? 'Sync problem' : 'Synced';
  b.title = msg || (GH.token ? 'Saved to GitHub: ' + GH.repo : 'Save notes to your own GitHub so you can open them on any device');
  if ($('dCloud').open) { ghUI(); if (msg) ghMsg(msg); }
}
function ghUI() {
  const on = !!(GH.token && GH.repo), ready = signinReady();
  $('ghOn').hidden = !on; $('ghSign').hidden = on || !ready; $('ghAdv').hidden = on;
  if (!ready) $('ghAdv').open = true;
  $('ghTitle').textContent = on ? 'Your notes on GitHub' : ready ? 'Sign in to save your notes' : 'Save notes to your GitHub';
  if (on) {
    $('ghWhere').textContent = GH.repo; $('ghOpenRepo').href = 'https://github.com/' + GH.repo;
    $('ghLast').textContent = GH.last ? 'Last synced ' + new Date(GH.last).toLocaleString() : 'Not synced yet.';
  } else $('ghRepo').value = GH.repo;
}
function ghSoon() { if (!GH.token || !GH.repo || viewOnly) return; clearTimeout(GH.timer); GH.timer = setTimeout(() => ghSync(), 12000); }
async function ghConnect() {
  const token = $('ghTok').value.trim(), repo = $('ghRepo').value.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/, '').replace(/\/+$/, '');
  if (!token || !/^[\w.-]+\/[\w.-]+$/.test(repo)) { ghMsg('Enter your token and the repository as owner/name, for example your-name/my-notes.'); return; }
  GH.token = token; GH.mode = 'pat'; GH.exp = 0; lsSet('np-gh-auth', ''); GH.repo = repo; GH.branch = ''; ghMsg('Checking…');
  try {
    const r = await gh('/repos/' + repo);
    if (!r.private && !confirm('This repository is PUBLIC, so anyone could read your notes. Connect anyway?')) { GH.token = ''; ghMsg('Cancelled. Use a private repository.'); return; }
    if (r.permissions && !r.permissions.push) throw new Error('This token can read but not write. Give it “Contents: Read and write”.');
    GH.branch = r.default_branch || 'main';
    lsSet('np-gh-token', $('ghRemember').checked ? token : ''); lsSet('np-gh-repo', repo); $('ghTok').value = '';
    ghUI(); ghMsg('Connected. Syncing your notebooks…'); await ghSync(true);
  } catch (e) {
    GH.token = ''; ghUI();
    ghMsg(e.status === 404 ? 'Repository not found, or the token has no access to it. Check the name and that the token includes this repository.' : e.status === 401 ? 'GitHub did not accept that token.' : e.message);
  }
}
function ghDisconnect() {
  if (!confirm('Disconnect from GitHub on this device? Your notebooks stay in this browser and on GitHub.')) return;
  GH.token = ''; GH.mode = 'pat'; lsSet('np-gh-token', ''); lsSet('np-gh-auth', ''); clearTimeout(GH.timer); ghUI(); ghStatus(''); ghMsg('Disconnected.');
}
async function ghHead(retry) {
  try {
    const ref = await gh('/repos/' + GH.repo + '/git/ref/heads/' + GH.branch), c = await gh('/repos/' + GH.repo + '/git/commits/' + ref.object.sha);
    return { commit: ref.object.sha, tree: c.tree.sha };
  } catch (e) {
    if (!retry && (e.status === 409 || e.status === 404)) { // brand-new empty repository: give it a first commit
      await gh('/repos/' + GH.repo + '/contents/README.md', { method: 'PUT', body: { message: 'Set up NotePad Studio notes', content: btoa('# My NotePad Studio notes\n\nThis private repository holds notebooks saved by NotePad Studio. Edit them in the app.\n'), branch: GH.branch } });
      return ghHead(true);
    }
    throw e;
  }
}
async function ghPack(rec) {
  if (rec.lock) { const o = Object.assign({}, rec); delete o.gh; return { json: JSON.stringify(o), assets: [] }; }
  const assets = [], seen = new Set(), pagesOut = [];
  for (const pg of rec.pages || []) {
    const items = [];
    for (const it of pg.items || []) {
      if (it.k === 'image' && typeof it.src === 'string' && it.src.startsWith('data:')) {
        const src = it.src, mime = (src.match(/^data:([^;,]+)/) || [])[1] || '', name = (await sha1(src)) + '.' + (EXT[mime] || 'bin');
        if (!seen.has(name)) { seen.add(name); assets.push({ path: 'assets/' + name, b64: () => dataToB64(src) }); }
        items.push(Object.assign({}, it, { src: 'gh:' + name }));
      } else items.push(it);
    }
    pagesOut.push(Object.assign({}, pg, { items }));
  }
  const audio = [];
  for (const a of rec.audio || []) {
    if (!a.blob) continue;
    const name = a.id + '.' + (EXT[(a.mime || '').split(';')[0]] || 'webm');
    assets.push({ path: 'audio/' + name, b64: async () => b64e(await a.blob.arrayBuffer()) });
    audio.push({ id: a.id, name: a.name, mime: a.mime, dur: a.dur, file: name, text: a.text, chunks: a.chunks });
  }
  return { json: JSON.stringify({ app: 'notepad-studio', version: 3, id: rec.id, name: rec.name, folder: rec.folder || '', tags: rec.tags || [], created: rec.created, updated: rec.updated, pages: pagesOut, audio }), assets };
}
async function ghUnpack(doc, getAsset) {
  if (doc.lock) return Object.assign({}, doc);
  const pagesIn = [];
  for (const pg of doc.pages || []) {
    const items = [];
    for (const it of pg.items || []) {
      if (it.k === 'image' && typeof it.src === 'string' && it.src.startsWith('gh:')) {
        const name = it.src.slice(3);
        try { items.push(Object.assign({}, it, { src: 'data:' + (MIME[name.split('.').pop()] || 'application/octet-stream') + ';base64,' + await getAsset('assets/' + name) })); } catch (_) { /* missing picture */ }
      } else items.push(it);
    }
    pagesIn.push(Object.assign({}, pg, { items }));
  }
  const audio = [];
  for (const a of doc.audio || []) { try { audio.push({ id: a.id, name: a.name, mime: a.mime, dur: a.dur, text: a.text, chunks: a.chunks, blob: new Blob([b64d(await getAsset('audio/' + a.file))], { type: a.mime }) }); } catch (_) { /* skip */ } }
  return { id: doc.id, name: doc.name, folder: doc.folder || '', tags: doc.tags || [], created: doc.created, updated: doc.updated, pages: pagesIn, audio };
}
async function ghSync(manual) {
  if (!GH.token || !GH.repo || viewOnly || !DB.db) return;
  if (GH.busy) { GH.again = true; return; }
  GH.busy = true; ghStatus('busy');
  let reload = null;
  try {
    if (!GH.branch) { const r = await gh('/repos/' + GH.repo); GH.branch = r.default_branch || 'main'; }
    if (book) await saveNow();
    const head = await ghHead();
    const tree = await gh('/repos/' + GH.repo + '/git/trees/' + head.tree + '?recursive=1');
    const files = new Map((tree.tree || []).filter(t => t.type === 'blob').map(t => [t.path, t.sha]));
    const blobB64 = async sha => (await gh('/repos/' + GH.repo + '/git/blobs/' + sha)).content.replace(/\s/g, '');
    const getAsset = async path => { const sha = files.get(path); if (!sha) throw new Error('missing ' + path); return blobB64(sha); };
    const locals = new Map((await DB.all()).map(b => [b.id, b]));
    const deleted = new Set(JSON.parse(lsGet('np-gh-deleted') || '[]'));
    const changes = []; let pulled = 0;
    for (const [path, sha] of files) {
      const m = path.match(/^notebooks\/([\w-]+)\.json$/); if (!m) continue;
      const id = m[1];
      if (deleted.has(id)) { changes.push({ path, mode: '100644', type: 'blob', sha: null }); continue; }
      const local = locals.get(id), base = local && local.gh && local.gh.sha;
      if (local && base === sha) continue;
      const doc = JSON.parse(new TextDecoder().decode(b64d(await blobB64(sha))));
      const localChanged = local && (!local.gh || local.updated > local.gh.at);
      if (local && localChanged) {
        if (base || local.updated < (doc.updated || 0)) { // changed on two devices: keep the other version as a separate copy
          const copy = await ghUnpack(doc, getAsset); copy.id = uid(); copy.name = (copy.name || 'Notebook') + ' (from another device)'; delete copy.gh; await DB.put(copy); pulled++;
        }
        continue;
      }
      const rec = await ghUnpack(doc, getAsset); rec.id = id; rec.gh = { sha, at: rec.updated }; await DB.put(rec); pulled++;
      if (book && book.id === id) reload = rec;
    }
    const pushed = [];
    for (const rec of await DB.all()) {
      if (/^(live-|shared)/.test(rec.id)) continue;
      if (!rec.gh && !rec.lock && (rec.pages || []).every(p => !(p.items || []).length)) continue; // untouched blank notebook
      const path = 'notebooks/' + rec.id + '.json';
      if (rec.gh && rec.updated <= rec.gh.at && files.has(path)) continue;
      const pack = await ghPack(rec);
      for (const a of pack.assets) {
        if (files.has(a.path)) continue;
        const bl = await gh('/repos/' + GH.repo + '/git/blobs', { method: 'POST', body: { content: await a.b64(), encoding: 'base64' } });
        changes.push({ path: a.path, mode: '100644', type: 'blob', sha: bl.sha }); files.set(a.path, bl.sha);
      }
      const jb = await gh('/repos/' + GH.repo + '/git/blobs', { method: 'POST', body: { content: pack.json, encoding: 'utf-8' } });
      changes.push({ path, mode: '100644', type: 'blob', sha: jb.sha }); pushed.push([rec, jb.sha]);
    }
    if (changes.length) {
      const t = await gh('/repos/' + GH.repo + '/git/trees', { method: 'POST', body: { base_tree: head.tree, tree: changes } });
      const c = await gh('/repos/' + GH.repo + '/git/commits', { method: 'POST', body: { message: 'NotePad Studio sync (' + pushed.length + ' notebook' + (pushed.length === 1 ? '' : 's') + ')', tree: t.sha, parents: [head.commit] } });
      await gh('/repos/' + GH.repo + '/git/refs/heads/' + GH.branch, { method: 'PATCH', body: { sha: c.sha } });
    }
    for (const [rec, sha] of pushed) {
      const info = { sha, at: rec.updated };
      if (book && rec.id === book.id) { book.gh = info; await saveNow(); } else { rec.gh = info; await DB.put(rec); }
    }
    lsSet('np-gh-deleted', '[]'); GH.last = Date.now(); lsSet('np-gh-last', String(GH.last));
    if (reload && book && reload.id === book.id && !ed && !drag) {
      if (reload.lock) { const k = keys[reload.id]; if (k) { try { loadBook(await unsealWith(reload, k)); } catch (_) { /* keep current */ } } }
      else loadBook(reload);
      toast('Updated with changes from your other device');
    } else if (pulled && book && !book.gh && pages.every(p => !p.items.length) && !ed) {
      // a fresh, empty notebook on a new device: switch to the most recently edited synced one
      const newest = (await DB.all()).filter(r => !r.lock && r.id !== book.id && r.gh).sort((a, c) => c.updated - a.updated)[0];
      if (newest) { await DB.del(book.id).catch(() => { }); loadBook(newest); toast('Your notebooks from GitHub are here. Open others from Notebooks.'); }
    }
    const msg = (pushed.length || pulled) ? 'Synced: ' + pushed.length + ' sent, ' + pulled + ' received' : 'Everything is up to date';
    ghStatus('ok', msg); if (manual) toast(msg);
    if ($('dBooks').open) listBooks();
  } catch (e) {
    const msg = e.status === 401 ? 'GitHub no longer accepts your token. Reconnect in Cloud.' : e.status === 403 || e.status === 404 ? 'GitHub refused access. Check the token still has Contents: Read and write on ' + GH.repo + '.' : 'Sync problem: ' + (e.message || e);
    if (!e.quiet) { ghStatus('err', msg); if (manual) toast(msg); }
  }
  GH.busy = false;
  if (GH.again) { GH.again = false; ghSoon(); }
}

/* ================= view-only share links ================= */
async function deflate(str) { return new Uint8Array(await new Response(new Blob([str]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); }
async function inflate(bytes) { return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); }
const b64u = a => b64e(a).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64ud = s => b64d(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
let viewOnly = false, shareZ = '';
const appUrl = () => location.origin + location.pathname;
async function openShare() {
  finishEdit(); await saveNow();
  $('shOut').hidden = true; $('shMsg').textContent = keys[book.id] ? '⚠ This notebook has a password. A share link contains it without the password.' : '';
  $('shQuick').disabled = true; $('shQuickInfo').textContent = 'Checking size…';
  $('shGist').disabled = !GH.token;
  $('shGistInfo').textContent = !GH.token ? 'Connect your GitHub in Cloud first.'
    : GH.mode === 'app' ? 'Uploads a copy to a secret Gist on your GitHub. Only people with the link can find it. Delete the Gist on github.com to stop sharing.'
      : 'Uploads a copy to a secret Gist on your GitHub (your token needs the Gists permission). Only people with the link can find it. Delete the Gist on github.com to stop sharing.';
  $('dShare').showModal();
  try {
    if (!window.CompressionStream) throw new Error('old browser');
    shareZ = b64u(await deflate(JSON.stringify({ name: book.name, pages: pages.map(serPage) })));
    if (shareZ.length > 60000) $('shQuickInfo').textContent = 'This notebook is too big for a quick link (pictures and PDFs make it large). Use the GitHub link below.';
    else { $('shQuickInfo').textContent = 'The notes are packed into the link itself, so nothing is uploaded anywhere. Best for handwriting and text without many pictures.'; $('shQuick').disabled = false; }
  } catch (_) { $('shQuickInfo').textContent = 'Quick links need a newer browser.'; }
}
function showLink(url) {
  const o = $('shOut'); o.value = url; o.hidden = false; o.select();
  // Say the link is ready at once; the browser may hold the automatic copy back (e.g. after a slow upload), so it can't decide the message
  $('shMsg').textContent = 'Link ready. Copy the link above.';
  if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => { if (o.value === url) $('shMsg').textContent = '✓ Link copied. Paste it anywhere to share.'; }).catch(() => { /* keep "Link ready" */ });
}
async function shareGist() {
  $('shMsg').textContent = 'Uploading…';
  try {
    const g = await gh('/gists', { method: 'POST', body: { description: 'NotePad Studio shared notebook: ' + book.name, public: false, files: { 'notebook.notepad.json': { content: JSON.stringify({ app: 'notepad-studio', name: book.name, pages: pages.map(serPage) }) } } } });
    showLink(appUrl() + '#gist=' + g.id);
  } catch (e) {
    if ((e.status === 403 || e.status === 404) && GH.mode === 'app') { // GitHub needs the person to approve the app's newer "Gists" permission
      $('shMsg').textContent = 'GitHub needs your OK before NotePad Studio can make share links. Sign in again and approve the new permission, then try once more.';
      toast('Sign in again to allow share links', signinReady() ? 'Sign in' : null, () => ghStartSignIn(false), 12000);
    } else $('shMsg').textContent = e.status === 403 || e.status === 404 ? 'Your token is missing the Gists permission. On GitHub, edit the token and set Account permissions → Gists to Read and write.' : 'Could not create the link: ' + e.message;
  }
}
async function openShared() {
  const hsh = location.hash; let m, data = null;
  try {
    if ((m = hsh.match(/^#nb=([\w-]+)/))) data = JSON.parse(await inflate(b64ud(m[1])));
    else if ((m = hsh.match(/^#gist=([0-9a-f]+)/i))) {
      toast('Loading shared notebook…', null, null, 30000);
      const g = await (await fetch('https://api.github.com/gists/' + m[1])).json(), f = Object.values(g.files || {})[0];
      if (!f) throw new Error('not found');
      data = JSON.parse(f.truncated ? await (await fetch(f.raw_url)).text() : f.content);
    } else return false;
    if (!data || !Array.isArray(data.pages)) throw new Error('bad');
    viewOnly = true; document.body.classList.add('viewonly'); $('vbar').hidden = false;
    loadBook({ id: 'shared', name: data.name || 'Shared notebook', created: Date.now(), updated: Date.now(), folder: '', tags: [], audio: [], pages: data.pages });
    setTool('hand'); $('toast').hidden = true; $('saved').textContent = 'View only';
    return true;
  } catch (_) { toast('That shared link could not be opened. It may be incomplete or deleted.'); history.replaceState(null, '', location.pathname); return false; }
}
async function saveSharedCopy() {
  if (signinReady() && pages.length > 1 && !(GH.token && GH.repo)) { viewOnly = false; const ok = allowPages(pages.length); viewOnly = true; if (!ok) return; }
  viewOnly = false; document.body.classList.remove('viewonly'); $('vbar').hidden = true;
  book.id = uid(); book.name = (book.name || 'Shared notebook') + ' (copy)'; $('bookname').value = book.name;
  history.replaceState(null, '', location.pathname); unsaved = true; await saveNow(); setTool('pen');
  toast('Saved to your notebooks. You can edit your copy now.');
}

/* ================= live sessions (WebRTC through PeerJS) ================= */
const LV = { peer: null, conns: [], host: false, hostId: '', name: lsGet('np-name') || '', color: '', cursors: new Map(), sent: new Map(), assets: new Map(), ids: new Map(), struct: '', t: 0, applying: false, loading: false, queue: [] };
const withId = it => { if (!it.id) it.id = uid(); return it; };
function lvId(src) { let id = LV.ids.get(src); if (!id) { id = uid(); LV.ids.set(src, id); } return id; }
function itemSig(it) { return JSON.stringify(it, (k, v) => RUNTIME[k] ? undefined : k === 'src' && typeof v === 'string' ? lvId(v) : v); }
const pageMeta = pg => ({ id: pg.id, w: pg.w, h: pg.h, paper: pg.paper, pcolor: pg.pcolor, inf: !!pg.inf, title: pg.title || '', mark: !!pg.mark, tags: pg.tags || [] });
const structSig = () => JSON.stringify(pages.map(pageMeta));
const fullPages = () => pages.map(pg => Object.assign(pageMeta(pg), { items: pg.items.filter(i => !i.live).map(withId) }));
function baselineAll() { LV.struct = structSig(); pages.forEach(pg => LV.sent.set(pg.id, new Map(pg.items.filter(i => !i.live).map(i => [withId(i).id, itemSig(i)])))); }
function packItems(items, conn, assets) {
  return items.map(it => {
    const o = serItem(it);
    if (o.k === 'image' && typeof o.src === 'string' && o.src.startsWith('data:')) { const id = lvId(o.src); if (!conn._assets.has(id)) { conn._assets.add(id); assets[id] = o.src; } o.src = 'lv:' + id; }
    return o;
  });
}
function prepFor(conn, msg) {
  const assets = {}, m = Object.assign({}, msg);
  if (m.up) m.up = packItems(m.up, conn, assets);
  if (m.pages) m.pages = m.pages.map(p => Object.assign({}, p, { items: packItems(p.items || [], conn, assets) }));
  if (Object.keys(assets).length) m.assets = assets;
  return m;
}
function unpackMsg(m) {
  if (m.assets) for (const k in m.assets) LV.assets.set(k, m.assets[k]);
  const fix = it => { if (typeof it.src === 'string' && it.src.startsWith('lv:')) it.src = LV.assets.get(it.src.slice(3)) || ''; return it; };
  if (m.up) m.up.forEach(fix); if (m.pages) m.pages.forEach(p => (p.items || []).forEach(fix));
  delete m.assets; return m;
}
function lvSend(msg) { LV.conns.forEach(c => { if (c.open) { try { c.send(prepFor(c, msg)); } catch (_) { /* dropped */ } } }); }
function relay(msg, except) { LV.conns.forEach(c => { if (c !== except && c.open) { try { c.send(prepFor(c, msg)); } catch (_) { /* dropped */ } } }); }
function lvChanged() { if (!LV.conns.length || LV.applying || LV.watch || (!LV.host && !LV.admitted)) return; clearTimeout(LV.t); LV.t = setTimeout(lvFlush, 120); }
function lvFlush() {
  LV.t = 0; if (!LV.conns.length || !P()) return;
  const sig = structSig();
  if (sig !== LV.struct) { lvSend({ t: 'pages', pages: fullPages() }); baselineAll(); return; }
  const pg = P(), prev = LV.sent.get(pg.id) || new Map(), now = new Map(), up = [];
  pg.items.forEach(it => { if (it.live) return; withId(it); const s = itemSig(it); now.set(it.id, s); if (prev.get(it.id) !== s) up.push(it); });
  const del = [...prev.keys()].filter(id => !now.has(id)), orderChanged = [...prev.keys()].join() !== [...now.keys()].join();
  LV.sent.set(pg.id, now);
  if (up.length || del.length || orderChanged) lvSend({ t: 'ops', page: pg.id, up, del, order: orderChanged ? [...now.keys()] : null });
}
let lvPtrT = 0;
function lvPtr(p) {
  const t = performance.now(), las = !!(drag && drag.m === 'laser');
  if ((t - lvPtrT < (las ? 25 : 50)) || !LV.peer || LV.watch || (!LV.host && !LV.admitted)) return;
  lvPtrT = t; lvSend({ t: 'ptr', page: P().id, x: r1(p[0]), y: r1(p[1]), name: LV.name, color: LV.color, from: LV.peer.id, laser: las });
}
function applyPages(list) {
  const byId = new Map(pages.map(p => [p.id, p])), curId = P() ? P().id : null;
  pages = list.map(m => {
    let p = byId.get(m.id); if (!p) { p = newPage(); p.id = m.id; }
    p.w = m.w; p.h = m.h; p.paper = m.paper; p.pcolor = m.pcolor; p.title = m.title || ''; p.mark = !!m.mark; p.tags = Array.isArray(m.tags) ? m.tags.slice(0, 20) : [];
    if (m.inf) p.inf = true; else delete p.inf;
    p.items = cleanItems(m.items); return p;
  });
  if (!pages.length) pages = [newPage()];
  cur = Math.max(0, pages.findIndex(p => p.id === curId));
}
function lvApply(msg) {
  if (ed) { LV.queue.push(msg); return; }
  if (LV.t) { clearTimeout(LV.t); lvFlush(); }
  LV.applying = true;
  try {
    if (msg.t === 'ops') {
      const pg = pages.find(p => p.id === msg.page); if (!pg) return;
      const map = new Map(pg.items.map(i => [withId(i).id, i]));
      (msg.del || []).forEach(id => map.delete(id));
      cleanItems(msg.up).forEach(it => { const old = map.get(it.id); if (old && !old.live) { for (const k in old) delete old[k]; Object.assign(old, it); } else if (!old) map.set(it.id, it); });
      let items = [...map.values()];
      if (msg.order) { const idx = new Map(msg.order.map((id, i) => [id, i])); items = items.map((it, i) => [it, idx.has(it.id) ? idx.get(it.id) : 1e9 + i]).sort((a, b) => a[1] - b[1]).map(x => x[0]); }
      pg.items = items;
      LV.sent.set(pg.id, new Map(items.filter(i => !i.live).map(i => [i.id, itemSig(i)])));
      if (pg === P()) { sel = sel.filter(i => items.includes(i)); buildPropsSoon(); endFast(); redraw(); }
    } else if (msg.t === 'pages') {
      applyPages(msg.pages); baselineAll(); sel = []; buildProps(); setup(); buildPages();
    }
    dirty();
  } finally { LV.applying = false; }
}
/* The host approves each person before they get the notebook or can change anything. */
const joinQueue = [];
function askJoin(conn, hello) {
  conn._name = String(hello.name || 'Guest').slice(0, 24); conn._color = /^#[0-9a-f]{6}$/i.test(hello.color || '') ? hello.color : '#e11d48';
  if (LV.auto) { admit(conn); return; } // classroom with "let watchers in without asking"
  joinQueue.push(conn); if (!$('dJoin').open) nextJoin();
}
function admit(conn) {
  if (!conn.open || !LV.peer) return;
  conn._ok = true; LV.conns.push(conn); baselineAll();
  try { conn.send(prepFor(conn, { t: 'doc', name: book.name, pages: fullPages(), classroom: !!LV.classroom, page: P().id })); } catch (_) { /* dropped */ }
  lvUI(); toast(conn._name + (LV.classroom ? ' is watching' : ' joined the live session'));
}
function nextJoin() {
  const conn = joinQueue.shift(); if (!conn) return;
  if (!conn.open) { nextJoin(); return; }
  $('joinT').textContent = '“' + conn._name + '” wants to join your live session.';
  const d = $('dJoin');
  const done = () => {
    d.removeEventListener('close', done);
    if (d.returnValue === 'ok' && conn.open && LV.peer) admit(conn);
    else { try { conn.send({ t: 'denied' }); } catch (_) { /* gone */ } setTimeout(() => { try { conn.close(); } catch (_) { /* gone */ } }, 400); }
    setTimeout(nextJoin, 50);
  };
  d.addEventListener('close', done); d.returnValue = ''; d.showModal();
}
function lvRecv(raw, conn) {
  if (LV.host && !conn._ok) { if (raw && raw.t === 'hello' && !conn._asked) { conn._asked = true; askJoin(conn, raw); } return; }
  const msg = unpackMsg(raw);
  if (msg.t === 'denied') { toast('The host did not let you in.'); lvStop(); return; }
  if (LV.host && LV.classroom && (msg.t === 'ops' || msg.t === 'pages')) return; // watchers can't change anything
  if (msg.t === 'goto') { if (LV.watch) { const i = pages.findIndex(p => p.id === msg.page); if (i >= 0 && i !== cur) goto(i); } return; }
  if (msg.t === 'ptr') {
    if (LV.host && LV.classroom) return; // in a classroom, only the teacher's pointer is shared
    LV.cursors.set(msg.from || conn.peer, Object.assign(msg, { at: performance.now() }));
    if (msg.laser && P() && msg.page === P().id) { laser.push({ x: msg.x, y: msg.y, t: performance.now() }); if (!laserRaf) laserRaf = requestAnimationFrame(laserLoop); }
    if (LV.host) relay(msg, conn); redraw(); return;
  }
  if (msg.t === 'doc') {
    LV.admitted = true; LV.loading = true;
    loadBook({ id: 'live-' + LV.hostId, name: (msg.name || 'Shared notebook') + ' (live)', created: Date.now(), updated: Date.now(), folder: '', tags: [], audio: [], pages: msg.pages });
    LV.loading = false; unsaved = true; dirty(); baselineAll(); lvUI();
    if (msg.classroom) {
      LV.watch = true; viewOnly = true; document.body.classList.add('viewonly'); setTool('hand');
      const i = pages.findIndex(p => p.id === msg.page); if (i > 0) goto(i);
      toast('You are watching. The page follows the teacher.', null, null, 6000);
    } else toast('You joined the live session. Everyone sees changes straight away.');
    return;
  }
  if (msg.t === 'ops' || msg.t === 'pages') { lvApply(msg); if (LV.host) relay(msg, conn); }
}
function lvWire(conn) {
  conn._assets = new Set();
  conn.on('data', d => lvRecv(d, conn));
  conn.on('close', () => {
    LV.conns = LV.conns.filter(c => c !== conn); LV.cursors.delete(conn.peer); lvUI(); redraw();
    if (!LV.host && LV.peer) { toast(LV.admitted ? 'The live session ended. Your copy is kept in Notebooks.' : 'The live session closed before you were let in.'); lvStop(); }
    else if (conn._name) toast(conn._name + ' left');
  });
}
function lvName() {
  LV.name = ($('lvName').value || '').trim().slice(0, 24) || LV.name || 'Guest'; lsSet('np-name', LV.name);
  if (!LV.color) LV.color = ['#e11d48', '#7c3aed', '#0891b2', '#ea580c', '#16a34a', '#db2777'][Math.floor(Math.random() * 6)];
  return true;
}
function lvInvite(id) { // opened from an invite link: ask for a name, then join
  LV.pending = id; $('lvName').value = LV.name; $('lvStart').hidden = true; $('lvJoinBtn').hidden = false;
  lvUI(); $('dLive').showModal(); $('lvName').focus();
}
async function lvStart() {
  if (LV.peer) return; finishEdit();
  lvName();
  try { await loadScript(CDN.peerjs); } catch (e) { toast(e.message); return; }
  LV.classroom = $('lvClass').checked; LV.auto = LV.classroom && $('lvAuto').checked;
  LV.host = true; LV.peer = new window.Peer(); lvUI();
  $('lvPeople').textContent = 'Starting…';
  LV.peer.on('open', id => { LV.hostId = id; $('lvLink').value = appUrl() + '#live=' + id; lvUI(); });
  LV.peer.on('connection', conn => { conn._ok = false; lvWire(conn); }); // they wait for approval (see askJoin)
  LV.peer.on('error', e => { toast('Live session problem: ' + (e.type || e.message)); if (!LV.hostId) lvStop(); });
}
async function lvJoin(id) {
  lvName(); LV.pending = null; $('lvStart').hidden = false; $('lvJoinBtn').hidden = true;
  try { await loadScript(CDN.peerjs); } catch (e) { toast(e.message); return; }
  await saveNow();
  toast('Joining the live session…', null, null, 20000);
  LV.host = false; LV.hostId = id; LV.peer = new window.Peer();
  LV.peer.on('open', () => {
    const conn = LV.peer.connect(id, { reliable: true }); conn._ok = true; lvWire(conn);
    conn.on('open', () => { LV.conns = [conn]; LV.admitted = false; conn.send({ t: 'hello', name: LV.name, color: LV.color }); lvUI(); toast('Waiting for the host to let you in…', null, null, 60000); });
  });
  LV.peer.on('error', e => { toast(e.type === 'peer-unavailable' ? 'That live session has ended or the link is wrong.' : 'Could not join the live session (' + (e.type || 'network') + '). Your network may block it.'); lvStop(); });
}
function lvStop() {
  const p = LV.peer; LV.peer = null;
  LV.conns.forEach(c => { try { c.close(); } catch (_) { /* gone */ } });
  try { if (p) p.destroy(); } catch (_) { /* gone */ }
  LV.conns = []; LV.host = false; LV.hostId = ''; LV.admitted = false; LV.cursors.clear(); LV.sent.clear(); LV.queue = [];
  LV.classroom = false; LV.auto = false;
  if (LV.watch) { LV.watch = false; viewOnly = false; document.body.classList.remove('viewonly'); setTool('pen'); }
  joinQueue.length = 0; if ($('dJoin').open) $('dJoin').close('cancel');
  if (/^#live=/.test(location.hash)) history.replaceState(null, '', location.pathname);
  lvUI(); redraw();
}
function lvUI() {
  const on = !!LV.peer;
  $('liveBtn').classList.toggle('on', on); $('liveLbl').textContent = on ? 'Live · ' + (LV.conns.length + 1) : 'Live';
  $('lvOff').hidden = on; $('lvOn').hidden = !on;
  $('lvLink').closest('label').hidden = !LV.host;
  $('lvCopy').hidden = !LV.host || !LV.hostId;
  $('lvEnd').textContent = LV.host ? 'End session' : 'Leave session';
  const names = LV.conns.map(c => c._name || 'Guest');
  $('lvPeople').textContent = !on ? '' : LV.host ? (LV.hostId ? 'You are hosting. ' + (names.length ? 'Here now: ' + names.join(', ') + '.' : 'Nobody has joined yet. Send them the invite link.') : 'Starting…') : (!LV.conns.length ? 'Connecting…' : LV.admitted ? 'Connected to the host.' : 'Waiting for the host to let you in…');
}

/* ================= zoom writing box ================= */
const ZB = { on: false, x: 0, y: 0, w: 320, h: 100, s: 2, left: 0 };
const zLayer = document.createElement('canvas');
function zoomLayout() {
  const c = $('zcv'), box = $('zoombox'), W = Math.max(200, box.clientWidth), H = Math.round(clamp(innerHeight * 0.26, 130, 240));
  c.style.width = W + 'px'; c.style.height = H + 'px'; c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
  ZB.w = clamp(ZB.w, 60, P().w); ZB.h = ZB.w * H / W; ZB.s = W / ZB.w;
  ZB.x = clamp(ZB.x, 0, Math.max(0, P().w - ZB.w)); ZB.y = clamp(ZB.y, 0, Math.max(0, P().h - ZB.h));
}
function zoomToggle(force) {
  ZB.on = force != null ? force : !ZB.on; $('zoombox').hidden = !ZB.on; $('t-zoombox').classList.toggle('on', ZB.on);
  if (ZB.on) {
    finishEdit();
    ZB.x = view.x + Math.min(40, view.w * 0.05); ZB.y = view.y + Math.min(80, view.h * 0.15); ZB.left = ZB.x;
    zoomLayout();
    if (!['pen', 'brush', 'hl', 'erase'].includes(tool)) setTool('pen');
  }
  endFast(); redraw();
}
function drawZoom() {
  if (!ZB.on || !P()) return;
  const c = $('zcv'), g = c.getContext('2d'), k = ZB.s * dpr;
  paintPage(g, P(), k, { view: { x: ZB.x, y: ZB.y, w: ZB.w, h: ZB.h }, layer: zLayer, screen: true });
  g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = 'rgba(47,91,234,.35)'; g.lineWidth = 1; g.setLineDash([6, 6]);
  g.beginPath(); g.moveTo(0, c.height * 0.72); g.lineTo(c.width, c.height * 0.72); g.stroke(); g.setLineDash([]); // writing guide line
}
function zbStep(dx) {
  ZB.x += dx;
  if (ZB.x + ZB.w > P().w - 4) { ZB.x = ZB.left; ZB.y = Math.min(P().h - ZB.h, ZB.y + ZB.h * 0.8); }
  ZB.x = clamp(ZB.x, 0, Math.max(0, P().w - ZB.w)); endFast(); redraw();
}
function wireZoom() {
  const z = $('zcv');
  const wrap = fn => e => { zoomInput = true; try { fn(e); } finally { zoomInput = false; } };
  z.addEventListener('pointerdown', wrap(onDown)); z.addEventListener('pointermove', wrap(onMove));
  z.addEventListener('pointerup', wrap(endPointer)); z.addEventListener('pointercancel', wrap(endPointer));
  $('zbLeft').onclick = () => zbStep(-ZB.w * 0.5); $('zbRight').onclick = () => zbStep(ZB.w * 0.5);
  $('zbUp').onclick = () => { ZB.y = Math.max(0, ZB.y - ZB.h * 0.8); endFast(); redraw(); };
  $('zbDown').onclick = () => { ZB.y = Math.min(P().h - ZB.h, ZB.y + ZB.h * 0.8); endFast(); redraw(); };
  $('zbNew').onclick = () => { ZB.x = ZB.left; ZB.y = Math.min(P().h - ZB.h, ZB.y + ZB.h * 0.8); endFast(); redraw(); };
  $('zbIn').onclick = () => { const c = [ZB.x + ZB.w / 2, ZB.y + ZB.h / 2]; ZB.w /= 1.25; zoomLayout(); ZB.x = c[0] - ZB.w / 2; ZB.y = c[1] - ZB.h / 2; zoomLayout(); endFast(); redraw(); };
  $('zbOut').onclick = () => { const c = [ZB.x + ZB.w / 2, ZB.y + ZB.h / 2]; ZB.w *= 1.25; zoomLayout(); ZB.x = c[0] - ZB.w / 2; ZB.y = c[1] - ZB.h / 2; zoomLayout(); endFast(); redraw(); };
  $('zbClose').onclick = () => zoomToggle(false);
  window.addEventListener('resize', () => { if (ZB.on) { zoomLayout(); drawZoom(); } });
}

/* ================= voice typing and read aloud ================= */
let dict = null;
function toggleDictate() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { toast('Voice typing is not available in this browser. Try Chrome, Edge or Safari.'); return; }
  if (dict) { dict.stop(); return; }
  if (!lsGet('np-dictate-ok')) {
    if (!confirm('Voice typing uses your browser\'s speech service. Chrome and Edge send the audio to Google or Microsoft to turn it into text; Safari uses Apple. Continue?')) return;
    lsSet('np-dictate-ok', '1');
  }
  if (!ed || ed.kind !== 'text') { const c = viewCenter(); if (tool !== 'text' && tool !== 'sticky') setTool('text'); openText({ at: [c[0] - 160, c[1] - 40] }); }
  const r = new SR(), ta = $('ted');
  r.lang = navigator.language || 'en-US'; r.continuous = true; r.interimResults = true;
  let base = ta.value, fin = '';
  r.onresult = e => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) fin += t; else interim += t; }
    if (!ed) return;
    ta.value = (base ? base.replace(/\s*$/, ' ') : '') + (fin + interim).replace(/^\s+/, ''); edInput();
  };
  r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('The microphone could not be used for voice typing.'); else if (e.error !== 'aborted' && e.error !== 'no-speech') toast('Voice typing stopped (' + e.error + ').'); };
  r.onend = () => { dict = null; $('t-dictate').classList.remove('recording'); };
  dict = r;
  setTimeout(() => { try { r.start(); $('t-dictate').classList.add('recording'); toast('Listening… speak now. Press the button again (or Esc) to stop.'); } catch (_) { dict = null; } }, 60);
}
function readableText() {
  const tapes = P().items.filter(t => t.k === 'tape' && !t.open);
  const covered = i => { const c = center(i); return tapes.some(t => hitItem(t, c, 0)); }; // don't give away answers hidden under study tape
  const list = (sel.length ? sel : P().items).filter(i => (i.k === 'text' && /[\p{L}\p{N}]/u.test(i.text)) || i.k === 'table').filter(i => !covered(i)).sort((a, b) => (a.y - b.y) || (a.x - b.x));
  const parts = list.map(i => i.k === 'text' ? i.text : i.cells.map(r => r.filter(Boolean).join(', ')).filter(Boolean).join('. '));
  if (!sel.length) { if (P().ptext) parts.push(P().ptext); if (!parts.length && P().htext) parts.push(P().htext); }
  return parts.join('. \n');
}
function toggleSpeak() {
  const s = window.speechSynthesis;
  if (!s) { toast('Reading aloud is not available in this browser.'); return; }
  if (s.speaking || s.pending) { s.cancel(); $('t-speak').classList.remove('recording'); return; }
  const text = readableText().trim();
  if (!text) { toast('There is no typed text to read here. Tip: use “Convert to text” on handwriting first.'); return; }
  const chunks = (text.match(/[^.!?\n]+[.!?\n]*|.+$/g) || [text]).filter(c => /[\p{L}\p{N}]/u.test(c)); // short pieces keep long reads reliable
  if (!chunks.length) { toast('There is no typed text to read here.'); return; }
  $('t-speak').classList.add('recording');
  chunks.forEach((c, i) => {
    const u = new SpeechSynthesisUtterance(c.trim()); u.lang = navigator.language || 'en-US';
    if (i === chunks.length - 1) u.onend = u.onerror = () => $('t-speak').classList.remove('recording');
    s.speak(u);
  });
  toast(sel.length ? 'Reading the selected text…' : 'Reading the typed text on this page… Press again to stop.');
}

/* ================= focus timer ================= */
const TM = { end: 0, mode: '', focus: 25, brk: 5, iv: 0 };
function beep() {
  try {
    const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain();
    o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.setValueAtTime(0.0001, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.3, a.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 1.1);
    o.start(); o.stop(a.currentTime + 1.2);
  } catch (_) { /* no sound */ }
}
function tmStart(mode, minutes) {
  TM.mode = mode; TM.end = Date.now() + minutes * 60000;
  lsSet('np-timer', JSON.stringify(TM)); clearInterval(TM.iv); TM.iv = setInterval(tmTick, 1000); tmTick();
}
function tmStop() { clearInterval(TM.iv); TM.mode = ''; TM.end = 0; lsSet('np-timer', ''); tmTick(); }
function tmTick() {
  const b = $('timerBtn'), left = TM.end - Date.now();
  b.classList.toggle('run', TM.mode === 'focus'); b.classList.toggle('brk', TM.mode === 'break');
  if (!TM.mode) { $('timerLbl').textContent = 'Focus'; return; }
  if (left <= 0) {
    beep();
    if (TM.mode === 'focus') { toast('Focus time done. Take a ' + TM.brk + '-minute break!', null, null, 10000); tmStart('break', TM.brk); }
    else { tmStop(); toast('Break over. Ready for another focus session?', 'Start', () => tmStart('focus', TM.focus), 15000); }
    return;
  }
  $('timerLbl').textContent = (TM.mode === 'break' ? 'Break ' : '') + fmtT(left + 999);
}
function openTimerMenu(anchor) {
  const m = $('timerMenu'); m.hidden = !m.hidden; if (m.hidden) return;
  const r = anchor.getBoundingClientRect(); m.style.top = (r.bottom + 6) + 'px'; m.style.left = Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8)) + 'px';
}
function wireTimer() {
  const m = $('timerMenu'), b = $('timerBtn');
  b.onclick = e => { e.stopPropagation(); openTimerMenu(b); };
  m.querySelectorAll('[data-tm]').forEach(x => { x.onclick = () => { const [f, br] = x.dataset.tm.split(',').map(Number); TM.focus = f; TM.brk = br; m.hidden = true; tmStart('focus', f); toast('Focus for ' + f + ' minutes. You\'ve got this!'); }; });
  $('tmGo').onclick = () => { const f = clamp(+$('tmCustom').value || 25, 1, 240); TM.focus = f; TM.brk = Math.max(1, Math.round(f / 5)); m.hidden = true; tmStart('focus', f); };
  $('tmStop').onclick = () => { m.hidden = true; tmStop(); };
  document.addEventListener('pointerdown', e => { if (!m.hidden && !e.target.closest('#timerMenu,#timerBtn')) m.hidden = true; });
  try { const s = JSON.parse(lsGet('np-timer') || 'null'); if (s && s.mode && s.end > Date.now()) { Object.assign(TM, s); TM.iv = setInterval(tmTick, 1000); tmTick(); } } catch (_) { /* none */ }
}

/* ================= stickers and symbols ================= */
const STICKERS = {
  'Marks': ['✅', '❌', '⭐', '❗', '❓', '💡', '📌', '🔥', '👍', '👏', '❤️', '🎯', '⚠️', '📝', '📅', '⏰', '🏆', '✨'],
  'Numbers and arrows': ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩', '➡️', '⬅️', '⬆️', '⬇️', '↗️', '↘️', '🔄', '🔁'],
  'Science': ['🧪', '⚗️', '🔬', '🔭', '🧲', '⚛️', '🧬', '🦠', '🌍', '☀️', '🌙', '🌡️', '💧', '⚡', '🔋', '🌱', '🧫', '🩺']
};
const SVG_STICKERS = {
  'Maths and geometry': {
    'Right angle': '<path d="M10 50V10M10 50h40M10 36h14v14"/>',
    'Angle θ': '<path d="M8 52h46M8 52L44 12"/><path d="M26 52a18 18 0 00-5-12.5"/><text x="30" y="47" font-size="12" font-style="italic" stroke="none" fill="currentColor">θ</text>',
    'Parallel marks': '<path d="M6 30h48M20 22l6 8-6 8M30 22l6 8-6 8"/>',
    'Equal sides': '<path d="M6 30h48M26 20v20M34 20v20"/>',
    'Number line': '<path d="M4 30h52M50 26l6 4-6 4M10 26v8M20 26v8M30 26v8M40 26v8"/><text x="28" y="48" font-size="10" stroke="none" fill="currentColor">0</text>',
    'Circle + radius': '<circle cx="30" cy="30" r="22"/><path d="M30 30h22"/><circle cx="30" cy="30" r="1.5" fill="currentColor"/><text x="36" y="27" font-size="10" font-style="italic" stroke="none" fill="currentColor">r</text>',
    'Cube': '<path d="M12 22l16-10 20 6v24l-16 10-20-6z"/><path d="M12 22l20 6 16-10M32 28v24"/>',
    'Cylinder': '<ellipse cx="30" cy="14" rx="16" ry="6"/><path d="M14 14v32M46 14v32"/><path d="M14 46a16 6 0 0032 0"/>'
  },
  'Circuits': {
    'Resistor': '<path d="M2 30h12l3-8 6 16 6-16 6 16 6-16 3 8h12"/>',
    'Cell / battery': '<path d="M2 30h22M36 30h22M24 16v28M36 22v16"/>',
    'Bulb': '<path d="M2 30h14M44 30h14"/><circle cx="30" cy="30" r="14"/><path d="M20 20l20 20M40 20L20 40"/>',
    'Switch': '<path d="M2 30h16M42 30h16M18 30l22-12"/><circle cx="18" cy="30" r="2" fill="currentColor"/><circle cx="42" cy="30" r="2" fill="currentColor"/>',
    'Capacitor': '<path d="M2 30h24M34 30h24M26 16v28M34 16v28"/>',
    'Diode': '<path d="M2 30h20M38 30h20M22 18v24l16-12z M38 18v24"/>',
    'Ammeter': '<path d="M2 30h14M44 30h14"/><circle cx="30" cy="30" r="14"/><text x="25" y="35" font-size="14" stroke="none" fill="currentColor">A</text>',
    'Voltmeter': '<path d="M2 30h14M44 30h14"/><circle cx="30" cy="30" r="14"/><text x="25" y="35" font-size="14" stroke="none" fill="currentColor">V</text>',
    'Earth': '<path d="M30 6v24M16 30h28M20 37h20M25 44h10"/>'
  }
};
function svgSticker(body, color) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60" width="180" height="180" style="color:' + color + '" fill="none" stroke="' + color + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
}
function buildStickers() {
  const m = $('stickerMenu'); m.innerHTML = '';
  Object.entries(STICKERS).forEach(([name, list]) => {
    const g = h('div', { class: 'sgrid' });
    list.forEach(s => g.append(h('button', { type: 'button', text: s, title: 'Add ' + s, onclick: () => { m.hidden = true; addEmoji(s); } })));
    m.append(h('h5', { text: name }), g);
  });
  Object.entries(SVG_STICKERS).forEach(([name, set]) => {
    const g = h('div', { class: 'sgrid' });
    Object.entries(set).forEach(([label, body]) => {
      const img = h('img', { alt: '', src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgSticker(body, '#1f2937')) });
      g.append(h('button', { type: 'button', title: label + ' (in your current colour)', 'aria-label': label, onclick: () => { m.hidden = true; addSvgSticker(body); } }, img));
    });
    m.append(h('h5', { text: name }), g);
  });
}
function addEmoji(s) {
  const it = { k: 'text', text: s, font: 'sans', size: 48, color: '#111827', bold: false, italic: false, align: 'left', bg: 'none', rot: 0, x: 0, y: 0, w: 80 };
  fitTextWidth(it); const b = placeBox(it.w, it.h); it.x = b.x; it.y = b.y; addItem(it);
}
function addSvgSticker(body) {
  const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgSticker(body, st.color === '#ffffff' ? '#111827' : st.color)), w = 90, hh = 90, b = placeBox(w, hh);
  addItem({ k: 'image', kind: 'sticker', src, x: b.x, y: b.y, w, h: hh, rot: 0, nw: w });
}

/* ================= flashcard study ================= */
const SD = { cards: [], queue: [], first: 0, seen: new Set() };
function collectCards(all) {
  const cards = [];
  (all ? pages : [P()]).forEach(pg => pg.items.forEach(it => {
    if (it.k === 'table' && it.cols >= 2) it.cells.forEach((r, i) => { if (it.head && i === 0) return; const q = (r[0] || '').trim(), a = (r[1] || '').trim(); if (q && a) cards.push({ q, a }); });
    if (it.k === 'text') { const re = /(?:^|\n)\s*Q[:.]\s*(.+?)\s*\n\s*A[:.]\s*([\s\S]+?)(?=\n\s*Q[:.]|$)/gi; let m; while ((m = re.exec(it.text))) cards.push({ q: m[1].trim(), a: m[2].trim() }); }
  }));
  return cards;
}
function studyCount() { const n = collectCards($('stFrom').value === 'all').length; $('stCount').textContent = n ? n + ' card' + (n === 1 ? '' : 's') + ' found.' : 'No cards found yet. Add a flashcard table page, fill it in, then come back.'; $('stStart').disabled = !n; }
function openStudy() { finishEdit(); $('stSetup').hidden = false; $('stRun').hidden = true; $('stDone').hidden = true; studyCount(); $('dStudy').showModal(); }
function studyStart() {
  let cards = collectCards($('stFrom').value === 'all');
  if ($('stShuffle').checked) cards = cards.map(c => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  Object.assign(SD, { cards, queue: cards.slice(), first: 0, seen: new Set() });
  $('stSetup').hidden = true; $('stDone').hidden = true; $('stRun').hidden = false; studyShow();
}
function studyShow() {
  const c = SD.queue[0];
  if (!c) { $('stRun').hidden = true; $('stDone').hidden = false; $('stScore').textContent = '🎉 Done! You knew ' + SD.first + ' of ' + SD.cards.length + ' card' + (SD.cards.length === 1 ? '' : 's') + ' the first time.'; return; }
  $('stProg').textContent = (SD.cards.length - SD.queue.length + 1) + ' of ' + SD.cards.length + (SD.queue.length > 1 ? ' · ' + (SD.queue.length - 1) + ' to go' : ' · last one');
  $('stQ').textContent = c.q; $('stA').textContent = c.a; $('stA').hidden = true; $('stBtns1').hidden = false; $('stBtns2').hidden = true;
}
function studyAnswer(knew) {
  const c = SD.queue.shift();
  if (knew) { if (!SD.seen.has(c)) SD.first++; }
  else SD.queue.splice(Math.min(SD.queue.length, 2), 0, c); // ask again soon
  SD.seen.add(c); studyShow();
}

/* ================= document scanner (perspective correction) ================= */
let scan = null;
function openScan(it) {
  const im = getImg(it.src); if (!im) { toast('The picture is still loading.'); return; }
  const nw = im.naturalWidth, nh = im.naturalHeight, s = Math.min(Math.min(820, innerWidth - 80) / nw, Math.min(520, innerHeight - 300) / nh, 2), c = $('scv');
  c.width = Math.round(nw * s); c.height = Math.round(nh * s);
  scan = { it, im, s, nw, nh, q: [[nw * 0.06, nh * 0.06], [nw * 0.94, nh * 0.06], [nw * 0.94, nh * 0.94], [nw * 0.06, nh * 0.94]], d: -1 };
  drawScan(); $('dScan').returnValue = ''; $('dScan').showModal();
}
function drawScan() {
  const c = $('scv'), g = c.getContext('2d'), { im, s, q } = scan;
  g.clearRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
  g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.rect(0, 0, c.width, c.height); q.forEach((p, i) => i ? g.lineTo(p[0] * s, p[1] * s) : g.moveTo(p[0] * s, p[1] * s)); g.closePath(); g.fill('evenodd');
  g.strokeStyle = '#3b82f6'; g.lineWidth = 2.5; g.beginPath(); q.forEach((p, i) => i ? g.lineTo(p[0] * s, p[1] * s) : g.moveTo(p[0] * s, p[1] * s)); g.closePath(); g.stroke();
  q.forEach(p => { g.fillStyle = '#fff'; g.beginPath(); g.arc(p[0] * s, p[1] * s, 11, 0, TAU); g.fill(); g.fillStyle = '#3b82f6'; g.beginPath(); g.arc(p[0] * s, p[1] * s, 7, 0, TAU); g.fill(); });
}
function solve8(A, b) {
  const n = 8, M = A.map((r, i) => r.concat(b[i]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) { if (r === c) continue; const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}
function warpScan(S) {
  const { im, q } = S, len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let W = Math.max(len(q[0], q[1]), len(q[3], q[2])), H = Math.max(len(q[0], q[3]), len(q[1], q[2]));
  const k = Math.min(1, 2200 / Math.max(W, H)); W = Math.round(W * k); H = Math.round(H * k);
  const dst = [[0, 0], [W, 0], [W, H], [0, H]], A = [], b = [];
  for (let i = 0; i < 4; i++) { const [x, y] = dst[i], [u, v] = q[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); }
  const hm = solve8(A, b);
  const sc = document.createElement('canvas'); sc.width = im.naturalWidth; sc.height = im.naturalHeight;
  const sg = sc.getContext('2d', { willReadFrequently: true }); sg.drawImage(im, 0, 0);
  const sd = sg.getImageData(0, 0, sc.width, sc.height).data, sw = sc.width, sh = sc.height;
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  const og = out.getContext('2d'), od = og.createImageData(W, H), o = od.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = hm[6] * x + hm[7] * y + 1, u = (hm[0] * x + hm[1] * y + hm[2]) / d, v = (hm[3] * x + hm[4] * y + hm[5]) / d;
    const x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0, i = (y * W + x) * 4;
    if (x0 < 0 || y0 < 0 || x0 >= sw - 1 || y0 >= sh - 1) { o[i] = o[i + 1] = o[i + 2] = 255; o[i + 3] = 255; continue; }
    const a = (y0 * sw + x0) * 4, bb = a + 4, c = a + sw * 4, dd = c + 4;
    for (let ch = 0; ch < 3; ch++) o[i + ch] = (sd[a + ch] * (1 - fx) + sd[bb + ch] * fx) * (1 - fy) + (sd[c + ch] * (1 - fx) + sd[dd + ch] * fx) * fy;
    o[i + 3] = 255;
  }
  og.putImageData(od, 0, 0); return out;
}
function wireScan() {
  const c = $('scv'), at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * scan.nw, (e.clientY - r.top) / r.height * scan.nh]; };
  c.addEventListener('pointerdown', e => { if (!scan) return; try { c.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } const p = at(e); let best = -1, bd = 40 / scan.s; scan.q.forEach((q, i) => { const dd = dist(q, p); if (dd < bd) { bd = dd; best = i; } }); scan.d = best; });
  c.addEventListener('pointermove', e => { if (!scan || scan.d < 0) return; const p = at(e); scan.q[scan.d] = [clamp(p[0], 0, scan.nw), clamp(p[1], 0, scan.nh)]; drawScan(); });
  c.addEventListener('pointerup', () => { if (scan) scan.d = -1; });
  $('scReset').onclick = () => { const { nw, nh } = scan; scan.q = [[nw * 0.06, nh * 0.06], [nw * 0.94, nh * 0.06], [nw * 0.94, nh * 0.94], [nw * 0.06, nh * 0.94]]; drawScan(); };
  $('dScan').addEventListener('close', () => {
    const s = scan; scan = null; if (!s || $('dScan').returnValue !== 'ok') return;
    toast('Straightening…');
    setTimeout(() => {
      try {
        const out = warpScan(s);
        const src = out.toDataURL('image/jpeg', 0.9), it = s.it, look = $('scLook').value;
        commit(); it.src = src; it.crop = null; it.flipH = it.flipV = false; it.nw = out.width;
        it.fx = look === 'none' || look === 'color' ? null : Object.assign({}, FX0, PRESETS[look][1]);
        it.h = it.w * out.height / out.width; buildProps(); endFast(); redraw(); toast('Page straightened');
      } catch (e) { toast('Could not straighten that picture.'); }
    }, 30);
  });
}

/* ================= version history (from GitHub) ================= */
async function openHistory() {
  finishEdit();
  if (!(GH.token && GH.repo)) { openCloud(signinReady() ? 'Sign in with GitHub to keep a version history of every notebook. It’s free.' : 'Connect your GitHub to keep a version history of every notebook.'); return; }
  const ul = $('hlist'); ul.innerHTML = '<li class="muted">Loading versions…</li>'; $('dHist').showModal();
  try {
    await saveNow();
    const path = 'notebooks/' + book.id + '.json', list = await gh('/repos/' + GH.repo + '/commits?path=' + encodeURIComponent(path) + '&per_page=40');
    ul.innerHTML = '';
    if (!list.length) { ul.append(h('li', null, h('span', { class: 'muted', text: 'No versions yet. Versions appear after the notebook has synced to GitHub.' }))); return; }
    list.forEach((c, i) => ul.append(h('li', null,
      h('div', { class: 'bn' }, h('b', { text: new Date(c.commit.author.date).toLocaleString() + (i === 0 ? ' (latest)' : '') }), h('span', { class: 'small muted', text: c.commit.message })),
      h('div', { class: 'acts' }, btn('Open as a copy', () => restoreVersion(c, false), 'primary'), i ? btn('Restore this version', () => restoreVersion(c, true)) : null))));
  } catch (e) { ul.innerHTML = ''; ul.append(h('li', null, h('span', { class: 'err', text: 'Could not load the history: ' + e.message }))); }
}
async function restoreVersion(c, replace) {
  if (replace && !confirm('Replace the current notebook with this version? (The current one stays in the history, so you can come back to it.)')) return;
  try {
    toast('Loading that version…', null, null, 30000);
    const cm = await gh('/repos/' + GH.repo + '/git/commits/' + c.sha), tree = await gh('/repos/' + GH.repo + '/git/trees/' + cm.tree.sha + '?recursive=1');
    const files = new Map(tree.tree.filter(t => t.type === 'blob').map(t => [t.path, t.sha]));
    const blobB64 = async sha => (await gh('/repos/' + GH.repo + '/git/blobs/' + sha)).content.replace(/\s/g, '');
    const sha = files.get('notebooks/' + book.id + '.json'); if (!sha) throw new Error('version not found');
    const doc = JSON.parse(new TextDecoder().decode(b64d(await blobB64(sha))));
    const rec = await ghUnpack(doc, async p => { const s = files.get(p); if (!s) throw new Error('missing'); return blobB64(s); });
    $('dHist').close();
    if (replace && !rec.lock) {
      const keep = book; pages = rec.pages.map(p => Object.assign({}, p, { items: cleanItems(p.items), undo: [], redo: [] }));
      keep.audio = rec.audio || keep.audio; cur = 0; sel = []; buildProps(); setup(); buildPages(); unsaved = true; dirty(); toast('Version restored');
    } else {
      rec.id = uid(); rec.name = (rec.name || 'Notebook') + ' (version from ' + new Date(c.commit.author.date).toLocaleDateString() + ')'; delete rec.gh;
      await saveNow(); if (await openRecord(rec)) { unsaved = true; await saveNow(); toast('Opened that version as a separate copy'); }
    }
  } catch (e) { toast('Could not open that version: ' + e.message); }
}

/* ================= first-time tour ================= */
const TOUR = [
  ['#rail', 'Your tools', 'Pen, fountain pen, highlighter, eraser, shapes, text and sticky notes. The three buttons at the bottom open more: Insert, Study and Voice.'],
  ['.stylebar', 'Colours and sizes', 'Pick a colour and thickness here. The small round buttons are pen presets: click + to save your favourite pen.'],
  ['#sheet', 'Your page', 'Write or draw anywhere. Paste screenshots, photos or LaTeX formulas straight onto it with Ctrl+V.'],
  ['#g-insert', 'Insert', 'Pictures, camera (it straightens photos of pages), tables, stickers, formulas and graphs.'],
  ['#g-study', 'Study tools', 'Cover answers with study tape, quiz yourself with flashcards, or use the zoom box to write neatly.'],
  ['#exportBtn', 'Save and share', 'Everything saves by itself. From here you can export PDF, Word or PowerPoint, print, or share a view-only link.'],
  ['#cloudBtn', 'Your notes everywhere', 'Sign in with GitHub (free) to save notebooks privately on your own GitHub and open them on any device.'],
  ['#moreBtn', 'More options', 'Page settings, present, focus timer, live sessions, theme and help live here. Tip: press Ctrl+K and type what you want, like “table” or “PDF”.']
];
let tourAt = -1;
function startTour() { finishEdit(); if ($('dHelp').open) $('dHelp').close(); tourAt = 0; $('tour').hidden = false; showTour(); }
function endTour() { tourAt = -1; $('tour').hidden = true; lsSet('np-toured', '1'); }
function showTour() {
  const [sel_, title, text] = TOUR[tourAt], el = document.querySelector(sel_);
  if (!el || !el.getBoundingClientRect().width) { tourAt < TOUR.length - 1 ? (tourAt++, showTour()) : endTour(); return; }
  const r = el.getBoundingClientRect(), pad = 6, hole = $('tourHole'), card = $('tourCard');
  const hx = Math.max(4, r.left - pad), hy = Math.max(4, r.top - pad), hw = Math.min(innerWidth - 8, r.width + pad * 2), hh = Math.min(innerHeight - 8, r.height + pad * 2);
  Object.assign(hole.style, { left: hx + 'px', top: hy + 'px', width: hw + 'px', height: hh + 'px' });
  $('tourStep').textContent = t('Step') + ' ' + (tourAt + 1) + ' / ' + TOUR.length; $('tourTitle').textContent = t(title); $('tourText').textContent = t(text);
  $('tourBack').disabled = tourAt === 0; $('tourNext').textContent = t(tourAt === TOUR.length - 1 ? 'Finish' : 'Next');
  const cw = Math.min(340, innerWidth - 24), chh = card.offsetHeight || 180;
  let cx = hx + hw + 14, cy = hy;
  if (cx + cw > innerWidth - 8) { cx = Math.min(innerWidth - cw - 12, Math.max(12, hx)); cy = hy + hh + 14; }
  if (cy + chh > innerHeight - 8) cy = Math.max(12, hy - chh - 14);
  card.style.left = cx + 'px'; card.style.top = Math.max(12, Math.min(cy, innerHeight - chh - 12)) + 'px';
}
function wireTour() {
  $('tourNext').onclick = () => { if (tourAt >= TOUR.length - 1) endTour(); else { tourAt++; showTour(); } };
  $('tourBack').onclick = () => { if (tourAt > 0) { tourAt--; showTour(); } };
  $('tourSkip').onclick = endTour; $('tourBtn').onclick = startTour;
  window.addEventListener('resize', () => { if (tourAt >= 0) showTour(); });
}

/* ================= command palette (Ctrl+K) ================= */
function commands() {
  const list = [];
  const add = (name, run, k) => list.push({ name, run, k: k || '' });
  TOOLS.forEach(x => {
    if (x === '|') return;
    (x.group ? x.items : [x]).forEach(([id, title, key]) => { const act = id[0] === '@', name = act ? id.slice(1) : id; add(title.replace(/\s*\(.*\)$/, ''), () => railAction(name, act, x.group ? $('g-' + x.group) : $('t-' + name)), key || ((title.match(/\(([^)]+)\)$/) || [])[1] || '')); });
  });
  Object.keys(SHAPES).forEach(s => add('Shape: ' + SHAPES[s], () => setShape(s)));
  [['pdf1', 'Save this page as PDF'], ['pdfall', 'Save all pages as PDF'], ['png', 'Save this page as a picture'], ['print', 'Print'], ['share', 'Share a view-only link'], ['pptx', 'Export as PowerPoint'], ['docx', 'Export as Word'], ['md', 'Export as Markdown'], ['imgzip', 'Export pages as pictures (zip)'], ['savefile', 'Download notebook file'], ['openfile', 'Open notebook file'], ['importpdf', 'Import a PDF'], ['importimgpages', 'Import pictures as pages']]
    .forEach(([a, n]) => add(n, () => document.querySelector('[data-act="' + a + '"]').click()));
  Object.keys(TEMPLATES).forEach(k => add('New page: ' + TEMPLATES[k][0], () => addTemplatePage(k)));
  add('New blank page', addPage); add('Duplicate this page', dupPage); add('Delete this page', delPage);
  add('Page settings (size, lines, infinite whiteboard)', openPageCfg); add('Bookmark this page', toggleBookmark);
  add('Search notes', openSearch, 'Ctrl+F'); add('Notebooks', () => $('books').click()); add('New notebook', newNotebook);
  add('Undo', undo, 'Ctrl+Z'); add('Redo', redo, 'Ctrl+Y'); add('Select everything', selectAll, 'Ctrl+A');
  add('Zoom to fit', fitZoom, 'Ctrl+0'); add('Present full screen', enterPresent);
  add('Switch light / dark theme', () => $('theme').click()); add('Show or hide page list', () => $('togglePages').click());
  add('Ruler', () => toggleInst('ruler')); add('Protractor', () => toggleInst('prot'));
  add('Focus timer: 25 minutes', () => { TM.focus = 25; TM.brk = 5; tmStart('focus', 25); }); add('Stop focus timer', tmStop);
  add('Cloud / sign in with GitHub', () => openCloud()); add('Version history', openHistory); add('Live session', () => $('liveBtn').click());
  add('Help and shortcuts', () => $('dHelp').showModal(), '?'); add('Take the tour', startTour);
  add('Send feedback or report a bug', () => window.open('https://github.com/TechArcanist/notepad/issues/new/choose', '_blank', 'noopener'));
  add('About NotePad Studio', () => window.open('about.html', '_blank', 'noopener'));
  add('Language: English', () => setLang('en')); add('भाषा: हिन्दी (Hindi)', () => setLang('hi'));
  return list;
}
let cmdList = [], cmdOn = 0;
function openCmd() { finishEdit(); $('cmdq').value = ''; renderCmd(); $('dCmd').returnValue = ''; $('dCmd').showModal(); $('cmdq').focus(); }
function renderCmd() {
  const q = $('cmdq').value.trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean);
  cmdList = commands().filter(c => { const n = (c.name + ' ' + t(c.name)).toLowerCase(); return words.every(w => n.includes(w)); }).slice(0, 40);
  cmdOn = 0; const ul = $('cmdl'); ul.innerHTML = '';
  cmdList.forEach((c, i) => {
    const li = h('li', { role: 'option', class: i === 0 ? 'on' : '' }, h('span', { text: t(c.name) }), c.k ? h('span', { class: 'k', text: c.k }) : null);
    li.onclick = () => runCmd(i); ul.append(li);
  });
  if (!cmdList.length) ul.append(h('li', { class: 'muted', text: t('Nothing found') }));
}
function runCmd(i) { const c = cmdList[i]; $('dCmd').close(); if (c) setTimeout(c.run, 30); }
function wireCmd() {
  $('cmdBtn').onclick = openCmd;
  $('cmdq').addEventListener('input', renderCmd);
  $('cmdq').addEventListener('keydown', e => {
    const lis = [...$('cmdl').children];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); cmdOn = clamp(cmdOn + (e.key === 'ArrowDown' ? 1 : -1), 0, Math.max(0, cmdList.length - 1)); lis.forEach((l, j) => l.classList.toggle('on', j === cmdOn)); if (lis[cmdOn]) lis[cmdOn].scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Enter') { e.preventDefault(); runCmd(cmdOn); }
  });
}

/* ================= tidy handwriting ================= */
function smoothPts(pts) {
  if (pts.length < 4) return pts;
  // average each point with its neighbours (ends stay put) to take out hand shake
  let p = pts.map((q, i) => {
    if (i < 2 || i > pts.length - 3) return q;
    const win = pts.slice(i - 2, i + 3), avg = k => win.reduce((s, x) => s + (x[k] || 0), 0) / win.length;
    return q.length > 2 ? [avg(0), avg(1), avg(2)] : [avg(0), avg(1)];
  });
  for (let pass = 0; pass < 2; pass++) { // Chaikin corner-cutting keeps the shape but removes wobble
    const out = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1], w = (a[2] != null && b[2] != null);
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25].concat(w ? [a[2] * 0.75 + b[2] * 0.25] : []));
      out.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75].concat(w ? [a[2] * 0.25 + b[2] * 0.75] : []));
    }
    out.push(p[p.length - 1]); p = out;
  }
  const keep = [p[0]]; // thin out points that are too close together
  for (let i = 1; i < p.length - 1; i++) if (dist(p[i], keep[keep.length - 1]) > 1.2) keep.push(p[i]);
  keep.push(p[p.length - 1]);
  return keep.map(q => q.map(v => r1(v)));
}
function tidyInk() {
  const strokes = sel.filter(i => i.k === 'stroke' && !i.erase && !i.hl); if (!strokes.length) return;
  commit(); let lines = 0;
  const items = P().items, out = [];
  strokes.forEach(it => {
    const world = spts(it), c = center(it), w = it.rot ? world.map(q => rotPt(q, c, it.rot).concat(q.length > 2 ? [q[2]] : [])) : world;
    // nearly straight (stays within a narrow band around its start-to-end line)? make it a clean line
    const a = w[0], b = w[w.length - 1], chord = dist(a, b);
    let dev = 0; for (const q of w) dev = Math.max(dev, segDist(q, a, b));
    if (w.length > 4 && chord > 30 && dev < Math.max(6, chord * 0.05)) {
      const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), lw = Math.max(1, Math.abs(b[0] - a[0])), lh = Math.max(1, Math.abs(b[1] - a[1]));
      const sh = { k: 'shape', shape: 'line', x, y, w: lw, h: lh, rot: 0, color: it.color, size: it.size, alpha: it.alpha, fill: 'none', dash: false, ln: [(a[0] - x) / lw, (a[1] - y) / lh, (b[0] - x) / lw, (b[1] - y) / lh], rec: it.rec, rt: it.rt };
      items[items.indexOf(it)] = sh; out.push(sh); lines++; return;
    }
    it.pts = smoothPts(it.pts); out.push(it);
  });
  sel = out; buildProps(); endFast(); redraw();
  toast('Handwriting tidied' + (lines ? ' (' + lines + ' wobbly line' + (lines > 1 ? 's' : '') + ' straightened)' : '') + '. Ctrl+Z to undo.');
}

/* ================= text from pictures ================= */
async function readPicture(it) {
  try {
    const src = processed(it); if (!src) { toast('The picture is still loading.'); return; }
    const w = await getOcr(); toast('Reading the text in the picture…', null, null, 60000);
    const c = document.createElement('canvas'), s = Math.min(1, 2400 / Math.max(src.width, src.height)); c.width = Math.round(src.width * s); c.height = Math.round(src.height * s);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
    const res = await w.recognize(c), text = ((res && res.data && res.data.text) || '').trim(); $('toast').hidden = true;
    if (!text) { toast('No text was found in this picture.'); return; }
    it.ocr = text.replace(/[ \t]+/g, ' '); unsaved = true; dirty();
    ocrCtx = { list: [it], picture: true }; $('ocrT').value = text; $('ocrReplace').hidden = true;
    $('dOcr').returnValue = ''; $('dOcr').showModal();
  } catch (e) { toast('Could not read the picture: ' + (e.message || e)); }
}

/* ================= audio transcription (Whisper, runs in the browser) ================= */
let asr = null;
async function getAsr() {
  if (asr) return asr;
  if (!lsGet('np-asr-ok') && !confirm('Transcribing uses a speech-to-text AI model (Whisper) that runs on your device, so recordings are not uploaded. It is a one-time download of about 77 MB, then it works offline. Download now?')) throw Object.assign(new Error('cancelled'), { quiet: true });
  lsSet('np-asr-ok', '1');
  toast('Downloading the speech-to-text model (one time, about 77 MB)…', null, null, 300000);
  const T = await import('./vendor/transformers-3.0.2.min.js'); T.env.allowLocalModels = false;
  const seen = {};
  asr = await T.pipeline('automatic-speech-recognition', 'Xenova/whisper-base', {
    dtype: 'q8',
    progress_callback: p => { if (p.status === 'progress' && p.total) { seen[p.file] = [p.loaded, p.total]; const v = Object.values(seen); toast('Downloading the speech-to-text model… ' + Math.round(v.reduce((s, x) => s + x[0], 0) / 1e6) + ' of ' + Math.round(v.reduce((s, x) => s + x[1], 0) / 1e6) + ' MB', null, null, 300000); } }
  });
  return asr;
}
async function audio16k(blob) {
  const ab = await blob.arrayBuffer(), ac = new (window.AudioContext || window.webkitAudioContext)();
  const buf = await ac.decodeAudioData(ab); ac.close();
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(buf.duration * 16000)), 16000), src = off.createBufferSource();
  src.buffer = buf; src.connect(off.destination); src.start();
  return (await off.startRendering()).getChannelData(0);
}
async function transcribe() {
  const a = curAudio(); if (!a) return;
  if (a.text) { showTranscript(a); return; }
  try {
    const pipe = await getAsr();
    toast('Transcribing “' + a.name + '”… about ' + Math.max(1, Math.round(a.dur / 60000 * 0.6)) + ' min. You can keep working.', null, null, 600000);
    const pcm = await audio16k(a.blob);
    const out = await pipe(pcm, { chunk_length_s: 30, stride_length_s: 5, return_timestamps: true });
    a.text = (out.text || '').trim();
    a.chunks = (out.chunks || []).map(c => ({ t: Math.round(((c.timestamp && c.timestamp[0]) || 0) * 1000), s: c.text.trim() })).filter(c => c.s);
    audioData.delete(a.id); unsaved = true; dirty(); $('toast').hidden = true;
    if (!a.text) { toast('No speech was found in this recording.'); return; }
    showTranscript(a);
  } catch (e) { if (!e.quiet) toast('Could not transcribe: ' + (e.message || e)); }
}
function showTranscript(a, focus) {
  const body = $('trBody'); body.innerHTML = ''; $('trT').textContent = t('Transcript') + ': ' + a.name;
  (a.chunks && a.chunks.length ? a.chunks : [{ t: 0, s: a.text }]).forEach(c => {
    const p = h('p', null, h('button', { type: 'button', text: fmtT(c.t), title: 'Play from here', onclick: () => { $('dTrans').close(); $('abar').hidden = false; refreshAudio(a.id); stopPlay(); playAudio(c.t); } }), document.createTextNode(c.s));
    if (focus && c.s.toLowerCase().includes(focus)) p.style.background = 'var(--on-soft)';
    body.append(p);
  });
  $('trCopy').onclick = () => { (navigator.clipboard ? navigator.clipboard.writeText(a.text) : Promise.reject()).then(() => toast('Transcript copied')).catch(() => toast('Select the text to copy it.')); };
  $('trAdd').onclick = () => { $('dTrans').close(); addPlainText(a.text); };
  $('dTrans').showModal();
}

/* ================= Markdown and picture exports ================= */
function mdEscape(s) { return String(s).replace(/([\\`*_{}[\]<>#|])/g, '\\$1'); }
async function exportZip(kind) {
  finishEdit();
  try {
    toast('Preparing the zip file…', null, null, 60000);
    await loadScript(CDN.jszip);
    const zip = new window.JSZip(), name = safeName(book.name), pad = n => String(n).padStart(String(pages.length).length < 2 ? 2 : String(pages.length).length, '0');
    const md = ['# ' + mdEscape(book.name || 'Notes'), ''];
    for (let n = 0; n < pages.length; n++) {
      const pg = pages[n], v = pageView(pg), c = renderPage(pg, Math.min(2, 3000 / Math.max(v.w, v.h)), v);
      const file = 'pages/page-' + pad(n + 1) + '.png';
      zip.file(file, (await new Promise(r => c.toBlob(r))));
      if (kind === 'md') {
        md.push('## ' + (pg.title ? mdEscape(pg.title) : 'Page ' + (n + 1)), '', '![Page ' + (n + 1) + '](' + file + ')', '');
        pg.items.filter(i => i.k === 'text' || i.k === 'table' || (i.k === 'image' && i.kind === 'math')).sort((a, b) => (a.y - b.y) || (a.x - b.x)).forEach(i => {
          if (i.k === 'text' && i.text.trim()) { let s = mdEscape(i.text).replace(/\n/g, '  \n'); if (i.bold) s = '**' + s + '**'; if (i.link) s = '[' + s + '](' + i.link + ')'; md.push(s, ''); }
          if (i.k === 'image') md.push('$$' + (i.tex || '') + '$$', '');
          if (i.k === 'table') { const cell = s => mdEscape((s || '').replace(/\n/g, ' ')); md.push('| ' + i.cells[0].map(cell).join(' | ') + ' |', '|' + i.cells[0].map(() => ' --- |').join(''), ...i.cells.slice(1).map(r => '| ' + r.map(cell).join(' | ') + ' |'), ''); }
        });
        if (pg.htext) md.push('> Handwriting (read automatically): ' + mdEscape(pg.htext), '');
      }
      toast('Preparing the zip file… page ' + (n + 1) + ' of ' + pages.length, null, null, 60000); await tick();
    }
    if (kind === 'md') {
      (book.audio || []).filter(a => a.text).forEach(a => md.push('## Transcript: ' + mdEscape(a.name), '', mdEscape(a.text), ''));
      zip.file(name + '.md', md.join('\n'));
    }
    download(await zip.generateAsync({ type: 'blob' }), name + (kind === 'md' ? '-markdown' : '-pages') + '.zip');
    toast(kind === 'md' ? 'Markdown saved: open the .md file in Obsidian, Notion, Typora or any Markdown app.' : 'All pages saved as pictures in a zip file.');
  } catch (e) { toast('Could not make the zip file: ' + (e.message || e)); }
}

/* ================= handwritten maths to LaTeX (Pix2Text MFR 1.5, MIT licence, runs in the browser) ================= */
// The model has one decoder file without a cache, and the library's own step-by-step generation mishandles that,
// so this runs the simple loop itself: read the image once, then predict one symbol at a time from all symbols so far.
const MATH_MODEL = 'breezedeus/pix2text-mfr-1.5';
let mathOcr = null;
async function getMathOcr() {
  if (mathOcr) return mathOcr;
  if (!lsGet('np-mathocr-ok') && !confirm('Reading handwritten maths uses an AI model that runs on your device (nothing is uploaded). It is a one-time download of about 120 MB, then it works offline. Best on Wi-Fi. Download now?')) throw Object.assign(new Error('cancelled'), { quiet: true });
  lsSet('np-mathocr-ok', '1');
  toast('Downloading the maths reader (one time, about 120 MB)…', null, null, 600000);
  const T = await import('./vendor/transformers-3.0.2.min.js'); T.env.allowLocalModels = false;
  const seen = {}, progress_callback = p => { if (p.status === 'progress' && p.total) { seen[p.file] = [p.loaded, p.total]; const v = Object.values(seen); toast('Downloading the maths reader… ' + Math.round(v.reduce((s, x) => s + x[0], 0) / 1e6) + ' of ' + Math.round(v.reduce((s, x) => s + x[1], 0) / 1e6) + ' MB', null, null, 600000); } };
  // this model keeps its files at the top level, with a single decoder file
  const realFetch = window.fetch;
  window.fetch = (u, o) => realFetch(typeof u === 'string' && u.includes('pix2text-mfr') ? u.replace('/onnx/', '/').replace('decoder_model_merged', 'decoder_model') : u, o);
  try {
    const [model, processor, tokenizer] = await Promise.all([
      T.VisionEncoderDecoderModel.from_pretrained(MATH_MODEL, { dtype: 'fp32', progress_callback }),
      T.AutoProcessor.from_pretrained(MATH_MODEL), T.AutoTokenizer.from_pretrained(MATH_MODEL)
    ]);
    const cfg = model.config;
    mathOcr = { T, processor, tokenizer, enc: model.sessions.model || model.sessions.encoder_model, dec: model.sessions.decoder_model_merged,
      start: cfg.decoder_start_token_id ?? (cfg.decoder && cfg.decoder.decoder_start_token_id) ?? 1, eos: cfg.eos_token_id ?? (cfg.decoder && cfg.decoder.eos_token_id) ?? 2 };
  } finally { window.fetch = realFetch; }
  return mathOcr;
}
async function readMath(canvas) {
  const { T, processor, tokenizer, enc, dec, start, eos } = await getMathOcr();
  const { pixel_values } = await processor(await T.RawImage.fromURL(canvas.toDataURL('image/png')));
  const hidden = (await enc.run({ pixel_values: pixel_values.ort_tensor })).last_hidden_state;
  const ids = [start];
  for (let step = 0; step < 200; step++) {
    const input_ids = new T.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]);
    const logits = (await dec.run({ input_ids: input_ids.ort_tensor, encoder_hidden_states: hidden })).logits;
    const V = logits.dims[2], d = logits.data, off = (ids.length - 1) * V;
    let best = 0; for (let v = 1; v < V; v++) if (d[off + v] > d[off + best]) best = v;
    if (best === eos) break;
    ids.push(best);
  }
  // the model spaces every symbol ("x ^ { 2 }"); keep only the spaces LaTeX needs (after a command before a letter)
  return tokenizer.decode(ids, { skip_special_tokens: true }).trim()
    .replace(/(\\[a-zA-Z]+) (?=[a-zA-Z])/g, '$1\u0000').replace(/ /g, '').replace(/\u0000/g, ' ');
}
async function convertMathInk() {
  const strokes = sel.filter(i => i.k === 'stroke' && !i.erase && !i.hl);
  if (!strokes.length) { toast('Select some handwritten maths first.'); return; }
  try {
    await getMathOcr();
    toast('Reading the maths…', null, null, 60000); await tick();
    const tex = await readMath(inkCanvas(strokes)); $('toast').hidden = true;
    if (!tex) { toast('No maths could be read. Try writing a little larger and neater.'); return; }
    openMath(null); $('fx').value = tex; mathCtx.replace = strokes; $('dMathT').textContent = t('Check the formula'); mathPreview();
  } catch (e) { if (!e.quiet) toast('The maths reader could not run here: ' + (e.message || e)); }
}

/* ================= AI background remover (BRIA RMBG-1.4, runs in the browser) ================= */
// Model licence: BRIA RMBG-1.4, free for non-commercial use. The app is free and non-commercial.
let bgModel = null;
async function getBgModel() {
  if (bgModel) return bgModel;
  if (!lsGet('np-rmbg-ok') && !confirm('Removing backgrounds uses an AI model that runs on your device (nothing is uploaded). It is a one-time download of about 45 MB, then it works offline. Download now?')) throw Object.assign(new Error('cancelled'), { quiet: true });
  lsSet('np-rmbg-ok', '1');
  toast('Downloading the background remover (one time, about 45 MB)…', null, null, 300000);
  const T = await import('./vendor/transformers-3.0.2.min.js');
  T.env.allowLocalModels = false;
  const seen = {};
  const progress_callback = p => { if (p.status === 'progress' && p.total) { seen[p.file] = [p.loaded, p.total]; const v = Object.values(seen); toast('Downloading the background remover… ' + Math.round(v.reduce((s, x) => s + x[0], 0) / 1e6) + ' of ' + Math.round(v.reduce((s, x) => s + x[1], 0) / 1e6) + ' MB', null, null, 300000); } };
  const [model, processor] = await Promise.all([
    T.AutoModel.from_pretrained('briaai/RMBG-1.4', { config: { model_type: 'custom' }, dtype: 'q8', progress_callback }),
    T.AutoProcessor.from_pretrained('briaai/RMBG-1.4', { config: { do_normalize: true, do_pad: false, do_rescale: true, do_resize: true, image_mean: [0.5, 0.5, 0.5], image_std: [1, 1, 1], feature_extractor_type: 'ImageFeatureExtractor', resample: 2, rescale_factor: 1 / 255, size: { width: 1024, height: 1024 } } })
  ]);
  bgModel = { T, model, processor };
  return bgModel;
}
async function removeBackground(it) {
  try {
    const src = processed(it); if (!src) { toast('The picture is still loading.'); return; }
    const { T, model, processor } = await getBgModel();
    toast('Removing the background…', null, null, 120000); await tick();
    // work on the picture as it looks now (crop and filters included), at up to 1600 px
    const s = Math.min(1, 1600 / Math.max(src.width, src.height)), c = document.createElement('canvas');
    c.width = Math.round(src.width * s); c.height = Math.round(src.height * s);
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, c.width, c.height);
    const image = await T.RawImage.fromURL(c.toDataURL('image/png'));
    const { pixel_values } = await processor(image);
    const { output } = await model({ input: pixel_values });
    const mask = await T.RawImage.fromTensor(output[0].mul(255).to('uint8')).resize(c.width, c.height);
    const px = g.getImageData(0, 0, c.width, c.height);
    // tidy the mask: drop faint leftovers, make the subject fully solid, keep soft edges in between
    for (let i = 0; i < mask.data.length; i++) px.data[i * 4 + 3] = clamp((mask.data[i] - 40) * 255 / 170, 0, 255);
    g.putImageData(px, 0, 0);
    commit();
    it.src = c.toDataURL('image/png'); it.crop = null; it.nw = c.width;
    const op = it.fx && it.fx.opacity; it.fx = op != null && op !== 100 ? Object.assign({}, FX0, { opacity: op }) : null; // filters are now baked in
    buildProps(); endFast(); redraw();
    toast('Background removed. Undo (Ctrl+Z) brings it back.');
  } catch (e) { if (!e.quiet) toast('The background remover could not run here: ' + (e.message || e)); }
}

/* ================= export to PowerPoint and Word ================= */
const hex = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? c.slice(1) : '111827');
async function exportPptx() {
  finishEdit();
  try {
    toast('Making the PowerPoint…', null, null, 60000);
    await loadScript(CDN.pptx);
    const pptx = new window.PptxGenJS(), v0 = pageView(pages[0]), LW = v0.w / 96, LH = v0.h / 96;
    pptx.defineLayout({ name: 'NP', width: LW, height: LH }); pptx.layout = 'NP'; pptx.title = book.name || 'Notes';
    for (const pg of pages) {
      const v = pageView(pg), s = Math.min(LW / (v.w / 96), LH / (v.h / 96)), ox = (LW - v.w / 96 * s) / 2, oy = (LH - v.h / 96 * s) / 2;
      const slide = pptx.addSlide(), c = document.createElement('canvas'), k = Math.min(2, 4000 / Math.max(v.w, v.h));
      c.width = Math.round(v.w * k); c.height = Math.round(v.h * k); paintPage(c.getContext('2d'), pg, k, { view: v, noText: true });
      slide.addImage({ data: c.toDataURL('image/jpeg', 0.9), x: ox, y: oy, w: v.w / 96 * s, h: v.h / 96 * s });
      pg.items.filter(i => i.k === 'text' && i.text).forEach(i => {
        layText(i);
        slide.addText(i.text, {
          x: ox + (i.x - v.x) / 96 * s, y: oy + (i.y - v.y) / 96 * s, w: i.w / 96 * s, h: i.h / 96 * s, fontSize: Math.max(6, i.size * 0.75 * s),
          color: hex(i.color), bold: !!i.bold, italic: !!i.italic, align: i.align || 'left', valign: 'top', margin: (i.pad || 0) * 0.75 * s,
          fontFace: { serif: 'Georgia', mono: 'Consolas', hand: 'Segoe Print' }[i.font] || 'Calibri', rotate: i.rot ? Math.round(i.rot * 180 / Math.PI) : 0,
          fill: hasBg(i) ? { color: hex(STICKY[i.bg][1]) } : undefined
        });
      });
      await tick();
    }
    download(await pptx.write({ outputType: 'blob' }), safeName(book.name) + '.pptx');
    toast('PowerPoint saved. Typed text stays editable.');
  } catch (e) { toast('Could not make the PowerPoint: ' + (e.message || e)); }
}
async function exportDocx() {
  finishEdit();
  try {
    toast('Making the Word document…', null, null, 60000);
    await loadScript(CDN.docx);
    const D = window.docx, children = [];
    for (let n = 0; n < pages.length; n++) {
      const pg = pages[n], v = pageView(pg), c = renderPage(pg, Math.min(2, 3000 / Math.max(v.w, v.h)), v);
      const bytes = b64d(c.toDataURL('image/jpeg', 0.88).split(',')[1]), w = 600, hh = Math.round(600 * v.h / v.w);
      if (n) children.push(new D.Paragraph({ children: [new D.PageBreak()] }));
      children.push(new D.Paragraph({ children: [new D.ImageRun({ data: bytes, transformation: { width: w, height: Math.min(hh, 860) } })] }));
      const texts = pg.items.filter(i => (i.k === 'text' && i.text.trim()) || i.k === 'table').sort((a, b) => (a.y - b.y) || (a.x - b.x));
      if (texts.length) {
        children.push(new D.Paragraph({ text: 'Typed text on page ' + (n + 1) + (pg.title ? ': ' + pg.title : ''), heading: D.HeadingLevel.HEADING_3 }));
        texts.forEach(i => {
          if (i.k === 'text') i.text.split('\n').forEach(line => children.push(new D.Paragraph({ children: [new D.TextRun({ text: line, bold: !!i.bold, italics: !!i.italic })] })));
          else children.push(new D.Table({ rows: i.cells.map((r, ri) => new D.TableRow({ children: r.map(cell => new D.TableCell({ children: [new D.Paragraph({ children: [new D.TextRun({ text: cell || '', bold: i.head && ri === 0 })] })] })) })) }));
        });
      }
      await tick();
    }
    const doc = new D.Document({ creator: 'NotePad Studio', title: book.name || 'Notes', sections: [{ children }] });
    download(await D.Packer.toBlob(doc), safeName(book.name) + '.docx');
    toast('Word document saved: each page as a picture, with typed text you can edit.');
  } catch (e) { toast('Could not make the Word document: ' + (e.message || e)); }
}

/* ================= screenshots ================= */
let snipCanvas = null;
function openSnip(c, title) {
  snipCanvas = c; $('snipImg').src = c.toDataURL('image/png'); $('snipT').textContent = title || t('Screenshot');
  $('snipCopy').hidden = !(navigator.clipboard && window.ClipboardItem);
  $('dSnip').showModal();
}
$('snipCopy').onclick = async () => {
  try {
    const blob = await new Promise(r => snipCanvas.toBlob(r, 'image/png'));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    toast(t('Copied. Paste it anywhere with Ctrl+V.')); $('dSnip').close();
  } catch (_) { toast(t('Copying was blocked by the browser. Use Save as picture instead.')); }
};
$('snipSave').onclick = () => { snipCanvas.toBlob(b => download(b, safeName($('bookname').value) + ' screenshot.png'), 'image/png'); $('dSnip').close(); };
$('snipAdd').onclick = () => { $('dSnip').close(); addImageSrc(snipCanvas.toDataURL('image/png')); };
async function captureScreen() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) { toast(t('This browser cannot capture the screen. Try Chrome or Edge on a computer.')); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false }); } catch (_) { return; } // they cancelled
  try {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.srcObject = stream;
    await v.play(); await new Promise(r => setTimeout(r, 350)); // let the first real frame arrive
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    openSnip(c, t('Screen capture'));
  } catch (_) { toast(t('The screen could not be captured.')); }
  finally { stream.getTracks().forEach(tr => tr.stop()); }
}

/* ================= present mode ================= */
function enterPresent() {
  finishEdit();
  present = true; document.body.classList.add('present'); $('pnav').hidden = false; sel = []; buildProps();
  const el = document.documentElement; if (el.requestFullscreen) el.requestFullscreen().catch(() => { });
  setTimeout(fitZoom, 150); setTool('laser');
}
function exitPresent() {
  present = false; document.body.classList.remove('present'); $('pnav').hidden = true;
  if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => { });
  setTimeout(fitZoom, 150); setTool('pen');
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && present) exitPresent(); });

/* ================= keyboard ================= */
document.addEventListener('keydown', e => {
  const k = e.key, lk = k.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (mod && lk === 'f' && !document.querySelector('dialog[open]')) { e.preventDefault(); openSearch(); return; }
  if (mod && lk === 'k' && !document.querySelector('dialog[open]')) { e.preventDefault(); openCmd(); return; }
  if (document.querySelector('dialog[open]') || isTyping(e.target)) return;
  if (viewOnly && !(mod && ['=', '+', '-', '0'].includes(k)) && !['PageDown', 'PageUp', ' '].includes(k)) return;
  if (k === ' ') { e.preventDefault(); if (!spaceDown) { spaceDown = true; updCursor(); } return; }
  if (mod) {
    if (lk === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (lk === 'y') { e.preventDefault(); redo(); }
    else if (lk === 'a') { e.preventDefault(); selectAll(); }
    else if (lk === 'd') { e.preventDefault(); duplicate(); }
    else if (lk === 'g') { e.preventDefault(); e.shiftKey ? ungroup() : group(); }
    else if (lk === 's') { e.preventDefault(); saveNow().then(() => toast('Saved in this browser. Use Save / Export to download a copy.')); }
    else if (lk === 'p') { e.preventDefault(); printAll(); }
    else if (k === '=' || k === '+') { e.preventDefault(); setZoom(zoom * 1.2); }
    else if (k === '-') { e.preventDefault(); setZoom(zoom / 1.2); }
    else if (k === '0') { e.preventDefault(); fitZoom(); }
    return;
  }
  if (e.altKey) return;
  if ((k === 'Delete' || k === 'Backspace') && sel.length) { e.preventDefault(); delSel(); return; }
  if (k === 'Escape') {
    if (window.speechSynthesis && speechSynthesis.speaking) { speechSynthesis.cancel(); $('t-speak').classList.remove('recording'); return; }
    if (!$('shapeMenu').hidden || !$('tableMenu').hidden || !$('stickerMenu').hidden) { $('shapeMenu').hidden = true; $('tableMenu').hidden = true; $('stickerMenu').hidden = true; }
    else if (present) exitPresent(); else if (sel.length) { sel = []; buildProps(); redraw(); }
    return;
  }
  if (k.startsWith('Arrow') && sel.length) {
    e.preventDefault(); const s = e.shiftKey ? 10 : 1;
    nudge(k === 'ArrowLeft' ? -s : k === 'ArrowRight' ? s : 0, k === 'ArrowUp' ? -s : k === 'ArrowDown' ? s : 0); return;
  }
  if (k === 'PageDown' || (present && (k === 'ArrowRight' || k === 'ArrowDown'))) { e.preventDefault(); goto(cur + 1); return; }
  if (k === 'PageUp' || (present && (k === 'ArrowLeft' || k === 'ArrowUp'))) { e.preventDefault(); goto(cur - 1); return; }
  if (k === '[') { order('bwd'); return; }
  if (k === ']') { order('fwd'); return; }
  if (k === '?') { $('dHelp').showModal(); return; }
  if (k === 'Enter' && sel.length === 1 && sel[0].k === 'text') { e.preventDefault(); openText({ item: sel[0] }); return; }
  const map = { v: 'select', q: 'lasso', h: 'hand', p: 'pen', b: 'brush', m: 'hl', e: 'erase', k: 'laser', t: 'text', n: 'sticky', u: 'tape', i: 'stamp', x: 'snip' };
  if (map[lk]) { setTool(map[lk]); return; }
  const shp = { s: st.shape, l: 'line', a: 'arrow', r: 'rect', o: 'ellipse' };
  if (shp[lk]) { setShape(shp[lk]); return; }
  if (lk === 'f') openMath(); else if (lk === 'g') openGraph();
});
document.addEventListener('keyup', e => { if (e.key === ' ') { spaceDown = false; updCursor(); } });
window.addEventListener('blur', () => { spaceDown = false; });

/* ================= wiring ================= */
const ACTIONS = {
  image: () => $('fImage').click(), camera: () => $('fCamera').click(), paste: pasteButton,
  formula: () => openMath(), graph: () => openGraph(),
  table: b => { const m = $('tableMenu'); if (!m.hidden) { m.hidden = true; return; } finishEdit(); popNear(m, b); },
  audio: () => { const bar = $('abar'); bar.hidden = !bar.hidden; if (!bar.hidden) refreshAudio(); },
  sticker: b => { const m = $('stickerMenu'); if (!m.hidden) { m.hidden = true; return; } finishEdit(); popNear(m, b); },
  dictate: () => toggleDictate(),
  speak: () => toggleSpeak(),
  zoombox: () => zoomToggle(),
  study: () => openStudy(),
  screen: () => captureScreen()
};
function buildStyleBar() {
  const box = $('colors');
  INK.forEach((c, i) => {
    const b = h('button', { class: 'sw', type: 'button', style: 'background:' + c[0], title: c[1], 'aria-label': c[1], 'aria-pressed': i === 0 });
    b.onclick = () => pickColor(c[0]); box.append(b);
  });
  $('ccolor').addEventListener('input', e => pickColor(e.target.value, true));
  $('size').addEventListener('input', e => { const v = +e.target.value, sk = SIZEKEY[tool]; if (sk) sizes[sk] = v; $('sizev').textContent = v; updCursor(); });
  $('alpha').addEventListener('input', e => { st.alpha = +e.target.value; });
  $('fill').onchange = e => { st.fill = e.target.value; };
  $('emode').onchange = e => { st.emode = e.target.value; };
  const tog = (id, key) => { $(id).onclick = () => { st[key] = !st[key]; $(id).setAttribute('aria-pressed', st[key]); lsSet('np-' + key, st[key] ? '1' : ''); }; if (lsGet('np-' + key) === '1') { st[key] = true; $(id).setAttribute('aria-pressed', 'true'); } };
  tog('dash', 'dash'); tog('snap', 'snap'); tog('stylus', 'stylus'); tog('smart', 'smart');
  Object.keys(FONTS).forEach(k => $('tfont').append(h('option', { value: k, text: FONTS[k][0] })));
  Object.keys(STICKY).forEach(k => $('tbg').append(h('option', { value: k, text: STICKY[k][0] })));
  Object.keys(PAPERS).forEach(k => $('ppaper').append(h('option', { value: k, text: PAPERS[k] })));
  Object.keys(PCOLORS).forEach(k => $('pcol').append(h('option', { value: k, text: PCOLORS[k][0] })));
  SNIPS.forEach(([l, s]) => $('fsnip').append(h('button', { type: 'button', text: l, title: s, onclick: () => insertAtCursor($('fx'), s) })));
  $('tfont').onchange = e => applyTextProp('font', e.target.value);
  $('tsize').onchange = e => applyTextProp('size', clamp(+e.target.value || 22, 6, 300));
  $('tbold').onclick = () => applyTextProp('bold', $('tbold').getAttribute('aria-pressed') !== 'true');
  $('tital').onclick = () => applyTextProp('italic', $('tital').getAttribute('aria-pressed') !== 'true');
  $('talign').onchange = e => applyTextProp('align', e.target.value);
  $('tbg').onchange = e => applyTextProp('bg', e.target.value);
  $('bRuler').onclick = () => toggleInst('ruler'); $('bProt').onclick = () => toggleInst('prot');
}
function pickColor(c, fromInput) {
  st.color = c; if (!fromInput) $('ccolor').value = c;
  [...$('colors').children].forEach(x => { const ink = INK.find(i => i[1] === x.title); x.setAttribute('aria-pressed', !!ink && ink[0] === c); });
  if (ed && ed.kind === 'text') { ed.it.color = c; styleEditor(); setTimeout(() => $('ted').focus(), 0); return; }
  if (ed && ed.kind === 'cell') { ed.it.color = c; styleEditor(); redraw(); setTimeout(() => $('ted').focus(), 0); return; }
  if ((tool === 'select' || tool === 'lasso') && sel.length && applyColor(c)) return;
  if (tool === 'select' || tool === 'lasso' || tool === 'hand' || tool === 'erase' || tool === 'laser') setTool('pen'); else updCursor();
}
function wire() {
  document.querySelectorAll('[data-icon]').forEach(el => { el.outerHTML = icon(el.dataset.icon); });
  document.querySelectorAll('dialog').forEach(d => {
    d.addEventListener('cancel', () => { d.returnValue = 'cancel'; });
    d.querySelectorAll('button[value="cancel"]').forEach(b => { b.type = 'button'; b.onclick = () => d.close('cancel'); });
  });
  $('undo').onclick = undo; $('redo').onclick = redo;
  $('prev').onclick = () => goto(cur - 1); $('next').onclick = () => goto(cur + 1);
  $('addpage').onclick = addPage; $('pdup').onclick = dupPage; $('pdel').onclick = delPage;
  $('tplBtn').onclick = openTemplates; $('searchBtn').onclick = openSearch;
  $('zin').onclick = () => setZoom(zoom * 1.2); $('zout').onclick = () => setZoom(zoom / 1.2); $('zlabel').onclick = fitZoom;
  $('togglePages').onclick = () => {
    const on = document.body.classList.toggle('show-pages'); $('togglePages').setAttribute('aria-pressed', on); lsSet('np-pages', on ? '1' : '');
    buildPages();
  };
  $('pagecfg').onclick = openPageCfg;
  $('present').onclick = enterPresent; $('pexit').onclick = exitPresent;
  $('pprev').onclick = () => goto(cur - 1); $('pnext').onclick = () => goto(cur + 1);
  $('plaser').onclick = () => setTool('laser'); $('ppen').onclick = () => setTool('pen');
  $('help').onclick = () => $('dHelp').showModal();
  $('books').onclick = () => { finishEdit(); saveNow(); listBooks(); $('dBooks').showModal(); };
  $('bnew').onclick = newNotebook; $('bopen').onclick = () => $('fBook').click();
  $('bookname').addEventListener('change', () => { document.title = ($('bookname').value || 'Notes') + ' · NotePad Studio'; dirty(); });
  $('bookname').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
  $('theme').onclick = () => { const order = ['auto', 'light', 'dark'], t = order[(order.indexOf(lsGet('np-theme') || 'auto') + 1) % 3]; lsSet('np-theme', t); applyTheme(); toast('Theme: ' + t); };
  const em = $('exportMenu'), eb = $('exportBtn');
  eb.onclick = e => {
    e.stopPropagation(); const open = em.hidden; em.hidden = !open; eb.setAttribute('aria-expanded', open);
    if (open) { const r = eb.getBoundingClientRect(); em.style.top = (r.bottom + 6) + 'px'; em.style.left = Math.max(8, Math.min(r.right - em.offsetWidth, innerWidth - em.offsetWidth - 8)) + 'px'; }
  };
  em.onclick = e => {
    const a = e.target.closest('[data-act]'); if (!a) return; em.hidden = true; eb.setAttribute('aria-expanded', 'false');
    ({ pdf1: () => exportPdf(false), pdfall: () => exportPdf(true), png: exportPng, print: printAll, share: openShare, pptx: exportPptx, docx: exportDocx, md: () => exportZip('md'), imgzip: () => exportZip('img'), savefile: saveBookFile, openfile: () => $('fBook').click(), importpdf: () => $('fPdf').click(), importimgpages: () => $('fImgPages').click() })[a.dataset.act]();
  };
  // "More" menu: less-used actions, so the top bar fits without scrolling
  const mm = $('moreMenu'), mb = $('moreBtn');
  mb.onclick = e => {
    e.stopPropagation(); const open = mm.hidden; mm.hidden = !open; mb.setAttribute('aria-expanded', open);
    if (open) { const r = mb.getBoundingClientRect(); mm.style.top = (r.bottom + 6) + 'px'; mm.style.left = Math.max(8, Math.min(r.right - mm.offsetWidth, innerWidth - mm.offsetWidth - 8)) + 'px'; }
  };
  mm.addEventListener('click', e => { if (e.target.closest('button')) { mm.hidden = true; mb.setAttribute('aria-expanded', 'false'); } });
  $('moreTimer').onclick = () => setTimeout(() => openTimerMenu(mb), 0);
  $('moreLive').onclick = () => $('liveBtn').click();

/* ================= numbering tool bar ================= */
$('stmStyle').value = st.stampStyle; $('stmShape').value = st.stampShape;
$('stmStyle').onchange = () => { st.stampStyle = $('stmStyle').value; lsSet('np-stmstyle', st.stampStyle); setStampN(nextStampN()); };
$('stmShape').onchange = () => { st.stampShape = $('stmShape').value; lsSet('np-stmshape', st.stampShape); };
$('stmNext').onchange = () => setStampN(+$('stmNext').value);
$('stmReset').onclick = () => { setStampN(1); toast(t('The next tap places number 1.')); };

  document.addEventListener('pointerdown', e => {
    if (!mm.hidden && !e.target.closest('#moreMenu,#moreBtn')) { mm.hidden = true; mb.setAttribute('aria-expanded', 'false'); }
    if (!em.hidden && !e.target.closest('.menuwrap')) { em.hidden = true; eb.setAttribute('aria-expanded', 'false'); }
    if (!$('shapeMenu').hidden && !e.target.closest('#shapeMenu,#t-shape')) $('shapeMenu').hidden = true;
    if (!$('tableMenu').hidden && !e.target.closest('#tableMenu,#t-table')) $('tableMenu').hidden = true;
    if (!$('stickerMenu').hidden && !e.target.closest('#stickerMenu,#t-sticker')) $('stickerMenu').hidden = true;
    if (ed && !e.target.closest('#ted,.stylebar,#c,#t-dictate')) finishEdit();
  });
  $('fImage').onchange = async e => { const fs = [...e.target.files]; e.target.value = ''; for (const f of fs) await addImageFile(f); };
  $('fCamera').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    await addImageFile(f);
    const it = sel[0]; if (it && it.k === 'image') setTimeout(() => openScan(it), 300); // straighten a photographed page straight away
  };
  $('fPdf').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) importPdf(f); };
  $('fBook').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) openBookFile(f); };
  $('fImgPages').onchange = e => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) importImagePages(fs); };
  wireAudio(); wireZoom(); wireTimer(); wireScan(); buildStickers(); wireTour(); wireCmd();
  $('atrans').onclick = transcribe;
  $('ocrCopy').onclick = () => { const v = $('ocrT').value; (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(() => toast('Text copied')).catch(() => { $('ocrT').select(); toast('Press Ctrl+C to copy'); }); };
  $('langSel').value = LANG; $('langSel').onchange = e => setLang(e.target.value);
  buildPresets();
  $('ptag').onclick = () => {
    const t = prompt('Tags for page ' + (cur + 1) + ', separated by commas', (P().tags || []).join(', ')); if (t === null) return;
    P().tags = [...new Set(t.split(',').map(s => s.trim().replace(/^#/, '')).filter(Boolean))].slice(0, 20); buildPages(); dirty();
  };
  $('pfilter').onchange = buildPages;
  $('stFrom').onchange = studyCount; $('stStart').onclick = studyStart; $('stAgainAll').onclick = studyStart;
  $('stShow').onclick = () => { $('stA').hidden = false; $('stBtns1').hidden = true; $('stBtns2').hidden = false; };
  $('stAgain').onclick = () => studyAnswer(false); $('stGood').onclick = () => studyAnswer(true);
  $('stTemplate').onclick = () => { $('dStudy').close(); addTemplatePage('flashstudy'); };
  $('lvClass').onchange = () => { $('lvAuto').disabled = !$('lvClass').checked; if (!$('lvClass').checked) $('lvAuto').checked = false; };
  $('ghHist').onclick = () => { $('dCloud').close(); openHistory(); };
  $('pmark').onclick = toggleBookmark;
  $('bmsel').onchange = e => { const v = e.target.value; e.target.value = ''; if (v !== '') goto(+v); };
  $('pwOk').addEventListener('click', e => {
    const a = $('pw1').value, b = $('pw2').value;
    if (!a) { e.preventDefault(); $('pwE').textContent = 'Type the password.'; return; }
    if (!$('pw2').hidden && (a.length < 4 || a !== b)) { e.preventDefault(); $('pwE').textContent = a.length < 4 ? 'Use at least 4 characters.' : 'The two passwords are different.'; }
  });
  $('cloudBtn').onclick = () => openCloud();
  $('ghSignIn').onclick = () => ghStartSignIn(true);
  $('ghSignInAgain').onclick = () => ghStartSignIn(false);
  $('ghConnect').onclick = ghConnect; $('ghDisc').onclick = ghDisconnect; $('ghSyncBtn').onclick = () => ghSync(true);
  $('ghTok').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ghConnect(); } });
  $('ghRepo').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ghConnect(); } });
  $('liveBtn').onclick = () => { $('lvName').value = LV.name; lvUI(); $('dLive').showModal(); };
  $('lvStart').onclick = lvStart;
  $('lvJoinBtn').onclick = () => { if (LV.pending) lvJoin(LV.pending); };
  $('lvName').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); (LV.pending ? $('lvJoinBtn') : $('lvStart')).click(); } });
  $('dLive').addEventListener('close', () => { if (LV.pending && !LV.peer) { LV.pending = null; $('lvStart').hidden = false; $('lvJoinBtn').hidden = true; history.replaceState(null, '', location.pathname); } });
  $('lvCopy').onclick = () => { const v = $('lvLink').value; (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(() => toast('Invite link copied')).catch(() => { $('lvLink').select(); toast('Copy the link from the box'); }); };
  $('lvEnd').onclick = () => { lvStop(); toast('You left the live session. Your copy is kept.'); };
  $('shQuick').onclick = () => showLink(appUrl() + '#nb=' + shareZ);
  $('shGist').onclick = shareGist;
  $('vcopy').onclick = saveSharedCopy;
  $('vclose').onclick = () => { history.replaceState(null, '', location.pathname); location.reload(); };
  $('sidx').onclick = indexHandwriting;
  window.addEventListener('hashchange', () => { if (/^#(nb|gist|live)=/.test(location.hash)) location.reload(); });
  window.addEventListener('resize', () => { if (fit) setup(); else { updateView(); draw(); } });
  // The options bar can need one row for one tool and two for another. Keep it at its tallest so the page doesn't jump up and down.
  const bar = document.querySelector('.stylebar');
  if (window.ResizeObserver) {
    let tallest = 0, width = innerWidth;
    new ResizeObserver(() => {
      if (innerWidth !== width) { width = innerWidth; tallest = 0; bar.style.minHeight = ''; return; }
      if (bar.offsetHeight > tallest) { tallest = bar.offsetHeight; bar.style.minHeight = tallest + 'px'; }
    }).observe(bar);
  }
  if (window.ResizeObserver) { let lastW = 0, lastH = 0; new ResizeObserver(() => { const w = desk.clientWidth, hh = desk.clientHeight; if (w !== lastW || hh !== lastH) { const grew = w !== lastW; lastW = w; lastH = hh; if (!P()) return; if (fit && grew) setup(); else { updateView(); draw(); } } }).observe(desk); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { finishEdit(); saveNow(); } });
  window.addEventListener('pagehide', () => { finishEdit(); saveNow(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { endFast(); redraw(); });
}
function applyTheme() {
  const th = lsGet('np-theme') || 'auto';
  if (th === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', th);
  const b = $('theme'); if (b) { b.innerHTML = icon(th === 'dark' ? 'moon' : th === 'light' ? 'sun' : 'auto') + '<span>' + t('Theme') + ': ' + t({ auto: 'Automatic', light: 'Light', dark: 'Dark' }[th]) + '</span>'; }
}

/* ================= start ================= */
async function init() {
  startTranslation();
  applyTheme(); buildRail(); buildStyleBar(); wire(); applyTheme();
  if (lsGet('np-pages') === '1' || (lsGet('np-pages') === null && innerWidth > 1100)) { document.body.classList.add('show-pages'); $('togglePages').setAttribute('aria-pressed', 'true'); }
  setTool('pen'); ghStatus(GH.token ? 'ok' : '');
  let b = null;
  try {
    await DB.open();
    const id = lsGet('np-last'); if (id) b = await DB.get(id);
    if (!b) { const all = await DB.all(); b = all.sort((a, c) => c.updated - a.updated)[0]; }
  } catch (_) { toast('This browser is blocking storage, so notes will not be kept after you close the page. Use Save / Export to keep them.', null, null, 9000); }
  if (await openShared()) return;
  const firstRun = !b;
  if (b && b.lock) { loadBook(newBook('Locked')); if (!await openRecord(b)) await openNewest(b.id); }
  else loadBook(b || newBook('My notes'));
  if (firstRun) { saveNow(); if (!lsGet('np-toured')) setTimeout(() => toast('Welcome to NotePad Studio! Want a 1-minute tour?', 'Take the tour', startTour, 15000), 500); }
  const lm = location.hash.match(/^#live=([\w-]+)/); if (lm) lvInvite(lm[1]);
  if (new URLSearchParams(location.search).get('code')) await ghCallback();
  else if (GH.token && GH.repo) setTimeout(() => ghSync(), 1500);
  if (NEW_HOME && OLD_HOMES.includes(location.hostname)) {
    toast('NotePad Studio has moved to notepad.techarcanist.com. To bring your notebooks: sync them with Cloud and sign in there, or download each one (Save / Export → Download notebook file) and open it there.', 'Go to new address', () => { location.href = NEW_HOME; }, 60000);
  }
  if (window.top !== window.self) { try { window.top.location = location.href; } catch (_) { document.body.innerHTML = ''; } } // never run inside another site's frame
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => { });
}
init();

})();
