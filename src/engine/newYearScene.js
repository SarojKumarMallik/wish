import { GREETINGS_2027 } from '../data/greetings';

/**
 * Premium, cinema-grade 60fps HTML5 Canvas "Happy New Year 2027" Fireworks Show:
 * - Rich atmospheric midnight-to-horizon sky (blends seamlessly to #050507 on left edge)
 * - Soft volumetric celebration spotlights rising gently behind the skyline
 * - Twinkling starfield with subtle cross-glint highlights
 * - Continuous rising rockets with tapered comet tails & multi-layer particle bursts
 *   (gold, rose, cyan, mint, violet, coral) including symmetrical ring bursts & soft sky flashes
 * - Refined luxury typography:
 *     "CELEBRATING" eyebrow
 *     "Happy New Year" in luminous white/gold-rose serif
 *     "2027" in true metallic vertical gold gradient with radiant aura & ornament
 * - Two-tier depth city skyline with spires & twinkling warm/cool windows
 * - Real-time mirrored water reflection with silky horizontal shimmer ripples
 */

const GOLD = [255, 214, 102];
const WHITE = [248, 250, 255];
const PINK = [255, 105, 180];
const CYAN = [56, 189, 248];

const PALETTE = [
  [255, 214, 102], // Royal Gold
  [255, 105, 180], // Rose Pink
  [56, 189, 248],  // Electric Cyan
  [52, 211, 153],  // Emerald Mint
  [192, 132, 252], // Amethyst Violet
  [255, 148, 92],  // Warm Coral
];

const WIN_COLORS = [
  [255, 224, 130], // Warm gold
  [165, 220, 255], // Cool blue
  [255, 196, 218], // Soft rose
];

const rgb = (c, a = 1) =>
  a >= 0.999 ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const randInt = (lo, hi) => Math.floor(rand(lo, hi + 1));

export class NewYearSceneRenderer {
  constructor() {
    this.w = 0;
    this.h = 0;
    this.stars = [];
    this.backBuildings = [];
    this.buildings = [];
    this.rockets = [];
    this.particles = [];
    this.flashes = [];
    this.spawnTimer = 0;
    this.revealed = false;
    this.elapsed = 0;

    this.reflectCanvas = document.createElement('canvas');
    this.reflectCtx = this.reflectCanvas.getContext('2d');
  }

  initScene(W, H) {
    this.w = W;
    this.h = H;
    const horizonY = H * 0.72;

    this.stars = Array.from({ length: 105 }, () => ({
      x: Math.random() * W,
      y: Math.random() * Math.max(40, horizonY - H * 0.12),
      r: rand(0.6, 1.9),
      ph: rand(0, Math.PI * 2),
      glint: Math.random() > 0.86,
    }));

    // Distant silhouette skyline (adds depth & luxury atmosphere)
    this.backBuildings = [];
    const scale = Math.max(0.55, Math.min(1.25, W / 720));
    let bx = 0;
    while (bx < W) {
      const bw = Math.round(rand(42, 88) * scale);
      const bh = Math.round(rand(85, 225) * (H / 1280) * 1.15);
      this.backBuildings.push({ bx, bw, bh });
      bx += bw + randInt(-6, 4);
    }

    // Foreground detailed skyline with spires & twinkling windows
    this.buildings = [];
    bx = 0;
    while (bx < W) {
      const bw = Math.round(rand(36, 72) * scale);
      const bh = Math.round(rand(52, 168) * (H / 1280) * 1.16);
      const hasSpire = Math.random() > 0.72;
      const spireH = hasSpire ? Math.round(rand(18, 44) * (H / 1000)) : 0;
      const wins = [];
      const stepX = Math.max(9, Math.round(13 * scale));
      const stepY = Math.max(10, Math.round(15 * scale));
      for (let wy = 12; wy < bh - 12; wy += stepY) {
        for (let wx = 7; wx < bw - 9; wx += stepX) {
          if (Math.random() < 0.42) {
            wins.push({
              wx,
              wy,
              c: WIN_COLORS[randInt(0, WIN_COLORS.length - 1)],
              ph: rand(0, Math.PI * 2),
            });
          }
        }
      }
      this.buildings.push({ bx, bw, bh, spireH, wins });
      bx += bw + randInt(2, 6);
    }
  }

  reset() {
    this.rockets = [];
    this.particles = [];
    this.flashes = [];
    this.spawnTimer = 0;
    this.revealed = false;
    this.elapsed = 0;
  }

  explode(x, y, color, count = 110, speed = 250, ring = false) {
    const scale = Math.max(0.55, Math.min(1.22, Math.min(this.w, this.h) / 680));
    const scaledSpeed = speed * scale;

    // Soft atmospheric sky flash bloom
    this.flashes.push({
      x,
      y,
      color,
      r: Math.min(this.w, this.h) * 0.22,
      age: 0,
      life: 0.55,
    });

    for (let i = 0; i < count; i++) {
      let ang;
      let spd;
      if (ring) {
        ang = (2 * Math.PI * i) / count + rand(-0.035, 0.035);
        spd = scaledSpeed * rand(0.93, 1.05);
      } else {
        ang = rand(0, 2 * Math.PI);
        spd = rand(scaledSpeed * 0.22, scaledSpeed);
      }
      const isWhiteCore = Math.random() < 0.22;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: isWhiteCore ? WHITE : color,
        life: rand(1.15, 2.15),
        age: 0,
        size: rand(1.9, 3.4) * Math.max(0.75, scale),
        gravity: (ring ? 85 : 118) * scale,
        trail: [],
      });
    }
  }

  launchRocket(W, H) {
    const pad = Math.min(90, W * 0.14);
    const rx = rand(pad, W - pad);
    const ry = rand(H * 0.14, H * 0.4);
    const color = PALETTE[randInt(0, PALETTE.length - 1)];
    const scale = Math.max(0.65, H / 1080);
    this.rockets.push({
      x: rx,
      y: H * 0.72,
      targetY: ry,
      vy: rand(-620, -490) * scale,
      vx: rand(-22, 22),
      color,
      trail: [],
    });
  }

  triggerBurst(xNorm = 0.5, yNorm = 0.34, count = 110, scale = 1.0) {
    const W = this.w || 640;
    const H = this.h || 720;
    const col = PALETTE[randInt(0, PALETTE.length - 1)];
    this.explode(xNorm * W, yNorm * H, col, count, 250 * scale, Math.random() < 0.4);
  }

  drawTitle(ctx, W, H, t) {
    const cx = W / 2;
    const cy = H * 0.37;

    // Cycle smoothly through all 20 Indian languages (3.2s each, continuous loop)
    const stepDur = 3.2;
    const totalCycle = GREETINGS_2027.length * stepDur;
    const cycleT = t % totalCycle;
    const idx = Math.floor(cycleT / stepDur);
    const local = cycleT - idx * stepDur;
    const fadeIn = Math.min(1, local / 0.55);
    const fadeOut = local > stepDur - 0.55 ? Math.max(0, (stepDur - local) / 0.55) : 1;
    const langAlpha = fadeIn * fadeOut;
    const floatY = (1 - fadeIn) * 10 - (1 - fadeOut) * 10;
    const current = GREETINGS_2027[idx];

    // Subtle soft dark aura behind title so letters stay razor-sharp over fireworks
    const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.min(W, H) * 0.38);
    aura.addColorStop(0, 'rgba(5, 7, 18, 0.58)');
    aura.addColorStop(0.55, 'rgba(5, 7, 18, 0.24)');
    aura.addColorStop(1, 'rgba(5, 7, 18, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(cx - W * 0.45, cy - H * 0.24, W * 0.9, H * 0.48);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // 1. Delicate tracked eyebrow label showing the active Indian language
    const eyebrowSize = Math.max(9, Math.round(Math.min(W * 0.022, H * 0.017)));
    ctx.font = `600 ${eyebrowSize}px 'JetBrains Mono', monospace`;
    ctx.fillStyle = 'rgba(254, 240, 138, 0.82)';
    ctx.globalAlpha = langAlpha;
    ctx.fillText(`—  ${current.language.toUpperCase()}  —`, cx, H * 0.22);

    // 2. Active greeting in exact same luminous white & rose-gold halo style
    const isEnglish = current.id === 1;
    const isRtl = Boolean(current.rtl);
    const baseSize = isEnglish
      ? Math.round(Math.min(W * 0.095, H * 0.068))
      : isRtl
      ? Math.round(Math.min(W * 0.068, H * 0.052))
      : Math.round(Math.min(W * 0.062, H * 0.048));
    const fontFamily = isEnglish
      ? `'Great Vibes', Georgia, serif`
      : isRtl
      ? `'Noto Nastaliq Urdu', serif`
      : `'Space Grotesk', 'Noto Sans Devanagari', 'Noto Sans Oriya', 'Noto Sans Bengali', 'Noto Sans Telugu', 'Noto Sans Tamil', 'Noto Sans Kannada', 'Noto Sans Malayalam', 'Noto Sans Gujarati', 'Noto Sans Gurmukhi', 'Noto Sans Meetei Mayek', 'Noto Sans Tibetan', sans-serif`;

    // Auto-fit width so longer Indic greetings never clip the edges
    const maxW = W * 0.88;
    let fontSize = baseSize;
    ctx.font = `600 ${fontSize}px ${fontFamily}`;
    const measured = ctx.measureText(current.text).width;
    if (measured > maxW && measured > 0) {
      fontSize = Math.max(18, Math.floor((fontSize * maxW) / measured));
      ctx.font = `600 ${fontSize}px ${fontFamily}`;
    }

    ctx.direction = isRtl ? 'rtl' : 'ltr';
    ctx.shadowColor = 'rgba(255, 130, 175, 0.65)';
    ctx.shadowBlur = 24;
    ctx.globalAlpha = langAlpha;
    ctx.fillStyle = '#fffdf8';
    ctx.fillText(current.text, cx, H * 0.3 + floatY);
    ctx.direction = 'ltr';

    // 3. Monumental "2027" with true metallic vertical gold gradient (unchanged)
    const yrSize = Math.round(Math.min(W * 0.23, H * 0.165));
    ctx.font = `800 ${yrSize}px 'Cinzel', 'Space Grotesk', Georgia, serif`;
    const yrY = H * 0.44;
    const grad = ctx.createLinearGradient(0, yrY - yrSize * 0.52, 0, yrY + yrSize * 0.52);
    grad.addColorStop(0.0, '#fffef4');
    grad.addColorStop(0.28, '#fef08a');
    grad.addColorStop(0.55, '#f59e0b');
    grad.addColorStop(0.82, '#fde047');
    grad.addColorStop(1.0, '#b45309');

    ctx.globalAlpha = 1;
    ctx.shadowColor = 'rgba(245, 158, 11, 0.58)';
    ctx.shadowBlur = 30;
    ctx.fillStyle = grad;
    ctx.fillText('2027', cx, yrY);

    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 251, 225, 0.28)';
    ctx.lineWidth = 1;
    ctx.strokeText('2027', cx, yrY);

    // 4. Delicate gold hairline ornament below 2027 (unchanged)
    const ornY = yrY + yrSize * 0.6;
    const lineHalf = Math.min(130, W * 0.22);
    const lGrad = ctx.createLinearGradient(cx - lineHalf, ornY, cx + lineHalf, ornY);
    lGrad.addColorStop(0, 'rgba(253, 224, 71, 0)');
    lGrad.addColorStop(0.5, 'rgba(253, 224, 71, 0.85)');
    lGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.strokeStyle = lGrad;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - lineHalf, ornY);
    ctx.lineTo(cx + lineHalf, ornY);
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.translate(cx, ornY);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-3.2, -3.2, 6.4, 6.4);
    ctx.restore();
  }

  draw(ctx, W, H, _timelineTime, dt, _totalDuration = 75, opts = {}) {
    const { showTitle = true } = opts;

    if (Math.abs(W - this.w) > 4 || Math.abs(H - this.h) > 4) {
      this.initScene(W, H);
    }

    const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
    this.elapsed += safeDt;
    const t = this.elapsed;
    const horizonY = Math.round(H * 0.72);
    const refH = Math.max(10, H - horizonY);

    // 1. Rich deep midnight-to-horizon sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0.0, '#050507');
    skyGrad.addColorStop(0.42, '#070a18');
    skyGrad.addColorStop(0.78, '#101228');
    skyGrad.addColorStop(1.0, '#1e162e');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, horizonY + 2);

    // Base water fill
    ctx.fillStyle = '#05060e';
    ctx.fillRect(0, horizonY, W, refH);

    // 2. Subtle volumetric celebration spotlights rising gently behind skyline
    ctx.save();
    for (let i = 0; i < 2; i++) {
      const baseX = i === 0 ? W * 0.28 : W * 0.72;
      const sway = Math.sin(t * (0.45 + i * 0.12) + i * 2.1) * W * 0.16;
      const beamG = ctx.createLinearGradient(baseX, horizonY, baseX + sway, H * 0.08);
      beamG.addColorStop(0, i === 0 ? 'rgba(250, 204, 21, 0.085)' : 'rgba(244, 114, 182, 0.075)');
      beamG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = beamG;
      ctx.beginPath();
      ctx.moveTo(baseX - 24, horizonY);
      ctx.lineTo(baseX + 24, horizonY);
      ctx.lineTo(baseX + sway + W * 0.12, 0);
      ctx.lineTo(baseX + sway - W * 0.12, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 3. Crisp twinkling starfield (with occasional subtle cross-glint)
    for (const s of this.stars) {
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.6 + s.ph));
      const v = Math.round(235 * tw);
      ctx.fillStyle = `rgb(${v},${v},${Math.round(v * 0.94)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();

      if (s.glint && tw > 0.78) {
        const len = s.r * 3.8;
        ctx.strokeStyle = `rgba(254, 240, 138, ${(tw - 0.75) * 2.0})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(s.x - len, s.y);
        ctx.lineTo(s.x + len, s.y);
        ctx.moveTo(s.x, s.y - len);
        ctx.lineTo(s.x, s.y + len);
        ctx.stroke();
      }
    }

    // 4. Grand Fireworks Opening Burst (immediate, no countdown)
    if (!this.revealed) {
      this.revealed = true;
      this.explode(W * 0.5, H * 0.34, GOLD, 150, 310, false);
      this.explode(W * 0.24, H * 0.26, PINK, 95, 230, true);
      this.explode(W * 0.76, H * 0.26, CYAN, 95, 230, true);
    }

    // Soft sky flash blooms
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.age += safeDt;
      if (f.age >= f.life) {
        this.flashes.splice(i, 1);
        continue;
      }
      const k = 1 - f.age / f.life;
      const fg = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, f.r * (1 + f.age * 0.8));
      fg.addColorStop(0, rgb(f.color, k * 0.28));
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * (1 + f.age * 0.8), 0, Math.PI * 2);
      ctx.fill();
    }

    // Rocket spawning
    this.spawnTimer -= safeDt;
    if (this.spawnTimer <= 0) {
      this.launchRocket(W, H);
      this.spawnTimer = rand(0.42, 0.85);
    }

    // Update & draw rockets with smooth tapered trails
    const nextRockets = [];
    for (const rk of this.rockets) {
      rk.trail.push([rk.x, rk.y]);
      if (rk.trail.length > 12) rk.trail.shift();
      rk.x += rk.vx * safeDt;
      rk.y += rk.vy * safeDt;
      if (rk.y <= rk.targetY) {
        this.explode(rk.x, rk.y, rk.color, 95, 240, Math.random() < 0.34);
      } else {
        for (let i = 0; i < rk.trail.length; i++) {
          const f = (i + 1) / rk.trail.length;
          ctx.fillStyle = rgb(rk.color, f * 0.9);
          ctx.beginPath();
          ctx.arc(rk.trail[i][0], rk.trail[i][1], Math.max(0.8, 2.8 * f), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = rgb(WHITE);
        ctx.beginPath();
        ctx.arc(rk.x, rk.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
        nextRockets.push(rk);
      }
    }
    this.rockets = nextRockets;

    // Update & draw dual-layer firework particles
    const nextParticles = [];
    for (const p of this.particles) {
      p.trail.push([p.x, p.y]);
      if (p.trail.length > 7) p.trail.shift();
      p.vx *= 1 - 0.92 * safeDt;
      p.vy *= 1 - 0.92 * safeDt;
      p.vy += p.gravity * safeDt;
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.age += safeDt;
      if (p.age < p.life && p.y < horizonY + 4) {
        const ratio = Math.max(0, 1 - p.age / p.life);
        for (let idx = 0; idx < p.trail.length; idx++) {
          const tr = ratio * ((idx + 1) / p.trail.length) * 0.56;
          ctx.fillStyle = rgb(p.color, tr);
          ctx.beginPath();
          ctx.arc(p.trail[idx][0], p.trail[idx][1], Math.max(0.7, p.size * tr), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = rgb(p.color, ratio);
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.9, p.size * ratio), 0, Math.PI * 2);
        ctx.fill();
        nextParticles.push(p);
      }
    }
    this.particles = nextParticles;

    // 5. Refined Luxury Typography ("Happy New Year 2027")
    if (showTitle) {
      this.drawTitle(ctx, W, H, t);
    }

    // 6. Distant misty city skyline silhouette (depth layer)
    ctx.fillStyle = 'rgba(18, 22, 46, 0.85)';
    for (const b of this.backBuildings) {
      ctx.fillRect(b.bx, horizonY - b.bh, b.bw, b.bh);
    }

    // 7. Foreground detailed skyline with spires & twinkling windows
    const winW = Math.max(3.5, Math.round(5.5 * Math.min(1, W / 650)));
    const winH = Math.max(4.5, Math.round(6.5 * Math.min(1, W / 650)));
    for (const b of this.buildings) {
      const by = horizonY - b.bh;
      ctx.fillStyle = '#080b18';
      ctx.fillRect(b.bx, by, b.bw, b.bh);
      ctx.strokeStyle = 'rgba(72, 92, 152, 0.42)';
      ctx.lineWidth = 1;
      ctx.strokeRect(b.bx, by, b.bw, b.bh);

      if (b.spireH > 0) {
        const sx = b.bx + b.bw / 2;
        ctx.strokeStyle = 'rgba(120, 140, 200, 0.55)';
        ctx.beginPath();
        ctx.moveTo(sx, by);
        ctx.lineTo(sx, by - b.spireH);
        ctx.stroke();
        ctx.fillStyle = Math.sin(t * 3 + b.bx) > 0 ? '#f43f5e' : 'rgba(244,63,94,0.25)';
        ctx.beginPath();
        ctx.arc(sx, by - b.spireH, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const w of b.wins) {
        const tw = 0.65 + 0.35 * Math.sin(t * 2.0 + w.ph);
        ctx.fillStyle = rgb(w.c, tw * 0.9);
        ctx.fillRect(b.bx + w.wx, by + w.wy, winW, winH);
      }
    }

    // 8. Real-time mirrored water reflection below the horizon
    const srcY = Math.max(0, horizonY - refH);
    const copyH = Math.min(refH, horizonY - srcY);
    if (copyH > 4) {
      if (
        this.reflectCanvas.width !== Math.round(W) ||
        this.reflectCanvas.height !== Math.round(copyH)
      ) {
        this.reflectCanvas.width = Math.max(1, Math.round(W));
        this.reflectCanvas.height = Math.max(1, Math.round(copyH));
      }
      this.reflectCtx.clearRect(0, 0, W, copyH);
      this.reflectCtx.drawImage(ctx.canvas, 0, srcY, W, copyH, 0, 0, W, copyH);

      ctx.save();
      ctx.translate(0, horizonY + copyH);
      ctx.scale(1, -1);
      ctx.globalAlpha = 0.42;
      ctx.drawImage(this.reflectCanvas, 0, 0, W, copyH);
      ctx.restore();
    }

    // Silky dark water tint + horizontal shimmer ripples
    const wTint = ctx.createLinearGradient(0, horizonY, 0, H);
    wTint.addColorStop(0, 'rgba(8, 10, 24, 0.36)');
    wTint.addColorStop(1, 'rgba(4, 5, 12, 0.84)');
    ctx.fillStyle = wTint;
    ctx.fillRect(0, horizonY, W, refH);

    for (let i = 0; i < 18; i++) {
      const k = i / 18;
      const ry = horizonY + 6 + k * k * (refH - 12);
      const rx = ((Math.sin(t * 1.15 + i * 1.7) * 0.5 + 0.5) * W * 0.7) + W * 0.08;
      const rw = 28 + k * 70;
      ctx.fillStyle = `rgba(255, 224, 150, ${(0.2 - k * 0.12).toFixed(3)})`;
      ctx.fillRect(rx, ry, rw, 1.3 + k * 0.9);
    }

    // Soft glowing golden horizon line
    const hLine = ctx.createLinearGradient(0, horizonY, W, horizonY);
    hLine.addColorStop(0, 'rgba(253, 224, 71, 0)');
    hLine.addColorStop(0.2, 'rgba(253, 224, 71, 0.58)');
    hLine.addColorStop(0.5, 'rgba(255, 246, 200, 0.85)');
    hLine.addColorStop(0.8, 'rgba(253, 224, 71, 0.58)');
    hLine.addColorStop(1, 'rgba(253, 224, 71, 0.25)');
    ctx.strokeStyle = hLine;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(W, horizonY);
    ctx.stroke();

    // Soft left edge feather so it melts invisibly into the ASCII portrait
    const seamFade = ctx.createLinearGradient(0, 0, W * 0.12, 0);
    seamFade.addColorStop(0, '#050507');
    seamFade.addColorStop(1, 'rgba(5,5,7,0)');
    ctx.fillStyle = seamFade;
    ctx.fillRect(0, 0, W * 0.12, H);
  }
}
