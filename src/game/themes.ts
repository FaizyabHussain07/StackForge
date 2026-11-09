import { GameTheme, ThemeConfig } from '../types/game';
import * as THREE from 'three';

export const THEMES: Record<GameTheme, ThemeConfig> = {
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
  dollar: {
    id: 'dollar',
    name: 'Dollar Tycoon',
    icon: '💵',
    description: 'High-roller 24K gold bullion ingots and emerald currency vault sparkles.',
    bgHex: 0x06140f,
    fogHex: 0x06140f,
    plinthColor: 0x082419,
    conduitColor: 0xffd700,
    conduitEmissive: 0x10b981,
    keyLightColor: 0xfef08a,
    fillLightColor: 0x10b981,
    rimLightColor: 0xeab308,
    particleColors: [0x10b981, 0x34d399, 0xfacc15, 0xffffff],
    accentCss: 'from-emerald-400 via-teal-400 to-amber-300',
    badgeCss: 'border-emerald-500 bg-emerald-950/70 text-emerald-300',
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

export function getThemeTowerColor(theme: GameTheme, heightIndex: number, _color: THREE.Color): THREE.Color {
  if (theme === 'dollar') {
    // Rich money green to gleaming 24K gold bullion cycle
    const hues = [145, 155, 135, 48, 42, 52];
    const baseHue = hues[Math.floor(heightIndex / 5) % hues.length];
    const microHue = (baseHue + (heightIndex % 5) * 3) % 360;
    _color.setHSL(microHue / 360, 0.92, 0.52);
    return _color.clone();
  }

  if (theme === 'cyberpunk') {
    // Electric cyan, violet, and hot magenta
    const hues = [185, 195, 270, 290, 320, 340];
    const baseHue = hues[Math.floor(heightIndex / 5) % hues.length];
    const microHue = (baseHue + (heightIndex % 5) * 4) % 360;
    _color.setHSL(microHue / 360, 0.98, 0.58);
    return _color.clone();
  }

  if (theme === 'celestial') {
    // Cosmic sapphire, amethyst, diamond star
    const hues = [220, 240, 265, 285, 300, 210];
    const baseHue = hues[Math.floor(heightIndex / 5) % hues.length];
    const microHue = (baseHue + (heightIndex % 5) * 3) % 360;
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
