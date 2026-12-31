import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Sparkles,
  User,
  LayoutGrid,
} from 'lucide-react';
import { DEFAULT_CONFIG, getDefaultCharSize } from './engine/presets';
import { TIMELINE } from './data/greetings';
import GiftIntroPage from './components/GiftIntroPage';
import NewYearStage from './components/NewYearStage';
import AsciiPortraitView from './components/AsciiPortraitView';

export default function App() {
  // End-to-end flow: starts on full-screen Gift Box -> opens with fireworks -> reveals Wish + Portrait
  const [unwrapped, setUnwrapped] = useState(false);
  const [openingAnim, setOpeningAnim] = useState(false);
  const [viewMode, setViewMode] = useState('both'); // 'both' | 'wish' | 'portrait'
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [burstSignal, setBurstSignal] = useState(0);
  const [config] = useState(() => ({
    ...DEFAULT_CONFIG,
    charSize: getDefaultCharSize(),
    theme: 'dark',
  }));

  const openTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      clearTimeout(openTimerRef.current);
    };
  }, []);

  const handleTick = useCallback((dt) => {
    setTime((prev) => {
      const next = prev + dt;
      return next >= TIMELINE.TOTAL ? TIMELINE.TOTAL : next;
    });
  }, []);

  useEffect(() => {
    if (time >= TIMELINE.TOTAL && playing) {
      setPlaying(false);
    }
  }, [time, playing]);

  // First click on the gift box: fly lid off, burst fireworks, then reveal the showcase
  const handleOpenGift = useCallback(() => {
    if (openingAnim || unwrapped) return;
    setOpeningAnim(true);
    setBurstSignal((n) => n + 1);

    openTimerRef.current = setTimeout(() => {
      setUnwrapped(true);
      setOpeningAnim(false);
      setTime(TIMELINE.GREETING_START);
      setPlaying(true);
    }, 1150);
  }, [openingAnim, unwrapped]);

  const handleReplay = useCallback(() => {
    clearTimeout(openTimerRef.current);
    setPlaying(false);
    setTime(0);
    setOpeningAnim(false);
    setUnwrapped(false);
  }, []);

  const handleTogglePlay = useCallback(() => {
    if (time >= TIMELINE.TOTAL) {
      setTime(TIMELINE.GREETING_START);
      setPlaying(true);
      return;
    }
    setPlaying((p) => !p);
  }, [time]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (!unwrapped) {
        if (k === 'enter' || k === ' ') {
          e.preventDefault();
          handleOpenGift();
        }
        return;
      }
      if (k === ' ') {
        e.preventDefault();
        handleTogglePlay();
      } else if (k === 'r') {
        handleReplay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [unwrapped, handleOpenGift, handleTogglePlay, handleReplay]);

  return (
    <div className={`experience-root mode-${viewMode} ${unwrapped ? 'is-unwrapped' : 'is-wrapped'}`}>
      {/* Ambient royal night backdrop */}
      <div className="ambient-bg" aria-hidden="true" />

      {/* STEP 1: Full-screen Royal Welcome to 2027 Gift Opening Page */}
      {!unwrapped && (
        <GiftIntroPage opening={openingAnim} onOpenGift={handleOpenGift} />
      )}

      {/* STEP 2: Revealed End-to-End Dual Showcase (9:16 Greeting + Animated ASCII Portrait) */}
      {unwrapped && (
        <>
          <main className="showcase-grid is-revealed">
            {(viewMode === 'both' || viewMode === 'portrait') && (
              <section className="stage-frame portrait-frame">
                <AsciiPortraitView config={config} />
              </section>
            )}

            {(viewMode === 'both' || viewMode === 'wish') && (
              <section className="stage-frame wish-frame">
                <NewYearStage
                  time={Math.max(TIMELINE.GREETING_START, time)}
                  playing={playing}
                  showOpening={false}
                  onOpenGift={handleOpenGift}
                  onTick={handleTick}
                  burstSignal={burstSignal}
                />
              </section>
            )}
          </main>

          {/* Top-right floating view switcher & studio toggle */}
          <div className="floating-top-actions">
            <div className="mode-switcher" role="tablist" aria-label="View mode">
              <button
                className={`mode-btn ${viewMode === 'both' ? 'active' : ''}`}
                onClick={() => setViewMode('both')}
                title="Show Wish & Portrait together"
              >
                <LayoutGrid size={14} />
                <span className="mode-label">Both</span>
              </button>
              <button
                className={`mode-btn ${viewMode === 'wish' ? 'active' : ''}`}
                onClick={() => setViewMode('wish')}
                title="9:16 New Year 2027 Greeting"
              >
                <Sparkles size={14} />
                <span className="mode-label">2027</span>
              </button>
              <button
                className={`mode-btn ${viewMode === 'portrait' ? 'active' : ''}`}
                onClick={() => setViewMode('portrait')}
                title="ASCII Portrait"
              >
                <User size={14} />
                <span className="mode-label">Portrait</span>
              </button>
            </div>

            <button
              className={`fab-btn ${!playing ? 'active' : ''}`}
              onClick={handleTogglePlay}
              title={playing ? 'Pause (Space)' : 'Play (Space)'}
              aria-label={playing ? 'Pause' : 'Play'}
            >
              {playing ? <Pause size={15} /> : <Play size={15} fill="currentColor" />}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
