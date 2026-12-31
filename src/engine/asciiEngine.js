import { DEFAULT_CONFIG, FEATURED_PORTRAIT_SETTINGS, RAMP_PRESETS } from './presets';

const BG_RAMP = ' .,:;~-';
const SCRAMBLE = '!<>-_\\/[]{}=+*^?#%@$&01';
const FONT = "'JetBrains Mono', 'Courier New', ui-monospace, Menlo, monospace";
const CHAR_ASPECT = 0.6;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const easeOut = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const hash = (a, b, c = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

const pointInPoly = (x, y, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
};

const getRamp = (rampId) => {
  const found = RAMP_PRESETS.find((p) => p.id === rampId);
  return found ? found.ramp : RAMP_PRESETS[0].ramp;
};

export class AsciiPortraitEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = callbacks;

    this.config = { ...DEFAULT_CONFIG };
    this.settings = { ...FEATURED_PORTRAIT_SETTINGS };
    this.reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.image = null;
    this.cells = [];
    this.grid = [];
    this.eyes = [];
    this.cols = 0;
    this.rows = 0;
    this.cellW = 0;
    this.cellH = 0;
    this.offsetX = 0;
    this.offsetY = 0;
    this.stage = { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight };
    this.bg = { cols: 0, rows: 0, w: 0, h: 0, skip: null };
    this.mouseRadius = 180;
    this.grain = null;
    this.startTime = performance.now();
    this.pausedElapsed = 0;

    this.bloom = document.createElement('canvas');
    this.bctx = this.bloom.getContext('2d');

    this.mouse = { x: 0, y: 0, sx: 0, sy: 0, active: false, presence: 0 };
    this.gaze = { x: 0, y: 0 };
    this.ripples = [];
    this.dust = Array.from({ length: 95 }, () => ({
      x: Math.random(),
      y: Math.random(),
      s: 0.25 + Math.random() * 0.85,
      p: Math.random() * 6.283,
    }));

    this.calib = null;
    this.rafId = null;
    this.resizeTimer = null;
    this.destroyed = false;

    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerLeave = this.handlePointerLeave.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handleResize = this.handleResize.bind(this);
    this.frame = this.frame.bind(this);

    this.attachEvents();
    this.initGrain();
    this.build();
    this.rafId = requestAnimationFrame(this.frame);
  }

  attachEvents() {
    window.addEventListener('pointermove', this.handlePointerMove);
    document.addEventListener('pointerleave', this.handlePointerLeave);
    window.addEventListener('blur', this.handlePointerLeave);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('resize', this.handleResize);
  }

  destroy() {
    this.destroyed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    clearTimeout(this.resizeTimer);
    window.removeEventListener('pointermove', this.handlePointerMove);
    document.removeEventListener('pointerleave', this.handlePointerLeave);
    window.removeEventListener('blur', this.handlePointerLeave);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('resize', this.handleResize);
  }

  setMouse(x, y) {
    if (!this.mouse.active && this.mouse.presence < 0.05) {
      this.mouse.sx = x;
      this.mouse.sy = y;
    }
    this.mouse.x = x;
    this.mouse.y = y;
    this.mouse.active = true;
  }

  getBounds() {
    if (this.callbacks.getBounds) {
      return this.callbacks.getBounds();
    }
    return { w: window.innerWidth, h: window.innerHeight };
  }

  handlePointerMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.setMouse(e.clientX - rect.left, e.clientY - rect.top);
  }

  handlePointerLeave() {
    this.mouse.active = false;
  }

  handlePointerDown(e) {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (this.calib && this.calib.active) {
      this.calibClick(x, y);
      return;
    }
    this.setMouse(x, y);
    this.ripples.push({
      x,
      y,
      t: this.getElapsed(performance.now()),
    });
  }

  handleResize() {
    clearTimeout(this.resizeTimer);
    this.resizeTimer = setTimeout(() => {
      if (!this.destroyed) this.build();
    }, 120);
  }

  getElapsed(now) {
    if (this.config.paused) return this.pausedElapsed;
    return (now - this.startTime) / 1000;
  }

  updateConfig(partial) {
    const prev = this.config;
    const next = { ...prev, ...partial };

    if (next.paused && !prev.paused) {
      this.pausedElapsed = (performance.now() - this.startTime) / 1000;
    } else if (!next.paused && prev.paused) {
      this.startTime = performance.now() - this.pausedElapsed * 1000;
    }

    this.config = next;

    if (next.charSize !== prev.charSize) {
      this.build();
    } else if (
      next.theme !== prev.theme ||
      next.colorMode !== prev.colorMode ||
      next.rampId !== prev.rampId
    ) {
      this.applyTheme();
    }
  }

  loadImage(src, newSettings = null) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.image = img;
        if (newSettings) {
          this.settings = { ...FEATURED_PORTRAIT_SETTINGS, ...newSettings };
        }
        this.calib = null;
        this.callbacks.onCalibChange?.(null);
        this.startTime = performance.now();
        this.pausedElapsed = 0;
        this.build();
        resolve({ width: img.width, height: img.height });
      };
      img.onerror = (err) => reject(err);
      img.src = src;
    });
  }

  clearImage() {
    this.image = null;
    this.cells = [];
    this.grid = [];
    this.eyes = [];
    this.calib = null;
    this.callbacks.onCalibChange?.(null);
    this.build();
  }

  replay() {
    this.pausedElapsed = 0;
    this.startTime = performance.now();
  }

  startCalibration() {
    if (!this.image) return;
    this.calib = { active: true, step: 0, pts: [] };
    this.startTime = performance.now() - 60000;
    this.pausedElapsed = 60;
    this.callbacks.onCalibChange?.({ active: true, step: 0, code: null });
  }

  cancelCalibration() {
    if (!this.calib) return;
    this.calib = null;
    this.callbacks.onCalibChange?.(null);
  }

  calibClick(x, y) {
    if (!this.calib || !this.calib.active) return;
    this.calib.pts.push([
      (x - this.offsetX) / (this.cols * this.cellW),
      (y - this.offsetY) / (this.rows * this.cellH),
    ]);
    const n = this.calib.pts.length;
    if (n < 3) {
      this.calib.step = n;
      this.callbacks.onCalibChange?.({ active: true, step: n, code: null });
      return;
    }

    const [[lx, ly], [rx, ry], [, chinY]] = this.calib.pts;
    const dx = Math.abs(rx - lx);
    const eyeY = (ly + ry) / 2;
    const aspect = this.image.width / this.image.height;
    const r3 = (v) => Math.round(v * 1000) / 1000;
    const ew = r3(dx * 0.45);
    const eh = r3(dx * 0.45 * aspect * 0.42);
    const eyesSet = [
      { x: r3(lx), y: r3(ly), w: ew, h: eh },
      { x: r3(rx), y: r3(ry), w: ew, h: eh },
    ];
    const faceSet = {
      x: r3((lx + rx) / 2),
      y: r3(eyeY + (chinY - eyeY) * 0.25),
      w: r3(dx),
      h: r3((chinY - eyeY) * 0.83),
    };

    this.settings = { ...this.settings, eyes: eyesSet, face: faceSet };
    this.calib = null;
    this.build();

    const code = `eyes: [\n  ${JSON.stringify(eyesSet[0])},\n  ${JSON.stringify(
      eyesSet[1]
    )}\n],\nface: ${JSON.stringify(faceSet)},`
      .replace(/"(\w+)":/g, '$1: ')
      .replace(/,(?=\w)/g, ', ');

    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    this.callbacks.onCalibChange?.({ active: false, step: 3, done: true, code });
  }

  exportPNG() {
    const W = window.innerWidth;
    const dpr = this.canvas.width / W;
    const out = document.createElement('canvas');
    out.width = Math.round(this.stage.w * dpr);
    out.height = Math.round(this.stage.h * dpr);
    out
      .getContext('2d')
      .drawImage(
        this.canvas,
        this.stage.x * dpr,
        this.stage.y * dpr,
        out.width,
        out.height,
        0,
        0,
        out.width,
        out.height
      );
    const a = document.createElement('a');
    a.download = 'animated-ascii-portrait.png';
    a.href = out.toDataURL('image/png');
    a.click();
  }

  initGrain() {
    const gCanvas = document.createElement('canvas');
    gCanvas.width = gCanvas.height = 160;
    const g = gCanvas.getContext('2d');
    const img = g.createImageData(160, 160);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    this.grain = this.ctx.createPattern(gCanvas, 'repeat');
  }

  build() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { w: W, h: H } = this.getBounds();
    this.canvas.width = Math.max(1, Math.round(W * dpr));
    this.canvas.height = Math.max(1, Math.round(H * dpr));
    this.canvas.style.width = `${W}px`;
    this.canvas.style.height = `${H}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.stage = { x: 0, y: 0, w: W, h: H };

    // Always build backdrop grid (even on welcome screen!)
    const baseCellH = this.config.charSize || 9.5;
    this.bg.h = Math.max(16, baseCellH * 2);
    this.bg.w = this.bg.h * CHAR_ASPECT;
    this.bg.cols = Math.ceil(W / this.bg.w);
    this.bg.rows = Math.ceil(H / this.bg.h);
    this.bg.skip = new Uint8Array(this.bg.cols * this.bg.rows);

    if (!this.image) {
      document.body.dataset.theme = this.config.theme;
      return;
    }

    const imgAspect = this.image.width / this.image.height;
    const isPortraitViewport = H > W;
    const portraitH = isPortraitViewport
      ? Math.min(H * 0.96, (W * 0.98) / imgAspect)
      : H * (imgAspect > 1 ? 1.0 : 1.04);
    const minRows = W < 480 ? 52 : 42;
    const maxRows = W < 480 ? 115 : 155;
    this.rows = clamp(Math.round(portraitH / baseCellH), minRows, maxRows);
    this.cols = Math.round((this.rows * imgAspect) / CHAR_ASPECT);
    this.cellH = portraitH / this.rows;
    this.cellW = this.cellH * CHAR_ASPECT;
    this.offsetX = (W - this.cols * this.cellW) / 2;
    this.offsetY = isPortraitViewport
      ? Math.max(8, (H - this.rows * this.cellH) / 2)
      : H * 0.02;
    this.mouseRadius = Math.max(95, Math.min(W, H) * 0.18);

    const { cols, rows } = this;
    const off = document.createElement('canvas');
    off.width = cols;
    off.height = rows;
    const octx = off.getContext('2d', { willReadFrequently: true });
    octx.imageSmoothingQuality = 'high';
    octx.drawImage(this.image, 0, 0, cols, rows);
    const px = octx.getImageData(0, 0, cols, rows).data;

    const lumAt = (c, r) => {
      const j = (clamp(r, 0, rows - 1) * cols + clamp(c, 0, cols - 1)) * 4;
      return (0.299 * px[j] + 0.587 * px[j + 1] + 0.114 * px[j + 2]) / 255;
    };
    const localMean = (c, r) => {
      let sum = 0;
      let n = 0;
      for (let y = r - 2; y <= r + 2; y++) {
        for (let x = c - 4; x <= c + 4; x++) {
          sum += lumAt(x, y);
          n++;
        }
      }
      return sum / n;
    };

    const isBackdrop = (c, r) => {
      const j = (r * cols + c) * 4;
      if (px[j + 3] < 200) return true;
      const sat = Math.max(px[j], px[j + 1], px[j + 2]) - Math.min(px[j], px[j + 1], px[j + 2]);
      return lumAt(c, r) > 0.8 && sat < 30;
    };

    const bgMask = new Uint8Array(cols * rows);
    const stack = [];
    for (let c = 0; c < cols; c++) stack.push(c, 0, c, rows - 1);
    for (let r = 0; r < rows; r++) stack.push(0, r, cols - 1, r);
    while (stack.length) {
      const r = stack.pop();
      const c = stack.pop();
      if (c < 0 || r < 0 || c >= cols || r >= rows || bgMask[r * cols + c] || !isBackdrop(c, r)) {
        continue;
      }
      bgMask[r * cols + c] = 1;
      stack.push(c + 1, r, c - 1, r, c, r + 1, c, r - 1);
    }
    const bgAt = (c, r) =>
      c < 0 || r < 0 || c >= cols || r >= rows ? r < rows : bgMask[r * cols + c];

    const hand = this.settings.hand && this.settings.hand.length > 2 ? this.settings.hand : null;
    const fingers = (this.settings.fingers || []).map((line) =>
      line.map(([x, y]) => [x * cols, y * rows])
    );
    const distToLine = (c, r, pts) => {
      let best = 1e9;
      let bestU = 0;
      let total = 0;
      let run = 0;
      for (let i = 1; i < pts.length; i++) {
        total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      }
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1];
        const [bx, by] = pts[i];
        const dx = bx - ax;
        const dy = by - ay;
        const len2 = dx * dx + dy * dy;
        const len = Math.sqrt(len2);
        const k = clamp(((c - ax) * dx + (r - ay) * dy) / len2, 0, 1);
        const d = Math.hypot((ax + dx * k - c) * CHAR_ASPECT, ay + dy * k - r);
        if (d < best) {
          best = d;
          bestU = (run + k * len) / total;
        }
        run += len;
      }
      return [best, bestU];
    };

    const face = this.settings.face || { x: 0.5, y: 0.35, w: 0.22, h: 0.28 };
    const fcx = face.x * cols;
    const fcy = face.y * rows;
    const revealSeconds = this.config.revealSeconds;

    this.cells = [];
    this.grid = Array.from({ length: rows }, () => new Array(cols).fill(null));

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 4;
        if (bgAt(c, r) || bgAt(c - 1, r) || bgAt(c + 1, r) || bgAt(c, r - 1) || bgAt(c, r + 1)) {
          continue;
        }
        const R = px[i];
        const G = px[i + 1];
        const B = px[i + 2];
        const base = lumAt(c, r);
        const detail = base - localMean(c, r);
        const inHand = hand && pointInPoly(c / cols, r / rows, hand);
        const lum = clamp(base + detail * 1.6, 0, 1);

        const cell = { c, r, R, G, B, lum };
        const fd = Math.hypot((c - fcx) / (face.w * cols), (r - fcy) / (face.h * rows));
        const onBody = (this.settings.body || []).some((poly) =>
          pointInPoly(c / cols, r / rows, poly)
        );
        cell.hair =
          fd > 1 && lum < 0.33 && !onBody
            ? clamp((fd - 1) * 1.4, 0, 1) * smooth(fcy - face.h * rows, rows * 0.7, r)
            : 0;
        cell.body = r / rows;
        cell.delay = 0.35 + clamp(fd / 3.2, 0, 1) * (revealSeconds - 1.1) + hash(c, r) * 0.55;
        cell.seed = hash(r, c, 7);

        if (inHand && fingers.length) {
          let d1 = 1e9;
          let d2 = 1e9;
          let best = -1;
          let along = 0;
          fingers.forEach((line, fi) => {
            const [d, u] = distToLine(c, r, line);
            if (d < d1) {
              d2 = d1;
              d1 = d;
              best = fi;
              along = u;
            } else if (d < d2) {
              d2 = d;
            }
          });
          if (d1 < 2.2) {
            cell.finger = best;
            cell.along = along;
            cell.crease = d2 - d1 < 0.6;
            cell.core = d1 < 0.7;
          }
        }

        if (cell.hair) {
          const strand = Math.floor((c + Math.sin(r * 0.08) * 2.5) / 1.5);
          cell.sPhase = hash(strand, 1) * 6.283;
          cell.sSpeed = 0.6 + hash(strand, 2) * 0.8;
          cell.strand = strand;
          cell.windSide = smooth(face.x - 0.05, face.x + 0.3, c / cols);
        }

        this.cells.push(cell);
        this.grid[r][c] = cell;
      }
    }

    // Update backdrop skip mask behind portrait
    this.bg.h = this.cellH * 2;
    this.bg.w = this.bg.h * CHAR_ASPECT;
    this.bg.cols = Math.ceil(W / this.bg.w);
    this.bg.rows = Math.ceil(H / this.bg.h);
    this.bg.skip = new Uint8Array(this.bg.cols * this.bg.rows);
    for (let r = 0; r < this.bg.rows; r++) {
      for (let c = 0; c < this.bg.cols; c++) {
        const gc = Math.floor(((c + 0.5) * this.bg.w - this.offsetX) / this.cellW);
        const gr = Math.floor(((r + 0.5) * this.bg.h - this.offsetY) / this.cellH);
        if (this.grid[gr] && this.grid[gr][gc]) {
          this.bg.skip[r * this.bg.cols + c] = 1;
        }
      }
    }

    // Tone stretch
    const sorted = this.cells.map((k) => k.lum).sort((a, b) => a - b);
    const lo = sorted[Math.floor(sorted.length * 0.03)] || 0;
    const hi = sorted[Math.floor(sorted.length * 0.97)] || 1;
    for (const k of this.cells) {
      if (!k.hand) k.lum = clamp((k.lum - lo) / (hi - lo || 1), 0, 1);
    }

    // Soft edge feather
    const FEATHER = Math.max(2, Math.round(58 / this.cellH));
    const dist = new Float32Array(cols * rows).fill(FEATHER);
    const queue = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        if (bgMask[i]) {
          dist[i] = 0;
          queue.push(i);
        } else {
          const edge = Math.min(c + 1, cols - c, r + 1, rows - r);
          if (edge < FEATHER) {
            dist[i] = edge;
            queue.push(i);
          }
        }
      }
    }
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q];
      const c = i % cols;
      const r = (i / cols) | 0;
      const d = dist[i] + 1;
      if (d >= FEATHER) continue;
      for (const j of [
        c > 0 ? i - 1 : -1,
        c < cols - 1 ? i + 1 : -1,
        r > 0 ? i - cols : -1,
        r < rows - 1 ? i + cols : -1,
      ]) {
        if (j >= 0 && dist[j] > d) {
          dist[j] = d;
          queue.push(j);
        }
      }
    }

    for (const k of this.cells) {
      const f = smooth(0, FEATHER, dist[k.r * cols + k.c]);
      k.fade = f;
      if (k.hair) {
        const loose = f < 0.9;
        const active = hash(k.strand, 4) > 0.72 || (loose && hash(k.strand, 5) > 0.35);
        k.sAmp = active ? (0.65 + hash(k.strand, 3) * 0.95) * (0.3 + 0.7 * k.windSide) : 0.08;
      }
    }

    this.addFlyaways();
    this.applyTheme();
    this.buildEyes();
    this.callbacks.onStats?.({ cols, rows, cells: this.cells.length });
  }

  addFlyaways() {
    const SUB = 4;
    const w = this.cols * SUB;
    const h = this.rows * SUB;
    const hi = document.createElement('canvas');
    hi.width = w;
    hi.height = h;
    const hctx = hi.getContext('2d', { willReadFrequently: true });
    hctx.drawImage(this.image, 0, 0, w, h);
    const d = hctx.getImageData(0, 0, w, h).data;
    const dark = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const j = i * 4;
      if (d[j + 3] < 128) continue;
      if ((0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2]) / 255 < 0.8) dark[i] = 1;
    }

    const face = this.settings.face || { x: 0.5 };
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.grid[r][c]) continue;
        let touching = false;
        for (let y = r - 1; y <= r + 1 && !touching; y++) {
          for (let x = c - 1; x <= c + 1; x++) {
            if (this.grid[y]?.[x]) {
              touching = true;
              break;
            }
          }
        }
        if (touching) continue;

        let n = 0;
        let R = 0;
        let G = 0;
        let B = 0;
        for (let y = r * SUB; y < (r + 1) * SUB; y++) {
          for (let x = c * SUB; x < (c + 1) * SUB; x++) {
            const i = y * w + x;
            if (dark[i]) {
              n++;
              R += d[i * 4];
              G += d[i * 4 + 1];
              B += d[i * 4 + 2];
            }
          }
        }
        const cover = n / (SUB * SUB);
        if (cover < 0.06 || cover > 0.55) continue;

        let m = 0;
        let sx = 0;
        let sy = 0;
        let sxx = 0;
        let syy = 0;
        let sxy = 0;
        for (let y = (r - 1) * SUB; y < (r + 2) * SUB; y++) {
          for (let x = (c - 1) * SUB; x < (c + 2) * SUB; x++) {
            if (x < 0 || y < 0 || x >= w || y >= h || !dark[y * w + x]) continue;
            const X = x * CHAR_ASPECT;
            const Y = y;
            m++;
            sx += X;
            sy += Y;
            sxx += X * X;
            syy += Y * Y;
            sxy += X * Y;
          }
        }
        const mx = sx / m;
        const my = sy / m;
        const cxx = sxx / m - mx * mx;
        const cyy = syy / m - my * my;
        const cxy = sxy / m - mx * my;
        const angle = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
        const spread = Math.sqrt((cxx - cyy) ** 2 + 4 * cxy * cxy) / (cxx + cyy + 1e-6);
        let ch = '~';
        if (spread > 0.35) {
          const a = ((angle % Math.PI) + Math.PI) % Math.PI;
          ch =
            a < Math.PI / 8 || a > (7 * Math.PI) / 8
              ? '-'
              : a < (3 * Math.PI) / 8
              ? '\\'
              : a < (5 * Math.PI) / 8
              ? '|'
              : '/';
        }

        const strand = Math.floor((c + Math.sin(r * 0.08) * 2.5) / 1.5);
        this.cells.push({
          c,
          r,
          R: R / n,
          G: G / n,
          B: B / n,
          lum: 0.3,
          wisp: ch,
          fade: clamp(cover * 2.2, 0.25, 0.85),
          hair: 1,
          strand,
          body: r / this.rows,
          sPhase: hash(strand, 1) * 6.283,
          sSpeed: 0.6 + hash(strand, 2) * 0.8,
          sAmp:
            (0.75 + hash(strand, 3) * 0.85) *
            (0.4 + 0.6 * smooth(face.x - 0.05, face.x + 0.3, c / this.cols)),
          delay: 0.35 + (this.config.revealSeconds - 1.1) + hash(c, r) * 0.55,
          seed: hash(r, c, 7),
        });
      }
    }
  }

  applyTheme() {
    const { theme, colorMode, rampId } = this.config;
    const ramp = getRamp(rampId);
    const dark = theme === 'dark';
    document.body.dataset.theme = theme;

    for (const cell of this.cells) {
      const { lum, R, G, B } = cell;
      const n = clamp(((dark ? lum : 1 - lum) - 0.04) / 0.92, 0, 1);
      const ink = (0.2 + 0.8 * Math.pow(n, 0.85)) * (0.45 + 0.55 * cell.fade);
      cell.ink = ink;
      cell.ch = cell.wisp || ramp[clamp(Math.round(ink * (ramp.length - 1)), 0, ramp.length - 1)];

      const value = dark ? 115 + ink * 140 : 120 - ink * 108;
      let r;
      let g;
      let b;

      if (colorMode === 'mono') {
        r = g = b = value;
      } else if (colorMode === 'phosphor') {
        r = value * 0.22;
        g = value * 1.05;
        b = value * 0.52;
      } else if (colorMode === 'amber') {
        r = value * 1.08;
        g = value * 0.72;
        b = value * 0.18;
      } else if (colorMode === 'cyan') {
        r = value * 0.18;
        g = value * 0.88;
        b = value * 1.08;
      } else {
        const grey = (R + G + B) / 3;
        const sat = 1.35;
        r = grey + (R - grey) * sat;
        g = grey + (G - grey) * sat;
        b = grey + (B - grey) * sat;
        const m = Math.max(r, g, b, 1);
        r = (r / m) * value;
        g = (g / m) * value;
        b = (b / m) * value;
      }

      cell.color = `rgb(${clamp(r, 0, 255) | 0},${clamp(g, 0, 255) | 0},${
        clamp(b, 0, 255) | 0
      })`;
    }
  }

  buildEyes() {
    this.eyes = (this.settings.eyes || []).map((e) => {
      const cx = e.x * this.cols;
      const cy = e.y * this.rows;
      const rx = (e.w * this.cols) / 2;
      const ry = Math.max((e.h * this.rows) / 2, 1.5);
      const list = [];
      for (let r = Math.floor(cy - ry); r <= Math.ceil(cy + ry); r++) {
        for (let c = Math.floor(cx - rx); c <= Math.ceil(cx + rx); c++) {
          const cell = this.grid[r] && this.grid[r][c];
          if (!cell) continue;
          const u = (c - cx) / rx;
          const v = (r - cy) / ry;
          if (u * u + v * v <= 1) {
            cell.eye = { u, v };
            list.push(cell);
          }
        }
      }
      const lid = this.grid[Math.round(cy - ry - 1.5)]?.[Math.round(cx)] || list[0];
      for (const cell of list) cell.eye.lid = lid;
      return { cells: list, cx, cy, rx, ry };
    });
  }

  blinkAmount(t) {
    const period = 4.2;
    const n = Math.floor(t / period);
    const local = t - n * period - hash(n, 3) * 1.5;
    const one = (x) => (x > 0 && x < 0.22 ? Math.sin((x / 0.22) * Math.PI) : 0);
    return Math.max(one(local), hash(n, 9) > 0.7 ? one(local - 0.3) : 0);
  }

  frame(now) {
    if (this.destroyed) return;
    this.rafId = requestAnimationFrame(this.frame);

    const { w: W, h: H } = this.getBounds();
    const t = this.getElapsed(now);
    const ctx = this.ctx;
    const dark = this.config.theme === 'dark';
    const motion =
      (this.calib && this.calib.active) || this.config.paused ? 0 : this.reduceMotion ? 0.25 : 1;

    ctx.fillStyle = dark ? '#050507' : '#f1f1ef';
    ctx.fillRect(0, 0, W, H);

    // Smooth mouse glide
    this.mouse.sx += (this.mouse.x - this.mouse.sx) * 0.14;
    this.mouse.sy += (this.mouse.y - this.mouse.sy) * 0.14;
    this.mouse.presence += ((this.mouse.active ? 1 : 0) - this.mouse.presence) * 0.06;

    // Always draw living ambient backdrop
    this.drawBackdrop(t, motion || 0.25, dark);

    if (!this.cells.length) {
      // Subtle cursor spotlight on welcome screen
      if (this.mouse.presence > 0.01) {
        const spot = ctx.createRadialGradient(
          this.mouse.sx,
          this.mouse.sy,
          0,
          this.mouse.sx,
          this.mouse.sy,
          260
        );
        spot.addColorStop(
          0,
          dark ? `rgba(56,189,248,${0.09 * this.mouse.presence})` : `rgba(0,0,0,${0.05 * this.mouse.presence})`
        );
        spot.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = spot;
        ctx.fillRect(0, 0, W, H);
      }
      this.drawLens(t, dark, true);
      return;
    }

    const face = this.settings.face || { x: 0.5, y: 0.35 };
    const eyeY = this.eyes.length ? this.eyes[0].cy / this.rows : face.y;
    const intro = easeOut(t / (this.config.revealSeconds + 1.5));
    const fx = this.offsetX + face.x * this.cols * this.cellW;
    const fy = this.offsetY + (eyeY + (face.y - eyeY) * intro) * this.rows * this.cellH;
    const zoom =
      (1 + (1 - intro) * 0.85 * motion) *
      (1 +
        motion *
          0.045 *
          smooth(this.config.revealSeconds, this.config.revealSeconds + 5, t) *
          (0.5 - 0.5 * Math.cos(t * 0.14)));
    const driftX = Math.sin(t * 0.21) * 7 * motion;
    const driftY = Math.cos(t * 0.17) * 4.5 * motion;
    const breathe = Math.sin(t * 1.25) * motion;

    ctx.save();
    ctx.translate(fx + driftX, fy + driftY);
    ctx.scale(zoom, zoom);
    ctx.translate(-fx, -fy);

    const toWorld = (sx, sy) => [
      (sx - fx - driftX) / zoom + fx,
      (sy - fy - driftY) / zoom + fy,
    ];
    const [mx, my] = toWorld(this.mouse.sx, this.mouse.sy);
    const R = this.mouseRadius / zoom;
    const pres = this.mouse.presence;

    if (pres > 0.01) {
      const spot = ctx.createRadialGradient(mx, my, 0, mx, my, R * 1.35);
      spot.addColorStop(
        0,
        dark ? `rgba(255,255,255,${0.12 * pres})` : `rgba(255,255,255,${0.55 * pres})`
      );
      spot.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = spot;
      ctx.fillRect(mx - R * 1.35, my - R * 1.35, R * 2.7, R * 2.7);
    }

    const eyeMidX =
      this.offsetX +
      (this.eyes.length ? this.eyes.reduce((s, e) => s + e.cx, 0) / this.eyes.length : 0) *
        this.cellW;
    const eyeMidY = this.offsetY + (this.eyes.length ? this.eyes[0].cy : 0) * this.cellH;
    const wanderX = Math.sin(t * 0.4) * 0.4;
    const wanderY = Math.sin(t * 0.3) * 0.2;
    const targetX = wanderX + (clamp((mx - eyeMidX) / 300, -1, 1) - wanderX) * pres;
    const targetY = wanderY + (clamp((my - eyeMidY) / 300, -1, 1) - wanderY) * pres;
    this.gaze.x += (targetX - this.gaze.x) * 0.08;
    this.gaze.y += (targetY - this.gaze.y) * 0.08;

    const blink = this.blinkAmount(t);
    const windStr = this.config.windStrength;
    const windX = this.config.windX * windStr;
    const windY = this.config.windY * windStr;
    const chestX = this.offsetX + this.cols * this.cellW * 0.5;

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      if (t - this.ripples[i].t > 2.5 || t < this.ripples[i].t) this.ripples.splice(i, 1);
    }
    const rippleWorld = this.ripples.map((rp) => {
      const [x, y] = toWorld(rp.x, rp.y);
      return { x, y, age: t - rp.t };
    });

    ctx.font = `bold ${this.cellH * 1.1}px ${FONT}`;
    ctx.textBaseline = 'top';
    let lastStyle = '';
    const glowing = [];

    for (const cell of this.cells) {
      const p = (t - cell.delay) / 0.7;
      if (p <= 0) continue;

      let ch = cell.ch;
      let color = cell.color;
      let alpha = cell.fade;
      if (p < 1) {
        alpha *= p;
        ch = SCRAMBLE[Math.floor(t * 30 + cell.seed * 100) % SCRAMBLE.length];
      }

      let x = this.offsetX + cell.c * this.cellW;
      let y = this.offsetY + cell.r * this.cellH;
      let glow = 0;

      // Breathing
      const lower = smooth(0.45, 1, cell.body);
      y -= breathe * 3.2 * lower;
      x += (x - chestX) * 0.006 * breathe * lower + Math.sin(t * 0.55) * 1.6 * lower * motion;

      // Hair in wind
      if (cell.hair && windStr > 0.01) {
        const w = cell.hair * motion * cell.sAmp;
        const sp = cell.sSpeed;
        const ph = cell.sPhase;
        const gust = Math.pow(0.5 + 0.5 * Math.sin(t * sp + ph - cell.r * 0.09), 2);
        const flutter = Math.sin(t * sp * 3.1 + cell.r * 0.35 + ph * 2) * 0.25 * windStr;
        x += (windX * gust * 2.4 + flutter) * w * this.cellW;
        y += windY * gust * 2.4 * w * this.cellH * 0.6;
      }

      // Fingers
      if (cell.finger !== undefined && p >= 1) {
        if (cell.crease) {
          ch = ':';
          alpha *= 0.5;
        } else {
          if (cell.core) ch = '@';
          const wave = (t * 0.7 - cell.finger * 0.18) % 2.5;
          const glint = 1 - Math.abs(wave * 1.6 - cell.along) * 4;
          glow = Math.max(glow, cell.core ? 0.25 : 0.1, glint > 0 ? glint * 0.9 : 0);
        }
      }

      // Sunglasses / eyes: gentle moving glint across the dark lenses + subtle reflection
      if (cell.eye && p >= 1) {
        const sweep = ((t * 0.55) % 3.6) - 0.8;
        const diag = cell.eye.u * 0.65 + cell.eye.v * 0.55;
        const glint = 1 - Math.abs(diag - sweep) * 2.8;
        if (glint > 0) glow = Math.max(glow, glint * 0.72);
        const rimGlow = Math.pow(Math.max(0, 1 - Math.abs(cell.eye.u * cell.eye.u + cell.eye.v * cell.eye.v - 0.92) * 8), 2);
        glow = Math.max(glow, rimGlow * 0.22);
      }

      // Cursor ripples
      if (pres > 0.01) {
        const dx = x - mx;
        const dy = y - my;
        const d2 = dx * dx + dy * dy;
        if (d2 < R * R) {
          const d = Math.sqrt(d2) || 1;
          const f = Math.pow(1 - d2 / (R * R), 2) * pres;
          const wave = Math.sin(d * 0.09 - t * 6);
          const push = wave * f * 4.5 * motion;
          x += (dx / d) * push;
          y += (dy / d) * push;
          glow = Math.max(0, wave) * f * 0.65;
        }
      }

      // Click ripples
      for (const rp of rippleWorld) {
        const radius = rp.age * 420;
        const rdx = x - rp.x;
        const rdy = y - rp.y;
        const rd = Math.hypot(rdx, rdy);
        const band = 1 - Math.abs(rd - radius) / 52;
        if (band > 0) {
          const k = band * band * (1 - rp.age / 2.5);
          x += (rdx / (rd || 1)) * k * 10;
          y += (rdy / (rd || 1)) * k * 10;
          glow = Math.max(glow, k);
        }
      }

      // Shimmer
      if (p >= 1 && hash(cell.c, cell.r, Math.floor(t * 4)) > 0.996) {
        glow = Math.max(glow, 0.6);
      }

      if (ch === ' ') continue;
      if (color + alpha !== lastStyle) {
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha;
        lastStyle = color + alpha;
      }
      ctx.fillText(ch, x, y);
      if (glow > 0.03) glowing.push(ch, x, y, glow * cell.fade);
    }

    ctx.fillStyle = dark ? '#ffffff' : '#000000';
    for (let i = 0; i < glowing.length; i += 4) {
      ctx.globalAlpha = Math.min(1, glowing[i + 3] * 0.85);
      ctx.fillText(glowing[i], glowing[i + 1], glowing[i + 2]);
    }
    ctx.globalAlpha = 1;

    // Debug overlay
    if (this.config.debug) {
      ctx.globalAlpha = 0.42;
      ctx.drawImage(this.image, this.offsetX, this.offsetY, this.cols * this.cellW, this.rows * this.cellH);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1.5;
      const f = this.settings.face || {};
      ctx.beginPath();
      ctx.ellipse(
        this.offsetX + f.x * this.cols * this.cellW,
        this.offsetY + f.y * this.rows * this.cellH,
        f.w * this.cols * this.cellW,
        f.h * this.rows * this.cellH,
        0,
        0,
        Math.PI * 2
      );
      for (const e of this.eyes) {
        ctx.moveTo(this.offsetX + (e.cx + e.rx) * this.cellW, this.offsetY + e.cy * this.cellH);
        ctx.ellipse(
          this.offsetX + e.cx * this.cellW,
          this.offsetY + e.cy * this.cellH,
          e.rx * this.cellW,
          e.ry * this.cellH,
          0,
          0,
          Math.PI * 2
        );
      }
      for (const poly of this.settings.body || []) {
        poly.forEach(([hx, hy], i) =>
          ctx[i ? 'lineTo' : 'moveTo'](
            this.offsetX + hx * this.cols * this.cellW,
            this.offsetY + hy * this.rows * this.cellH
          )
        );
        ctx.closePath();
      }
      ctx.stroke();
    }

    ctx.restore();

    if (dark && this.config.glow > 0.01) this.drawBloom(W, H);
    this.drawLens(t, dark, false);
  }

  drawBackdrop(t, motion, dark) {
    const ctx = this.ctx;
    const S = this.stage;
    ctx.font = `${this.bg.h * 0.95}px ${FONT}`;
    ctx.textBaseline = 'top';
    ctx.fillStyle = dark ? 'rgb(190,205,220)' : 'rgb(90,95,105)';
    const tm = t * motion;
    const fade = this.image ? smooth(0, 1.4, t) : 1;

    for (let r = 0; r < this.bg.rows; r++) {
      for (let c = 0; c < this.bg.cols; c++) {
        if (this.bg.skip && this.bg.skip[r * this.bg.cols + c]) continue;
        const n =
          Math.sin(c * 0.09 + tm * 0.35) +
          Math.sin(r * 0.15 - tm * 0.25 + c * 0.03) +
          Math.sin((c + r) * 0.05 + tm * 0.2);
        const v = (n + 3) / 6;
        const u = c / this.bg.cols;
        const w = r / this.bg.rows;
        const beam = Math.exp(-Math.pow((u - 0.15 - w * 0.55) * 4.0, 2)) * (1 - w * 0.45);
        const level = v * (0.35 + beam * 0.95);
        if (level < 0.26) continue;
        ctx.globalAlpha =
          fade * clamp((level - 0.26) * (dark ? (this.image ? 0.85 : 0.6) : 0.5), 0, 0.42);
        ctx.fillText(
          BG_RAMP[clamp(Math.floor(level * BG_RAMP.length), 1, BG_RAMP.length - 1)],
          c * this.bg.w,
          r * this.bg.h
        );
      }
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = dark ? 'rgba(220,235,255,0.34)' : 'rgba(0,0,0,0.18)';
    for (const d of this.dust) {
      const x = ((d.x + t * 0.004 * d.s) % 1) * S.w;
      const y = ((d.y - t * 0.006 * d.s + 1) % 1) * S.h + Math.sin(t * 0.5 + d.p) * 8;
      ctx.fillRect(x, y, d.s * 1.8, d.s * 1.8);
    }
  }

  drawBloom(W, H) {
    const bw = Math.ceil(W / 3);
    const bh = Math.ceil(H / 3);
    if (this.bloom.width !== bw || this.bloom.height !== bh) {
      this.bloom.width = bw;
      this.bloom.height = bh;
    }
    this.bctx.clearRect(0, 0, bw, bh);
    this.bctx.drawImage(this.canvas, 0, 0, bw, bh);
    this.ctx.save();
    this.ctx.globalCompositeOperation = 'lighter';
    this.ctx.globalAlpha = clamp(this.config.glow, 0, 1.2);
    this.ctx.filter = 'blur(5px)';
    this.ctx.drawImage(this.bloom, 0, 0, W, H);
    this.ctx.restore();
  }

  drawLens(t, dark, skipFade) {
    const ctx = this.ctx;
    const S = this.stage;
    const cx = S.w / 2;
    const cy = S.h / 2;
    const vig = ctx.createRadialGradient(cx, cy, S.h * 0.42, cx, cy, Math.max(S.w, S.h) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, dark ? 'rgba(0,0,0,0.62)' : 'rgba(0,0,0,0.2)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, S.w, S.h);

    if (this.grain) {
      ctx.save();
      ctx.globalAlpha = dark ? 0.045 : 0.05;
      ctx.globalCompositeOperation = 'overlay';
      ctx.translate(Math.random() * 160, Math.random() * 160);
      ctx.fillStyle = this.grain;
      ctx.fillRect(-160, -160, S.w + 160, S.h + 160);
      ctx.restore();
    }

    if (!skipFade) {
      const fadeIn = 1 - smooth(0, 1.1, t);
      if (fadeIn > 0) {
        ctx.fillStyle = `rgba(0,0,0,${fadeIn})`;
        ctx.fillRect(0, 0, S.w, S.h);
      }
    }
  }
}
