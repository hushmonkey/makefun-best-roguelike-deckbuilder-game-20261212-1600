// Card Instance
export class CardInstance {
  constructor(cardData, upgraded = false) {
    this.id = cardData.id;
    this.base = cardData;
    this.upgraded = upgraded;
    this.uuid = generateId();
    this.cost = cardData.cost;
    this.damage = cardData.damage;
    this.block = cardData.block;
    this.exhaust = cardData.exhaust || false;
    this.multi = cardData.multi;
    this.pierce = cardData.pierce || false;
    this.aoe = cardData.aoe || false;
    this.healOnDamage = cardData.healOnDamage || false;
    this.vulnerable = cardData.vulnerable || 0;
    this.weak = cardData.weak || 0;
    this.poison = cardData.poison || 0;
    this.draw = cardData.draw || 0;
    this.drawPerEnemy = cardData.drawPerEnemy || false;
    this.energy = cardData.energy || 0;
    this.exhaustCard = cardData.exhaustCard || false;
    this.addWound = cardData.addWound || false;
    this.hpCost = cardData.hpCost || 0;
    this.doubleTap = cardData.doubleTap || false;
    this.conditional = cardData.conditional;
    this.damageIsBlock = cardData.damage === 'block';
    this.strengthPerTurn = cardData.strengthPerTurn || 0;
    this.blockPerTurn = cardData.blockPerTurn || 0;
    this.strengthOnHPCost = cardData.strengthOnHPCost || 0;
    this.retainBlock = cardData.retainBlock || false;
    this.skillsCostZero = cardData.skillsCostZero || false;
    this.exhaustSkills = cardData.exhaustSkills || false;
    this.drawOnExhaust = cardData.drawOnExhaust || false;
    this.doubleStrength = cardData.doubleStrength || false;
    this.maxHpOnKill = cardData.maxHpOnKill || 0;
    this.unplayable = cardData.unplayable || false;
    this.weakAll = cardData.weakAll || 0;
    this.conditionalCost = null;
  }

  get name() {
    return this.upgraded ? this.base.name + '+' : this.base.name;
  }

  get description() {
    let desc = this.base.description;
    if (this.upgraded) {
      desc = this.getUpgradedDescription();
    }
    return desc;
  }

  getUpgradedDescription() {
    const upgrades = {
      strike: 'Deal 9 damage.',
      defend: 'Gain 8 Block.',
      bash: 'Deal 10 damage. Apply 2 Vulnerable.',
      cleave: 'Deal 11 damage to ALL enemies.',
      pierce: 'Deal 12 damage. Ignores Block.',
      wildStrike: 'Deal 15 damage. Add a Wound to discard.',
      pommelStrike: 'Deal 12 damage. Draw 1 card.',
      heavyBlade: 'Deal 20 damage. Costs 0 if your HP is 50% or less.',
      swordBoomerang: 'Deal 4 damage 3 times.',
      clash: 'Deal 18 damage. Can only be played if your hand is empty.',
      survive: 'Gain 11 Block. Draw 1 card.',
      neutralize: 'Gain 5 Block. Apply 1 Weak.',
      shrugItOff: 'Gain 11 Block. Draw 1 card.',
      battleTrance: 'Draw 4 cards. Exhaust.',
      wildStrikeSkill: 'Draw 3 cards. Add a Wound to discard.',
      warcry: 'Draw 1 card for each enemy. Exhaust.',
      feelNoPain: 'Gain 9 Block. Exhaust a card from your hand.',
      inflame: 'At the start of your turn, gain 3 Strength.',
      metallicize: 'At the end of your turn, gain 6 Block.',
      rupture: 'Whenever you lose HP from a card, gain 2 Strength.',
      whirlwind: 'Deal 8 damage to ALL enemies for each Energy remaining.',
      impervious: 'Gain 40 Block. Exhaust.',
      reaper: 'Deal 5 damage to ALL enemies. Heal HP equal to unblocked damage.',
      offering: 'Lose 6 HP. Gain 2 Energy. Draw 4 cards. Exhaust.',
      doubleTap: 'Choose an Attack card in your hand. It can be played twice this turn. Exhaust.',
      seeingRed: 'Gain 2 Energy. Exhaust.',
      bludgeon: 'Deal 42 damage. Exhaust.',
      disarm: 'Apply 3 Weak to ALL enemies.',
      darkEmbrace: 'Whenever a card is Exhausted, draw 1 card.',
      barricade: 'Block is not removed at the start of your turn.',
      bodySlam: 'Deal damage equal to your Block.',
      corruption: 'Skills cost 0. Exhaust all Skills when played.',
      feed: 'Deal 12 damage. If fatal, increase Max HP by 4.',
      reaperRare: 'Deal 5 damage to ALL enemies. Heal HP equal to unblocked damage.',
      limitBreak: 'Double your Strength. Exhaust.',
      offer: 'Lose 6 HP. Gain 2 Energy. Draw 4 cards. Exhaust.',
    };
    return upgrades[this.id] || desc;
  }

  getActualCost(gameState) {
    if (this.conditionalCost !== null) return this.conditionalCost;
    if (this.conditional && gameState) {
      const cost = this.conditional(gameState);
      if (typeof cost === 'number') return cost;
    }
    return this.cost;
  }

  getActualDamage(gameState) {
    if (this.damageIsBlock && gameState) {
      return gameState.player.block;
    }
    if (typeof this.damage === 'number') return this.damage;
    if (this.multi === 'energy' && gameState) {
      return this.base.damage * gameState.player.energy;
    }
    return this.damage || 0;
  }

  getMultiplier() {
    if (typeof this.multi === 'number') return this.multi;
    return 1;
  }

  canPlay(gameState) {
    if (this.unplayable) return false;
    if (this.base.id === 'clash' && gameState.player.hand.length > 1) return false;
    return true;
  }

  upgrade() {
    this.upgraded = true;
    this.applyUpgrade();
  }

  applyUpgrade() {
    const upgrades = {
      strike: () => { this.damage = 9; },
      defend: () => { this.block = 8; },
      bash: () => { this.damage = 10; this.vulnerable = 2; },
      cleave: () => { this.damage = 11; },
      pierce: () => { this.damage = 12; },
      wildStrike: () => { this.damage = 15; },
      pommelStrike: () => { this.damage = 12; },
      heavyBlade: () => { this.damage = 20; },
      swordBoomerang: () => { this.damage = 4; },
      clash: () => { this.damage = 18; },
      survive: () => { this.block = 11; },
      neutralize: () => { this.block = 5; },
      shrugItOff: () => { this.block = 11; },
      battleTrance: () => { this.draw = 4; },
      wildStrikeSkill: () => { this.draw = 3; },
      warcry: () => { this.drawPerEnemy = true; },
      feelNoPain: () => { this.block = 9; },
      inflame: () => { this.strengthPerTurn = 3; },
      metallicize: () => { this.blockPerTurn = 6; },
      rupture: () => { this.strengthOnHPCost = 2; },
      whirlwind: () => { this.damage = 8; },
      impervious: () => { this.block = 40; },
      reaper: () => { this.damage = 5; },
      offering: () => { this.draw = 4; },
      doubleTap: () => {},
      seeingRed: () => {},
      bludgeon: () => { this.damage = 42; },
      disarm: () => { this.weakAll = 3; },
      darkEmbrace: () => {},
      barricade: () => {},
      bodySlam: () => {},
      corruption: () => {},
      feed: () => { this.damage = 12; this.maxHpOnKill = 4; },
      reaperRare: () => { this.damage = 5; },
      limitBreak: () => {},
      offer: () => { this.draw = 4; },
    };
    if (upgrades[this.id]) upgrades[this.id]();
  }

  clone() {
    const cloned = new CardInstance(this.base, this.upgraded);
    cloned.uuid = this.uuid;
    return cloned;
  }

  toSaveData() {
    return { id: this.id, upgraded: this.upgraded, uuid: this.uuid };
  }

  static fromSaveData(data, cardDatabase) {
    const cardData = cardDatabase[data.id];
    if (!cardData) return null;
    const instance = new CardInstance(cardData, data.upgraded);
    instance.uuid = data.uuid;
    return instance;
  }
}

import { generateId } from './utils.js';