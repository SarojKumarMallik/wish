import React, { useEffect, useRef } from 'react';
import { NewYearSceneRenderer } from '../engine/newYearScene';

const HangingLantern = ({ className, delay = '0s' }) => (
  <div className={`hanging-lantern ${className}`} style={{ animationDelay: delay }}>
    <div className="lantern-chain" />
    <svg viewBox="0 0 80 128" className="lantern-svg" aria-hidden="true">
      <defs>
        <radialGradient id="lglow" cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor="#fff9db" />
          <stop offset="45%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#b45309" stopOpacity="0.1" />
        </radialGradient>
        <linearGradient id="lbrass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#92400e" />
          <stop offset="35%" stopColor="#fde68a" />
          <stop offset="65%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
      </defs>
      {/* Top ring & dome */}
      <circle cx="40" cy="8" r="5" fill="none" stroke="url(#lbrass)" strokeWidth="2.5" />
      <path d="M24 32 Q40 8 56 32 Z" fill="url(#lbrass)" />
      <rect x="18" y="31" width="44" height="6" rx="3" fill="url(#lbrass)" />
      {/* Glowing glass chamber */}
      <rect x="20" y="37" width="40" height="58" rx="6" fill="url(#lglow)" stroke="url(#lbrass)" strokeWidth="3" />
      <line x1="33" y1="37" x2="33" y2="95" stroke="url(#lbrass)" strokeWidth="2" opacity="0.85" />
      <line x1="47" y1="37" x2="47" y2="95" stroke="url(#lbrass)" strokeWidth="2" opacity="0.85" />
      {/* Flame core */}
      <ellipse cx="40" cy="70" rx="10" ry="18" fill="#fffdf0" opacity="0.85" />
      {/* Bottom base & finial */}
      <rect x="18" y="95" width="44" height="7" rx="3" fill="url(#lbrass)" />
      <path d="M24 102 L56 102 L40 122 Z" fill="url(#lbrass)" />
      <circle cx="40" cy="123" r="3.5" fill="#fde68a" />
    </svg>
    <div className="lantern-halo" />
  </div>
);

const DiyaLamp = ({ className }) => (
  <div className={`royal-diya ${className}`} aria-hidden="true">
    <div className="diya-flame-glow" />
    <div className="diya-flame" />
    <svg viewBox="0 0 110 54" className="diya-svg">
      <defs>
        <linearGradient id="diyaGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="45%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#451a03" />
        </linearGradient>
      </defs>
      <path
        d="M8 22 Q55 32 102 22 Q86 48 55 48 Q24 48 8 22 Z"
        fill="url(#diyaGold)"
        stroke="#fef08a"
        strokeWidth="1.2"
        strokeOpacity="0.6"
      />
      <ellipse cx="55" cy="22" rx="46" ry="7" fill="#78350f" stroke="#fde68a" strokeWidth="1" opacity="0.85" />
      <ellipse cx="55" cy="23" rx="32" ry="4" fill="#fbbf24" opacity="0.45" />
    </svg>
  </div>
);

const LaurelWreath = ({ side }) => (
  <svg
    viewBox="0 0 64 110"
    className={`laurel-wreath ${side}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="laurelGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fff9db" />
        <stop offset="50%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#b45309" />
      </linearGradient>
    </defs>
    <path
      d="M52 102 C22 86 14 48 36 10"
      fill="none"
      stroke="url(#laurelGold)"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    {[
      [20, 22, -45], [27, 34, -30], [20, 44, -65], [16, 56, -50],
      [19, 69, -40], [27, 81, -25], [38, 92, -12],
      [34, 24, 15], [35, 39, 10], [32, 54, 15], [34, 68, 25], [42, 82, 35],
    ].map(([cx, cy, rot], i) => (
      <ellipse
        key={i}
        cx={cx}
        cy={cy}
        rx="10"
        ry="4.2"
        fill="url(#laurelGold)"
        transform={`rotate(${rot} ${cx} ${cy})`}
      />
    ))}
  </svg>
);

export default function GiftIntroPage({ opening, onOpenGift }) {
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const burstDoneRef = useRef(false);

  // Trigger fireworks when user clicks "Open Your Gift"
  useEffect(() => {
    if (!opening || !rendererRef.current || burstDoneRef.current) return;
    burstDoneRef.current = true;
    const r = rendererRef.current;
    r.triggerBurst(0.5, 0.42, 56, 1.55);
    setTimeout(() => r.triggerBurst(0.24, 0.28, 42, 1.2), 140);
    setTimeout(() => r.triggerBurst(0.76, 0.28, 42, 1.2), 260);
    setTimeout(() => r.triggerBurst(0.36, 0.18, 34, 1.05), 420);
    setTimeout(() => r.triggerBurst(0.64, 0.18, 34, 1.05), 520);
  }, [opening]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const renderer = new NewYearSceneRenderer();
    rendererRef.current = renderer;

    // Seed gentle celebratory fireworks right away
    renderer.triggerBurst(0.22, 0.28, 28, 0.9);
    renderer.triggerBurst(0.78, 0.27, 28, 0.9);

    let rafId;
    let last = performance.now();
    let t = 14; // Start at rich midnight with subtle golden horizon dawn peek

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      // Keep the sky in rich midnight-to-dawn twilight
      const loopT = 14 + Math.sin(t * 0.08) * 6 + t * 0.001;
      renderer.draw(ctx, window.innerWidth, window.innerHeight, loopT, dt, 75, {
        showCountdown: false,
        showTitle: false,
      });
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <main className={`royal-intro ${opening ? 'is-opening' : ''}`}>
      {/* Live starry sky, sunrise horizon, hills, water, sky lanterns & fireworks */}
      <canvas ref={canvasRef} className="royal-intro-canvas" />

      {/* Crimson velvet theater curtains draped from top corners */}
      <div className="royal-curtain left" aria-hidden="true" />
      <div className="royal-curtain right" aria-hidden="true" />

      {/* Hanging ornate brass lanterns on both sides */}
      <HangingLantern className="far-left" delay="0s" />
      <HangingLantern className="mid-left" delay="0.9s" />
      <HangingLantern className="mid-right" delay="0.4s" />
      <HangingLantern className="far-right" delay="1.3s" />

      {/* Center Grand Royal Arch */}
      <div className="royal-arch-wrap" aria-hidden="true">
        <div className="royal-arch-ring">
          <span className="arch-sparkle s1" />
          <span className="arch-sparkle s2" />
          <span className="arch-sparkle s3" />
          <span className="arch-sparkle s4" />
        </div>
        <div className="royal-arch-crest">
          <svg viewBox="0 0 120 34" className="crest-svg">
            <path
              d="M60 4 C54 14 48 16 38 14 C46 20 50 24 60 28 C70 24 74 20 82 14 C72 16 66 14 60 4 Z"
              fill="#fde68a"
            />
            <path
              d="M8 22 C24 22 36 18 46 26 M112 22 C96 22 84 18 74 26"
              fill="none"
              stroke="#fde68a"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="60" cy="4" r="3" fill="#fffdf0" />
          </svg>
        </div>
      </div>

      {/* Floor mandala + stepped golden pedestal + symmetrical diyas */}
      <div className="royal-floor" aria-hidden="true">
        <div className="floor-mandala-ring" />
        <div className="floor-horizon-glow" />
      </div>

      <DiyaLamp className="diya-left" />
      <DiyaLamp className="diya-right" />

      {/* Hero Content Column inside the Arch */}
      <div className="royal-center-stage">
        <div className="royal-welcome-label">WELCOME TO</div>

        <div className="royal-year-row">
          <LaurelWreath side="left" />
          <h1 className="royal-year-hero">2027</h1>
          <LaurelWreath side="right" />
        </div>

        {/* Stepped golden pedestal + Red velvet gift box + swirling golden orbit */}
        <div
          className="royal-gift-anchor"
          onClick={onOpenGift}
          role="button"
          tabIndex={0}
          aria-label="Open your gift"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') onOpenGift();
          }}
        >
          {/* Horizontal tilted golden stardust swoosh wrapping cleanly around the gift */}
          <svg
            viewBox="0 0 420 150"
            className="gift-orbit-svg"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="orbitGold" x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#fde047" stopOpacity="0" />
                <stop offset="28%" stopColor="#fde047" stopOpacity="0.85" />
                <stop offset="65%" stopColor="#fffdf0" stopOpacity="1" />
                <stop offset="92%" stopColor="#f59e0b" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M 38 62 C 12 108, 128 134, 240 120 C 350 106, 412 68, 378 38"
              fill="none"
              stroke="url(#orbitGold)"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <circle cx="96" cy="112" r="3.2" fill="#fffdf0" />
            <circle cx="298" cy="109" r="3.6" fill="#fde047" />
            <circle cx="366" cy="68" r="2.6" fill="#fffdf0" />
            <circle cx="52" cy="82" r="2.2" fill="#fde68a" />
          </svg>
          <div className="gift-back-burst" aria-hidden="true" />

          <div className="royal-gift-box">
            <div className={`royal-gift-lid ${opening ? 'fly' : ''}`}>
              <div className="royal-bow">
                <span className="rbow-loop l1" />
                <span className="rbow-loop l2" />
                <span className="rbow-loop r1" />
                <span className="rbow-loop r2" />
                <span className="rbow-knot" />
              </div>
              <div className="royal-lid-ribbon" />
            </div>
            <div className="royal-gift-body">
              <div className="royal-gift-pattern" />
              <div className="royal-ribbon-v" />
              <div className="royal-inner-light" />
            </div>
          </div>

          <div className="royal-pedestal" aria-hidden="true">
            <div className="pedestal-tier t1" />
            <div className="pedestal-tier t2" />
          </div>
        </div>

        {/* Ornate dark-velvet & gold plaque button: "Open Your Gift" */}
        <button
          type="button"
          className="royal-open-plaque"
          onClick={onOpenGift}
        >
          <span className="plaque-glow" aria-hidden="true" />
          <span className="plaque-text">Open Your Gift</span>
        </button>
      </div>
    </main>
  );
}
