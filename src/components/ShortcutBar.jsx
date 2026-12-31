import React from 'react';

const ITEMS = [
  { key: 'R', label: 'Replay' },
  { key: 'T', label: 'Theme' },
  { key: 'D', label: 'Debug' },
  { key: 'Space', label: 'Pause' },
  { key: 'S', label: 'Export' },
];

export default function ShortcutBar() {
  return (
    <div className="shortcut-bar" aria-hidden="true">
      {ITEMS.map((item) => (
        <span className="shortcut-item" key={item.key}>
          <span className="kbd">{item.key}</span>
          <span>{item.label}</span>
        </span>
      ))}
    </div>
  );
}
