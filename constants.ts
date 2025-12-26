
export const TILE_SIZE = 32;
export const MAX_SWITCHES = 50;
export const MAX_VARIABLES = 50;

export const TILE_COLORS: Record<number, string> = {
  0: 'transparent',
  1: '#4d8c32', // Grass
  2: '#7dbb5a', // Light Grass
  3: '#2d4c2d', // Forest
  4: '#a3c26d', // Moss
  5: '#d2b48c', // Path
  6: '#8b4513', // Deep Soil
  7: '#cd853f', // Wood
  8: '#696969', // Gray Stone
  9: '#a9a9a9', // Light Stone
  10: '#f5f5f5', // Snow
  11: '#2b4f81', // Deep Water
  12: '#4facf7', // Shallow Water
  13: '#ff3e7f', // Event Meta
  14: '#ffd700', // Path Marker
  15: '#00d9ff', // Actor/NPC
};

export const UI_COLORS = {
  chrome: '#2b2b2e',
  chromeBorder: '#3f3f42',
  background: '#121214',
  windowBackground: 'rgba(21, 24, 28, 0.94)',
  windowBorder: 'rgba(255, 255, 255, 0.25)',
  windowAccent: '#f97316',
  textTypingSpeed: 30,
  collisionOverlay: 'rgba(255, 0, 0, 0.4)',
  directionalPass: 'rgba(0, 255, 0, 0.6)',
};
