import { GameTheme, ThemeConfig } from '../types/game';
import * as THREE from 'three';

export const THEMES: Record<GameTheme, ThemeConfig> = {
  dollar: {
    id: 'dollar',
    name: 'Dollar Tycoon',
    icon: '💵',
    description: 'Crisp 100-dollar banknote bundles & 24K gold bullion currency stacks.',
    bgHex: 0x06140f,
    fogHex: 0x06140f,
    plinthColor: 0x062817,
    conduitColor: 0xffd700,
    conduitEmissive: 0x10b981,
    keyLightColor: 0xfef08a,
    fillLightColor: 0x10b981,
    rimLightColor: 0xeab308,
    particleColors: [0x10b981, 0x34d399, 0xfacc15, 0xffffff],
    accentCss: 'from-emerald-400 via-teal-400 to-amber-300',
    badgeCss: 'border-emerald-500 bg-emerald-950/70 text-emerald-300',
  },
  magma: {
    id: 'magma',
    name: 'Infernal Forge',
    icon: '🔥',
    description: 'Volcanic obsidian and blazing lava conduits with rising molten embers.',
    bgHex: 0x090d16,
    fogHex: 0x090d16,
    plinthColor: 0x0d1117,
    conduitColor: 0xff5500,
    conduitEmissive: 0xff3300,
    keyLightColor: 0xffecd2,
    fillLightColor: 0xff7700,
    rimLightColor: 0xff4500,
    particleColors: [0xffaa00, 0xff4500, 0xffffff, 0xffd700],
    accentCss: 'from-amber-400 via-orange-500 to-rose-500',
    badgeCss: 'border-orange-500 bg-orange-950/70 text-orange-300',
  },
  cyberpunk: {
    id: 'cyberpunk',
    name: 'Neon Synthwave',
    icon: '⚡',
    description: 'Ultraviolet laser matrix with electric cyan and magenta pulses.',
    bgHex: 0x070617,
    fogHex: 0x070617,
    plinthColor: 0x0f0b29,
    conduitColor: 0x06b6d4,
    conduitEmissive: 0xd946ef,
    keyLightColor: 0x38bdf8,
    fillLightColor: 0xec4899,
    rimLightColor: 0x06b6d4,
    particleColors: [0x06b6d4, 0xd946ef, 0x38bdf8, 0xffffff],
    accentCss: 'from-cyan-400 via-fuchsia-500 to-pink-500',
    badgeCss: 'border-cyan-500 bg-cyan-950/70 text-cyan-300',
  },
  celestial: {
    id: 'celestial',
    name: 'Cosmic Celestial',
    icon: '🌌',
    description: 'Deep cosmic void with crystalline nebulas and stellar stardust.',
    bgHex: 0x030712,
    fogHex: 0x030712,
    plinthColor: 0x0f172a,
    conduitColor: 0x818cf8,
    conduitEmissive: 0x6366f1,
    keyLightColor: 0xc7d2fe,
    fillLightColor: 0x6366f1,
    rimLightColor: 0xa855f7,
    particleColors: [0x818cf8, 0xa855f7, 0x38bdf8, 0xffffff],
    accentCss: 'from-indigo-400 via-purple-500 to-pink-400',
    badgeCss: 'border-indigo-500 bg-indigo-950/70 text-indigo-300',
  },
};

// Texture Cache for high rendering performance
const textureCache: Partial<Record<GameTheme, THREE.CanvasTexture>> = {};

export function getThemeTexture(theme: GameTheme): THREE.CanvasTexture {
  if (textureCache[theme]) return textureCache[theme]!;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  if (theme === 'dollar') {
    // 💵 REAL $100 DOLLAR BILL BUNDLE TEXTURE
    // Base green banknote paper
    ctx.fillStyle = '#17472e';
    ctx.fillRect(0, 0, 512, 512);

    // Fine security crosshatch
    ctx.strokeStyle = '#225d3e';
    ctx.lineWidth = 1;
    for (let i = 0; i < 512; i += 12) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    // Outer double ornate border
    ctx.strokeStyle = '#a3e635';
    ctx.lineWidth = 6;
    ctx.strokeRect(16, 16, 480, 480);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, 456, 456);

    // Corner $100 Numerals
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 36px "Chakra Petch", sans-serif';
    ctx.fillText('$100', 38, 70);
    ctx.fillText('$100', 390, 70);
    ctx.fillText('$100', 38, 470);
    ctx.fillText('$100', 390, 470);

    // Top Header: "FEDERAL RESERVE NOTE"
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('FEDERAL RESERVE NOTE', 256, 55);

    // Central Treasury Oval Medallion
    ctx.fillStyle = '#0f2f1e';
    ctx.beginPath();
    ctx.ellipse(256, 256, 170, 110, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Central Text: "THE UNITED STATES OF AMERICA"
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 18px "Chakra Petch", sans-serif';
    ctx.fillText('UNITED STATES OF AMERICA', 256, 220);

    // Giant $100 in Center
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 80px "Chakra Petch", sans-serif';
    ctx.fillText('$100', 256, 290);

    // "ONE HUNDRED DOLLARS"
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.fillText('★ ONE HUNDRED DOLLARS ★', 256, 335);

    // Gold Currency Strap Band across center
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(0, 235, 512, 42);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 235, 512, 42);

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 18px "JetBrains Mono", monospace';
    ctx.fillText('$10,000 STACK BAND', 256, 262);

  } else if (theme === 'magma') {
    // 🔥 INFERNAL CRACKED VOLCANIC MAGMA TEXTURE
    ctx.fillStyle = '#0b0c10';
    ctx.fillRect(0, 0, 512, 512);

    // Lava glow streaks
    for (let i = 0; i < 40; i++) {
      const x1 = Math.random() * 512;
      const y1 = Math.random() * 512;
      const x2 = x1 + (Math.random() - 0.5) * 160;
      const y2 = y1 + (Math.random() - 0.5) * 160;

      ctx.strokeStyle = i % 2 === 0 ? '#ff3b00' : '#ff9100';
      ctx.lineWidth = 4 + Math.random() * 8;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // White-hot core inside crack
      ctx.strokeStyle = '#ffecd2';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Border heat rim
    ctx.strokeStyle = '#ff5500';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 504);

  } else if (theme === 'cyberpunk') {
    // ⚡ NEON SYNTHWAVE PCB CIRCUIT MATRIX
    ctx.fillStyle = '#080616';
    ctx.fillRect(0, 0, 512, 512);

    // Neon circuit lines
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 3;
    for (let i = 40; i < 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    // Magenta processor nodes
    ctx.fillStyle = '#ec4899';
    for (let x = 40; x < 512; x += 128) {
      for (let y = 40; y < 512; y += 128) {
        ctx.fillRect(x - 8, y - 8, 16, 16);
      }
    }

    // Outer cyber laser border
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 500);

  } else {
    // 🌌 CELESTIAL CRYSTAL VOID
    ctx.fillStyle = '#060a1d';
    ctx.fillRect(0, 0, 512, 512);

    // Starlight crystal facets
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2;
    for (let i = 0; i < 25; i++) {
      ctx.beginPath();
      ctx.arc(Math.random() * 512, Math.random() * 512, 10 + Math.random() * 40, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Diamond stars
    ctx.fillStyle = '#c7d2fe';
    for (let i = 0; i < 60; i++) {
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
    }

    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 500);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  textureCache[theme] = texture;
  return texture;
}

export function getThemeTowerColor(theme: GameTheme, heightIndex: number, _color: THREE.Color): THREE.Color {
  if (theme === 'dollar') {
    // Crisp currency green to 24K gold bullion sheen
    const hues = [142, 148, 155, 46, 42, 50];
    const baseHue = hues[Math.floor(heightIndex / 4) % hues.length];
    const microHue = (baseHue + (heightIndex % 4) * 2) % 360;
    _color.setHSL(microHue / 360, 0.9, 0.48);
    return _color.clone();
  }

  if (theme === 'cyberpunk') {
    // Electric cyan, neon purple, and hot magenta
    const hues = [185, 195, 270, 290, 320, 340];
    const baseHue = hues[Math.floor(heightIndex / 4) % hues.length];
    const microHue = (baseHue + (heightIndex % 4) * 4) % 360;
    _color.setHSL(microHue / 360, 0.98, 0.58);
    return _color.clone();
  }

  if (theme === 'celestial') {
    // Cosmic sapphire, amethyst, diamond star
    const hues = [220, 240, 265, 285, 300, 210];
    const baseHue = hues[Math.floor(heightIndex / 4) % hues.length];
    const microHue = (baseHue + (heightIndex % 4) * 3) % 360;
    _color.setHSL(microHue / 360, 0.88, 0.6);
    return _color.clone();
  }

  // Magma default: Red-Orange Magma to Solar Gold
  const hues = [16, 28, 42, 52, 160, 195, 275, 330];
  const baseHue = hues[Math.floor(heightIndex / 6) % hues.length];
  const microHue = (baseHue + (heightIndex % 6) * 3) % 360;
  _color.setHSL(microHue / 360, 0.95, 0.54);
  return _color.clone();
}
