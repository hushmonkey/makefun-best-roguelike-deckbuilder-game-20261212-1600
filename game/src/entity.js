// Entity Base Class
import { EventEmitter } from './utils.js';
import { INTENT_TYPE } from './data.js';

export class Entity extends EventEmitter {
  constructor(data) {
    super();
    this.id = data.id || 'entity';
    this.name = data.name || 'Entity';
    this.hp = data.hp || 10;
    this.maxHp = data.maxHp || 10;
    this.block = 0;
    this.buffs = new Map();
    this.debuffs = new Map();
    this.art = data.art || '❓';
    this.intent = null;
    this.intentDamage = 0;
    this.intentMulti = 1;
    this.intentBlock = 0;
    this.turnCount = 0;
    this.lastMove = null;
    this.dead = false;
  }

  getBuff(name) {
    return this.buffs.get(name) || 0;
  }

  addBuff(name, amount) {
    const current = this.getBuff(name);
    this.buffs.set(name, current + amount);
    this.emit('buffChanged', name, this.getBuff(name));
  }

  removeBuff(name) {
    this.buffs.delete(name);
    this.emit('buffChanged', name, 0);
  }

  getDebuff(name) {
    return this.debuffs.get(name) || 0;
  }

  addDebuff(name, amount) {
    const current = this.getDebuff(name);
    this.debuffs.set(name, current + amount);
    this.emit('debuffChanged', name, this.getDebuff(name));
  }

  removeDebuff(name) {
    this.debuffs.delete(name);
    this.emit('debuffChanged', name, 0);
  }

  reduceBuffs() {
    for (const [name, value] of this.buffs) {
      if (value > 0) this.buffs.set(name, value - 1);
      if (this.getBuff(name) <= 0) this.buffs.delete(name);
    }
    for (const [name, value] of this.debuffs) {
      if (value > 0) this.debuffs.set(name, value - 1);
      if (this.getDebuff(name) <= 0) this.debuffs.delete(name);
    }
  }

  gainBlock(amount) {
    this.block += amount;
    this.emit('blockChanged', this.block);
  }

  loseBlock(amount) {
    this.block = Math.max(0, this.block - amount);
    this.emit('blockChanged', this.block);
  }

  clearBlock() {
    if (this.block > 0) {
      this.block = 0;
      this.emit('blockChanged', 0);
    }
  }

  heal(amount) {
    const oldHp = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + amount);
    const healed = this.hp - oldHp;
    if (healed > 0) this.emit('healed', healed);
    return healed;
  }

  takeDamage(amount, gameState, source = null) {
    if (this.dead) return 0;
    let damage = amount;
    if (this.getDebuff('weak') > 0) damage = Math.floor(damage * 0.75);
    if (source && source.getBuff('strength') > 0) damage += source.getBuff('strength');
    if (this.getBuff('vulnerable') > 0) damage = Math.floor(damage * 1.5);

    let blocked = Math.min(this.block, damage);
    this.loseBlock(blocked);
    damage -= blocked;

    if (damage > 0) {
      this.hp -= damage;
      this.emit('damaged', damage, source);
      if (this.hp <= 0) {
        this.hp = 0;
        this.die(gameState);
      }
    }
    return damage;
  }

  die(gameState) {
    this.dead = true;
    this.emit('death', gameState);
  }

  setIntent(type, damage = 0, block = 0, multi = 1) {
    this.intent = type;
    this.intentDamage = damage;
    this.intentBlock = block;
    this.intentMulti = multi;
  }

  startTurn() {
    this.turnCount++;
    this.emit('turnStart');
  }

  endTurn() {
    this.reduceBuffs();
    this.emit('turnEnd');
  }

  isAlive() {
    return this.hp > 0 && !this.dead;
  }

  getHpRatio() {
    return this.hp / this.maxHp;
  }
}

// Player Class
export class Player extends Entity {
  constructor() {
    super({ id: 'player', name: 'Seeker', hp: 72, maxHp: 72, art: '🗡️' });
    this.gold = 99;
    this.deck = [];
    this.hand = [];
    this.discardPile = [];
    this.exhaustPile = [];
    this.drawPile = [];
    this.relics = [];
    this.potions = [];
    this.energy = 3;
    this.maxEnergy = 3;
    this.strength = 0;
    this.dexterity = 0;
    this.focus = 0;
    this.mastery = 0;
    this.cardsPlayedThisTurn = 0;
    this.cardsPlayedThisCombat = 0;
    this.damageTakenThisCombat = 0;
    this.enemiesKilled = 0;
    this.floorsClimbed = 0;
    this.blockRetained = false;
    this.handSize = 5;
    this.drawPerTurn = 5;
    this.energyPerTurn = 3;
    this.doubleTapCard = null;
    this.canExhaustFromHand = false;
    this.skillsCostZero = false;
    this.exhaustNonAttack = false;
    this.confused = false;
    this.loseEnergyNextTurn = 0;
    this.gainEnergyNextTurn = 0;
    this.maxHpIncrease = 0;
    this.startOfTurnEffects = [];
    this.endOfTurnEffects = [];
    this.onCardPlayedEffects = [];
    this.onCardExhaustedEffects = [];
    this.onEnemyDeathEffects = [];
    this.onPlayerDamagedEffects = [];
    this.onPlayerHealedEffects = [];
    this.onBlockGainedEffects = [];
  }

  initializeDeck(cardDatabase) {
    this.deck = STARTER_DECK.map(id => new CardInstance(cardDatabase[id]));
    this.shuffleDeck();
  }

  shuffleDeck() {
    this.drawPile = shuffle(this.deck);
  }

  drawCards(count) {
    const drawn = [];
    for (let i = 0; i < count; i++) {
      if (this.drawPile.length === 0) {
        if (this.discardPile.length === 0) break;
        this.drawPile = shuffle(this.discardPile);
        this.discardPile = [];
      }
      if (this.drawPile.length > 0) {
        const card = this.drawPile.pop();
        drawn.push(card);
      }
    }
    this.hand.push(...drawn);
    this.emit('cardsDrawn', drawn);
    return drawn;
  }

  discardHand() {
    if (this.blockRetained) {
      // Don't discard if retaining hand (Runic Pyramid)
      return;
    }
    this.discardPile.push(...this.hand);
    this.hand = [];
    this.emit('handDiscarded');
  }

  discardCard(card) {
    const index = this.hand.indexOf(card);
    if (index !== -1) {
      this.hand.splice(index, 1);
      this.discardPile.push(card);
      this.emit('cardDiscarded', card);
    }
  }

  exhaustCard(card) {
    const handIndex = this.hand.indexOf(card);
    if (handIndex !== -1) {
      this.hand.splice(handIndex, 1);
      this.exhaustPile.push(card);
      this.emit('cardExhausted', card);
      this.triggerOnCardExhausted(card);
      return true;
    }
    const discardIndex = this.discardPile.indexOf(card);
    if (discardIndex !== -1) {
      this.discardPile.splice(discardIndex, 1);
      this.exhaustPile.push(card);
      this.emit('cardExhausted', card);
      this.triggerOnCardExhausted(card);
      return true;
    }
    const drawIndex = this.drawPile.indexOf(card);
    if (drawIndex !== -1) {
      this.drawPile.splice(drawIndex, 1);
      this.exhaustPile.push(card);
      this.emit('cardExhausted', card);
      this.triggerOnCardExhausted(card);
      return true;
    }
    return false;
  }

  addCardToDeck(card) {
    this.deck.push(card);
    this.discardPile.push(card);
    this.emit('cardAdded', card);
  }

  removeCardFromDeck(card) {
    const deckIndex = this.deck.findIndex(c => c.uuid === card.uuid);
    if (deckIndex !== -1) {
      this.deck.splice(deckIndex, 1);
      return true;
    }
    const handIndex = this.hand.indexOf(card);
    if (handIndex !== -1) {
      this.hand.splice(handIndex, 1);
      return true;
    }
    const discardIndex = this.discardPile.findIndex(c => c.uuid === card.uuid);
    if (discardIndex !== -1) {
      this.discardPile.splice(discardIndex, 1);
      return true;
    }
    return false;
  }

  upgradeCard(card) {
    card.upgrade();
    this.emit('cardUpgraded', card);
  }

  transformCard(card, newCardId, cardDatabase) {
    const index = this.deck.findIndex(c => c.uuid === card.uuid);
    if (index !== -1) {
      const newCard = new CardInstance(cardDatabase[newCardId]);
      this.deck[index] = newCard;
      return newCard;
    }
    return null;
  }

  startTurn() {
    super.startTurn();
    this.energy = this.maxEnergy + this.gainEnergyNextTurn - this.loseEnergyNextTurn;
    this.gainEnergyNextTurn = 0;
    this.loseEnergyNextTurn = 0;
    this.cardsPlayedThisTurn = 0;
    this.doubleTapCard = null;

    // Start of turn effects
    this.startOfTurnEffects.forEach(effect => effect(this));

    // Powers
    if (this.getBuff('inflame') > 0) this.addBuff('strength', this.getBuff('inflame'));
    if (this.getBuff('metallicize') > 0) this.gainBlock(this.getBuff('metallicize'));

    // Draw cards
    this.drawCards(this.drawPerTurn);

    // Trigger relic effects
    this.relics.forEach(relic => {
      if (relic.effect.onTurnStart) relic.effect.onTurnStart(this);
    });
  }

  endTurn() {
    super.endTurn();

    // End of turn effects
    this.endOfTurnEffects.forEach(effect => effect(this));

    // Metallicize block at end of turn
    if (this.getBuff('metallicize') > 0) this.gainBlock(this.getBuff('metallicize'));

    // Discard hand
    this.discardHand();

    // Clear block unless Barricade
    if (!this.blockRetained) {
      this.clearBlock();
    }

    // Trigger relic effects
    this.relics.forEach(relic => {
      if (relic.effect.onTurnEnd) relic.effect.onTurnEnd(this);
    });
  }

  playCard(card, target, gameState) {
    if (!card.canPlay(gameState)) return false;

    const cost = card.getActualCost(gameState);
    if (this.energy < cost) return false;

    // Apply confusion
    if (this.confused) {
      card.cost = randomInt(0, 3);
    }

    this.energy -= cost;
    this.cardsPlayedThisTurn++;
    this.cardsPlayedThisCombat++;

    // Remove from hand
    this.discardCard(card);

    // Double Tap
    if (this.doubleTapCard && this.doubleTapCard.uuid === card.uuid) {
      this.doubleTapCard = null;
      // Card can be played again - add back to hand with 0 cost temporarily
      const tempCard = card.clone();
      tempCard.cost = 0;
      this.hand.push(tempCard);
    }

    // Exhaust if needed
    if (card.exhaust) {
      this.exhaustCard(card);
    }

    // Execute card effect
    this.executeCardEffect(card, target, gameState);

    // Trigger effects
    this.triggerOnCardPlayed(card, gameState);

    // Check for Dead Branch
    if (card.exhaust && this.hasRelic('deadBranch')) {
      const randomCard = this.getRandomCard(cardDatabase);
      if (randomCard) {
        randomCard.exhaust = true;
        this.hand.push(randomCard);
      }
    }

    // Check for Dark Embrace
    if (card.exhaust && this.getBuff('darkEmbrace') > 0) {
      this.drawCards(1);
    }

    // Trigger relic effects
    this.relics.forEach(relic => {
      if (relic.effect.onCardPlayed) relic.effect.onCardPlayed(this, card, gameState);
    });

    return true;
  }

  executeCardEffect(card, target, gameState) {
    const damage = card.getActualDamage(gameState);
    const multi = card.getMultiplier();

    // Attack
    if (card.base.type === 'attack' && damage > 0) {
      const targets = card.aoe ? gameState.enemies.filter(e => e.isAlive()) : [target].filter(e => e && e.isAlive());
      targets.forEach(t => {
        const dealt = t.takeDamage(damage * multi, gameState, this);
        if (card.healOnDamage && dealt > 0) {
          this.heal(dealt);
        }
        if (card.vulnerable > 0) t.addDebuff('vulnerable', card.vulnerable);
        if (card.weak > 0) t.addDebuff('weak', card.weak);
        if (card.poison > 0) t.addDebuff('poison', card.poison);
      });
    }

    // Block
    if (card.block > 0) {
      this.gainBlock(card.block);
      this.triggerOnBlockGained(card.block);
    }

    // Draw
    if (card.draw > 0) {
      this.drawCards(card.draw);
    }
    if (card.drawPerEnemy) {
      this.drawCards(gameState.enemies.filter(e => e.isAlive()).length);
    }

    // Energy
    if (card.energy > 0) {
      this.energy += card.energy;
    }

    // Exhaust a card from hand
    if (card.exhaustCard && this.hand.length > 0) {
      // Would need UI to select - auto exhaust first non-exhaust for now
      const toExhaust = this.hand.find(c => !c.exhaust);
      if (toExhaust) this.exhaustCard(toExhaust);
    }

    // Add Wound
    if (card.addWound && cardDatabase.wound) {
      const wound = new CardInstance(cardDatabase.wound);
      this.discardPile.push(wound);
    }

    // HP Cost
    if (card.hpCost > 0) {
      this.takeDamage(card.hpCost, gameState, this);
      if (this.getBuff('rupture') > 0) {
        this.addBuff('strength', this.getBuff('rupture'));
      }
    }

    // Double Strength
    if (card.doubleStrength) {
      this.addBuff('strength', this.getBuff('strength'));
    }

    // Max HP on kill
    if (card.maxHpOnKill > 0) {
      // Tracked via onEnemyDeath
    }

    // Weak All
    if (card.weakAll > 0) {
      gameState.enemies.filter(e => e.isAlive()).forEach(e => e.addDebuff('weak', card.weakAll));
    }

    // Powers
    if (card.base.type === 'power') {
      if (card.strengthPerTurn > 0) this.addBuff('inflame', card.strengthPerTurn);
      if (card.blockPerTurn > 0) this.addBuff('metallicize', card.blockPerTurn);
      if (card.strengthOnHPCost > 0) this.addBuff('rupture', card.strengthOnHPCost);
      if (card.retainBlock) this.blockRetained = true;
      if (card.skillsCostZero) this.skillsCostZero = true;
      if (card.exhaustSkills) this.exhaustNonAttack = true;
      if (card.drawOnExhaust) this.addBuff('darkEmbrace', 1);
    }
  }

  triggerOnCardPlayed(card, gameState) {
    this.onCardPlayedEffects.forEach(effect => effect(this, card, gameState));
  }

  triggerOnCardExhausted(card) {
    this.onCardExhaustedEffects.forEach(effect => effect(this, card));
  }

  triggerOnEnemyDeath(enemy, gameState) {
    this.enemiesKilled++;
    this.onEnemyDeathEffects.forEach(effect => effect(this, enemy, gameState));

    // Feed effect
    this.hand.forEach(card => {
      if (card.maxHpOnKill > 0) {
        this.maxHpIncrease += card.maxHpOnKill;
        this.maxHp += card.maxHpOnKill;
        this.heal(card.maxHpOnKill);
      }
    });
  }

  triggerOnPlayerDamaged(amount, source, gameState) {
    this.damageTakenThisCombat += amount;
    this.onPlayerDamagedEffects.forEach(effect => effect(this, amount, source, gameState));
  }

  triggerOnPlayerHealed(amount) {
    this.onPlayerHealedEffects.forEach(effect => effect(this, amount));
  }

  triggerOnBlockGained(amount) {
    this.onBlockGainedEffects.forEach(effect => effect(this, amount));
  }

  takeDamage(amount, gameState, source) {
    const actualDamage = super.takeDamage(amount, gameState, source);
    if (actualDamage > 0) {
      this.triggerOnPlayerDamaged(actualDamage, source, gameState);
    }
    return actualDamage;
  }

  heal(amount) {
    const healed = super.heal(amount);
    if (healed > 0) this.triggerOnPlayerHealed(healed);
    return healed;
  }

  gainBlock(amount) {
    super.gainBlock(amount);
    this.triggerOnBlockGained(amount);
  }

  addRelic(relic) {
    this.relics.push(relic);
    if (relic.effect.onObtain) relic.effect.onObtain(this);
    this.emit('relicObtained', relic);
  }

  hasRelic(relicId) {
    return this.relics.some(r => r.id === relicId);
  }

  removeRelic(relicId) {
    const index = this.relics.findIndex(r => r.id === relicId);
    if (index !== -1) {
      const relic = this.relics.splice(index, 1)[0];
      if (relic.effect.onLose) relic.effect.onLose(this);
      this.emit('relicLost', relic);
      return relic;
    }
    return null;
  }

  addPotion(potion) {
    if (this.potions.length < 3) {
      this.potions.push(potion);
      this.emit('potionObtained', potion);
      return true;
    }
    return false;
  }

  usePotion(potionIndex, gameState) {
    const potion = this.potions[potionIndex];
    if (potion && potion.use) {
      potion.use(this, gameState);
      this.potions.splice(potionIndex, 1);
      this.emit('potionUsed', potion);
      return true;
    }
    return false;
  }

  getRandomCard(cardDatabase) {
    const ids = Object.keys(cardDatabase).filter(id => 
      cardDatabase[id].rarity !== 'basic' && 
      cardDatabase[id].rarity !== 'curse' &&
      cardDatabase[id].rarity !== 'special'
    );
    if (ids.length === 0) return null;
    const id = ids[Math.floor(Math.random() * ids.length)];
    return new CardInstance(cardDatabase[id]);
  }

  getTotalCards() {
    return this.deck.length + this.hand.length + this.discardPile.length + this.drawPile.length + this.exhaustPile.length;
  }

  toSaveData() {
    return {
      hp: this.hp,
      maxHp: this.maxHp,
      gold: this.gold,
      deck: this.deck.map(c => c.toSaveData()),
      relics: this.relics.map(r => r.id),
      potions: this.potions.map(p => p.id),
      maxEnergy: this.maxEnergy,
      handSize: this.handSize,
      drawPerTurn: this.drawPerTurn,
      blockRetained: this.blockRetained,
      skillsCostZero: this.skillsCostZero,
      exhaustNonAttack: this.exhaustNonAttack,
      canExhaustFromHand: this.canExhaustFromHand,
      confused: this.confused,
      maxHpIncrease: this.maxHpIncrease,
      cardsPlayedThisCombat: this.cardsPlayedThisCombat,
      damageTakenThisCombat: this.damageTakenThisCombat,
      enemiesKilled: this.enemiesKilled,
      floorsClimbed: this.floorsClimbed,
    };
  }
}

import { STARTER_DECK } from './data.js';
import { shuffle, randomInt } from './utils.js';
import { CardInstance } from './card.js';