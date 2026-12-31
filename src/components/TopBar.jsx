import React from 'react';
import {
  RotateCcw,
  Sun,
  Moon,
  Download,
  SlidersHorizontal,
} from 'lucide-react';

export default function TopBar({
  config,
  panelOpen,
  onTogglePanel,
  onReplay,
  onToggleTheme,
  onExport,
}) {
  return (
    <header className="topbar">
      <div className="topbar-group">
        <button className="icon-btn" onClick={onReplay} title="Replay reveal (R)">
          <RotateCcw size={15} />
          <span className="btn-label">Replay</span>
        </button>
        <button
          className="icon-btn"
          onClick={onToggleTheme}
          title="Toggle dark / paper theme (T)"
        >
          {config.theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>
        <div className="topbar-divider" />
        <button className="icon-btn accent" onClick={onExport} title="Save as PNG (S)">
          <Download size={15} />
          <span className="btn-label">Export</span>
        </button>
        <button
          className={`icon-btn ${panelOpen ? 'active' : ''}`}
          onClick={onTogglePanel}
          title="Studio controls"
        >
          <SlidersHorizontal size={15} />
          <span className="btn-label">Studio</span>
        </button>
      </div>
    </header>
  );
}
