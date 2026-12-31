import React from 'react';
import {
  SlidersHorizontal,
  X,
  Sun,
  Moon,
  Bug,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { COLOR_MODES, RAMP_PRESETS } from '../engine/presets';

const WIND_PRESETS = [
  { id: 'left', label: '← Left', x: -1, y: -0.15 },
  { id: 'right', label: 'Right →', x: 1, y: -0.2 },
  { id: 'up', label: '↑ Up', x: 0.25, y: -1 },
  { id: 'calm', label: 'Still', x: 0, y: 0 },
];

export default function StudioPanel({
  open,
  config,
  onChange,
  onReset,
  onClose,
}) {
  const activeWind =
    config.windStrength <= 0.05
      ? 'calm'
      : config.windX < -0.3
      ? 'left'
      : config.windY < -0.6
      ? 'up'
      : 'right';

  return (
    <aside className={`studio-panel ${open ? 'open' : ''}`} aria-label="Studio controls">
      <div className="panel-header">
        <div className="panel-title">
          <SlidersHorizontal size={15} />
          Studio Controls
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close panel">
          <X size={16} />
        </button>
      </div>

      <div className="panel-body">
        {/* Theme */}
        <div className="control-section">
          <div className="section-label">Canvas Theme</div>
          <div className="segmented">
            <button
              className={`seg-btn ${config.theme === 'dark' ? 'active' : ''}`}
              onClick={() => onChange({ theme: 'dark' })}
            >
              <Moon size={13} /> Dark
            </button>
            <button
              className={`seg-btn ${config.theme === 'paper' ? 'active' : ''}`}
              onClick={() => onChange({ theme: 'paper' })}
            >
              <Sun size={13} /> Paper
            </button>
          </div>
        </div>

        {/* Color Mode */}
        <div className="control-section">
          <div className="section-label">Color Palette</div>
          <div className="swatch-grid">
            {COLOR_MODES.map((mode) => (
              <button
                key={mode.id}
                className={`swatch-btn ${config.colorMode === mode.id ? 'active' : ''}`}
                onClick={() => onChange({ colorMode: mode.id })}
                title={mode.label}
              >
                <span className="swatch-dot" style={{ background: mode.swatch }} />
                <span>{mode.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Character Ramp */}
        <div className="control-section">
          <div className="section-label">Character Style</div>
          <div className="ramp-grid">
            {RAMP_PRESETS.map((preset) => (
              <button
                key={preset.id}
                className={`ramp-chip ${config.rampId === preset.id ? 'active' : ''}`}
                onClick={() => onChange({ rampId: preset.id })}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Character Size */}
        <div className="control-section">
          <div className="section-label">
            <span>Character Size</span>
            <span className="section-value">{config.charSize.toFixed(1)}px</span>
          </div>
          <input
            type="range"
            className="slider"
            min="6"
            max="16"
            step="0.5"
            value={config.charSize}
            onChange={(e) => onChange({ charSize: parseFloat(e.target.value) })}
          />
        </div>

        {/* Bloom Glow */}
        <div className="control-section">
          <div className="section-label">
            <span>Bloom Glow</span>
            <span className="section-value">{Math.round(config.glow * 100)}%</span>
          </div>
          <input
            type="range"
            className="slider"
            min="0"
            max="1.1"
            step="0.05"
            value={config.glow}
            onChange={(e) => onChange({ glow: parseFloat(e.target.value) })}
          />
        </div>

        {/* Wind Physics */}
        <div className="control-section">
          <div className="section-label">
            <span>Wind Strength</span>
            <span className="section-value">{Math.round(config.windStrength * 100)}%</span>
          </div>
          <input
            type="range"
            className="slider"
            min="0"
            max="2.2"
            step="0.1"
            value={config.windStrength}
            onChange={(e) => onChange({ windStrength: parseFloat(e.target.value) })}
          />
          <div className="wind-dirs">
            {WIND_PRESETS.map((wp) => (
              <button
                key={wp.id}
                className={`wind-btn ${activeWind === wp.id ? 'active' : ''}`}
                onClick={() =>
                  onChange(
                    wp.id === 'calm'
                      ? { windStrength: 0 }
                      : {
                          windX: wp.x,
                          windY: wp.y,
                          windStrength: config.windStrength < 0.2 ? 1.0 : config.windStrength,
                        }
                  )
                }
              >
                {wp.label}
              </button>
            ))}
          </div>
        </div>

        {/* Toggles */}
        <div className="control-section">
          <div className="section-label">View & Playback</div>

          <div
            className="toggle-row"
            role="switch"
            aria-checked={config.paused}
            onClick={() => onChange({ paused: !config.paused })}
          >
            <div className="toggle-info">
              {config.paused ? <Play size={14} /> : <Pause size={14} />}
              <span>{config.paused ? 'Resume Motion' : 'Pause Motion'}</span>
            </div>
            <div className={`switch ${config.paused ? 'on' : ''}`} />
          </div>

          <div
            className="toggle-row"
            role="switch"
            aria-checked={config.debug}
            onClick={() => onChange({ debug: !config.debug })}
          >
            <div className="toggle-info">
              <Bug size={14} />
              <span>Debug Overlay</span>
            </div>
            <div className={`switch ${config.debug ? 'on' : ''}`} />
          </div>
        </div>
      </div>

      <div className="panel-footer">
        <button className="btn-ghost" onClick={onReset}>
          <RotateCcw size={13} /> Reset Defaults
        </button>
      </div>
    </aside>
  );
}
