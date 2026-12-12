// Game Constants and Data
export const CARD_TYPE = { ATTACK: 'attack', SKILL: 'skill', POWER: 'power', CURSE: 'curse' };
export const INTENT_TYPE = { ATTACK: 'attack', BLOCK: 'block', BUFF: 'buff', DEBUFF: 'debuff' };
export const NODE_TYPE = { COMBAT: 'combat', ELITE: 'elite', BOSS: 'boss', REST: 'rest', SHOP: 'shop', EVENT: 'event' };

// Card Database
export const CARDS = {
  // Starter Cards
  strike: { id: 'strike', name: 'Strike', type: CARD_TYPE.ATTACK, cost: 1, damage: 6, description: 'Deal 6 damage.', rarity: 'basic' },
  defend: { id: 'defend', name: 'Defend', type: CARD_TYPE.SKILL, cost: 1, block: 5, description: 'Gain 5 Block.', rarity: 'basic' },
  bash: { id: 'bash', name: 'Bash', type: CARD_TYPE.ATTACK, cost: 2, damage: 8, description: 'Deal 8 damage. Apply 1 Vulnerable.', vulnerable: 1, rarity: 'basic' },

  // Common Attacks
  cleave: { id: 'cleave', name: 'Cleave', type: CARD_TYPE.ATTACK, cost: 1, damage: 8, description: 'Deal 8 damage to ALL enemies.', aoe: true, rarity: 'common' },
  pierce: { id: 'pierce', name: 'Pierce', type: CARD_TYPE.ATTACK, cost: 1, damage: 9, description: 'Deal 9 damage. Ignores Block.', pierce: true, rarity: 'common' },
  wildStrike: { id: 'wildStrike', name: 'Wild Strike', type: CARD_TYPE.ATTACK, cost: 1, damage: 12, description: 'Deal 12 damage. Add a Wound to discard.', exhaust: true, rarity: 'common' },
  pommelStrike: { id: 'pommelStrike', name: 'Pommel Strike', type: CARD_TYPE.ATTACK, cost: 1, damage: 9, description: 'Deal 9 damage. Draw 1 card.', draw: 1, rarity: 'common' },
  heavyBlade: { id: 'heavyBlade', name: 'Heavy Blade', type: CARD_TYPE.ATTACK, cost: 1, damage: 14, description: 'Deal 14 damage. Costs 0 if your HP is 50% or less.', conditional: (gs) => gs.player.hp <= gs.player.maxHp * 0.5 ? 0 : 1, rarity: 'common' },
  swordBoomerang: { id: 'swordBoomerang', name: 'Sword Boomerang', type: CARD_TYPE.ATTACK, cost: 1, damage: 3, multi: 3, description: 'Deal 3 damage 3 times.', rarity: 'common' },
  clash: { id: 'clash', name: 'Clash', type: CARD_TYPE.ATTACK, cost: 0, damage: 14, description: 'Deal 14 damage. Can only be played if your hand is empty.', rarity: 'common' },

  // Common Skills
  survive: { id: 'survive', name: 'Survive', type: CARD_TYPE.SKILL, cost: 1, block: 8, description: 'Gain 8 Block. Draw 1 card.', draw: 1, rarity: 'common' },
  neutralize: { id: 'neutralize', name: 'Neutralize', type: CARD_TYPE.SKILL, cost: 0, block: 3, description: 'Gain 3 Block. Apply 1 Weak.', weak: 1, rarity: 'common' },
  shrugItOff: { id: 'shrugItOff', name: 'Shrug It Off', type: CARD_TYPE.SKILL, cost: 1, block: 8, description: 'Gain 8 Block. Draw 1 card.', draw: 1, rarity: 'common' },
  battleTrance: { id: 'battleTrance', name: 'Battle Trance', type: CARD_TYPE.SKILL, cost: 0, description: 'Draw 3 cards. Exhaust.', draw: 3, exhaust: true, rarity: 'common' },
  wildStrikeSkill: { id: 'wildStrikeSkill', name: 'Wild Strike', type: CARD_TYPE.SKILL, cost: 1, description: 'Draw 2 cards. Add a Wound to discard.', draw: 2, addWound: true, exhaust: true, rarity: 'common' },
  warcry: { id: 'warcry', name: 'War Cry', type: CARD_TYPE.SKILL, cost: 0, description: 'Draw 1 card for each enemy. Exhaust.', drawPerEnemy: true, exhaust: true, rarity: 'common' },
  feelNoPain: { id: 'feelNoPain', name: 'Feel No Pain', type: CARD_TYPE.SKILL, cost: 1, block: 6, description: 'Gain 6 Block. Exhaust a card from your hand.', exhaustCard: true, rarity: 'common' },

  // Common Powers
  inflame: { id: 'inflame', name: 'Inflame', type: CARD_TYPE.POWER, cost: 1, description: 'At the start of your turn, gain 2 Strength.', strengthPerTurn: 2, rarity: 'common' },
  metallicize: { id: 'metallicize', name: 'Metallicize', type: CARD_TYPE.POWER, cost: 1, description: 'At the end of your turn, gain 3 Block.', blockPerTurn: 3, rarity: 'common' },
  rupture: { id: 'rupture', name: 'Rupture', type: CARD_TYPE.POWER, cost: 1, description: 'Whenever you lose HP from a card, gain 1 Strength.', strengthOnHPCost: 1, rarity: 'common' },

  // Uncommon Attacks
  whirlwind: { id: 'whirlwind', name: 'Whirlwind', type: CARD_TYPE.ATTACK, cost: 2, damage: 5, multi: 'energy', description: 'Deal 5 damage to ALL enemies for each Energy remaining.', rarity: 'uncommon' },
  impervious: { id: 'impervious', name: 'Impervious', type: CARD_TYPE.SKILL, cost: 2, block: 30, description: 'Gain 30 Block. Exhaust.', exhaust: true, rarity: 'uncommon' },
  reaper: { id: 'reaper', name: 'Reaper', type: CARD_TYPE.ATTACK, cost: 2, damage: 4, description: 'Deal 4 damage to ALL enemies. Heal HP equal to unblocked damage.', healOnDamage: true, rarity: 'uncommon' },
  offering: { id: 'offering', name: 'Offering', type: CARD_TYPE.SKILL, cost: 0, description: 'Lose 6 HP. Gain 2 Energy. Draw 3 cards. Exhaust.', energy: 2, draw: 3, hpCost: 6, exhaust: true, rarity: 'uncommon' },
  doubleTap: { id: 'doubleTap', name: 'Double Tap', type: CARD_TYPE.SKILL, cost: 1, description: 'Choose an Attack card in your hand. It can be played twice this turn. Exhaust.', doubleTap: true, exhaust: true, rarity: 'uncommon' },
  seeingRed: { id: 'seeingRed', name: 'Seeing Red', type: CARD_TYPE.SKILL, cost: 1, description: 'Gain 2 Energy. Exhaust.', energy: 2, exhaust: true, rarity: 'uncommon' },
  bludgeon: { id: 'bludgeon', name: 'Bludgeon', type: CARD_TYPE.ATTACK, cost: 2, damage: 32, description: 'Deal 32 damage. Exhaust.', exhaust: true, rarity: 'uncommon' },

  // Uncommon Skills
  disarm: { id: 'disarm', name: 'Disarm', type: CARD_TYPE.SKILL, cost: 1, description: 'Apply 2 Weak to ALL enemies.', weakAll: 2, rarity: 'uncommon' },
  darkEmbrace: { id: 'darkEmbrace', name: 'Dark Embrace', type: CARD_TYPE.POWER, cost: 2, description: 'Whenever a card is Exhausted, draw 1 card.', drawOnExhaust: true, rarity: 'uncommon' },
  barricade: { id: 'barricade', name: 'Barricade', type: CARD_TYPE.POWER, cost: 3, description: 'Block is not removed at the start of your turn.', retainBlock: true, rarity: 'uncommon' },
  bodySlam: { id: 'bodySlam', name: 'Body Slam', type: CARD_TYPE.ATTACK, cost: 1, damage: 'block', description: 'Deal damage equal to your Block.', rarity: 'uncommon' },
  corruption: { id: 'corruption', name: 'Corruption', type: CARD_TYPE.POWER, cost: 3, description: 'Skills cost 0. Exhaust all Skills when played.', skillsCostZero: true, exhaustSkills: true, rarity: 'uncommon' },

  // Rare Cards
  feed: { id: 'feed', name: 'Feed', type: CARD_TYPE.ATTACK, cost: 1, damage: 10, description: 'Deal 10 damage. If fatal, increase Max HP by 3.', maxHpOnKill: 3, rarity: 'rare' },
  reaperRare: { id: 'reaperRare', name: 'Reaper', type: CARD_TYPE.ATTACK, cost: 2, damage: 4, description: 'Deal 4 damage to ALL enemies. Heal HP equal to unblocked damage.', healOnDamage: true, aoe: true, rarity: 'rare' },
  limitBreak: { id: 'limitBreak', name: 'Limit Break', type: CARD_TYPE.SKILL, cost: 1, description: 'Double your Strength. Exhaust.', doubleStrength: true, exhaust: true, rarity: 'rare' },
  offer: { id: 'offer', name: 'Offering', type: CARD_TYPE.SKILL, cost: 0, description: 'Lose 6 HP. Gain 2 Energy. Draw 3 cards. Exhaust.', energy: 2, draw: 3, hpCost: 6, exhaust: true, rarity: 'rare' },

  // Curses
  wound: { id: 'wound', name: 'Wound', type: CARD_TYPE.CURSE, cost: -1, description: 'Unplayable. Exhaust.', unplayable: true, exhaust: true, rarity: 'curse' },
  pain: { id: 'pain', name: 'Pain', type: CARD_TYPE.CURSE, cost: 1, description: 'Play this to Exhaust it.', exhaust: true, rarity: 'curse' },
};

// Enemy Database
export const ENEMIES = {
  // Act 1
  cultist: {
    id: 'cultist', name: 'Cultist', hp: 48, maxHp: 48, art: '👹', tier: 1,
    moves: [
      { name: 'Ritual', intent: INTENT_TYPE.BUFF, buff: { strength: 3 }, weight: 1 },
      { name: 'Stab', intent: INTENT_TYPE.ATTACK, damage: 6, weight: 2 },
      { name: 'Incantation', intent: INTENT_TYPE.BUFF, buff: { strength: 2 }, block: 3, weight: 1 },
    ],
    pattern: (enemy, gs) => {
      if (enemy.getBuff('ritual') >= 2) return 'stab';
      const hpRatio = enemy.hp / enemy.maxHp;
      if (hpRatio < 0.5) return 'incantation';
      return enemy.turnCount === 0 ? 'ritual' : Math.random() < 0.6 ? 'stab' : 'ritual';
    },
    rewards: { gold: [12, 15], cards: 1 }
  },
  jawWorm: {
    id: 'jawWorm', name: 'Jaw Worm', hp: 42, maxHp: 42, art: '🐛', tier: 1,
    moves: [
      { name: 'Bellow', intent: INTENT_TYPE.BUFF, buff: { strength: 3 }, weight: 1 },
      { name: 'Thrash', intent: INTENT_TYPE.ATTACK, damage: 7, block: 5, weight: 2 },
      { name: 'Chomp', intent: INTENT_TYPE.ATTACK, damage: 11, weight: 2 },
    ],
    pattern: (enemy, gs) => {
      if (enemy.getBuff('bellow') >= 2) return 'thrash';
      if (enemy.turnCount === 0) return 'bellow';
      const lastMove = enemy.lastMove;
      if (lastMove === 'chomp') return 'thrash';
      return Math.random() < 0.6 ? 'thrash' : 'chomp';
    },
    rewards: { gold: [12, 15], cards: 1 }
  },
  louse: {
    id: 'louse', name: 'Louse', hp: 30, maxHp: 30, art: '🐜', tier: 1,
    moves: [
      { name: 'Bite', intent: INTENT_TYPE.ATTACK, damage: 7, weight: 3 },
      { name: 'Swarm', intent: INTENT_TYPE.ATTACK, damage: 3, multi: 2, weight: 1 },
    ],
    pattern: (enemy, gs) => Math.random() < 0.75 ? 'bite' : 'swarm',
    rewards: { gold: [10, 13], cards: 1 }
  },

  // Act 1 Elites
  gremlinNob: {
    id: 'gremlinNob', name: 'Gremlin Nob', hp: 72, maxHp: 72, art: '👺', tier: 2, elite: true,
    moves: [
      { name: 'Rush', intent: INTENT_TYPE.ATTACK, damage: 7, weight: 2 },
      { name: 'Guard', intent: INTENT_TYPE.BLOCK, block: 8, weight: 1 },
      { name: 'Enrage', intent: INTENT_TYPE.BUFF, buff: { strength: 2 }, weight: 1 },
    ],
    pattern: (enemy, gs) => {
      if (enemy.hp < 30 && !enemy.getBuff('enraged')) return 'enrage';
      if (enemy.turnCount % 3 === 0) return 'guard';
      return 'rush';
    },
    rewards: { gold: [25, 30], cards: 2, relic: true }
  },
  lagavulin: {
    id: 'lagavulin', name: 'Lagavulin', hp: 100, maxHp: 100, art: '🔥', tier: 2, elite: true,
    moves: [
      { name: 'Sear', intent: INTENT_TYPE.ATTACK, damage: 18, weight: 2 },
      { name: 'Fiery Rage', intent: INTENT_TYPE.BUFF, buff: { strength: 2 }, block: 5, weight: 1 },
    ],
    pattern: (enemy, gs) => enemy.turnCount % 2 === 0 ? 'sear' : 'fieryRage',
    special: { asleep: true, wakeThreshold: 12 },
    rewards: { gold: [28, 33], cards: 2, relic: true }
  },

  // Act 1 Boss
  guardian: {
    id: 'guardian', name: 'The Guardian', hp: 240, maxHp: 240, art: '🛡️', tier: 3, boss: true,
    modes: {
      normal: {
        moves: [
          { name: 'Roll Attack', intent: INTENT_TYPE.ATTACK, damage: 20, weight: 2 },
          { name: 'Defensive Mode', intent: INTENT_TYPE.BLOCK, block: 12, weight: 1 },
          { name: 'Twin Strike', intent: INTENT_TYPE.ATTACK, damage: 16, multi: 2, weight: 1 },
        ],
        pattern: (enemy, gs) => {
          if (enemy.modeTurns >= 2) return 'changeMode';
          return Math.random() < 0.5 ? 'rollAttack' : (Math.random() < 0.5 ? 'twinStrike' : 'defensiveMode');
        }
      },
      defensive: {
        moves: [
          { name: 'Shield Bash', intent: INTENT_TYPE.ATTACK, damage: 14, weight: 1 },
          { name: 'Fortify', intent: INTENT_TYPE.BUFF, buff: { strength: 2 }, block: 15, weight: 2 },
          { name: 'Change Mode', intent: INTENT_TYPE.BUFF, block: 10, weight: 1 },
        ],
        pattern: (enemy, gs) => {
          if (enemy.modeTurns >= 3) return 'changeMode';
          return Math.random() < 0.6 ? 'fortify' : 'shieldBash';
        }
      }
    },
    pattern: (enemy, gs) => enemy.currentMode.pattern(enemy, gs),
    rewards: { gold: [99, 109], cards: 3, relic: true, boss: true }
  },

  // Act 2
  sphericGuardian: {
    id: 'sphericGuardian', name: 'Spheric Guardian', hp: 84, maxHp: 84, art: '🔮', tier: 2,
    moves: [
      { name: 'Tackle', intent: INTENT_TYPE.ATTACK, damage: 12, weight: 2 },
      { name: 'Buff', intent: INTENT_TYPE.BUFF, buff: { block: 8 }, weight: 1 },
      { name: 'Mode Shift', intent: INTENT_TYPE.BUFF, block: 6, weight: 1 },
    ],
    pattern: (enemy, gs) => enemy.turnCount % 2 === 0 ? 'tackle' : (Math.random() < 0.5 ? 'buff' : 'modeShift'),
    rewards: { gold: [17, 21], cards: 1 }
  },
  gremlinLeader: {
    id: 'gremlinLeader', name: 'Gremlin Leader', hp: 56, maxHp: 56, art: '👑', tier: 2,
    moves: [
      { name: 'Rush', intent: INTENT_TYPE.ATTACK, damage: 9, weight: 2 },
      { name: 'Call Minions', intent: INTENT_TYPE.BUFF, buff: { spawn: 'gremlin' }, weight: 1 },
      { name: 'Skull Bash', intent: INTENT_TYPE.ATTACK, damage: 14, weak: 1, weight: 1 },
    ],
    pattern: (enemy, gs) => {
      if (!enemy.minionsCalled) return 'callMinions';
      return Math.random() < 0.7 ? 'rush' : 'skullBash';
    },
    rewards: { gold: [18, 22], cards: 1 }
  },
  slavers: {
    id: 'slavers', name: 'Slavers', hp: 46, maxHp: 46, art: '⛓️', tier: 2, multi: true,
    moves: [
      { name: 'Stab', intent: INTENT_TYPE.ATTACK, damage: 9, weight: 2 },
      { name: 'Shackle', intent: INTENT_TYPE.DEBUFF, debuff: { dexterity: -1 }, weight: 1 },
      { name: 'Whip', intent: INTENT_TYPE.ATTACK, damage: 7, vulnerable: 1, weight: 1 },
    ],
    pattern: (enemy, gs) => Math.random() < 0.5 ? 'stab' : (Math.random() < 0.5 ? 'shackle' : 'whip'),
    rewards: { gold: [20, 24], cards: 1 }
  },

  // Act 2 Elite
  champ: {
    id: 'champ', name: 'The Champ', hp: 150, maxHp: 150, art: '🥊', tier: 3, elite: true,
    moves: [
      { name: 'Uppercut', intent: INTENT_TYPE.ATTACK, damage: 22, weight: 2 },
      { name: 'Duck', intent: INTENT_TYPE.BLOCK, block: 15, weight: 1 },
      { name: 'Combo', intent: INTENT_TYPE.ATTACK, damage: 8, multi: 2, weight: 1 },
    ],
    pattern: (enemy, gs) => {
      if (enemy.turnCount === 0) return 'duck';
      if (enemy.hp < 50) return 'combo';
      return Math.random() < 0.6 ? 'uppercut' : 'duck';
    },
    rewards: { gold: [32, 37], cards: 2, relic: true }
  },
  collector: {
    id: 'collector', name: 'The Collector', hp: 120, maxHp: 120, art: '🧙', tier: 3, elite: true,
    moves: [
      { name: 'Torch', intent: INTENT_TYPE.ATTACK, damage: 14, weight: 2 },
      { name: 'Vial', intent: INTENT_TYPE.BUFF, buff: { poison: 3 }, weight: 1 },
      { name: 'Ritual', intent: INTENT_TYPE.BUFF, buff: { strength: 2 }, block: 8, weight: 1 },
    ],
    pattern: (enemy, gs) => enemy.turnCount % 3 === 0 ? 'ritual' : (Math.random() < 0.6 ? 'torch' : 'vial'),
    rewards: { gold: [35, 40], cards: 2, relic: true }
  },

  // Act 2 Boss
  automaton: {
    id: 'automaton', name: 'Automaton', hp: 280, maxHp: 280, art: '🤖', tier: 3, boss: true,
    moves: [
      { name: 'Blast', intent: INTENT_TYPE.ATTACK, damage: 20, weight: 2 },
      { name: 'Charge', intent: INTENT_TYPE.BUFF, buff: { nextAttack: 30 }, block: 10, weight: 1 },
      { name: 'Orb', intent: INTENT_TYPE.ATTACK, damage: 12, multi: 2, weight: 1 },
      { name: 'Shield', intent: INTENT_TYPE.BLOCK, block: 15, weight: 1 },
    ],
    pattern: (enemy, gs) => {
      if (enemy.getBuff('charging')) return 'blast';
      if (enemy.turnCount % 3 === 0) return 'charge';
      return Math.random() < 0.5 ? 'blast' : (Math.random() < 0.5 ? 'orb' : 'shield');
    },
    rewards: { gold: [110, 120], cards: 3, relic: true, boss: true }
  },

  // Act 3
  reptomancer: {
    id: 'reptomancer', name: 'Reptomancer', hp: 68, maxHp: 68, art: '🦎', tier: 3,
    moves: [
      { name: 'Summon', intent: INTENT_TYPE.BUFF, buff: { spawn: 'daggers' }, weight: 1 },
      { name: 'Stab', intent: INTENT_TYPE.ATTACK, damage: 14, weight: 2 },
      { name: 'Buff Daggers', intent: INTENT_TYPE.BUFF, buff: { strength: 2 }, weight: 1 },
    ],
    pattern: (enemy, gs) => {
      if (enemy.minions.length < 3) return 'summon';
      return Math.random() < 0.7 ? 'stab' : 'buffDaggers';
    },
    rewards: { gold: [22, 26], cards: 1 }
  },
  serpent: {
    id: 'serpent', name: 'Serpent', hp: 180, maxHp: 180, art: '🐍', tier: 3,
    moves: [
      { name: 'Strike', intent: INTENT_TYPE.ATTACK, damage: 18, weight: 2 },
      { name: 'Constrict', intent: INTENT_TYPE.DEBUFF, debuff: { strength: -1 }, weight: 1 },
      { name: 'Poison Fang', intent: INTENT_TYPE.ATTACK, damage: 12, poison: 3, weight: 1 },
    ],
    pattern: (enemy, gs) => {
      const poisoned = gs.player.getDebuff('poison') > 0;
      if (poisoned) return 'strike';
      return Math.random() < 0.5 ? 'poisonFang' : (Math.random() < 0.5 ? 'constrict' : 'strike');
    },
    rewards: { gold: [25, 29], cards: 1 }
  },

  // Act 3 Elite
  awokenOne: {
    id: 'awokenOne', name: 'Awakened One', hp: 220, maxHp: 220, art: '🗿', tier: 3, elite: true,
    phases: [
      { hpThreshold: 1, pattern: (e, gs) => e.turnCount % 2 === 0 ? 'strike' : 'block' },
      { hpThreshold: 0.5, pattern: (e, gs) => {
        if (e.phase2Turn === 0) return 'transform';
        return e.phase2Turn % 2 === 0 ? 'smash' : 'block';
      } }
    ],
    moves: {
      strike: { name: 'Strike', intent: INTENT_TYPE.ATTACK, damage: 16 },
      block: { name: 'Block', intent: INTENT_TYPE.BLOCK, block: 12 },
      transform: { name: 'Awaken', intent: INTENT_TYPE.BUFF, buff: { strength: 3 }, block: 15 },
      smash: { name: 'Smash', intent: INTENT_TYPE.ATTACK, damage: 28 },
    },
    rewards: { gold: [40, 45], cards: 2, relic: true }
  },
  timeEater: {
    id: 'timeEater', name: 'Time Eater', hp: 200, maxHp: 200, art: '⏳', tier: 3, elite: true,
    moves: [
      { name: 'Tick', intent: INTENT_TYPE.ATTACK, damage: 12, weight: 2 },
      { name: 'Tock', intent: INTENT_TYPE.BUFF, buff: { timeWarp: 1 }, weight: 1 },
      { name: 'Rewind', intent: INTENT_TYPE.DEBUFF, debuff: { cardsPlayed: 12 }, weight: 1 },
    ],
    pattern: (enemy, gs) => {
      if (gs.cardsPlayedThisTurn >= 12 && !enemy.getBuff('rewinding')) return 'rewind';
      if (enemy.turnCount % 4 === 0) return 'tock';
      return 'tick';
    },
    rewards: { gold: [42, 47], cards: 2, relic: true }
  },

  // Act 3 Boss
  heart: {
    id: 'heart', name: 'The Heart', hp: 400, maxHp: 400, art: '💗', tier: 4, boss: true, finalBoss: true,
    phases: [
      { hpThreshold: 1, name: 'Beating', turns: 3 },
      { hpThreshold: 0.6, name: 'Charging', turns: 2 },
      { hpThreshold: 0.3, name: 'Enraged', turns: -1 }
    ],
    moves: {
      beat: { name: 'Beat of Death', intent: INTENT_TYPE.ATTACK, damage: 15, multi: 2 },
      charge: { name: 'Charge', intent: INTENT_TYPE.BUFF, buff: { strength: 5 }, block: 20 },
      enraged: { name: 'Multi-Attack', intent: INTENT_TYPE.ATTACK, damage: 25, multi: 3 },
      debuff: { name: 'Corrupt', intent: INTENT_TYPE.DEBUFF, debuff: { strength: -1, dexterity: -1 } },
    },
    pattern: (enemy, gs) => {
      const phase = enemy.phase;
      if (phase === 0) return 'beat';
      if (phase === 1) return enemy.phaseTurn === 0 ? 'charge' : 'debuff';
      return 'enraged';
    },
    rewards: { gold: [200, 220], cards: 4, relic: true, boss: true, victory: true }
  }
};

// Relic Database
export const RELICS = {
  // Common
  burningBlood: { id: 'burningBlood', name: 'Burning Blood', description: 'Heal 6 HP after combat.', rarity: 'common', effect: { healAfterCombat: 6 } },
  strawberry: { id: 'strawberry', name: 'Strawberry', description: 'Heal 11 HP instead of 6 at rest sites.', rarity: 'common', effect: { restHealBonus: 5 } },
  tooth: { id: 'tooth', name: 'Ginger', description: 'Gain 3 Block when a card is Exhausted.', rarity: 'common', effect: { blockOnExhaust: 3 } },
  penNib: { id: 'penNib', name: 'Pen Nib', description: 'Whenever you play an Attack, deal 2 damage to a random enemy.', rarity: 'common', effect: { damageOnAttack: 2 } },
  kunai: { id: 'kunai', name: 'Kunai', description: 'Start each combat with 1 Dexterity.', rarity: 'common', effect: { startDexterity: 1 } },
  shuriken: { id: 'shuriken', name: 'Shuriken', description: 'Start each combat with 1 Strength.', rarity: 'common', effect: { startStrength: 1 } },

  // Uncommon
  runicPyramid: { id: 'runicPyramid', name: 'Runic Pyramid', description: 'Retain your hand at end of turn.', rarity: 'uncommon', effect: { retainHand: true } },
  sneckoEye: { id: 'sneckoEye', name: 'Snecko Eye', description: 'Draw 7 cards per turn. Cards cost random amounts.', rarity: 'uncommon', effect: { drawBonus: 2, confuse: true } },
  chemicalX: { id: 'chemicalX', name: 'Chemical X', description: 'Gain 2 Strength at the start of each combat.', rarity: 'uncommon', effect: { combatStrength: 2 } },
  caffeine: { id: 'caffeine', name: 'Caffeine Drip', description: 'Start each combat with 1 extra Energy.', rarity: 'uncommon', effect: { extraEnergy: 1 } },
  blueCandle: { id: 'blueCandle', name: 'Blue Candle', description: 'Cards can be Exhausted from your hand.', rarity: 'uncommon', effect: { canExhaustFromHand: true } },
  fusionHammer: { id: 'fusionHammer', name: 'Fusion Hammer', description: 'All cards are Upgraded. Cannot upgrade cards.', rarity: 'uncommon', effect: { allUpgraded: true, noUpgrade: true } },

  // Rare
  runicDome: { id: 'runicDome', name: 'Runic Dome', description: 'View enemy intents. Lose ability to see enemy HP and intent damage.', rarity: 'rare', effect: { seeIntents: true, hideDamage: true } },
  deadBranch: { id: 'deadBranch', name: 'Dead Branch', description: 'Whenever you Exhaust a card, add a random card to your hand. It Exhausts.', rarity: 'rare', effect: { randomCardOnExhaust: true } },
  corruption: { id: 'corruptionRelic', name: 'Corruption', description: 'Skills cost 0. Exhaust all non-Attack cards.', rarity: 'rare', effect: { skillsZeroCost: true, exhaustNonAttack: true } },
  philStone: { id: 'philStone', name: 'Philosopher\'s Stone', description: 'At the start of each turn, create a random Power card and Exhaust it.', rarity: 'rare', effect: { randomPowerPerTurn: true } },
  voidStone: { id: 'voidStone', name: 'Void Stone', description: 'Remove a card from your deck at rest sites.', rarity: 'rare', effect: { removeCardAtRest: true } },
  goldPlatedCables: { id: 'goldPlatedCables', name: 'Gold-Plated Cables', description: 'Heal 15% of your Max HP after combat.', rarity: 'rare', effect: { healPercentAfterCombat: 0.15 } },
};

// Potion Database
export const POTIONS = {
  attack: { id: 'attack', name: 'Attack Potion', description: 'Deal 25 damage to all enemies.', use: (gs) => gs.enemies.forEach(e => e.takeDamage(25, gs)) },
  block: { id: 'block', name: 'Block Potion', description: 'Gain 12 Block.', use: (gs) => gs.player.gainBlock(12) },
  dexterity: { id: 'dexterity', name: 'Dexterity Potion', description: 'Gain 3 Dexterity.', use: (gs) => gs.player.addBuff('dexterity', 3) },
  strength: { id: 'strength', name: 'Strength Potion', description: 'Gain 3 Strength.', use: (gs) => gs.player.addBuff('strength', 3) },
  energy: { id: 'energy', name: 'Energy Potion', description: 'Gain 2 Energy.', use: (gs) => gs.player.energy += 2 },
  heal: { id: 'heal', name: 'Heal Potion', description: 'Heal 15 HP.', use: (gs) => gs.player.heal(15) },
  explode: { id: 'explode', name: 'Explosive Potion', description: 'Deal 10 damage to all enemies. Apply 3 Vulnerable.', use: (gs) => gs.enemies.forEach(e => { e.takeDamage(10, gs); e.addDebuff('vulnerable', 3); }) },
  fear: { id: 'fear', name: 'Fear Potion', description: 'Apply 3 Weak to all enemies.', use: (gs) => gs.enemies.forEach(e => e.addDebuff('weak', 3)) },
};

// Starter Deck
export const STARTER_DECK = [
  'strike', 'strike', 'strike', 'strike',
  'defend', 'defend', 'defend', 'defend',
  'bash'
];

// Map Generation
export const ACT_PATHS = {
  1: { nodes: 14, elites: 2, boss: 'guardian', enemyPool: ['cultist', 'jawWorm', 'louse'], elitePool: ['gremlinNob', 'lagavulin'] },
  2: { nodes: 15, elites: 2, boss: 'automaton', enemyPool: ['sphericGuardian', 'gremlinLeader', 'slavers'], elitePool: ['champ', 'collector'] },
  3: { nodes: 16, elites: 2, boss: 'heart', enemyPool: ['reptomancer', 'serpent'], elitePool: ['awokenOne', 'timeEater'] }
};