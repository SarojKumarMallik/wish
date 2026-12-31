import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  Sparkles,
  User,
  LayoutGrid,
} from 'lucide-react';
import { DEFAULT_CONFIG, getDefaultCharSize } from './engine/presets';
import { IndianMusicEngine } from './engine/indianMusic';
import { GREETINGS_2027, TIMELINE, getTimelineState } from './data/greetings';
import GiftIntroPage from './components/GiftIntroPage';
import NewYearStage from './components/NewYearStage';
import AsciiPortraitView from './components/AsciiPortraitView';
import StudioPanel from './components/StudioPanel';

const formatTime = (s) => {
  const sec = Math.max(0, Math.floor(s));
  const m = Math.floor(sec / 60);
  const r = sec % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
};

export default function App() {
  // End-to-end flow: starts on full-screen Gift Box -> opens with fireworks & music -> reveals Wish + Portrait
  const [unwrapped, setUnwrapped] = useState(false);
  const [openingAnim, setOpeningAnim] = useState(false);
  const [viewMode, setViewMode] = useState('both'); // 'both' | 'wish' | 'portrait'
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [burstSignal, setBurstSignal] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);
  const [config, setConfig] = useState(() => ({
    ...DEFAULT_CONFIG,
    charSize: getDefaultCharSize(),
    theme: 'dark',
  }));

  const musicRef = useRef(null);
  const openTimerRef = useRef(null);

  useEffect(() => {
    const music = new IndianMusicEngine();
    musicRef.current = music;
    return () => {
      clearTimeout(openTimerRef.current);
      music.destroy();
      musicRef.current = null;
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

  const toggleMusic = useCallback(() => {
    if (!musicRef.current) return;
    if (musicOn) {
      musicRef.current.stop();
      setMusicOn(false);
    } else {
      const started = musicRef.current.start();
      if (started) setMusicOn(true);
    }
  }, [musicOn]);

  // First click on the gift box: fly lid off, burst fireworks, start Indian instrumental music, then reveal the showcase
  const handleOpenGift = useCallback(() => {
    if (openingAnim || unwrapped) return;
    setOpeningAnim(true);
    setBurstSignal((n) => n + 1);
    if (musicRef.current) {
      const started = musicRef.current.start();
      if (started) setMusicOn(true);
    }

    openTimerRef.current = setTimeout(() => {
      setUnwrapped(true);
      setOpeningAnim(false);
      setTime(TIMELINE.GREETING_START);
      setPlaying(true);
    }, 1150);
  }, [openingAnim, unwrapped]);

  const handleReplay = useCallback(() => {
    clearTimeout(openTimerRef.current);
    setPanelOpen(false);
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

  const handleScrub = useCallback((e) => {
    const val = parseFloat(e.target.value);
    setTime(val);
  }, []);

  const updateConfig = useCallback((partial) => {
    setConfig((prev) => ({ ...prev, ...partial }));
  }, []);

  const handleReset = useCallback(() => {
    setConfig((prev) => ({
      ...DEFAULT_CONFIG,
      charSize: getDefaultCharSize(),
      theme: prev.theme,
    }));
  }, []);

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
      } else if (k === 'm') {
        toggleMusic();
      } else if (k === 'escape' && panelOpen) {
        setPanelOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [unwrapped, handleOpenGift, handleTogglePlay, handleReplay, toggleMusic, panelOpen]);

  const st = getTimelineState(time);
  const statusText =
    st.phase === 'opening'
      ? '2027 Celebration'
      : st.phase === 'greetings'
      ? `${st.greetingIndex + 1} / ${GREETINGS_2027.length} · ${
          GREETINGS_2027[st.greetingIndex].language
        }`
      : 'Finale';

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

            <button
              className={`fab-btn ${panelOpen ? 'active' : ''}`}
              onClick={() => setPanelOpen((o) => !o)}
              title="Portrait Studio Controls"
              aria-label="Portrait Studio Controls"
            >
              <SlidersHorizontal size={16} />
            </button>
          </div>

          {/* Collapsible ASCII Portrait Studio Controls */}
          <StudioPanel
            open={panelOpen}
            config={config}
            onChange={updateConfig}
            onReset={handleReset}
            onClose={() => setPanelOpen(false)}
          />
        </>
      )}
    </div>
  );
}
