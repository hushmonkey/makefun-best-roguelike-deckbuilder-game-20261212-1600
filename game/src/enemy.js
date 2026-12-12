// Enemy Class
import { Entity } from './entity.js';
import { ENEMIES, INTENT_TYPE } from './data.js';
import { randomChoice, randomInt } from './utils.js';

export class Enemy extends Entity {
  constructor(enemyData, gameState) {
    super(enemyData);
    this.baseData = enemyData;
    this.moves = enemyData.moves || [];
    this.pattern = enemyData.pattern;
    this.mode = enemyData.modes ? 'normal' : null;
    this.modeTurn = 0;
    this.modeTurns = 0;
    this.phase = 0;
    this.phaseTurn = 0;
    this.minions = [];
    this.minionsCalled = false;
    this.special = enemyData.special || {};
    this.rewards = enemyData.rewards || { gold: [10, 15], cards: 1 };
    this.gameState = gameState;
    
    // Initialize special states
    if (this.special.asleep) {
      this.asleep = true;
      this.sleepThreshold = this.special.wakeThreshold || 10;
    }
  }

  selectIntent() {
    if (this.asleep) {
      this.setIntent(INTENT_TYPE.BUFF, 0, 0);
      this.intentName = 'Sleeping';
      return;
    }

    if (this.baseData.modes) {
      this.handleModeSelect();
    } else if (this.baseData.phases) {
      this.handlePhaseSelect();
    } else if (this.pattern) {
      const moveName = this.pattern(this, this.gameState);
      this.executeMove(moveName);
    } else if (this.moves.length > 0) {
      const weights = this.moves.map(m => m.weight || 1);
      const move = randomChoice(this.moves, weights);
      this.executeMove(move.name);
    }
  }

  handleModeSelect() {
    const currentMode = this.baseData.modes[this.mode];
    if (!currentMode) return;

    if (this.modeTurns >= (currentMode.maxTurns || 3)) {
      this.mode = this.mode === 'normal' ? 'defensive' : 'normal';
      this.modeTurns = 0;
      this.setIntent(INTENT_TYPE.BUFF, 0, 5);
      this.intentName = 'Change Mode';
      return;
    }

    const moveName = currentMode.pattern(this, this.gameState);
    if (moveName === 'changeMode') {
      this.mode = this.mode === 'normal' ? 'defensive' : 'normal';
      this.modeTurns = 0;
      this.setIntent(INTENT_TYPE.BUFF, 0, 5);
      this.intentName = 'Change Mode';
    } else {
      this.executeMove(moveName);
    }
    this.modeTurns++;
  }

  handlePhaseSelect() {
    const hpRatio = this.hp / this.maxHp;
    let newPhase = 0;
    for (let i = this.baseData.phases.length - 1; i >= 0; i--) {
      if (hpRatio <= this.baseData.phases[i].hpThreshold) {
        newPhase = i;
        break;
      }
    }

    if (newPhase !== this.phase) {
      this.phase = newPhase;
      this.phaseTurn = 0;
    }

    const phaseData = this.baseData.phases[this.phase];
    if (phaseData.turns > 0 && this.phaseTurn >= phaseData.turns) {
      // Phase turn limit reached, but phases don't auto-advance in this implementation
    }

    const moveName = phaseData.pattern(this, this.gameState);
    this.executeMove(moveName);
    this.phaseTurn++;
  }

  executeMove(moveName) {
    let move = this.moves.find(m => m.name === moveName);
    if (!move && this.baseData.moves) {
      move = this.baseData.moves.find(m => m.name === moveName);
    }
    if (!move && this.baseData.modes) {
      const modeMoves = this.baseData.modes[this.mode]?.moves || [];
      move = modeMoves.find(m => m.name === moveName);
    }
    if (!move && this.baseData.movesDict) {
      move = this.baseData.movesDict[moveName];
    }

    if (!move) {
      // Check in base data movesDict
      if (this.baseData.movesDict) {
        move = this.baseData.movesDict[moveName];
      }
    }

    if (move) {
      this.lastMove = moveName;
      this.setIntent(move.intent, move.damage, move.block, move.multi);
      this.intentName = move.name;
      this.intentData = move;
    } else {
      // Default fallback
      this.setIntent(INTENT_TYPE.ATTACK, 5);
      this.intentName = 'Attack';
    }
  }

  executeIntent(gameState) {
    if (this.asleep) {
      // Check wake condition
      const totalDamage = gameState.cardsPlayedThisCombat || 0;
      if (totalDamage >= this.sleepThreshold) {
        this.asleep = false;
        this.emit('wokeUp');
      }
      return;
    }

    const move = this.intentData;
    if (!move) return;

    const targets = move.aoe ? gameState.enemies.filter(e => e.isAlive()) : [gameState.player];
    const damage = move.damage || 0;

    switch (this.intent) {
      case INTENT_TYPE.ATTACK:
        targets.forEach(target => {
          if (target.isAlive()) {
            const dealt = target.takeDamage(damage, gameState, this);
            if (move.vulnerable) target.addDebuff('vulnerable', move.vulnerable);
            if (move.weak) target.addDebuff('weak', move.weak);
            if (move.poison) target.addDebuff('poison', move.poison);
          }
        });
        break;
      case INTENT_TYPE.BLOCK:
        this.gainBlock(move.block || 0);
        break;
      case INTENT_TYPE.BUFF:
        if (move.buff) {
          for (const [buff, amount] of Object.entries(move.buff)) {
            if (buff === 'spawn') {
              this.spawnMinion(move.buff.spawn, gameState);
            } else if (buff === 'strength') {
              this.addBuff('strength', amount);
            } else if (buff === 'block') {
              this.gainBlock(amount);
            } else if (buff === 'nextAttack') {
              this.addBuff('charging', amount);
            } else if (buff === 'timeWarp') {
              this.addBuff('timeWarp', amount);
            }
          }
        }
        if (move.block) this.gainBlock(move.block);
        break;
      case INTENT_TYPE.DEBUFF:
        if (move.debuff) {
          targets.forEach(target => {
            for (const [debuff, amount] of Object.entries(move.debuff)) {
              target.addDebuff(debuff, Math.abs(amount));
            }
          });
        }
        break;
    }

    // Handle multi-hit
    if (move.multi && move.multi > 1 && this.intent === INTENT_TYPE.ATTACK) {
      for (let i = 1; i < move.multi; i++) {
        targets.forEach(target => {
          if (target.isAlive()) {
            target.takeDamage(damage, gameState, this);
          }
        });
      }
    }
  }

  spawnMinion(type, gameState) {
    let minionData;
    if (type === 'gremlin') {
      minionData = { ...ENEMIES.cultist, id: 'gremlin_' + generateId(), name: 'Gremlin', hp: 18, maxHp: 18, art: '👺' };
    } else if (type === 'daggers') {
      minionData = { ...ENEMIES.cultist, id: 'dagger_' + generateId(), name: 'Floating Dagger', hp: 20, maxHp: 20, art: '🗡️', moves: [{ name: 'Stab', intent: INTENT_TYPE.ATTACK, damage: 8, weight: 1 }] };
    }
    if (minionData) {
      const minion = new Enemy(minionData, gameState);
      this.minions.push(minion);
      gameState.addEnemy(minion);
    }
  }

  startTurn() {
    super.startTurn();
    this.clearBlock();
    this.selectIntent();
  }

  endTurn() {
    super.endTurn();
    // Minions act
    this.minions = this.minions.filter(m => m.isAlive());
    this.minions.forEach(m => {
      m.startTurn();
      m.executeIntent(this.gameState);
      m.endTurn();
    });
  }

  die(gameState) {
    super.die(gameState);
    // Grant rewards
    const gold = randomInt(this.rewards.gold[0], this.rewards.gold[1]);
    gameState.player.gold += gold;
    gameState.log(`Defeated ${this.name}! Gained ${gold} gold.`, 'system');
    
    if (this.rewards.cards > 0) {
      gameState.showCardReward(this.rewards.cards);
    }
    if (this.rewards.relic) {
      gameState.showRelicReward();
    }
    if (this.rewards.boss) {
      gameState.victory();
    }
    if (this.rewards.victory) {
      gameState.trueVictory();
    }
  }

  getAllEnemies() {
    return [this, ...this.minions.filter(m => m.isAlive())];
  }
}

import { generateId } from './utils.js';