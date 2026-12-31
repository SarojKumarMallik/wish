import React, { useEffect, useRef } from 'react';
import { TIMELINE } from '../data/greetings';
import { NewYearSceneRenderer } from '../engine/newYearScene';

/**
 * Right-side "Happy New Year 2027" Fireworks Show:
 * Faithfully mirrors the Python Pygame fireworks PDF:
 * - Twinkling stars on midnight sky
 * - Glowing 3 -> 2 -> 1 countdown (0s - 3.3s)
 * - Triple fireworks reveal + continuous rockets & ring bursts
 * - Glowing "Happy New Year" (white w/ pink halo) & "2027" (gold w/ amber halo)
 * - City skyline with twinkling windows
 * - Real-time mirrored water reflection below the horizon line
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

  playingRef.current = playing;

  // Trigger extra fireworks when gift unwraps
  useEffect(() => {
    if (!burstSignal || !rendererRef.current) return;
    rendererRef.current.triggerBurst(0.5, 0.34, 120, 1.2);
    setTimeout(() => rendererRef.current?.triggerBurst(0.28, 0.25, 90, 1.0), 180);
    setTimeout(() => rendererRef.current?.triggerBurst(0.72, 0.24, 90, 1.0), 340);
  }, [burstSignal]);

  // Reset on replay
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
      // Keep 1x CSS pixels for super crisp & fast real-time water mirror copy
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
      renderer.draw(ctx, w, h, 0, playingRef.current ? dt : 0.016, TIMELINE.TOTAL, {
        showCountdown: !showOpening,
        showTitle: !showOpening,
      });

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [onTick, showOpening]);

  return (
    <div className="ny-stage ny-fireworks-stage" role="region" aria-label="Happy New Year 2027 Fireworks">
      <canvas ref={canvasRef} className="ny-canvas" />
    </div>
  );
}
