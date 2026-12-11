import zlib from 'node:zlib';
import type { ScanReport } from '../scanner/types.js';
import benchmarkData from './benchmark-data.json' with { type: 'json' };

const WIDTH = 1200;
const HEIGHT = 630;

// 5x7 crisp bitmap font for zero-dependency PNG Open Graph card rendering
const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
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
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  ',': ['00000', '00000', '00000', '00000', '00110', '00100', '01000'],
  $: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '|': ['00100', '00100', '00100', '00100', '00100', '00100', '00100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

type Rgb = [number, number, number];

class Canvas {
  readonly data = new Uint8Array(WIDTH * HEIGHT * 4);

  fillBgGradient(topLeft: Rgb, bottomRight: Rgb): void {
    for (let y = 0; y < HEIGHT; y++) {
      const ty = y / HEIGHT;
      for (let x = 0; x < WIDTH; x++) {
        const t = (x / WIDTH) * 0.55 + ty * 0.45;
        const i = (y * WIDTH + x) * 4;
        this.data[i] = Math.round(topLeft[0] + (bottomRight[0] - topLeft[0]) * t);
        this.data[i + 1] = Math.round(topLeft[1] + (bottomRight[1] - topLeft[1]) * t);
        this.data[i + 2] = Math.round(topLeft[2] + (bottomRight[2] - topLeft[2]) * t);
        this.data[i + 3] = 255;
      }
    }
  }

  fillRect(x0: number, y0: number, w: number, h: number, color: Rgb, alpha = 1): void {
    const startX = Math.max(0, Math.floor(x0));
    const endX = Math.min(WIDTH, Math.ceil(x0 + w));
    const startY = Math.max(0, Math.floor(y0));
    const endY = Math.min(HEIGHT, Math.ceil(y0 + h));
    for (let y = startY; y < endY; y++) {
      for (let x = startX; x < endX; x++) {
        const i = (y * WIDTH + x) * 4;
        if (alpha >= 1) {
          this.data[i] = color[0];
          this.data[i + 1] = color[1];
          this.data[i + 2] = color[2];
        } else {
          this.data[i] = Math.round(this.data[i]! * (1 - alpha) + color[0] * alpha);
          this.data[i + 1] = Math.round(this.data[i + 1]! * (1 - alpha) + color[1] * alpha);
          this.data[i + 2] = Math.round(this.data[i + 2]! * (1 - alpha) + color[2] * alpha);
        }
      }
    }
  }

  drawRing(
    cx: number,
    cy: number,
    radius: number,
    thickness: number,
    pct: number,
    active: Rgb,
    track: Rgb,
  ): void {
    const outer = radius + thickness / 2;
    const inner = radius - thickness / 2;
    const minX = Math.max(0, Math.floor(cx - outer - 2));
    const maxX = Math.min(WIDTH - 1, Math.ceil(cx + outer + 2));
    const minY = Math.max(0, Math.floor(cy - outer - 2));
    const maxY = Math.min(HEIGHT - 1, Math.ceil(cy + outer + 2));
    const maxAngle = (Math.max(0, Math.min(100, pct)) / 100) * Math.PI * 2;

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < inner || dist > outer) continue;
        let angle = Math.atan2(dy, dx) + Math.PI / 2;
        if (angle < 0) angle += Math.PI * 2;
        const c = angle <= maxAngle ? active : track;
        const i = (y * WIDTH + x) * 4;
        this.data[i] = c[0];
        this.data[i + 1] = c[1];
        this.data[i + 2] = c[2];
      }
    }
  }

  drawText(text: string, x: number, y: number, scale: number, color: Rgb, letterGap = 1): void {
    const upper = text.toUpperCase();
    let cursorX = x;
    for (const ch of upper) {
      const glyph = FONT[ch] ?? FONT[' ']!;
      for (let row = 0; row < 7; row++) {
        const line = glyph[row]!;
        for (let col = 0; col < 5; col++) {
          if (line[col] === '1') {
            this.fillRect(cursorX + col * scale, y + row * scale, scale, scale, color);
          }
        }
      }
      cursorX += (5 + letterGap) * scale;
    }
  }

  toPng(): Buffer {
    const raw = Buffer.alloc((WIDTH * 4 + 1) * HEIGHT);
    for (let y = 0; y < HEIGHT; y++) {
      const rowStart = y * (WIDTH * 4 + 1);
      raw[rowStart] = 0; // filter type 0 (None)
      raw.set(this.data.subarray(y * WIDTH * 4, (y + 1) * WIDTH * 4), rowStart + 1);
    }
    const compressed = zlib.deflateSync(raw, { level: 6 });

    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(WIDTH, 0);
    ihdr.writeUInt32BE(HEIGHT, 4);
    ihdr[8] = 8; // bit depth
    ihdr[9] = 6; // RGBA
    ihdr[10] = 0;
    ihdr[11] = 0;
    ihdr[12] = 0;

    return Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      pngChunk('IHDR', ihdr),
      pngChunk('IDAT', compressed),
      pngChunk('IEND', Buffer.alloc(0)),
    ]);
  }
}

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

const DARK_BG_1: Rgb = [14, 20, 19];
const DARK_BG_2: Rgb = [18, 35, 32];
const CHALK: Rgb = [247, 247, 247];
const MUTED: Rgb = [166, 179, 176];
const ACCENT: Rgb = [13, 148, 136];
const WARN: Rgb = [217, 119, 6];
const FAIL: Rgb = [220, 38, 38];
const TRACK: Rgb = [42, 54, 52];

export function renderReportOgPng(report: ScanReport, baseHost: string): Buffer {
  const c = new Canvas();
  c.fillBgGradient(DARK_BG_1, DARK_BG_2);

  // Subtle top accent hairline & studio frame border
  c.fillRect(0, 0, WIDTH, 6, ACCENT);
  c.fillRect(56, 52, WIDTH - 112, 1, CHALK, 0.14);
  c.fillRect(56, HEIGHT - 76, WIDTH - 112, 1, CHALK, 0.14);

  // Brand header
  c.drawText('DELIVERPULSE  |  LIVE EMAIL DELIVERABILITY AUDIT', 56, 74, 3, ACCENT);

  // Domain headline (auto-fit scale)
  const dom = report.domain.slice(0, 26);
  const domScale = dom.length > 16 ? 7 : 9;
  c.drawText(dom, 56, 136, domScale, CHALK);

  // Mail provider & check summary (kept strictly inside left column x < 810)
  const spf = report.checks.find((ch) => ch.key === 'spf');
  const dmarc = report.checks.find((ch) => ch.key === 'dmarc');
  const dnsbl = report.checks.find((ch) => ch.key === 'dnsbl');
  const spfLookups = typeof spf?.details?.dnsLookups === 'number' ? spf.details.dnsLookups : 0;
  const dmarcPolicy = typeof dmarc?.details?.policy === 'string' ? dmarc.details.policy : 'none';
  const dnsblText = dnsbl?.status === 'pass' ? 'CLEAN' : 'LISTED';

  c.drawText(`PROVIDER: ${report.mailProvider.slice(0, 22)}`, 56, 224, 3, MUTED);
  c.drawText(`DMARC: ${dmarcPolicy.slice(0, 12)}  |  DNSBL: ${dnsblText}`, 56, 256, 3, MUTED);

  // Segmented 10-bar SPF meter
  c.drawText(`SPF RECURSIVE LOOKUPS: ${spfLookups}/10`, 56, 304, 3, CHALK);
  const spfColor = spfLookups > 10 ? FAIL : spfLookups >= 9 ? WARN : ACCENT;
  for (let idx = 0; idx < 10; idx++) {
    const filled = idx < Math.min(spfLookups, 10);
    c.fillRect(56 + idx * 62, 340, 52, 18, filled ? spfColor : TRACK);
  }

  // Top issue / status callout (bounded strictly inside 740px panel: max 38 chars at scale 3)
  const rawTopFix = report.fixes[0]?.title ?? 'ALL CORE AUTH CHECKS PASSED';
  const topFix = rawTopFix.length > 36 ? `${rawTopFix.slice(0, 35)}...` : rawTopFix;
  const issueColor =
    report.fixes[0]?.priority === 'critical' ? FAIL : report.fixes[0] ? WARN : ACCENT;
  c.fillRect(56, 398, 740, 96, CHALK, 0.05);
  c.fillRect(56, 398, 6, 96, issueColor);
  c.drawText(report.fixes[0] ? 'TOP PRIORITY FINDING' : 'STATUS', 80, 416, 2, issueColor);
  c.drawText(topFix, 80, 448, 3, CHALK);

  // Right score ring
  const ringCx = 995;
  const ringCy = 290;
  c.drawRing(ringCx, ringCy, 126, 22, report.score, ACCENT, TRACK);
  const scoreStr = String(report.score);
  const scoreOffset = scoreStr.length === 3 ? 86 : scoreStr.length === 2 ? 58 : 30;
  c.drawText(scoreStr, ringCx - scoreOffset, ringCy - 44, 10, CHALK);
  c.drawText(`GRADE ${report.grade}`, ringCx - 72, ringCy + 42, 3, ACCENT);

  // Footer
  c.drawText(`${baseHost}/REPORT/${report.domain}`.slice(0, 44), 56, HEIGHT - 54, 3, MUTED);
  c.drawText('FREE LIVE AUDIT', WIDTH - 320, HEIGHT - 54, 3, ACCENT);

  return c.toPng();
}

export function renderBenchmarksOgPng(baseHost: string): Buffer {
  const c = new Canvas();
  c.fillBgGradient(DARK_BG_1, DARK_BG_2);
  c.fillRect(0, 0, WIDTH, 6, ACCENT);
  c.fillRect(56, 52, WIDTH - 112, 1, CHALK, 0.14);
  c.fillRect(56, HEIGHT - 76, WIDTH - 112, 1, CHALK, 0.14);

  const s = benchmarkData.summary;
  const total = benchmarkData.totalDomains;
  const cliffPct = Math.round((s.spfNearOrOverLimit / total) * 100);
  const mtaMissingPct = Math.round(((total - s.mtaStsActive) / total) * 100);

  c.drawText('DELIVERPULSE  |  LIVE 50-DOMAIN EMPIRICAL STUDY', 56, 74, 3, ACCENT);
  c.drawText('2026 B2B SAAS EMAIL', 56, 134, 8, CHALK);
  c.drawText('DELIVERABILITY BENCHMARK', 56, 206, 7, CHALK);

  // 3 big KPI blocks separated by hairlines
  c.fillRect(56, 300, WIDTH - 112, 1, CHALK, 0.14);
  c.drawText(`${cliffPct}%`, 56, 336, 11, WARN);
  c.drawText('AT 9-10 SPF CLIFF', 56, 434, 3, MUTED);

  c.fillRect(420, 316, 1, 150, CHALK, 0.14);
  c.drawText(`${mtaMissingPct}%`, 452, 336, 11, CHALK);
  c.drawText('MISSING MTA-STS', 452, 434, 3, MUTED);

  c.fillRect(800, 316, 1, 150, CHALK, 0.14);
  c.drawText(`${s.avgScore}`, 832, 336, 11, ACCENT);
  c.drawText('AVG SCORE / 100', 832, 434, 3, MUTED);

  c.drawText(`${baseHost}/BENCHMARKS`, 56, HEIGHT - 54, 3, MUTED);
  c.drawText('SPF | DMARC | DNSBL | SSL', WIDTH - 500, HEIGHT - 54, 3, ACCENT);

  return c.toPng();
}
