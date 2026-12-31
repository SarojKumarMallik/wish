# Animated ASCII Portrait Studio (React + Vite)

Turn any photo into a **living, breathing portrait made of glowing ASCII characters** — now rebuilt as a modern **React + Vite** studio app with glassmorphic UI, live customization controls, a built-in demo portrait, eye calibration, and instant PNG export.

Your photo stays **100% private in your browser**: nothing is ever uploaded.

## Quick Start

```bash
npm install
npm run dev
```

Then open the local URL shown in the terminal (default: `http://localhost:5173`).

## Build for Production

```bash
npm run build
npm run preview
```

## Features

- **Full-Window Living Canvas**: Drifting ASCII fog backdrop, diagonal light beam, dust motes, film grain, bloom glow, soft cursor spotlight, and click ripples.
- **Built-in Demo Portrait**: Click **Launch Studio Demo Portrait** on the welcome screen to test blinking, gaze tracking, hair wind, and live controls immediately.
- **Drag & Drop Upload**: Drop any JPG, PNG, or WebP anywhere on the window.
- **Studio Controls Drawer**:
  - **Theme**: Dark / Paper
  - **Color Palettes**: Original Photo Color, Silver Mono, Phosphor Green, Amber CRT, Electric Cyan
  - **Character Styles**: Classic, Minimal, Blocks, Digital, Fine
  - **Live Sliders**: Character Size, Bloom Glow, Wind Strength
  - **Wind Direction**: Left, Right, Up, Still
  - **Toggles**: Pause/Resume Motion, Debug Overlay
- **3-Point Calibration (`C`)**: Click left eye, right eye, and chin to enable blinking and cursor eye-tracking with copyable settings output.
- **Keyboard Shortcuts**:
  - `R` — Replay decoding reveal
  - `C` — Calibrate eyes & face
  - `T` — Toggle Dark / Paper theme
  - `D` — Toggle debug overlay
  - `S` — Export current frame as PNG
  - `Space` — Pause / resume motion

## Project Structure

```text
├── index.html
├── package.json
├── vite.config.js
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── index.css
│   ├── engine/
│   │   ├── asciiEngine.js    # Core canvas rendering & animation engine
│   │   ├── presets.js        # Character ramps, color modes & defaults
│   │   └── demoPortrait.js   # Procedural studio demo portrait generator
│   └── components/
│       ├── WelcomeScreen.jsx # Landing dropzone & demo launcher
│       ├── TopBar.jsx        # Floating glassmorphic toolbar
│       ├── StudioPanel.jsx   # Collapsible live control drawer
│       ├── CalibrationHUD.jsx# 3-point eye/face setup & copyable modal
│       └── ShortcutBar.jsx   # Keyboard shortcut hint pill
└── tools/
    └── embed-photo.js        # Legacy helper script (kept intact)
```

## License

[MIT](LICENSE)
