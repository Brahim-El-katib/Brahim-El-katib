import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const DATA_PATH = path.join(ROOT, 'profile', 'data', 'github.json');
const CARDS_DIR = path.join(ROOT, 'profile', 'cards');
const README_PATH = path.join(ROOT, 'README.md');

const FONT_DIR = path.join(ROOT, 'node_modules', '@fontsource', 'jetbrains-mono', 'files');

// Minimalist line-art SVG fallbacks if a slug is missing from simple-icons.
const FALLBACK_ICONS = {
  linkedin: {
    path: 'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm3.5 6.5v8M7.5 6.8v.1M11.5 17.5v-8m0 2.2c0-1.6 1.2-2.7 2.8-2.7s2.7 1.1 2.7 2.8v5.7',
    stroke: true,
  },
  css: {
    path: 'M4 3h16l-1.5 15L12 21l-6.5-3L4 3zm4.2 5.2h7.6l-.4 3.4H9l-.2 2.2 3.2 1.1 3.2-1.1.3-2.2',
    stroke: true,
  },
  css3: {
    path: 'M4 3h16l-1.5 15L12 21l-6.5-3L4 3zm4.2 5.2h7.6l-.4 3.4H9l-.2 2.2 3.2 1.1 3.2-1.1.3-2.2',
    stroke: true,
  },
  email: {
    path: 'M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zm0 1.5l8 5.5 8-5.5',
    stroke: true,
  },
  code: {
    path: 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14',
    stroke: true,
  },
};

// Crisp 5x7 bitmap font (uppercase A-Z, 0-9, space, hyphen, dot).
const PIXEL_FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

const iconLookup = new Map();
for (const value of Object.values(simpleIcons)) {
  if (value && typeof value === 'object' && value.slug && value.path) {
    iconLookup.set(value.slug.toLowerCase(), value);
  }
}

function getIcon(slug) {
  const key = String(slug || '').toLowerCase().trim();
  const candidates = [key];
  if (key === 'css') candidates.push('css3');
  if (key === 'css3') candidates.push('css');
  if (key === 'email') candidates.push('gmail');
  for (const c of candidates) {
    const found = iconLookup.get(c);
    if (found) return { path: found.path, stroke: false };
  }
  return FALLBACK_ICONS[key] ?? FALLBACK_ICONS.code;
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function shortHash(text) {
  return crypto.createHash('sha256').update(String(text)).digest('hex').slice(0, 7);
}

// Deterministic pseudo-random generator for stable visual patterns.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function formatNumber(n) {
  return new Intl.NumberFormat('en-US').format(n);
}

function formatShortDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso + 'T00:00:00Z');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function wrapText(text, maxChars) {
  const words = String(text ?? '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    if (!line) {
      line = w;
    } else if ((line + ' ' + w).length <= maxChars) {
      line += ' ' + w;
    } else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

let fontRegularBuf = null;
let fontBoldBuf = null;

async function loadBaseFonts() {
  if (fontRegularBuf && fontBoldBuf) return;
  const files = await fs.readdir(FONT_DIR);
  const regFile = files.find((f) => /latin-400-normal\.woff2$/.test(f));
  const boldFile = files.find((f) => /latin-700-normal\.woff2$/.test(f));
  if (!regFile || !boldFile) {
    throw new Error(`Could not find JetBrains Mono latin woff2 files in ${FONT_DIR}`);
  }
  fontRegularBuf = await fs.readFile(path.join(FONT_DIR, regFile));
  fontBoldBuf = await fs.readFile(path.join(FONT_DIR, boldFile));
}

async function buildFontFaceCSS(textCorpus, includeBold = true) {
  await loadBaseFonts();
  const uniqueChars = [...new Set((' ' + textCorpus + '0123456789.-+/:@(),#&').split(''))].join('');
  const subReg = await subsetFont(fontRegularBuf, uniqueChars, { targetFormat: 'woff2' });
  let css = `@font-face{font-family:'JBMono';font-weight:400;font-style:normal;src:url(data:font/woff2;base64,${subReg.toString('base64')}) format('woff2');}`;
  if (includeBold) {
    const subBold = await subsetFont(fontBoldBuf, uniqueChars, { targetFormat: 'woff2' });
    css += `@font-face{font-family:'JBMono';font-weight:700;font-style:normal;src:url(data:font/woff2;base64,${subBold.toString('base64')}) format('woff2');}`;
  }
  return css;
}

function buildSampleGitHubData() {
  const rng = mulberry32(20240719);
  const endDate = new Date();
  endDate.setUTCHours(0, 0, 0, 0);

  // Align start to the Sunday ~52 weeks earlier.
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - 364);
  startDate.setUTCDate(startDate.getUTCDate() - startDate.getUTCDay());

  const weeks = [];
  const allDays = [];
  const cursor = new Date(startDate);

  // Inject a realistic longest streak of 18 days and current streak of 5 days.
  const totalDaysEstimate = Math.floor((endDate - startDate) / 86400000) + 1;
  const longestStartIdx = Math.max(40, totalDaysEstimate - 118);
  const longestEndIdx = longestStartIdx + 17;
  const currentStartIdx = totalDaysEstimate - 5;

  let dayIdx = 0;
  let totalContributions = 0;

  while (cursor <= endDate) {
    const contributionDays = [];
    for (let dow = 0; dow < 7 && cursor <= endDate; dow++) {
      const iso = cursor.toISOString().slice(0, 10);
      let count = 0;
      if (dayIdx >= longestStartIdx && dayIdx <= longestEndIdx) {
        count = 2 + Math.floor(rng() * 8);
      } else if (dayIdx >= currentStartIdx) {
        count = 2 + Math.floor(rng() * 5);
      } else {
        const wave = Math.sin((dayIdx / totalDaysEstimate) * Math.PI * 3) * 0.14;
        const p = rng() + wave;
        if (p > 0.86) count = 6 + Math.floor(rng() * 6);
        else if (p > 0.7) count = 3 + Math.floor(rng() * 4);
        else if (p > 0.56) count = 1 + Math.floor(rng() * 2);
      }

      let level = 'NONE';
      if (count >= 8) level = 'FOURTH_QUARTILE';
      else if (count >= 5) level = 'THIRD_QUARTILE';
      else if (count >= 2) level = 'SECOND_QUARTILE';
      else if (count >= 1) level = 'FIRST_QUARTILE';

      const day = { date: iso, contributionCount: count, contributionLevel: level };
      contributionDays.push(day);
      allDays.push(day);
      totalContributions += count;
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      dayIdx += 1;
    }
    weeks.push({ contributionDays });
  }

  let longest = { length: 0, start: null, end: null };
  let run = 0;
  let runStart = null;
  for (const d of allDays) {
    if (d.contributionCount > 0) {
      if (run === 0) runStart = d.date;
      run += 1;
      if (run > longest.length) longest = { length: run, start: runStart, end: d.date };
    } else {
      run = 0;
      runStart = null;
    }
  }

  let current = { length: 0, start: null, end: null };
  let idx = allDays.length - 1;
  if (idx >= 0 && allDays[idx].contributionCount > 0) {
    const end = allDays[idx].date;
    let start = end;
    let len = 0;
    while (idx >= 0 && allDays[idx].contributionCount > 0) {
      start = allDays[idx].date;
      len += 1;
      idx -= 1;
    }
    current = { length: len, start, end };
  }

  return {
    isSample: true,
    username: 'sample',
    stats: {
      commits: Math.max(totalContributions, 342),
      prs: 18,
      issues: 14,
      stars: 26,
      repos: 12,
      followers: 24,
    },
    languages: [
      { name: 'HTML', color: '#E34C26', percent: 15 },
      { name: 'CSS', color: '#563D7C', percent: 14 },
      { name: 'JavaScript', color: '#F1E05A', percent: 14 },
      { name: 'React', color: '#61DAFB', percent: 13 },
      { name: 'PHP', color: '#4F5D95', percent: 12 },
      { name: 'MySQL', color: '#4479A1', percent: 11 },
      { name: 'Laravel', color: '#FF2D20', percent: 11 },
      { name: 'Python', color: '#3572A5', percent: 10 },
    ],
    calendar: { totalContributions, weeks },
    streaks: { longest, current },
  };
}

// Crop portrait photo tightly to the face and quantize into a 40x40 7-shade grid (0 = background).
async function buildAvatarGrid(avatarPath, gridSize = 40) {
  const img = sharp(avatarPath).rotate();
  const meta = await img.metadata();
  const w = meta.width;
  const h = meta.height;

  // Tight portrait crop centered on face (works well for standard centered headshots).
  const cropSize = Math.round(Math.min(w, h) * 0.62);
  const left = Math.max(0, Math.min(w - cropSize, Math.round(w * 0.5 - cropSize * 0.5)));
  const top = Math.max(0, Math.min(h - cropSize, Math.round(h * 0.365 - cropSize * 0.5)));

  const { data } = await sharp(avatarPath)
    .rotate()
    .extract({ left, top, width: cropSize, height: cropSize })
    .resize(gridSize, gridSize, { fit: 'cover', kernel: 'lanczos3' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const lum = new Float32Array(gridSize * gridSize);
  const sat = new Float32Array(gridSize * gridSize);
  for (let i = 0; i < gridSize * gridSize; i++) {
    const r = data[i * 3];
    const g = data[i * 3 + 1];
    const b = data[i * 3 + 2];
    lum[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    sat[i] = mx === 0 ? 0 : (mx - mn) / mx;
  }

  // Flood-fill plain light neutral background from edges so highlights inside face/eyes stay intact.
  const isBg = new Uint8Array(gridSize * gridSize);
  const queue = [];

  // Sample average border tone for slightly vignetted plain backgrounds.
  let edgeSum = 0;
  let edgeCount = 0;
  for (let x = 0; x < gridSize; x++) {
    edgeSum += lum[x];
    edgeCount += 1;
  }
  for (let y = 0; y < Math.floor(gridSize * 0.65); y++) {
    edgeSum += lum[y * gridSize] + lum[y * gridSize + gridSize - 1];
    edgeCount += 2;
  }
  const edgeMean = edgeSum / edgeCount;
  const minBgLum = Math.max(0.44, Math.min(0.66, edgeMean - 0.24));

  const tryPush = (x, y) => {
    if (x < 0 || y < 0 || x >= gridSize || y >= gridSize) return;
    const idx = y * gridSize + x;
    if (isBg[idx]) return;
    if (lum[idx] >= minBgLum && sat[idx] < 0.2) {
      isBg[idx] = 1;
      queue.push(idx);
    }
  };

  for (let x = 0; x < gridSize; x++) {
    tryPush(x, 0);
  }
  for (let y = 0; y < Math.floor(gridSize * 0.92); y++) {
    tryPush(0, y);
    tryPush(gridSize - 1, y);
  }

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    const x = idx % gridSize;
    const y = (idx - x) / gridSize;
    const refLum = lum[idx];
    const neighbors = [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1],
    ];
    for (const [nx, ny] of neighbors) {
      if (nx < 0 || ny < 0 || nx >= gridSize || ny >= gridSize) continue;
      const nIdx = ny * gridSize + nx;
      if (isBg[nIdx]) continue;
      const closeEnough = Math.abs(lum[nIdx] - refLum) < 0.12;
      if ((lum[nIdx] > 0.56 || (lum[nIdx] >= minBgLum && closeEnough)) && sat[nIdx] < 0.19) {
        isBg[nIdx] = 1;
        queue.push(nIdx);
      }
    }
  }

  // Clean stray single-pixel anti-aliased fringe dots floating next to background.
  for (let y = 1; y < gridSize - 1; y++) {
    for (let x = 1; x < gridSize - 1; x++) {
      const idx = y * gridSize + x;
      if (isBg[idx]) continue;
      const bgNeighbors =
        isBg[idx - 1] + isBg[idx + 1] + isBg[idx - gridSize] + isBg[idx + gridSize];
      if (bgNeighbors >= 2 && sat[idx] < 0.22 && lum[idx] > 0.52) {
        isBg[idx] = 1;
      }
    }
  }

  // Compute contrast stretch strictly from foreground pixels.
  const fgValues = [];
  for (let i = 0; i < lum.length; i++) {
    if (!isBg[i]) fgValues.push(lum[i]);
  }
  fgValues.sort((a, b) => a - b);
  const pLow = fgValues.length ? fgValues[Math.floor(fgValues.length * 0.03)] : 0.05;
  const pHigh = fgValues.length ? fgValues[Math.floor(fgValues.length * 0.96)] : 0.92;
  const span = Math.max(0.15, pHigh - pLow);

  const normalized = new Float32Array(gridSize * gridSize);
  for (let i = 0; i < lum.length; i++) {
    if (isBg[i]) {
      normalized[i] = -1; // empty background square
    } else {
      normalized[i] = Math.max(0, Math.min(1, (lum[i] - pLow) / span));
    }
  }

  return { gridSize, normalized, crop: { w, h, left, top, cropSize } };
}

function sampleBadge(x, y, palette, isSample) {
  if (!isSample) return '';
  return `
  <g transform="translate(${x}, ${y})">
    <rect x="0" y="0" width="98" height="22" rx="5" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
    <rect x="8" y="8" width="6" height="6" rx="1.5" fill="${palette.squares[3]}"/>
    <text x="20" y="15" font-family="JBMono, monospace" font-size="10.5" font-weight="700" fill="${palette.muted}">Sample data</text>
  </g>`;
}

function svgShell({ width, height, title, palette, fontCss, extraStyles, body }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <style>
    ${fontCss}
    * { box-sizing: border-box; }
    text { font-family: 'JBMono', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    ${extraStyles}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
        opacity: 1 !important;
        transform: none !important;
      }
    }
  </style>
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="18" fill="${palette.bg}" stroke="${palette.border}" stroke-width="2"/>
  ${body}
</svg>
`;
}

// ---------- CARD 1: HEADER (1280 x 420) ----------
async function renderHeader(config, avatar, mode) {
  const palette = config.theme[mode];
  const width = 1280;
  const height = 420;
  const textCorpus = `${config.shortName} ${config.role} ${config.location} @${config.username} profile / header`;
  const fontCss = await buildFontFaceCSS(textCorpus, true);

  // Left: 40x40 face avatar grid in 7 shades.
  const gs = avatar.gridSize;
  const cell = 8;
  const gap = 1;
  const step = cell + gap; // 9px -> 39*9+8 = 359px
  const avX = 48;
  const avY = 30;
  const shades = palette.avatarShades; // 7 shades (index 0..6)

  const avatarRects = [];
  for (let y = 0; y < gs; y++) {
    for (let x = 0; x < gs; x++) {
      const val = avatar.normalized[y * gs + x];
      let color;
      let isEmpty = false;
      if (val < 0) {
        isEmpty = true;
        color = palette.squares[0];
      } else {
        // Flip luminance mapping so face reads naturally in both Light and Dark mode.
        const tone = mode === 'light' ? 1 - val : val;
        const idx = 1 + Math.min(5, Math.floor(tone * 5.999));
        color = shades[idx];
      }
      const rx = avX + x * step;
      const ry = avY + y * step;
      const delay = ((x * 0.02 + y * 0.025) % 1.45).toFixed(2);
      const cls = isEmpty ? 'av-bg' : 'av-px';
      const op = isEmpty ? (mode === 'light' ? '0.45' : '0.35') : '1';
      avatarRects.push(
        `<rect class="${cls}" x="${rx}" y="${ry}" width="${cell}" height="${cell}" rx="2" fill="${color}" fill-opacity="${op}" style="animation-delay:${delay}s;transform-origin:${rx + cell / 2}px ${ry + cell / 2}px"/>`
      );
    }
  }

  // Bold, ultra-legible 5x7 matrix glyphs (clean open counters & clear diagonals).
  const NAME_GLYPHS = {
    ...PIXEL_FONT_5X7,
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
    H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
    M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
    R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  };

  // Right: crisp 5x7 pixel font short name with quiet 1-cell halo so every letter reads clearly.
  const nameUpper = String(config.shortName || 'DEV').toUpperCase().slice(0, 8);
  const letterGap = 2;
  const wordCols = nameUpper.length * (5 + letterGap) - letterGap;
  const gridCols = Math.max(wordCols + 6, 46);
  const gridRows = 11;
  const nameStartCol = Math.floor((gridCols - wordCols) / 2);
  const nameStartRow = 2;

  const litSet = new Set();
  for (let i = 0; i < nameUpper.length; i++) {
    const ch = nameUpper[i];
    const glyph = NAME_GLYPHS[ch] ?? NAME_GLYPHS[' '];
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (glyph[r][c] === '1') {
          litSet.add(`${nameStartCol + i * (5 + letterGap) + c},${nameStartRow + r}`);
        }
      }
    }
  }

  // Quiet halo around lit pixels so background noise never blends into the letters.
  const haloSet = new Set();
  for (const key of litSet) {
    const [kc, kr] = key.split(',').map(Number);
    for (let dc = -1; dc <= 1; dc++) {
      for (let dr = -1; dr <= 1; dr++) {
        const nk = `${kc + dc},${kr + dr}`;
        if (!litSet.has(nk)) haloSet.add(nk);
      }
    }
  }

  const maxGridWidth = 768;
  const nGap = 3;
  const nCell = Math.floor((maxGridWidth - (gridCols - 1) * nGap) / gridCols);
  const nStep = nCell + nGap;
  const totalNameW = gridCols * nStep - nGap;
  const gridX = 456 + Math.floor((maxGridWidth - totalNameW) / 2);
  const gridY = 66;

  const rng = mulberry32(421337);
  const nameRects = [];
  for (let c = 0; c < gridCols; c++) {
    for (let r = 0; r < gridRows; r++) {
      const x = gridX + c * nStep;
      const y = gridY + r * nStep;
      const key = `${c},${r}`;
      const isLit = litSet.has(key);
      if (isLit) {
        const d = (0.35 + c * 0.032 + r * 0.012).toFixed(2);
        nameRects.push(
          `<rect class="nm-lit" x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="3" fill="${mode === 'light' ? '#B90D12' : '#FF5A5E'}" style="animation-delay:${d}s;transform-origin:${x + nCell / 2}px ${y + nCell / 2}px"/>`
        );
      } else if (haloSet.has(key)) {
        // Empty quiet ring around letters for crisp contrast.
        nameRects.push(
          `<rect x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="3" fill="${palette.squares[0]}" fill-opacity="${mode === 'light' ? '0.45' : '0.5'}"/>`
        );
      } else {
        const rv = rng();
        const lvl = rv > 0.85 ? 1 : 0;
        const d = (rng() * 0.5).toFixed(2);
        nameRects.push(
          `<rect class="nm-bg" x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="3" fill="${palette.squares[lvl]}" fill-opacity="${lvl === 0 ? '0.5' : '0.65'}" style="animation-delay:${d}s"/>`
        );
      }
    }
  }

  const infoY = gridY + gridRows * nStep + 48;
  const extraStyles = `
    .av-px {
      animation: avPop 12s cubic-bezier(.2,.8,.2,1) infinite backwards;
    }
    .av-bg {
      animation: avBg 12s ease-in-out infinite backwards;
    }
    @keyframes avPop {
      0% { opacity: 0; transform: scale(0.2); }
      10% { opacity: 1; transform: scale(1.06); }
      14% { opacity: 1; transform: scale(1); }
      78% { opacity: 1; transform: scale(1); }
      88% { opacity: 0; transform: scale(0.35); }
      100% { opacity: 0; transform: scale(0.2); }
    }
    @keyframes avBg {
      0% { opacity: 0; }
      12% { opacity: 1; }
      78% { opacity: 1; }
      90% { opacity: 0; }
      100% { opacity: 0; }
    }
    .nm-bg {
      animation: nmBg 12s ease-in-out infinite backwards;
    }
    @keyframes nmBg {
      0% { opacity: 0.25; }
      8% { opacity: 1; }
      78% { opacity: 0.85; }
      88% { opacity: 0.15; }
      100% { opacity: 0.25; }
    }
    .nm-lit {
      animation: nmLit 12s ease-in-out infinite backwards;
    }
    @keyframes nmLit {
      0% { fill: ${palette.squares[1]}; opacity: 0.45; transform: scale(0.75); }
      12% { fill: ${mode === 'light' ? '#C10E13' : '#FF5A5E'}; opacity: 1; transform: scale(1.08); }
      18% { fill: ${mode === 'light' ? '#C10E13' : '#FF5A5E'}; opacity: 1; transform: scale(1); }
      38% { fill: ${mode === 'light' ? '#C10E13' : '#FF5A5E'}; opacity: 1; transform: scale(1); }
      44% { fill: ${mode === 'light' ? '#FF5E57' : '#FFF1EE'}; opacity: 1; transform: scale(1.08); }
      52% { fill: ${mode === 'light' ? '#A40B10' : '#FF474C'}; opacity: 1; transform: scale(1); }
      78% { fill: ${mode === 'light' ? '#A40B10' : '#FF474C'}; opacity: 1; transform: scale(1); }
      88% { fill: ${palette.squares[1]}; opacity: 0.2; transform: scale(0.6); }
      100% { fill: ${palette.squares[1]}; opacity: 0.45; transform: scale(0.75); }
    }
    .hdr-meta {
      animation: fadeHold 12s ease-in-out infinite backwards;
    }
    @keyframes fadeHold {
      0% { opacity: 0; transform: translateY(8px); }
      14% { opacity: 1; transform: translateY(0); }
      80% { opacity: 1; transform: translateY(0); }
      90% { opacity: 0; transform: translateY(-4px); }
      100% { opacity: 0; transform: translateY(8px); }
    }
  `;

  const body = `
    <rect x="${avX - 10}" y="${avY - 10}" width="${gs * step + 19}" height="${gs * step + 19}" rx="12" fill="none" stroke="${palette.border}" stroke-width="1.5"/>
    <g>${avatarRects.join('')}</g>

    <g transform="translate(${gridX}, 34)">
      <rect x="0" y="2" width="10" height="10" rx="2" fill="${palette.squares[3]}"/>
      <rect x="14" y="2" width="10" height="10" rx="2" fill="${palette.squares[2]}"/>
      <rect x="28" y="2" width="10" height="10" rx="2" fill="${palette.squares[1]}"/>
      <text x="48" y="11" font-size="13" font-weight="700" fill="${palette.muted}">@${esc(config.username)}</text>
    </g>

    <g>${nameRects.join('')}</g>

    <g class="hdr-meta" style="animation-delay:0.55s">
      <text x="${gridX}" y="${infoY}" font-size="25" font-weight="700" fill="${palette.text}">${esc(config.role)}</text>
      <g transform="translate(${gridX}, ${infoY + 26})">
        <rect x="0" y="-11" width="11" height="11" rx="2.5" fill="${palette.squares[3]}"/>
        <text x="20" y="0" font-size="16" font-weight="400" fill="${palette.muted}">${esc(config.location)}</text>
      </g>
    </g>
  `;

  return svgShell({
    width,
    height,
    title: `${config.shortName} — ${config.role} in ${config.location}`,
    palette,
    fontCss,
    extraStyles,
    body,
  });
}

// ---------- CARD 2: ABOUT (git log --graph, 1280 x 300) ----------
async function renderAbout(config, mode) {
  const palette = config.theme[mode];
  const width = 1280;
  const height = 300;
  const commits = config.about.slice(0, 4).map((entry) => ({
    ...entry,
    hash: shortHash(`${entry.when}|${entry.message}`),
  }));

  const corpus = `$ git log --graph --oneline (HEAD -> main) ` + commits.map((c) => `${c.hash} ${c.when} ${c.message}`).join(' ');
  const fontCss = await buildFontFaceCSS(corpus, true);

  const rowStartY = 98;
  const rowGap = 52;
  const lineX = 64;
  const lineTop = rowStartY;
  const lineBottom = rowStartY + (commits.length - 1) * rowGap;
  const lineLen = lineBottom - lineTop;

  const rows = commits
    .map((c, idx) => {
      const y = rowStartY + idx * rowGap;
      const delay = (0.35 + idx * 0.28).toFixed(2);
      const isHead = idx === 0;
      const nodeFill = isHead ? palette.squares[3] : palette.bg;
      const nodeStroke = isHead ? palette.squares[4] : palette.squares[3];
      const msgColor = isHead ? palette.text : palette.text;
      const headBadge = isHead
        ? `<g transform="translate(194, -15)">
             <rect x="0" y="0" width="110" height="24" rx="5" fill="${palette.squares[0]}" stroke="${palette.squares[3]}" stroke-width="1.2"/>
             <text x="55" y="16" font-size="11.5" font-weight="700" fill="${palette.squares[4]}" text-anchor="middle">HEAD -&gt; main</text>
           </g>`
        : '';
      const msgX = isHead ? 320 : 194;
      return `
      <g transform="translate(0, ${y})">
        <g class="gl-row" style="animation-delay:${delay}s">
          <rect x="${lineX - 7}" y="-7" width="14" height="14" rx="3.5" fill="${nodeFill}" stroke="${nodeStroke}" stroke-width="2.2"/>
          <text x="96" y="5" font-size="16" font-weight="700" fill="${palette.squares[mode === 'light' ? 3 : 4]}">${esc(c.hash)}</text>
          ${headBadge}
          <text x="${msgX}" y="5" font-size="16" font-weight="400" fill="${msgColor}">${esc(c.message)}</text>
          <text x="${width - 48}" y="5" font-size="14" font-weight="700" fill="${palette.muted}" text-anchor="end">${esc(c.when)}</text>
        </g>
      </g>`;
    })
    .join('');

  const extraStyles = `
    .gl-line {
      stroke-dasharray: ${lineLen};
      stroke-dashoffset: 0;
      animation: drawLine 11s ease-in-out infinite backwards;
    }
    @keyframes drawLine {
      0% { stroke-dashoffset: ${lineLen}; opacity: 0.3; }
      14% { stroke-dashoffset: 0; opacity: 1; }
      80% { stroke-dashoffset: 0; opacity: 1; }
      90% { stroke-dashoffset: ${lineLen}; opacity: 0.1; }
      100% { stroke-dashoffset: ${lineLen}; opacity: 0.3; }
    }
    .gl-row {
      animation: rowIn 11s cubic-bezier(.2,.8,.2,1) infinite backwards;
    }
    @keyframes rowIn {
      0% { opacity: 0; transform: translate(-10px, 0); }
      10% { opacity: 1; transform: translate(0, 0); }
      80% { opacity: 1; transform: translate(0, 0); }
      90% { opacity: 0; transform: translate(6px, 0); }
      100% { opacity: 0; transform: translate(-10px, 0); }
    }
  `;

  const body = `
    <g transform="translate(48, 36)">
      <rect x="0" y="-12" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
      <text x="22" y="-1" font-size="15" font-weight="700" fill="${palette.muted}">$ git log --graph --oneline</text>
      <line x1="0" y1="16" x2="${width - 96}" y2="16" stroke="${palette.border}" stroke-width="1.5"/>
    </g>
    <line class="gl-line" x1="${lineX}" y1="${lineTop}" x2="${lineX}" y2="${lineBottom}" stroke="${palette.squares[2]}" stroke-width="3" stroke-linecap="round"/>
    ${rows}
  `;

  return svgShell({
    width,
    height,
    title: `About ${config.username} — git log`,
    palette,
    fontCss,
    extraStyles,
    body,
  });
}

// ---------- CARD 3: STACK (1280 x 352, 8 tiles per row) ----------
async function renderStack(config, mode) {
  const palette = config.theme[mode];
  const width = 1280;
  const cols = 8;
  const items = config.stack.slice(0, 16);
  const rowsCount = Math.ceil(items.length / cols);
  const tileW = 134;
  const tileH = 112;
  const gapX = 16;
  const gapY = 16;
  const padX = 48;
  const topY = 74;
  const height = topY + rowsCount * tileH + (rowsCount - 1) * gapY + 34;

  const corpus = `Tech Stack ${items.length} tools ` + items.map((s) => s.name).join(' ');
  const fontCss = await buildFontFaceCSS(corpus, true);

  const tiles = [];
  const totalSlots = rowsCount * cols;
  for (let i = 0; i < totalSlots; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = padX + col * (tileW + gapX);
    const y = topY + row * (tileH + gapY);
    const delay = (0.12 + i * 0.085).toFixed(2);
    const cx = x + tileW / 2;

    if (i < items.length) {
      const item = items[i];
      const icon = getIcon(item.icon);
      const iconMarkup = icon.stroke
        ? `<path d="${icon.path}" fill="none" stroke="${palette.text}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
        : `<path d="${icon.path}" fill="${palette.text}"/>`;
      const accent = palette.squares[1 + ((i + row) % 3)];
      tiles.push(`
      <g class="st-tile" style="animation-delay:${delay}s;transform-origin:${cx}px ${y + tileH / 2}px">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1.5"/>
        <rect x="${x + tileW - 18}" y="${y + 10}" width="8" height="8" rx="2" fill="${accent}"/>
        <svg x="${x + (tileW - 38) / 2}" y="${y + 22}" width="38" height="38" viewBox="0 0 24 24">
          ${iconMarkup}
        </svg>
        <text x="${cx}" y="${y + 88}" font-size="13.5" font-weight="700" fill="${palette.text}" text-anchor="middle">${esc(item.name)}</text>
      </g>`);
    } else {
      // Subtle empty slot keeping the contribution-grid rhythm balanced.
      tiles.push(`
      <rect class="st-empty" x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="none" stroke="${palette.border}" stroke-width="1.2" stroke-dasharray="5 5" style="animation-delay:${delay}s"/>`);
    }
  }

  const extraStyles = `
    .st-tile {
      animation: tileFlip 12s cubic-bezier(.2,.8,.2,1) infinite backwards;
    }
    @keyframes tileFlip {
      0% { opacity: 0; transform: scaleX(0.08); }
      8% { opacity: 1; transform: scaleX(1.04); }
      11% { opacity: 1; transform: scaleX(1); }
      78% { opacity: 1; transform: scaleX(1); }
      88% { opacity: 0; transform: scaleX(0.08); }
      100% { opacity: 0; transform: scaleX(0.08); }
    }
    .st-empty {
      animation: emptyFade 12s ease-in-out infinite backwards;
    }
    @keyframes emptyFade {
      0% { opacity: 0; }
      12% { opacity: 0.55; }
      78% { opacity: 0.55; }
      88% { opacity: 0; }
      100% { opacity: 0; }
    }
  `;

  const body = `
    <g transform="translate(${padX}, 38)">
      <rect x="0" y="-12" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
      <text x="22" y="-1" font-size="16" font-weight="700" fill="${palette.text}">Tech Stack</text>
      <text x="${width - padX * 2}" y="-1" font-size="13" font-weight="400" fill="${palette.muted}" text-anchor="end">${items.length} tools</text>
    </g>
    ${tiles.join('')}
  `;

  return svgShell({
    width,
    height,
    title: `Tech Stack — ${items.map((i) => i.name).join(', ')}`,
    palette,
    fontCss,
    extraStyles,
    body,
  });
}

// ---------- CARD 4: STATS (630 x 370, logarithmic block towers) ----------
async function renderStats(config, data, mode) {
  const palette = config.theme[mode];
  const width = 630;
  const height = 370;
  const metrics = [
    { label: 'Commits', value: data.stats.commits },
    { label: 'PRs', value: data.stats.prs },
    { label: 'Issues', value: data.stats.issues },
    { label: 'Stars', value: data.stats.stars },
    { label: 'Repos', value: data.stats.repos },
  ];

  const corpus = `GitHub Stats Sample data ` + metrics.map((m) => `${m.label} ${formatNumber(m.value)}`).join(' ');
  const fontCss = await buildFontFaceCSS(corpus, true);

  // Logarithmic scale so smaller metrics stay clearly visible.
  const maxLog = Math.max(...metrics.map((m) => Math.log10(m.value + 1)), 1);
  const maxBlocks = 14;
  const baseY = 304;
  const blockW = 64;
  const blockH = 12;
  const blockGap = 3;
  const colGap = 40;
  const startX = (width - (metrics.length * blockW + (metrics.length - 1) * colGap)) / 2;

  const towers = metrics
    .map((m, mi) => {
      const blocks = m.value <= 0 ? 1 : Math.max(2, Math.round((Math.log10(m.value + 1) / maxLog) * maxBlocks));
      const x = startX + mi * (blockW + colGap);
      const cx = x + blockW / 2;
      const rects = [];
      for (let b = 0; b < blocks; b++) {
        const y = baseY - (b + 1) * blockH - b * blockGap;
        const ratio = b / Math.max(blocks - 1, 1);
        const shadeIdx = Math.min(4, Math.max(1, 1 + Math.round(ratio * 3)));
        const delay = (0.1 + mi * 0.14 + b * 0.045).toFixed(2);
        rects.push(
          `<rect class="blk" x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="3" fill="${palette.squares[shadeIdx]}" style="animation-delay:${delay}s"/>`
        );
      }
      const numY = baseY - blocks * (blockH + blockGap) - 10;
      const numDelay = (0.18 + mi * 0.14 + blocks * 0.045).toFixed(2);
      return `
      <g>
        ${rects.join('')}
        <text class="stat-num" x="${cx}" y="${numY}" font-size="18" font-weight="700" fill="${palette.text}" text-anchor="middle" style="animation-delay:${numDelay}s">${esc(formatNumber(m.value))}</text>
        <text x="${cx}" y="${baseY + 26}" font-size="13" font-weight="700" fill="${palette.muted}" text-anchor="middle">${esc(m.label)}</text>
      </g>`;
    })
    .join('');

  const extraStyles = `
    .blk {
      animation: blkDrop 12s cubic-bezier(.22,.9,.3,1) infinite backwards;
    }
    @keyframes blkDrop {
      0% { opacity: 0; transform: translateY(-28px); }
      9% { opacity: 1; transform: translateY(0); }
      78% { opacity: 1; transform: translateY(0); }
      88% { opacity: 0; transform: translateY(14px); }
      100% { opacity: 0; transform: translateY(-28px); }
    }
    .stat-num {
      animation: numPop 12s ease-in-out infinite backwards;
    }
    @keyframes numPop {
      0% { opacity: 0; transform: translateY(-8px); }
      10% { opacity: 1; transform: translateY(0); }
      78% { opacity: 1; transform: translateY(0); }
      88% { opacity: 0; transform: translateY(-4px); }
      100% { opacity: 0; transform: translateY(-8px); }
    }
  `;

  const body = `
    <g transform="translate(36, 38)">
      <rect x="0" y="-12" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
      <text x="22" y="-1" font-size="16" font-weight="700" fill="${palette.text}">GitHub Stats</text>
    </g>
    ${sampleBadge(width - 134, 20, palette, data.isSample)}
    <line x1="36" y1="${baseY + 2}" x2="${width - 36}" y2="${baseY + 2}" stroke="${palette.border}" stroke-width="1.5"/>
    ${towers}
  `;

  return svgShell({
    width,
    height,
    title: `GitHub Stats for ${config.username}`,
    palette,
    fontCss,
    extraStyles,
    body,
  });
}

// ---------- CARD 5: LANGUAGES (630 x 370, 10x10 1% grid) ----------
function allocateHundred(langs) {
  const top = langs.slice(0, 8);
  const totalPct = top.reduce((s, l) => s + l.percent, 0) || 1;
  const scaled = top.map((l) => ({
    ...l,
    exact: (l.percent / totalPct) * 100,
    count: Math.floor((l.percent / totalPct) * 100),
  }));
  let remainder = 100 - scaled.reduce((s, l) => s + l.count, 0);
  const order = [...scaled].sort((a, b) => (b.exact - b.count) - (a.exact - a.count));
  for (let i = 0; i < remainder; i++) {
    order[i % order.length].count += 1;
  }
  return scaled.filter((l) => l.count > 0);
}

async function renderLanguages(config, data, mode) {
  const palette = config.theme[mode];
  const width = 630;
  const height = 370;
  const langs = allocateHundred(data.languages);
  const corpus = `Languages 1 square = 1% Sample data ` + langs.map((l) => `${l.name} ${l.count}%`).join(' ');
  const fontCss = await buildFontFaceCSS(corpus, true);

  // Use harmonious shade ramp derived from the active theme + clear visual contrast (supports up to 8 items).
  const langPalette = mode === 'light'
    ? ['#7F070B', '#A80D12', '#E1141A', '#E8534E', '#F08A80', '#F4B0A8', '#D9B8B2', '#B99C97']
    : ['#FF7B7E', '#FF4D52', '#E1141A', '#BD161C', '#96171C', '#741C21', '#5A2B2E', '#412527'];

  const cellColors = [];
  langs.forEach((l, li) => {
    const color = langPalette[li % langPalette.length];
    l.renderColor = color;
    for (let k = 0; k < l.count; k++) cellColors.push(color);
  });

  const gridX = 40;
  const gridY = 82;
  const cell = 21;
  const gap = 4;
  const step = cell + gap;

  const rects = [];
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gridX + c * step;
    const y = gridY + r * step;
    const delay = (0.08 + i * 0.018).toFixed(2);
    rects.push(
      `<rect class="lg-sq" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="4" fill="${cellColors[i] ?? palette.squares[0]}" style="animation-delay:${delay}s;transform-origin:${x + cell / 2}px ${y + cell / 2}px"/>`
    );
  }

  const legendX = 324;
  const compact = langs.length > 5;
  const legendStartY = compact ? 92 : 104;
  const legendStep = compact ? 32 : 44;
  const lineOffset = compact ? 11 : 16;
  const labelSize = compact ? 14 : 16;
  const pctSize = compact ? 13.5 : 15;
  const swatchSize = compact ? 13 : 16;
  const legend = langs
    .map((l, i) => {
      const y = legendStartY + i * legendStep;
      const delay = (0.35 + i * 0.1).toFixed(2);
      return `
      <g transform="translate(${legendX}, ${y})">
        <g class="lg-item" style="animation-delay:${delay}s">
          <rect x="0" y="${compact ? -10 : -12}" width="${swatchSize}" height="${swatchSize}" rx="3.5" fill="${l.renderColor}"/>
          <text x="${swatchSize + 12}" y="1" font-size="${labelSize}" font-weight="700" fill="${palette.text}">${esc(l.name)}</text>
          <text x="${width - legendX - 40}" y="1" font-size="${pctSize}" font-weight="700" fill="${palette.muted}" text-anchor="end">${l.count}%</text>
          <line x1="0" y1="${lineOffset}" x2="${width - legendX - 40}" y2="${lineOffset}" stroke="${palette.border}" stroke-width="1"/>
        </g>
      </g>`;
    })
    .join('');

  const extraStyles = `
    .lg-sq {
      animation: sqFill 12s cubic-bezier(.2,.8,.2,1) infinite backwards;
    }
    @keyframes sqFill {
      0% { opacity: 0; transform: scale(0.25); }
      7% { opacity: 1; transform: scale(1.06); }
      10% { opacity: 1; transform: scale(1); }
      78% { opacity: 1; transform: scale(1); }
      88% { opacity: 0; transform: scale(0.35); }
      100% { opacity: 0; transform: scale(0.25); }
    }
    .lg-item {
      animation: fadeItem 12s ease-in-out infinite backwards;
    }
    @keyframes fadeItem {
      0% { opacity: 0; transform: translate(8px, 0); }
      10% { opacity: 1; transform: translate(0, 0); }
      78% { opacity: 1; transform: translate(0, 0); }
      88% { opacity: 0; transform: translate(6px, 0); }
      100% { opacity: 0; transform: translate(8px, 0); }
    }
  `;

  const body = `
    <g transform="translate(36, 38)">
      <rect x="0" y="-12" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
      <text x="22" y="-1" font-size="16" font-weight="700" fill="${palette.text}">Languages</text>
    </g>
    ${sampleBadge(width - 134, 20, palette, data.isSample)}
    <g>${rects.join('')}</g>
    <text x="${gridX}" y="${gridY + 10 * step + 18}" font-size="12" font-weight="400" fill="${palette.muted}">1 square = 1% of code</text>
    ${legend}
  `;

  return svgShell({
    width,
    height,
    title: `Top Languages for ${config.username}`,
    palette,
    fontCss,
    extraStyles,
    body,
  });
}

// ---------- CARD 6: STREAK (1280 x 330, full-year calendar + stats) ----------
function levelToIndex(level) {
  switch (level) {
    case 'FIRST_QUARTILE':
      return 1;
    case 'SECOND_QUARTILE':
      return 2;
    case 'THIRD_QUARTILE':
      return 3;
    case 'FOURTH_QUARTILE':
      return 4;
    default:
      return 0;
  }
}

async function renderStreak(config, data, mode) {
  const palette = config.theme[mode];
  const width = 1280;
  const height = 330;

  const { totalContributions, weeks } = data.calendar;
  const { longest, current } = data.streaks;

  const longestRange = `${formatShortDate(longest.start)} - ${formatShortDate(longest.end)}`;
  const currentRange = current.length > 0 ? `${formatShortDate(current.start)} - ${formatShortDate(current.end)}` : 'No active streak';
  const corpus = `Contribution Streak Total Contributions Current Longest days Less More Sample data ${totalContributions} ${longest.length} ${current.length} ${longestRange} ${currentRange}`;
  const fontCss = await buildFontFaceCSS(corpus, true);

  const cell = 13;
  const gap = 3;
  const step = cell + gap;
  const calX = 48;
  const calY = 92;

  const shownWeeks = weeks.slice(-53);
  const longestDates = [];
  for (const w of shownWeeks) {
    for (const d of w.contributionDays) {
      if (longest.start && longest.end && d.date >= longest.start && d.date <= longest.end) {
        longestDates.push(d.date);
      }
    }
  }
  const longestIndexMap = new Map(longestDates.map((d, i) => [d, i]));

  const calRects = [];
  shownWeeks.forEach((w, wi) => {
    w.contributionDays.forEach((d, di) => {
      const x = calX + wi * step;
      const y = calY + di * step;
      const lvl = levelToIndex(d.contributionLevel);
      const streakPos = longestIndexMap.get(d.date);
      if (streakPos !== undefined) {
        const delay = (0.3 + streakPos * 0.08).toFixed(2);
        calRects.push(
          `<rect class="sk-hit" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.5" fill="${palette.squares[Math.max(3, lvl)]}" stroke="${palette.squares[4]}" stroke-width="1.2" style="animation-delay:${delay}s;transform-origin:${x + cell / 2}px ${y + cell / 2}px"/>`
        );
      } else {
        const delay = (0.04 + wi * 0.012).toFixed(2);
        calRects.push(
          `<rect class="sk-day" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.5" fill="${palette.squares[lvl]}" style="animation-delay:${delay}s"/>`
        );
      }
    });
  });

  // Legend row under calendar.
  const legY = calY + 7 * step + 28;
  const legendSwatches = palette.squares
    .map((c, i) => `<rect x="${42 + i * 16}" y="-10" width="12" height="12" rx="2.5" fill="${c}"/>`)
    .join('');

  // Right stats column.
  const statsX = 936;
  const panelW = width - statsX - 44;
  const extraStyles = `
    .sk-day {
      animation: skFade 13s ease-in-out infinite backwards;
    }
    @keyframes skFade {
      0% { opacity: 0.15; }
      8% { opacity: 1; }
      80% { opacity: 1; }
      90% { opacity: 0.15; }
      100% { opacity: 0.15; }
    }
    .sk-hit {
      animation: skLight 13s ease-in-out infinite backwards;
    }
    @keyframes skLight {
      0% { opacity: 0.25; fill: ${palette.squares[1]}; transform: scale(0.7); }
      10% { opacity: 1; fill: ${palette.squares[4]}; transform: scale(1.16); }
      15% { opacity: 1; fill: ${palette.squares[3]}; transform: scale(1); }
      80% { opacity: 1; fill: ${palette.squares[3]}; transform: scale(1); }
      90% { opacity: 0.2; fill: ${palette.squares[1]}; transform: scale(0.7); }
      100% { opacity: 0.25; fill: ${palette.squares[1]}; transform: scale(0.7); }
    }
  `;

  const body = `
    <g transform="translate(48, 38)">
      <rect x="0" y="-12" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
      <text x="22" y="-1" font-size="16" font-weight="700" fill="${palette.text}">Contribution Streak</text>
    </g>
    ${sampleBadge(width - 138, 20, palette, data.isSample)}
    <g>${calRects.join('')}</g>

    <g transform="translate(${calX}, ${legY})">
      <text x="0" y="0" font-size="12" fill="${palette.muted}">Less</text>
      ${legendSwatches}
      <text x="128" y="0" font-size="12" fill="${palette.muted}">More</text>
      <rect x="190" y="-10" width="12" height="12" rx="2.5" fill="${palette.squares[3]}" stroke="${palette.squares[4]}" stroke-width="1.2"/>
      <text x="210" y="0" font-size="12" fill="${palette.muted}">Longest streak</text>
    </g>

    <g transform="translate(${statsX}, 74)">
      <rect x="0" y="0" width="${panelW}" height="64" rx="10" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1.2"/>
      <text x="18" y="24" font-size="11.5" font-weight="700" fill="${palette.muted}">TOTAL CONTRIBUTIONS</text>
      <text x="18" y="50" font-size="22" font-weight="700" fill="${palette.text}">${esc(formatNumber(totalContributions))}</text>

      <rect x="0" y="76" width="${panelW}" height="74" rx="10" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1.2"/>
      <text x="18" y="99" font-size="11.5" font-weight="700" fill="${palette.muted}">CURRENT STREAK</text>
      <text x="18" y="123" font-size="20" font-weight="700" fill="${palette.text}">${current.length} days</text>
      <text x="18" y="140" font-size="11" fill="${palette.muted}">${esc(currentRange)}</text>

      <rect x="0" y="162" width="${panelW}" height="74" rx="10" fill="${palette.squares[0]}" stroke="${palette.squares[3]}" stroke-width="1.5"/>
      <text x="18" y="185" font-size="11.5" font-weight="700" fill="${palette.squares[4]}">LONGEST STREAK</text>
      <text x="18" y="209" font-size="20" font-weight="700" fill="${palette.text}">${longest.length} days</text>
      <text x="18" y="226" font-size="11" fill="${palette.muted}">${esc(longestRange)}</text>
    </g>
  `;

  return svgShell({
    width,
    height,
    title: `Contribution Streak for ${config.username}`,
    palette,
    fontCss,
    extraStyles,
    body,
  });
}

// ---------- CARD 7: PROJECTS HEADING + 4 CLICKABLE CARDS ----------
async function renderProjectsHeading(config, mode) {
  const palette = config.theme[mode];
  const width = 1280;
  const height = 84;
  const corpus = `Featured Projects ${config.projects.length} selected builds`;
  const fontCss = await buildFontFaceCSS(corpus, true);

  const squares = [0, 1, 2, 3, 4]
    .map((i) => {
      const d = (0.1 + i * 0.1).toFixed(2);
      return `<rect class="ph-sq" x="${48 + i * 16}" y="35" width="12" height="12" rx="3" fill="${palette.squares[i]}" style="animation-delay:${d}s"/>`;
    })
    .join('');

  const extraStyles = `
    .ph-sq { animation: phPulse 10s ease-in-out infinite backwards; }
    @keyframes phPulse {
      0% { opacity: 0.2; transform: scale(0.5); }
      10% { opacity: 1; transform: scale(1); }
      80% { opacity: 1; transform: scale(1); }
      92% { opacity: 0.25; transform: scale(0.6); }
      100% { opacity: 0.2; transform: scale(0.5); }
    }
  `;

  const body = `
    ${squares}
    <text x="142" y="47" font-size="20" font-weight="700" fill="${palette.text}">Featured Projects</text>
    <text x="${width - 48}" y="46" font-size="13" font-weight="400" fill="${palette.muted}" text-anchor="end">${config.projects.length} selected builds</text>
  `;

  return svgShell({
    width,
    height,
    title: 'Featured Projects',
    palette,
    fontCss,
    extraStyles,
    body,
  });
}

async function renderProjectCard(config, project, index, mode) {
  const palette = config.theme[mode];
  const width = 630;
  const height = 210;
  const descLines = wrapText(project.description, 46).slice(0, 2);
  const tags = (project.tags ?? []).slice(0, 3);
  const corpus = `${project.name} ${descLines.join(' ')} ${project.language} ${tags.join(' ')}`;
  const fontCss = await buildFontFaceCSS(corpus, true);

  let tagX = 36;
  const tagNodes = tags
    .map((tag, ti) => {
      const tw = Math.max(58, Math.round(tag.length * 8.4 + 24));
      const node = `
      <g transform="translate(${tagX}, 152)">
        <rect x="0" y="0" width="${tw}" height="26" rx="6" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
        <text x="${tw / 2}" y="17" font-size="12" font-weight="700" fill="${palette.muted}" text-anchor="middle">${esc(tag)}</text>
      </g>`;
      tagX += tw + 10;
      return node;
    })
    .join('');

  const accentSquares = [0, 1, 2]
    .map((i) => {
      const d = (0.15 + index * 0.12 + i * 0.08).toFixed(2);
      return `<rect class="pj-sq" x="${width - 80 + i * 16}" y="30" width="11" height="11" rx="2.5" fill="${palette.squares[i + 2]}" style="animation-delay:${d}s"/>`;
    })
    .join('');

  const descMarkup = descLines
    .map((line, li) => `<text x="36" y="${92 + li * 23}" font-size="15" font-weight="400" fill="${palette.muted}">${esc(line)}</text>`)
    .join('');

  const extraStyles = `
    .pj-body { animation: pjIn 11s ease-in-out infinite backwards; }
    .pj-sq { animation: pjSq 11s ease-in-out infinite backwards; }
    @keyframes pjIn {
      0% { opacity: 0; transform: translateY(8px); }
      10% { opacity: 1; transform: translateY(0); }
      80% { opacity: 1; transform: translateY(0); }
      90% { opacity: 0; transform: translateY(-5px); }
      100% { opacity: 0; transform: translateY(8px); }
    }
    @keyframes pjSq {
      0% { opacity: 0; transform: scale(0.3); }
      10% { opacity: 1; transform: scale(1); }
      78% { opacity: 1; transform: scale(1); }
      88% { opacity: 0; transform: scale(0.3); }
      100% { opacity: 0; transform: scale(0.3); }
    }
  `;

  const body = `
    <g class="pj-body" style="animation-delay:${(0.08 + index * 0.1).toFixed(2)}s">
      <rect x="36" y="29" width="14" height="14" rx="3.5" fill="${palette.squares[3]}"/>
      <text x="60" y="42" font-size="21" font-weight="700" fill="${palette.text}">${esc(project.name)}</text>
      ${accentSquares}
      ${descMarkup}
      ${tagNodes}
      <g transform="translate(${width - 36}, 169)">
        <circle cx="${-(project.language.length * 8.4 + 14)}" cy="-4" r="5.5" fill="${esc(project.languageColor || palette.squares[3])}"/>
        <text x="0" y="0" font-size="13.5" font-weight="700" fill="${palette.text}" text-anchor="end">${esc(project.language)}</text>
      </g>
    </g>
  `;

  return svgShell({
    width,
    height,
    title: `${project.name} — ${project.description}`,
    palette,
    fontCss,
    extraStyles,
    body,
  });
}

// ---------- CARD 8: LINKS (4 small clickable button cards) ----------
async function renderLinkCard(config, link, index, mode) {
  const palette = config.theme[mode];
  const width = 302;
  const height = 104;
  const corpus = `${link.label} ${link.handle}`;
  const fontCss = await buildFontFaceCSS(corpus, true);

  const icon = getIcon(link.icon);
  const iconMarkup = icon.stroke
    ? `<path d="${icon.path}" fill="none" stroke="${palette.text}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<path d="${icon.path}" fill="${palette.text}"/>`;

  const handleDisplay = link.handle.length > 21 ? link.handle.slice(0, 20) + '…' : link.handle;
  const extraStyles = `
    .lk-in { animation: lkIn 10.5s ease-in-out infinite backwards; }
    @keyframes lkIn {
      0% { opacity: 0; transform: translateY(6px); }
      10% { opacity: 1; transform: translateY(0); }
      80% { opacity: 1; transform: translateY(0); }
      90% { opacity: 0; transform: translateY(-4px); }
      100% { opacity: 0; transform: translateY(6px); }
    }
    .lk-dot { animation: lkDot 10.5s ease-in-out infinite backwards; }
    @keyframes lkDot {
      0%, 10% { opacity: 0.35; }
      18%, 78% { opacity: 1; }
      88%, 100% { opacity: 0.35; }
    }
  `;

  const body = `
    <g class="lk-in" style="animation-delay:${(0.1 + index * 0.12).toFixed(2)}s">
      <rect x="22" y="25" width="54" height="54" rx="12" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1.2"/>
      <svg x="35" y="38" width="28" height="28" viewBox="0 0 24 24">${iconMarkup}</svg>
      <text x="92" y="48" font-size="18" font-weight="700" fill="${palette.text}">${esc(link.label)}</text>
      <text x="92" y="70" font-size="12" font-weight="400" fill="${palette.muted}">${esc(handleDisplay)}</text>
      <rect class="lk-dot" x="${width - 28}" y="20" width="8" height="8" rx="2" fill="${palette.squares[3]}" style="animation-delay:${(0.2 + index * 0.15).toFixed(2)}s"/>
    </g>
  `;

  return svgShell({
    width,
    height,
    title: `${link.label}: ${link.handle}`,
    palette,
    fontCss,
    extraStyles,
    body,
  });
}

// ---------- CARD 9: FOOTER (1280 x 146) ----------
async function renderFooter(config, mode) {
  const palette = config.theme[mode];
  const width = 1280;
  const height = 146;
  const corpus = `$ git push origin main Everything up-to-date ${config.username}`;
  const fontCss = await buildFontFaceCSS(corpus, true);

  const count = 42;
  const cell = 14;
  const gap = 5;
  const startX = 48;
  const barY = 74;

  const bars = [];
  for (let i = 0; i < count; i++) {
    const shadeIdx = i < 10 ? 1 : i < 22 ? 2 : i < 34 ? 3 : 4;
    const d = (0.15 + i * 0.045).toFixed(2);
    bars.push(
      `<rect x="${startX + i * (cell + gap)}" y="${barY}" width="${cell}" height="${cell}" rx="3" fill="${palette.squares[0]}"/>`
    );
    bars.push(
      `<rect class="ft-bar" x="${startX + i * (cell + gap)}" y="${barY}" width="${cell}" height="${cell}" rx="3" fill="${palette.squares[shadeIdx]}" style="animation-delay:${d}s"/>`
    );
  }

  const extraStyles = `
    .ft-bar {
      animation: barFill 11s ease-in-out infinite backwards;
    }
    @keyframes barFill {
      0% { opacity: 0; transform: scale(0.4); }
      7% { opacity: 1; transform: scale(1); }
      80% { opacity: 1; transform: scale(1); }
      90% { opacity: 0; transform: scale(0.4); }
      100% { opacity: 0; transform: scale(0.4); }
    }
    .ft-done {
      animation: doneShow 11s ease-in-out infinite backwards;
    }
    @keyframes doneShow {
      0%, 19% { opacity: 0; transform: translateX(-6px); }
      26%, 80% { opacity: 1; transform: translateX(0); }
      90%, 100% { opacity: 0; transform: translateX(-6px); }
    }
  `;

  const body = `
    <g transform="translate(48, 48)">
      <rect x="0" y="-12" width="11" height="11" rx="2.5" fill="${palette.squares[3]}"/>
      <text x="20" y="-1" font-size="16" font-weight="700" fill="${palette.text}">$ git push origin main</text>
    </g>
    <g>${bars.join('')}</g>
    <g transform="translate(${startX + count * (cell + gap) + 18}, ${barY + 12})">
      <g class="ft-done">
        <text x="0" y="0" font-size="15" font-weight="700" fill="${palette.squares[4]}">Everything up-to-date</text>
      </g>
    </g>
    <text x="${width - 48}" y="47" font-size="13" font-weight="400" fill="${palette.muted}" text-anchor="end">@${esc(config.username)}</text>
    <text x="48" y="118" font-size="12" font-weight="400" fill="${palette.muted}">Auto-updated daily via GitHub Actions</text>
  `;

  return svgShell({
    width,
    height,
    title: 'git push origin main — Everything up-to-date',
    palette,
    fontCss,
    extraStyles,
    body,
  });
}

function pictureTag(name, alt, widthPct) {
  return `<picture>
    <source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg" />
    <img alt="${esc(alt)}" src="./profile/cards/${name}-light.svg" width="${widthPct}" />
  </picture>`;
}

function buildReadme(config) {
  const projectCards = config.projects
    .slice(0, 4)
    .map((p, i) => `<a href="${esc(p.url)}">${pictureTag(`project-${i + 1}`, `${p.name} — ${p.description}`, '49%')}</a>`);

  const linkCards = config.links
    .slice(0, 4)
    .map((l, i) => `<a href="${esc(l.url)}">${pictureTag(`link-${l.label.toLowerCase()}`, `${l.label}: ${l.handle}`, '23%')}</a>`);

  return `<p align="center">
  ${pictureTag('header', `${config.shortName} — ${config.role} based in ${config.location}`, '100%')}
</p>

<p align="center">
  ${pictureTag('about', `About ${config.username} as a git log graph`, '100%')}
</p>

<p align="center">
  ${pictureTag('stack', `Tech Stack: ${config.stack.map((s) => s.name).join(', ')}`, '100%')}
</p>

<p align="center">
  ${pictureTag('stats', `GitHub stats for ${config.username}`, '49%')}
  ${pictureTag('languages', `Top programming languages for ${config.username}`, '49%')}
</p>

<p align="center">
  ${pictureTag('streak', `Contribution calendar and streak for ${config.username}`, '100%')}
</p>

<p align="center">
  ${pictureTag('projects-heading', 'Featured Projects', '100%')}
</p>

<p align="center">
  ${projectCards[0]}
  ${projectCards[1]}
</p>

<p align="center">
  ${projectCards[2]}
  ${projectCards[3]}
</p>

<p align="center">
  ${linkCards.join('\n  ')}
</p>

<p align="center">
  ${pictureTag('footer', 'git push origin main — Everything up-to-date', '100%')}
</p>
`;
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));

  let data;
  try {
    data = JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
    console.log(`Loaded live GitHub data from profile/data/github.json (@${data.username})`);
  } catch {
    data = buildSampleGitHubData();
    console.log('No profile/data/github.json found — rendering clearly badged Sample data.');
  }

  const avatarPath = path.resolve(ROOT, config.avatar || 'profile/avatar.jpg');
  const avatar = await buildAvatarGrid(avatarPath, 40);
  console.log(`Processed avatar (${avatar.crop.w}x${avatar.crop.h}) -> crop ${avatar.crop.cropSize}x${avatar.crop.cropSize} @ (${avatar.crop.left},${avatar.crop.top})`);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const writers = [];
  for (const mode of ['light', 'dark']) {
    writers.push(['header', mode, await renderHeader(config, avatar, mode)]);
    writers.push(['about', mode, await renderAbout(config, mode)]);
    writers.push(['stack', mode, await renderStack(config, mode)]);
    writers.push(['stats', mode, await renderStats(config, data, mode)]);
    writers.push(['languages', mode, await renderLanguages(config, data, mode)]);
    writers.push(['streak', mode, await renderStreak(config, data, mode)]);
    writers.push(['projects-heading', mode, await renderProjectsHeading(config, mode)]);

    for (let i = 0; i < Math.min(4, config.projects.length); i++) {
      writers.push([`project-${i + 1}`, mode, await renderProjectCard(config, config.projects[i], i, mode)]);
    }
    for (let i = 0; i < Math.min(4, config.links.length); i++) {
      const link = config.links[i];
      writers.push([`link-${link.label.toLowerCase()}`, mode, await renderLinkCard(config, link, i, mode)]);
    }
    writers.push(['footer', mode, await renderFooter(config, mode)]);
  }

  for (const [name, mode, svg] of writers) {
    const outPath = path.join(CARDS_DIR, `${name}-${mode}.svg`);
    await fs.writeFile(outPath, svg, 'utf8');
  }

  const readme = buildReadme(config);
  await fs.writeFile(README_PATH, readme, 'utf8');
  console.log(`Rendered ${writers.length} SVG cards to profile/cards/ and updated README.md`);
}

main().catch((err) => {
  console.error('render.mjs failed:', err);
  process.exit(1);
});
