// Calibrated settings for the featured portrait (src/assets/portrait.jpg)
// Fractions of image width/height (x: 0 = left -> 1 = right, y: 0 = top -> 1 = bottom)
export const FEATURED_PORTRAIT_SETTINGS = {
  // Sunglasses lenses (left & right) used for subtle gaze shimmer / reflection
  eyes: [
    { x: 0.44, y: 0.28, w: 0.14, h: 0.058 },
    { x: 0.67, y: 0.295, w: 0.13, h: 0.052 },
  ],
  // Face oval (forehead to chin)
  face: { x: 0.54, y: 0.28, w: 0.29, h: 0.195 },
  // Natural breeze direction for hair strands
  wind: { x: 1.0, y: -0.15 },
  // Saree & shoulders polygon so clothing breathes gently instead of blowing like hair
  body: [
    [
      [0.0, 0.43],
      [0.34, 0.46],
      [0.54, 0.49],
      [0.74, 0.52],
      [1.0, 0.56],
      [1.0, 1.0],
      [0.0, 1.0],
    ],
  ],
  hand: [],
  fingers: [],
};

// Character ramp presets (light -> dense)
export const RAMP_PRESETS = [
  { id: 'classic', label: 'Classic', ramp: '  .:-~=+*?!7%8@0' },
  { id: 'minimal', label: 'Minimal', ramp: '  .,:-=+*#%@' },
  { id: 'blocks', label: 'Blocks', ramp: '  ░▒▓█' },
  { id: 'matrix', label: 'Digital', ramp: '  .:01|/\\+*#@' },
  {
    id: 'fine',
    label: 'Fine',
    ramp: "  .'`^\",:;Il!i~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
  },
];

// Color palette modes
export const COLOR_MODES = [
  {
    id: 'photo',
    label: 'Original',
    swatch: 'linear-gradient(135deg, #ef4444, #f59e0b, #111827)',
  },
  {
    id: 'mono',
    label: 'Silver',
    swatch: 'linear-gradient(135deg, #f8fafc, #64748b)',
  },
  {
    id: 'phosphor',
    label: 'Phosphor',
    swatch: 'linear-gradient(135deg, #4ade80, #059669)',
  },
  {
    id: 'amber',
    label: 'Amber',
    swatch: 'linear-gradient(135deg, #fbbf24, #d97706)',
  },
  {
    id: 'cyan',
    label: 'Cyber',
    swatch: 'linear-gradient(135deg, #22d3ee, #3b82f6)',
  },
];

export const getDefaultCharSize = () => {
  if (typeof window === 'undefined') return 9.0;
  const w = window.innerWidth;
  if (w < 480) return 6.5;
  if (w < 900) return 7.5;
  return 9.0;
};

export const DEFAULT_CONFIG = {
  theme: 'dark',
  colorMode: 'photo',
  rampId: 'classic',
  charSize: 9.0,
  glow: 0.55,
  windStrength: 1.0,
  windX: 1.0,
  windY: -0.15,
  debug: false,
  paused: false,
  revealSeconds: 3.1,
};
