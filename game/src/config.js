// Game Configuration
export const CONFIG = {
  // Canvas
  canvasWidth: 1280,
  canvasHeight: 720,
  minWidth: 960,
  minHeight: 540,
  
  // Game
  targetFPS: 60,
  maxDeltaTime: 100,
  
  // UI
  handY: 520,
  cardSpacing: 16,
  cardScale: 1,
  maxHandSize: 10,
  
  // Combat
  initialEnergy: 3,
  initialDraw: 5,
  initialHandSize: 5,
  initialMaxHP: 72,
  initialGold: 99,
  
  // Map
  mapNodeRadius: 20,
  mapRowHeight: 100,
  mapStartY: 80,
  mapStartX: 100,
  mapWidth: 800,
  
  // Colors
  colors: {
    background: '#0a0a0f',
    panel: 'rgba(16, 14, 22, 0.95)',
    panelBorder: '#3a3048',
    text: '#e8e4dc',
    textDim: '#a898c8',
    textGold: '#ffe8a0',
    textGreen: '#60c880',
    textRed: '#c86060',
    textBlue: '#60a8c8',
    textPurple: '#c8b8e8',
    attack: '#c86060',
    skill: '#60a8c8',
    power: '#c8a860',
    curse: '#808080',
    energy: '#c8a860',
    energyGlow: '#ffe8a0',
  },
  
  // Card
  cardWidth: 140,
  cardHeight: 200,
  cardCornerRadius: 8,
  
  // Animation
  animationDuration: {
    cardPlay: 300,
    damage: 500,
    block: 400,
    draw: 200,
    mapTravel: 400,
  },
  
  // Tooltips
  tooltipDelay: 300,
  tooltipOffset: 16,
  
  // Log
  maxLogEntries: 50,
  logFadeTime: 5000,
};

export const SCREENS = {
  TITLE: 'title',
  MAP: 'map',
  COMBAT: 'combat',
  REWARD: 'reward',
  SHOP: 'shop',
  EVENT: 'event',
  REST: 'rest',
  DECK: 'deck',
  VICTORY: 'victory',
  DEFEAT: 'defeat',
};

export const NODE_TYPES = {
  COMBAT: 'combat',
  ELITE: 'elite',
  BOSS: 'boss',
  REST: 'rest',
  SHOP: 'shop',
  EVENT: 'event',
};

export const INTENT_TYPES = {
  ATTACK: 'attack',
  BLOCK: 'block',
  BUFF: 'buff',
  DEBUFF: 'debuff',
};

export const CARD_TYPES = {
  ATTACK: 'attack',
  SKILL: 'skill',
  POWER: 'power',
  CURSE: 'curse',
};

export const RARITIES = {
  BASIC: 'basic',
  COMMON: 'common',
  UNCOMMON: 'uncommon',
  RARE: 'rare',
  CURSE: 'curse',
  SPECIAL: 'special',
};