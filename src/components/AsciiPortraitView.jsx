import React, { useEffect, useRef } from 'react';
import portraitImg from '../assets/portrait.jpg';
import { AsciiPortraitEngine } from '../engine/asciiEngine';
import { FEATURED_PORTRAIT_SETTINGS } from '../engine/presets';

/**
 * Container-aware wrapper for the living Animated ASCII Portrait.
 * Adapts smoothly whether placed in a split card beside the 2027 greeting
 * or expanded to fill the full screen.
 */
export default function AsciiPortraitView({ config, className = '' }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);

  useEffect(() => {
    const engine = new AsciiPortraitEngine(canvasRef.current, {
      getBounds: () => {
        const el = containerRef.current;
        if (!el) return { w: window.innerWidth, h: window.innerHeight };
        return { w: el.clientWidth || 360, h: el.clientHeight || 600 };
      },
    });
    engine.updateConfig(config);
    engine.loadImage(portraitImg, FEATURED_PORTRAIT_SETTINGS);
    engineRef.current = engine;

    const ro = new ResizeObserver(() => {
      engine.build();
    });
    if (containerRef.current) ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.updateConfig(config);
  }, [config]);

  return (
    <div ref={containerRef} className={`ascii-view ${className}`}>
      <canvas
        ref={canvasRef}
        className="ascii-view-canvas"
        aria-label="Animated ASCII Portrait"
      />
    </div>
  );
}
