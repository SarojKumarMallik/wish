import React, { useEffect, useRef, useState } from 'react';
import { Target, TrendingUp, HeartPulse, Camera } from 'lucide-react';
import { GREETINGS_2027, TIMELINE } from '../data/greetings';
import { LOCALIZED_WISHES } from '../data/localizedWishes';
import { NewYearSceneRenderer } from '../engine/newYearScene';

const GOAL_ICONS = [Target, TrendingUp, HeartPulse, Camera];

/**
 * Right-side "Happy New Year 2027" Fireworks Show + Synchronized Multilingual Wishes Card
 * Uses crisp lucide-react icons (no star emojis) and switches language in exact sync with the top greeting.
 */
export default function NewYearStage({
  time,
  playing,
  showOpening = false,
  onTick,
  burstSignal,
}) {
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const playingRef = useRef(playing);
  const [activeLang, setActiveLang] = useState(GREETINGS_2027[0]);

  playingRef.current = playing;

  useEffect(() => {
    if (!burstSignal || !rendererRef.current) return;
    rendererRef.current.triggerBurst(0.5, 0.34, 120, 1.2);
    setTimeout(() => rendererRef.current?.triggerBurst(0.28, 0.25, 90, 1.0), 180);
    setTimeout(() => rendererRef.current?.triggerBurst(0.72, 0.24, 90, 1.0), 340);
  }, [burstSignal]);

  useEffect(() => {
    if (time < 0.2 && rendererRef.current) {
      rendererRef.current.reset();
    }
  }, [time]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const renderer = new NewYearSceneRenderer();
    rendererRef.current = renderer;

    let rafId;
    let last = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = Math.max(1, parent.clientWidth || 360);
      const h = Math.max(1, parent.clientHeight || 640);
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      renderer.initScene(w, h);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas.parentElement);

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (playingRef.current) {
        onTick(dt);
      }

      const w = canvas.width || 360;
      const h = canvas.height || 640;
      renderer.draw(ctx, w, h, 0, playingRef.current ? dt : 0, TIMELINE.TOTAL, {
        showCountdown: false,
        showTitle: !showOpening,
        onLanguageChange: (langObj) => setActiveLang(langObj),
      });

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [onTick, showOpening]);

  const wish = LOCALIZED_WISHES[activeLang.id] || LOCALIZED_WISHES[1];
  const isRtl = Boolean(activeLang.rtl);

  return (
    <div className="ny-stage ny-fireworks-stage" role="region" aria-label="Happy New Year 2027">
      <canvas ref={canvasRef} className="ny-canvas" />

      {!showOpening && (
        <div className="ny-wish-card-wrap">
          <div
            key={activeLang.id}
            className={`lux-wish-card ${isRtl ? 'is-rtl' : ''}`}
            lang={activeLang.lang}
          >
            <p className="lux-wish-lead">{wish.lead}</p>

            <div className="lux-wish-divider" aria-hidden="true" />

            <ul className="lux-goals-grid">
              {wish.goals.map((label, idx) => {
                const Icon = GOAL_ICONS[idx];
                return (
                  <li key={idx} className="lux-goal-item">
                    <span className="lux-goal-icon" aria-hidden="true">
                      <Icon size={14} strokeWidth={2} />
                    </span>
                    <span className="lux-goal-text">{label}</span>
                  </li>
                );
              })}
            </ul>

            <div className="lux-wish-divider subtle" aria-hidden="true" />

            <p className="lux-wish-footer">{wish.footer}</p>
          </div>
        </div>
      )}
    </div>
  );
}
