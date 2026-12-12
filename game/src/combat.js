// Combat System
import { EventEmitter } from './utils.js';
import { Player } from './entity.js';
import { Enemy } from './enemy.js';
import { INTENT_TYPE } from './data.js';
import { shuffle, randomInt } from './utils.js';

export class Combat extends EventEmitter {
  constructor(player, enemies, gameState) {
    super();
    this.player = player;
    this.enemies = Array.isArray(enemies) ? enemies : [enemies];
    this.gameState = gameState;
    this.turn = 0;
    this.playerTurn = true;
    this.combatLog = [];
    this.selectedCard = null;
    this.hoveredCard = null;
    this.targetingMode = false;
    this.targetableEnemies = [];
    this.doubleTapActive = false;
    this.waitingForDoubleTap = false;
    this.animations = [];
    this.damageNumbers = [];
    this.blockNumbers = [];
  }

  start() {
    this.turn = 0;
    this.playerTurn = true;
    this.combatLog = [];
    
    // Initialize enemies
    this.enemies.forEach(enemy => {
      enemy.gameState = this.gameState;
      enemy.startTurn();
    });

    // Player start turn
    this.player.startTurn();
    this.player.cardsPlayedThisCombat = 0;
    this.player.damageTakenThisCombat = 0;

    // Apply relic effects at combat start
    this.player.relics.forEach(relic => {
      if (relic.effect.onCombatStart) relic.effect.onCombatStart(this.player, this);
    });

    // Apply enemy special effects
    this.enemies.forEach(enemy => {
      if (enemy.special && enemy.special.asleep) {
        enemy.asleep = true;
      }
    });

    this.log('Combat started!', 'system');
    this.emit('combatStart');
  }

  playerPlayCard(card, target) {
    if (!this.playerTurn) return false;
    if (this.targetingMode && !this.targetableEnemies.includes(target)) return false;

    const cost = card.getActualCost(this.gameState);
    if (this.player.energy < cost) return false;

    // Check clash condition
    if (card.base.id === 'clash' && this.player.hand.length > 1) {
      this.log('Clash can only be played with an empty hand!', 'system');
      return false;
    }

    // Play the card
    const played = this.player.playCard(card, target, this.gameState);
    if (!played) return false;

    this.log(`${this.player.name} plays ${card.name}`, 'player');
    this.addAnimation({ type: 'cardPlay', card, target });

    // Handle double tap
    if (this.waitingForDoubleTap && this.doubleTapActive) {
      this.waitingForDoubleTap = false;
      this.doubleTapActive = false;
    }

    // Check for double tap card
    if (card.doubleTap) {
      this.doubleTapActive = true;
      this.waitingForDoubleTap = true;
      this.log('Select an Attack to play twice!', 'system');
    }

    // Check win condition
    if (this.checkVictory()) {
      this.victory();
      return true;
    }

    return true;
  }

  playerEndTurn() {
    if (!this.playerTurn) return;
    
    this.player.endTurn();
    this.playerTurn = false;
    this.turn++;
    
    // Enemy turns
    this.enemyTurns();
  }

  enemyTurns() {
    let aliveEnemies = this.enemies.filter(e => e.isAlive());
    if (aliveEnemies.length === 0) {
      this.victory();
      return;
    }

    let enemyIndex = 0;
    const processNextEnemy = () => {
      if (enemyIndex >= aliveEnemies.length) {
        this.playerTurn = true;
        this.player.startTurn();
        return;
      }

      const enemy = aliveEnemies[enemyIndex];
      if (!enemy.isAlive()) {
        enemyIndex++;
        processNextEnemy();
        return;
      }

      enemy.executeIntent(this.gameState);
      enemy.endTurn();
      enemyIndex++;
      
      // Check for player death
      if (!this.player.isAlive()) {
        this.defeat();
        return;
      }

      // Check victory
      if (this.checkVictory()) {
        this.victory();
        return;
      }

      // Small delay between enemy actions
      setTimeout(processNextEnemy, 300);
    };

    processNextEnemy();
  }

  checkVictory() {
    return this.enemies.every(e => !e.isAlive() || e.dead);
  }

  victory() {
    this.log('Victory!', 'system');
    this.player.relics.forEach(relic => {
      if (relic.effect.onCombatEnd) relic.effect.onCombatEnd(this.player, this);
    });
    this.emit('victory', this);
  }

  defeat() {
    this.log('Defeat...', 'system');
    this.emit('defeat', this);
  }

  log(message, type = 'system') {
    this.combatLog.push({ message, type, turn: this.turn });
    this.emit('log', message, type);
  }

  addAnimation(anim) {
    this.animations.push({ ...anim, time: 0, duration: anim.duration || 500 });
  }

  updateAnimations(deltaTime) {
    this.animations = this.animations.filter(anim => {
      anim.time += deltaTime;
      return anim.time < anim.duration;
    });
  }

  addDamageNumber(target, amount, type = 'damage') {
    this.damageNumbers.push({
      target,
      amount,
      type,
      x: target.x || 0,
      y: target.y || 0,
      time: 0,
      duration: 1000
    });
  }

  addBlockNumber(target, amount) {
    this.blockNumbers.push({
      target,
      amount,
      x: target.x || 0,
      y: target.y || 0,
      time: 0,
      duration: 800
    });
  }

  getTargetableEnemies(card) {
    if (card.aoe) return this.enemies.filter(e => e.isAlive());
    return this.enemies.filter(e => e.isAlive());
  }

  canPlayCard(card) {
    if (!this.playerTurn) return false;
    const cost = card.getActualCost(this.gameState);
    return this.player.energy >= cost && card.canPlay(this.gameState);
  }

  getState() {
    return {
      player: {
        hp: this.player.hp,
        maxHp: this.player.maxHp,
        block: this.player.block,
        energy: this.player.energy,
        maxEnergy: this.player.maxEnergy,
        hand: this.player.hand.map(c => c.toSaveData()),
        drawPile: this.player.drawPile.length,
        discardPile: this.player.discardPile.length,
        exhaustPile: this.player.exhaustPile.length,
        buffs: Object.fromEntries(this.player.buffs),
        debuffs: Object.fromEntries(this.player.debuffs),
      },
      enemies: this.enemies.map(e => ({
        id: e.id,
        name: e.name,
        hp: e.hp,
        maxHp: e.maxHp,
        block: e.block,
        art: e.art,
        intent: e.intent,
        intentDamage: e.intentDamage,
        intentBlock: e.intentBlock,
        intentMulti: e.intentMulti,
        intentName: e.intentName,
        buffs: Object.fromEntries(e.buffs),
        debuffs: Object.fromEntries(e.debuffs),
        dead: e.dead,
      })),
      turn: this.turn,
      playerTurn: this.playerTurn,
      combatLog: this.combatLog.slice(-20),
    };
  }
}