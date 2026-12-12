// Main Game Entry Point
import { CONFIG, SCREENS } from './config.js';
import { Renderer } from './render.js';
import { InputManager } from './input.js';
import { GameMap } from './map.js';
import { Combat } from './combat.js';
import { Player } from './entity.js';
import { Enemy } from './enemy.js';
import { CardInstance } from './card.js';
import { CARDS, RELICS, POTIONS, ENEMIES, ACT_PATHS, STARTER_DECK, CARD_TYPE, NODE_TYPE } from './data.js';
import { shuffle, randomInt, clamp, easeOutCubic } from './utils.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.renderer = new Renderer(this.canvas);
    this.input = new InputManager(this.canvas);
    this.statusEl = document.getElementById('status');
    
    // Check for shot mode
    this.shotMode = this.getShotMode();
    
    this.screen = this.shotMode ? this.getScreenForShot(this.shotMode) : SCREENS.TITLE;
    this.previousScreen = null;
    this.running = false;
    this.lastTime = 0;
    this.deltaTime = 0;
  }

  getShotMode() {
    const params = new URLSearchParams(window.location.search);
    return params.get('shot');
  }

  getScreenForShot(shot) {
    const shots = {
      'title': SCREENS.TITLE,
      'map': SCREENS.MAP,
      'combat': SCREENS.COMBAT,
      'victory': SCREENS.VICTORY,
    };
    return shots[shot] || SCREENS.TITLE;
  }
    
    // Game state
    this.player = null;
    this.map = null;
    this.combat = null;
    this.currentAct = 1;
    this.floor = 0;
    this.seed = Date.now();
    
    // UI State
    this.hoveredCard = null;
    this.selectedCard = null;
    this.draggingCard = null;
    this.dragOffset = { x: 0, y: 0 };
    this.targetingMode = false;
    this.targetableEnemies = [];
    this.tooltipTimer = 0;
    this.tooltipCard = null;
    this.tooltipX = 0;
    this.tooltipY = 0;
    this.showingDeck = false;
    this.showingDiscard = false;
    this.showingExhaust = false;
    this.showingDrawPile = false;
    this.logScroll = 0;
    
    // Screens data
    this.rewardCards = [];
    this.rewardRelics = [];
    this.shopItems = [];
    this.eventData = null;
    this.restOptions = [];
    
    // Animation
    this.animations = [];
    this.transitionAlpha = 0;
    this.transitioning = false;
    this.nextScreen = null;
    
    // Save/Load
    this.saveSlot = 'aether_save';
    
    this.init();
  }

  init() {
    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());
    
    if (this.shotMode) {
      this.setupShotMode();
    } else {
      this.loadGame();
    }
    this.gameLoop(0);
  }

  setupShotMode() {
    switch (this.shotMode) {
      case 'title':
        // Title screen needs no setup
        break;
      case 'map':
        this.player = new Player();
        this.player.initializeDeck(CARDS);
        this.currentAct = 1;
        this.floor = 3;
        this.map = new GameMap(this.currentAct);
        // Simulate some progress
        this.map.currentNode.visited = true;
        if (this.map.nodes[1]) this.map.nodes[1].visited = true;
        if (this.map.nodes[2]) this.map.nodes[2].current = true;
        break;
      case 'combat':
        this.player = new Player();
        this.player.initializeDeck(CARDS);
        this.player.hp = 45;
        this.player.maxHp = 72;
        this.player.block = 12;
        this.player.energy = 3;
        this.player.gold = 156;
        this.player.addRelic({ ...RELICS.burningBlood });
        this.player.addRelic({ ...RELICS.kunai });
        this.player.addPotion({ ...POTIONS.attack });
        
        // Create a combat with an elite enemy
        const enemyData = { ...ENEMIES.gremlinNob };
        const enemies = [new Enemy(enemyData, this)];
        this.combat = new Combat(this.player, enemies, this);
        this.combat.start();
        // Set up a nice combat state
        this.combat.enemies[0].hp = 45;
        this.combat.enemies[0].block = 8;
        this.combat.enemies[0].intent = 'attack';
        this.combat.enemies[0].intentDamage = 14;
        break;
      case 'victory':
        this.player = new Player();
        this.player.initializeDeck(CARDS);
        this.player.floorsClimbed = 47;
        this.player.enemiesKilled = 89;
        this.player.gold = 456;
        this.player.relics = [
          { ...RELICS.burningBlood },
          { ...RELICS.runicPyramid },
          { ...RELICS.chemicalX },
          { ...RELICS.sneckoEye },
        ];
        break;
    }
  }

  resizeCanvas() {
    const width = Math.max(CONFIG.minWidth, Math.min(window.innerWidth, CONFIG.canvasWidth));
    const height = Math.max(CONFIG.minHeight, Math.min(window.innerHeight, CONFIG.canvasHeight));
    this.canvas.width = width;
    this.canvas.height = height;
    this.renderer.resize(width, height);
  }

  newGame() {
    this.player = new Player();
    this.player.initializeDeck(CARDS);
    this.currentAct = 1;
    this.floor = 0;
    this.map = new GameMap(this.currentAct);
    this.screen = SCREENS.MAP;
    this.saveGame();
  }

  loadGame() {
    try {
      const saved = localStorage.getItem(this.saveSlot);
      if (saved) {
        const data = JSON.parse(saved);
        this.restoreGame(data);
        return;
      }
    } catch (e) {
      console.warn('Failed to load game:', e);
    }
    this.screen = SCREENS.TITLE;
  }

  saveGame() {
    try {
      const data = this.serializeGame();
      localStorage.setItem(this.saveSlot, JSON.stringify(data));
    } catch (e) {
      console.warn('Failed to save game:', e);
    }
  }

  serializeGame() {
    return {
      player: this.player?.toSaveData(),
      map: this.map?.toSaveData(),
      currentAct: this.currentAct,
      floor: this.floor,
      screen: this.screen,
      seed: this.seed,
    };
  }

  restoreGame(data) {
    this.currentAct = data.currentAct || 1;
    this.floor = data.floor || 0;
    this.seed = data.seed || Date.now();
    
    this.player = new Player();
    if (data.player) {
      this.restorePlayer(data.player);
    } else {
      this.player.initializeDeck(CARDS);
    }
    
    this.map = new GameMap(this.currentAct);
    if (data.map) {
      this.map = GameMap.fromSaveData(data.map);
    }
    
    this.screen = data.screen || SCREENS.MAP;
  }

  restorePlayer(data) {
    this.player.hp = data.hp;
    this.player.maxHp = data.maxHp;
    this.player.gold = data.gold;
    this.player.maxEnergy = data.maxEnergy || 3;
    this.player.handSize = data.handSize || 5;
    this.player.drawPerTurn = data.drawPerTurn || 5;
    this.player.blockRetained = data.blockRetained || false;
    this.player.skillsCostZero = data.skillsCostZero || false;
    this.player.exhaustNonAttack = data.exhaustNonAttack || false;
    this.player.canExhaustFromHand = data.canExhaustFromHand || false;
    this.player.confused = data.confused || false;
    this.player.maxHpIncrease = data.maxHpIncrease || 0;
    this.player.cardsPlayedThisCombat = data.cardsPlayedThisCombat || 0;
    this.player.damageTakenThisCombat = data.damageTakenThisCombat || 0;
    this.player.enemiesKilled = data.enemiesKilled || 0;
    this.player.floorsClimbed = data.floorsClimbed || 0;

    // Restore deck
    this.player.deck = data.deck.map(d => CardInstance.fromSaveData(d, CARDS)).filter(Boolean);
    this.player.shuffleDeck();
    
    // Restore relics
    this.player.relics = data.relics.map(id => ({ ...RELICS[id], id })).filter(r => r.id);
    
    // Restore potions
    this.player.potions = data.potions.map(id => ({ ...POTIONS[id], id })).filter(p => p.id);
  }

  gameLoop(time) {
    this.deltaTime = Math.min(time - this.lastTime, CONFIG.maxDeltaTime);
    this.lastTime = time;
    
    this.update();
    this.render();
    
    this.input.update();
    requestAnimationFrame((t) => this.gameLoop(t));
  }

  update() {
    this.input.update();
    
    switch (this.screen) {
      case SCREENS.TITLE:
        this.updateTitle();
        break;
      case SCREENS.MAP:
        this.updateMap();
        break;
      case SCREENS.COMBAT:
        this.updateCombat();
        break;
      case SCREENS.REWARD:
        this.updateReward();
        break;
      case SCREENS.SHOP:
        this.updateShop();
        break;
      case SCREENS.EVENT:
        this.updateEvent();
        break;
      case SCREENS.REST:
        this.updateRest();
        break;
      case SCREENS.DECK:
        this.updateDeck();
        break;
      case SCREENS.VICTORY:
      case SCREENS.DEFEAT:
        this.updateEndScreen();
        break;
    }

    this.updateAnimations();
    this.updateTooltip();
  }

  updateAnimations() {
    this.animations = this.animations.filter(anim => {
      anim.time += this.deltaTime;
      if (anim.onUpdate) anim.onUpdate(anim.time / anim.duration);
      return anim.time < anim.duration;
    });
  }

  updateTooltip() {
    const { x, y } = this.input.getMousePosition();
    this.tooltipTimer += this.deltaTime;
    
    if (this.hoveredCard && this.tooltipTimer > CONFIG.tooltipDelay) {
      this.tooltipCard = this.hoveredCard;
      this.tooltipX = x + CONFIG.tooltipOffset;
      this.tooltipY = y + CONFIG.tooltipOffset;
    } else if (!this.hoveredCard) {
      this.tooltipTimer = 0;
      this.tooltipCard = null;
    }
  }

  // Title Screen
  updateTitle() {
    const { x, y } = this.input.getMousePosition();
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    const buttons = [
      { text: 'New Journey', y: centerY + 40, action: () => this.newGame() },
      { text: 'Continue', y: centerY + 100, action: () => this.loadGame(), enabled: !!localStorage.getItem(this.saveSlot) },
      { text: 'Settings', y: centerY + 160, action: () => {} },
    ];

    buttons.forEach((btn, i) => {
      const w = 280, h = 50;
      const bx = centerX - w / 2;
      if (x >= bx && x <= bx + w && y >= btn.y && y <= btn.y + h) {
        if (this.input.isMouseClicked() && btn.enabled !== false) {
          btn.action();
        }
      }
    });
  }

  // Map Screen
  updateMap() {
    const { x, y } = this.input.getMousePosition();
    const node = this.map.getCurrentNode();
    
    if (!node) return;

    // Check node clicks
    this.map.nodes.forEach(n => {
      if (n.locked || n.visited || n === node) return;
      const dx = x - n.x;
      const dy = y - n.y;
      if (dx * dx + dy * dy <= CONFIG.mapNodeRadius * CONFIG.mapNodeRadius) {
        if (this.input.isMouseClicked() && this.map.canTravelTo(n.id)) {
          this.map.travelTo(n.id);
          this.enterNode(n);
        }
      }
    });

    // Keyboard navigation
    if (this.input.isKeyPressed('ArrowUp') || this.input.isKeyPressed('KeyW')) {
      // Navigate up
    }
    if (this.input.isKeyPressed('ArrowDown') || this.input.isKeyPressed('KeyS')) {
      // Navigate down
    }
    if (this.input.isKeyPressed('KeyD')) {
      this.toggleDeck();
    }
    if (this.input.isKeyPressed('Escape')) {
      this.screen = SCREENS.TITLE;
    }
  }

  enterNode(node) {
    switch (node.type) {
      case NODE_TYPE.COMBAT:
      case NODE_TYPE.ELITE:
      case NODE_TYPE.BOSS:
        this.startCombat(node.enemy);
        break;
      case NODE_TYPE.REST:
        this.screen = SCREENS.REST;
        this.setupRest();
        break;
      case NODE_TYPE.SHOP:
        this.screen = SCREENS.SHOP;
        this.setupShop();
        break;
      case NODE_TYPE.EVENT:
        this.screen = SCREENS.EVENT;
        this.setupEvent();
        break;
    }
    this.floor++;
    this.player.floorsClimbed++;
    this.saveGame();
  }

  startCombat(enemyData) {
    const enemies = [new Enemy(enemyData, this)];
    this.combat = new Combat(this.player, enemies, this);
    this.combat.on('victory', () => this.onCombatVictory());
    this.combat.on('defeat', () => this.onCombatDefeat());
    this.combat.on('log', (msg, type) => this.addLog(msg, type));
    this.combat.start();
    this.screen = SCREENS.COMBAT;
  }

  onCombatVictory() {
    // Rewards handled by enemy death
    this.screen = SCREENS.REWARD;
    this.setupReward();
  }

  onCombatDefeat() {
    this.screen = SCREENS.DEFEAT;
  }

  setupReward() {
    // Generate card rewards
    const rarityWeights = { common: 0.6, uncommon: 0.3, rare: 0.1 };
    this.rewardCards = [];
    for (let i = 0; i < 3; i++) {
      const rand = Math.random();
      let rarity = 'common';
      if (rand > 0.6) rarity = 'uncommon';
      if (rand > 0.9) rarity = 'rare';
      
      const cardsOfRarity = Object.values(CARDS).filter(c => c.rarity === rarity);
      if (cardsOfRarity.length > 0) {
        const card = randomChoice(cardsOfRarity);
        this.rewardCards.push(new CardInstance(card));
      }
    }
    // Add skip option
    this.rewardCards.push({ skip: true, name: 'Skip', description: 'Take nothing.' });
  }

  setupShop() {
    this.shopItems = [];
    // Cards for sale
    for (let i = 0; i < 3; i++) {
      const cards = Object.values(CARDS).filter(c => c.rarity !== 'basic' && c.rarity !== 'curse');
      const card = randomChoice(cards);
      const price = card.rarity === 'common' ? randomInt(50, 75) : card.rarity === 'uncommon' ? randomInt(75, 120) : randomInt(150, 250);
      this.shopItems.push({ type: 'card', item: new CardInstance(card), price });
    }
    // Relics for sale
    for (let i = 0; i < 2; i++) {
      const relics = Object.values(RELICS).filter(r => r.rarity !== 'special');
      const relic = randomChoice(relics);
      const price = relic.rarity === 'common' ? randomInt(100, 150) : relic.rarity === 'uncommon' ? randomInt(150, 250) : randomInt(300, 400);
      this.shopItems.push({ type: 'relic', item: { ...relic }, price });
    }
    // Potions
    for (let i = 0; i < 2; i++) {
      const potion = randomChoice(Object.values(POTIONS));
      this.shopItems.push({ type: 'potion', item: { ...potion }, price: 50 });
    }
    // Remove card service
    this.shopItems.push({ type: 'remove', name: 'Card Removal', description: 'Remove a card from your deck.', price: 75 });
  }

  setupRest() {
    this.restOptions = [
      { id: 'rest', name: 'Rest', description: `Heal ${Math.floor(this.player.maxHp * 0.3)} HP.`, action: () => this.doRest() },
      { id: 'lift', name: 'Lift Weights', description: 'Gain 1 Max HP.', action: () => this.doLift() },
      { id: 'dig', name: 'Dig', description: 'Gain 35 Gold.', action: () => this.doDig() },
      { id: 'recall', name: 'Recall', description: 'Upgrade a card.', action: () => this.doRecall() },
      { id: 'smoke', name: 'Smoke Bomb', description: 'Remove a card.', action: () => this.doSmoke() },
    ];
    // Check for relic bonuses
    if (this.player.hasRelic('strawberry')) {
      this.restOptions[0].description = `Heal ${Math.floor(this.player.maxHp * 0.3) + 5} HP.`;
    }
    if (this.player.hasRelic('voidStone')) {
      this.restOptions.push({ id: 'void', name: 'Void Stone', description: 'Remove a card from your deck.', action: () => this.doVoid() });
    }
  }

  doRest() {
    const healAmount = Math.floor(this.player.maxHp * 0.3) + (this.player.hasRelic('strawberry') ? 5 : 0);
    this.player.heal(healAmount);
    this.addLog(`Rested and healed ${healAmount} HP.`, 'heal');
    this.leaveRest();
  }

  doLift() {
    this.player.maxHp++;
    this.player.heal(1);
    this.addLog('Increased Max HP by 1.', 'heal');
    this.leaveRest();
  }

  doDig() {
    this.player.gold += 35;
    this.addLog('Found 35 gold!', 'system');
    this.leaveRest();
  }

  doRecall() {
    this.showingDeck = true;
    this.previousScreen = SCREENS.REST;
    this.screen = SCREENS.DECK;
  }

  doSmoke() {
    this.showingDeck = true;
    this.previousScreen = SCREENS.REST;
    this.screen = SCREENS.DECK;
    this.removingCard = true;
  }

  doVoid() {
    this.showingDeck = true;
    this.previousScreen = SCREENS.REST;
    this.screen = SCREENS.DECK;
    this.removingCard = true;
  }

  leaveRest() {
    this.map.currentNode.visited = true;
    this.screen = SCREENS.MAP;
    this.saveGame();
  }

  setupEvent() {
    const events = [
      {
        title: 'Mysterious Altar',
        text: 'An ancient altar pulses with dark energy. Offer HP for power?',
        art: '🗿',
        choices: [
          { text: 'Offer 6 HP. Gain a random Power card.', action: () => this.eventChoice('altar_power') },
          { text: 'Offer 12 HP. Gain a rare Relic.', action: () => this.eventChoice('altar_relic') },
          { text: 'Leave it alone.', action: () => this.eventChoice('altar_leave') },
        ]
      },
      {
        title: 'Merchant Caravan',
        text: 'A wandering merchant offers strange wares.',
        art: '🐫',
        choices: [
          { text: 'Buy a card (50 gold).', action: () => this.eventChoice('merchant_card') },
          { text: 'Buy a potion (50 gold).', action: () => this.eventChoice('merchant_potion') },
          { text: 'Move on.', action: () => this.eventChoice('merchant_leave') },
        ]
      },
      {
        title: 'Cursed Tome',
        text: 'A tome whispers forbidden knowledge. Read it?',
        art: '📖',
        choices: [
          { text: 'Read it. Add a Curse, gain a rare card.', action: () => this.eventChoice('tome_read') },
          { text: 'Destroy it. Lose 10 HP.', action: () => this.eventChoice('tome_destroy') },
          { text: 'Ignore it.', action: () => this.eventChoice('tome_ignore') },
        ]
      }
    ];
    this.eventData = randomChoice(events);
  }

  eventChoice(choice) {
    switch (choice) {
      case 'altar_power':
        this.player.takeDamage(6, this);
        const powerCards = Object.values(CARDS).filter(c => c.type === CARD_TYPE.POWER);
        const card = new CardInstance(randomChoice(powerCards));
        this.player.addCardToDeck(card);
        this.addLog(`Gained ${card.name}!`, 'system');
        break;
      case 'altar_relic':
        this.player.takeDamage(12, this);
        const rareRelics = Object.values(RELICS).filter(r => r.rarity === 'rare');
        const relic = { ...randomChoice(rareRelics) };
        this.player.addRelic(relic);
        this.addLog(`Gained ${relic.name}!`, 'system');
        break;
      case 'altar_leave':
        this.addLog('You wisely walk away.', 'system');
        break;
      case 'merchant_card':
        if (this.player.gold >= 50) {
          this.player.gold -= 50;
          const cards = Object.values(CARDS).filter(c => c.rarity !== 'basic' && c.rarity !== 'curse');
          const card = new CardInstance(randomChoice(cards));
          this.player.addCardToDeck(card);
          this.addLog(`Bought ${card.name}!`, 'system');
        }
        break;
      case 'merchant_potion':
        if (this.player.gold >= 50) {
          this.player.gold -= 50;
          const potion = { ...randomChoice(Object.values(POTIONS)) };
          this.player.addPotion(potion);
          this.addLog(`Bought ${potion.name}!`, 'system');
        }
        break;
      case 'merchant_leave':
        break;
      case 'tome_read':
        const curse = new CardInstance(CARDS.wound);
        this.player.addCardToDeck(curse);
        const rareCards = Object.values(CARDS).filter(c => c.rarity === 'rare');
        const rareCard = new CardInstance(randomChoice(rareCards));
        this.player.addCardToDeck(rareCard);
        this.addLog(`Gained ${rareCard.name} but cursed with a Wound!`, 'system');
        break;
      case 'tome_destroy':
        this.player.takeDamage(10, this);
        this.addLog('The tome screams as it burns.', 'system');
        break;
      case 'tome_ignore':
        this.addLog('You resist the temptation.', 'system');
        break;
    }
    this.leaveEvent();
  }

  leaveEvent() {
    this.map.currentNode.visited = true;
    this.screen = SCREENS.MAP;
    this.saveGame();
  }

  // Combat Update
  updateCombat() {
    if (!this.combat) return;
    
    const { x, y } = this.input.getMousePosition();
    
    // Hand card interactions
    this.updateHandInteraction(x, y);
    
    // End turn button
    const btnW = 180, btnH = 50;
    const btnX = this.canvas.width / 2 - btnW / 2;
    const btnY = this.canvas.height - 80;
    if (x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH) {
      if (this.input.isMouseClicked()) {
        this.combat.playerEndTurn();
      }
    }

    // Deck/discard/exhaust pile clicks
    this.updatePileClicks(x, y);

    // Potion keys
    for (let i = 0; i < this.player.potions.length; i++) {
      if (this.input.isKeyPressed(`Digit${i + 1}`)) {
        this.player.usePotion(i, this);
      }
    }

    // Keyboard shortcuts
    if (this.input.isKeyPressed('KeyD')) this.toggleDeck();
    if (this.input.isKeyPressed('Escape')) {
      if (this.targetingMode) {
        this.targetingMode = false;
        this.selectedCard = null;
      } else if (this.showingDeck) {
        this.showingDeck = false;
      }
    }
  }

  updateHandInteraction(x, y) {
    const hand = this.player.hand;
    if (hand.length === 0) return;

    const cardW = CONFIG.cardWidth * CONFIG.cardScale;
    const cardH = CONFIG.cardHeight * CONFIG.cardScale;
    const spacing = CONFIG.cardSpacing;
    const totalW = hand.length * cardW + (hand.length - 1) * spacing;
    const startX = (this.canvas.width - totalW) / 2;
    const handY = CONFIG.handY;

    this.hoveredCard = null;
    
    hand.forEach((card, i) => {
      const cx = startX + i * (cardW + spacing);
      const cy = handY - (this.selectedCard === card ? 40 : 0);
      
      if (x >= cx && x <= cx + cardW && y >= cy && y <= cy + cardH) {
        this.hoveredCard = card;
        if (this.input.isMouseClicked()) {
          this.onCardClick(card);
        }
      }
    });
  }

  onCardClick(card) {
    if (this.targetingMode) {
      // Check if clicking on valid target
      const target = this.getTargetAtMouse(card);
      if (target) {
        this.combat.playerPlayCard(card, target);
        this.targetingMode = false;
        this.selectedCard = null;
      }
      return;
    }

    if (!this.combat.canPlayCard(card)) return;

    if (card.aoe || (this.combat.getTargetableEnemies(card).length === 1 && !card.base.type === 'skill')) {
      // Auto-target for AOE or single enemy
      const targets = this.combat.getTargetableEnemies(card);
      if (targets.length > 0) {
        this.combat.playerPlayCard(card, targets[0]);
      }
    } else {
      // Enter targeting mode
      this.targetingMode = true;
      this.selectedCard = card;
      this.targetableEnemies = this.combat.getTargetableEnemies(card);
    }
  }

  getTargetAtMouse(card) {
    const { x, y } = this.input.getMousePosition();
    const targets = this.targetableEnemies;
    
    for (const enemy of targets) {
      const ex = this.canvas.width / 2;
      const ey = 180;
      const dx = x - ex;
      const dy = y - ey;
      if (dx * dx + dy * dy <= 100 * 100) {
        return enemy;
      }
    }
    return null;
  }

  updatePileClicks(x, y) {
    // Draw pile
    const drawX = 50, drawY = this.canvas.height - 180;
    if (x >= drawX && x <= drawX + 80 && y >= drawY && y <= drawY + 114) {
      if (this.input.isMouseClicked()) this.showingDrawPile = !this.showingDrawPile;
    }

    // Discard pile
    const discX = this.canvas.width - 130, discY = this.canvas.height - 180;
    if (x >= discX && x <= discX + 80 && y >= discY && y <= discY + 114) {
      if (this.input.isMouseClicked()) this.showingDiscard = !this.showingDiscard;
    }

    // Exhaust pile
    const exhX = this.canvas.width - 70, exhY = this.canvas.height - 100;
    if (x >= exhX && x <= exhX + 60 && y >= exhY && y <= exhY + 85) {
      if (this.input.isMouseClicked()) this.showingExhaust = !this.showingExhaust;
    }
  }

  // Reward Screen
  updateReward() {
    const { x, y } = this.input.getMousePosition();
    const centerX = this.canvas.width / 2;
    const startX = centerX - (this.rewardCards.length * 224) / 2;
    
    this.rewardCards.forEach((reward, i) => {
      const rx = startX + i * 224;
      const ry = this.canvas.height / 2 - 143;
      if (x >= rx && x <= rx + 200 && y >= ry && y <= ry + 286) {
        if (this.input.isMouseClicked()) {
          if (reward.skip) {
            this.leaveReward();
          } else {
            this.player.addCardToDeck(reward);
            this.addLog(`Added ${reward.name} to your deck.`, 'system');
            this.leaveReward();
          }
        }
      }
    });
  }

  leaveReward() {
    this.map.currentNode.visited = true;
    this.screen = SCREENS.MAP;
    this.saveGame();
    
    // Check for act completion
    if (this.map.isActComplete()) {
      this.nextAct();
    }
  }

  // Shop Screen
  updateShop() {
    const { x, y } = this.input.getMousePosition();
    const cols = 3;
    const itemW = 220, itemH = 280;
    const startX = (this.canvas.width - cols * itemW - (cols - 1) * 16) / 2;
    const startY = 120;
    
    this.shopItems.forEach((item, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const ix = startX + col * (itemW + 16);
      const iy = startY + row * (itemH + 16);
      
      if (x >= ix && x <= ix + itemW && y >= iy && y <= iy + itemH) {
        if (this.input.isMouseClicked() && !item.purchased) {
          this.buyItem(item);
        }
      }
    });

    // Leave button
    const btnW = 200, btnH = 50;
    const btnX = this.canvas.width / 2 - btnW / 2;
    const btnY = this.canvas.height - 80;
    if (x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH) {
      if (this.input.isMouseClicked()) {
        this.leaveShop();
      }
    }
  }

  buyItem(item) {
    if (this.player.gold < item.price) return;
    
    this.player.gold -= item.price;
    item.purchased = true;
    
    switch (item.type) {
      case 'card':
        this.player.addCardToDeck(item.item);
        this.addLog(`Bought ${item.item.name}!`, 'system');
        break;
      case 'relic':
        this.player.addRelic(item.item);
        this.addLog(`Bought ${item.item.name}!`, 'system');
        break;
      case 'potion':
        this.player.addPotion(item.item);
        this.addLog(`Bought ${item.item.name}!`, 'system');
        break;
      case 'remove':
        this.showingDeck = true;
        this.previousScreen = SCREENS.SHOP;
        this.screen = SCREENS.DECK;
        this.removingCard = true;
        this.shopRemoving = true;
        break;
    }
    this.saveGame();
  }

  leaveShop() {
    this.map.currentNode.visited = true;
    this.screen = SCREENS.MAP;
    this.saveGame();
  }

  // Event Screen
  updateEvent() {
    const { x, y } = this.input.getMousePosition();
    if (!this.eventData) return;
    
    const choices = this.eventData.choices;
    const startY = this.canvas.height / 2 + 50;
    
    choices.forEach((choice, i) => {
      const btnW = 500, btnH = 50;
      const btnX = this.canvas.width / 2 - btnW / 2;
      const btnY = startY + i * 60;
      
      if (x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH) {
        if (this.input.isMouseClicked()) {
          choice.action();
        }
      }
    });
  }

  // Rest Screen
  updateRest() {
    const { x, y } = this.input.getMousePosition();
    const centerX = this.canvas.width / 2;
    const startY = this.canvas.height / 2;
    
    this.restOptions.forEach((opt, i) => {
      const btnW = 240, btnH = 60;
      const totalW = this.restOptions.length * btnW + (this.restOptions.length - 1) * 16;
      const btnX = centerX - totalW / 2 + i * (btnW + 16);
      const btnY = startY;
      
      if (x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH) {
        if (this.input.isMouseClicked()) {
          opt.action();
        }
      }
    });
  }

  // Deck Screen
  updateDeck() {
    const { x, y } = this.input.getMousePosition();
    
    // Back button
    const btnW = 150, btnH = 40;
    const btnX = 20, btnY = 20;
    if (x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH) {
      if (this.input.isMouseClicked()) {
        this.showingDeck = false;
        this.screen = this.previousScreen || SCREENS.MAP;
      }
    }

    // Card list clicks
    const startY = 80;
    const allCards = [...this.player.deck, ...this.player.hand, ...this.player.discardPile, ...this.player.exhaustPile];
    allCards.forEach((card, i) => {
      const cy = startY + i * 56;
      if (x >= 40 && x <= this.canvas.width - 40 && y >= cy && y <= cy + 50) {
        if (this.input.isMouseClicked()) {
          if (this.removingCard) {
            this.player.removeCardFromDeck(card);
            this.addLog(`Removed ${card.name} from deck.`, 'system');
            if (this.shopRemoving) {
              this.shopRemoving = false;
              this.showingDeck = false;
              this.screen = this.previousScreen;
            }
            this.removingCard = false;
          } else if (this.previousScreen === SCREENS.REST) {
            // Upgrade card
            this.player.upgradeCard(card);
            this.addLog(`Upgraded ${card.name}!`, 'system');
            this.showingDeck = false;
            this.screen = this.previousScreen;
          }
        }
      }
    });
  }

  // End Screens
  updateEndScreen() {
    const { x, y } = this.input.getMousePosition();
    const btnW = 200, btnH = 50;
    const btnX = this.canvas.width / 2 - btnW / 2;
    const btnY = this.canvas.height / 2 + 100;
    
    if (x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH) {
      if (this.input.isMouseClicked()) {
        this.screen = SCREENS.TITLE;
        localStorage.removeItem(this.saveSlot);
      }
    }
  }

  nextAct() {
    this.currentAct++;
    if (this.currentAct > 3) {
      // True victory!
      this.screen = SCREENS.VICTORY;
      return;
    }
    this.map = new GameMap(this.currentAct);
    this.addLog(`Entered Act ${this.currentAct}!`, 'system');
  }

  addLog(message, type = 'system') {
    if (this.combat) {
      this.combat.log(message, type);
    }
  }

  toggleDeck() {
    this.showingDeck = !this.showingDeck;
    if (this.showingDeck) {
      this.previousScreen = this.screen;
      this.screen = SCREENS.DECK;
    } else {
      this.screen = this.previousScreen || SCREENS.MAP;
    }
  }

  // Render
  render() {
    this.renderer.clear();
    this.renderer.drawBackground();
    
    if (this.shotMode) {
      // For screenshots, render a single frame without animations
      this.renderShotFrame();
      return;
    }
    
    switch (this.screen) {
      case SCREENS.TITLE:
        this.renderTitle();
        break;
      case SCREENS.MAP:
        this.renderMap();
        break;
      case SCREENS.COMBAT:
        this.renderCombat();
        break;
      case SCREENS.REWARD:
        this.renderReward();
        break;
      case SCREENS.SHOP:
        this.renderShop();
        break;
      case SCREENS.EVENT:
        this.renderEvent();
        break;
      case SCREENS.REST:
        this.renderRest();
        break;
      case SCREENS.DECK:
        this.renderDeck();
        break;
      case SCREENS.VICTORY:
        this.renderVictory();
        break;
      case SCREENS.DEFEAT:
        this.renderDefeat();
        break;
    }

    // Tooltip
    if (this.tooltipCard) {
      this.renderTooltip();
    }

    // Screen transition
    if (this.transitioning) {
      this.renderer.ctx.fillStyle = `rgba(10, 10, 15, ${this.transitionAlpha})`;
      this.renderer.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  renderTitle() {
    const ctx = this.renderer.ctx;
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    // Title
    ctx.font = 'bold 64px Georgia';
    ctx.textAlign = 'center';
    const gradient = ctx.createLinearGradient(0, centerY - 100, 0, centerY);
    gradient.addColorStop(0, '#e8e4dc');
    gradient.addColorStop(0.5, '#c8b8e8');
    gradient.addColorStop(1, '#a888d8');
    ctx.fillStyle = gradient;
    ctx.fillText('CHRONICLES OF AETHER', centerX, centerY - 80);
    
    // Subtitle
    ctx.font = 'italic 18px Georgia';
    ctx.fillStyle = '#a898c8';
    ctx.fillText('A Roguelike Deckbuilder', centerX, centerY - 30);
    
    // Buttons
    const buttons = [
      { text: 'New Journey', y: centerY + 40, enabled: true },
      { text: 'Continue', y: centerY + 100, enabled: !!localStorage.getItem(this.saveSlot) },
      { text: 'Settings', y: centerY + 160, enabled: true },
    ];

    const { x, y } = this.input.getMousePosition();
    buttons.forEach(btn => {
      const w = 280, h = 50;
      const bx = centerX - w / 2;
      const hovered = x >= bx && x <= bx + w && y >= btn.y && y <= btn.y + h;
      this.renderer.drawButton(ctx, bx, btn.y, w, h, btn.text, { hovered, disabled: !btn.enabled, primary: btn.text === 'New Journey' });
    });

    // Version
    ctx.font = '11px Georgia';
    ctx.fillStyle = '#5a5068';
    ctx.textAlign = 'right';
    ctx.fillText('v1.0.0', this.canvas.width - 20, this.canvas.height - 20);
  }

  renderMap() {
    const ctx = this.renderer.ctx;
    
    // Header
    this.renderer.drawPanel(0, 0, this.canvas.width, 60);
    ctx.font = 'bold 20px Georgia';
    ctx.fillStyle = '#c8a860';
    ctx.textAlign = 'left';
    ctx.fillText(`Act ${this.currentAct} - Floor ${this.floor}`, 20, 38);
    
    // Gold
    ctx.font = 'bold 18px Georgia';
    ctx.fillStyle = '#ffe8a0';
    ctx.textAlign = 'right';
    ctx.fillText(`💰 ${this.player.gold}`, this.canvas.width - 20, 38);
    
    // Map paths
    this.map.nodes.forEach(node => {
      if (node.visited || node.current) {
        node.connections.forEach(connId => {
          const conn = this.map.nodes.find(n => n.id === connId);
          if (conn && (conn.visited || conn.current)) {
            this.renderer.drawMapPath(node, conn, true);
          } else if (conn && !conn.locked) {
            this.renderer.drawMapPath(node, conn, false);
          }
        });
      }
    });
    
    // Map nodes
    this.map.nodes.forEach(node => {
      this.renderer.drawMapNode(node, node.current);
    });
    
    // Footer
    this.renderer.drawPanel(0, this.canvas.height - 60, this.canvas.width, 60);
    ctx.font = '14px Georgia';
    ctx.fillStyle = '#a898c8';
    ctx.textAlign = 'center';
    ctx.fillText('Click a node to travel  |  D: Deck  |  ESC: Menu', this.canvas.width / 2, this.canvas.height - 25);
    
    // Current node info
    const current = this.map.getCurrentNode();
    if (current) {
      const types = {
        combat: '⚔️ Combat', elite: '👑 Elite', boss: '👹 Boss',
        rest: '🔥 Rest', shop: '🏪 Shop', event: '❓ Event'
      };
      ctx.font = '16px Georgia';
      ctx.fillStyle = '#c8b8e8';
      ctx.fillText(types[current.type] || 'Unknown', this.canvas.width / 2, this.canvas.height - 45);
    }
  }

  renderCombat() {
    const ctx = this.renderer.ctx;
    
    // Top bar - Player stats
    this.renderer.drawPanel(10, 10, 300, 80);
    this.renderer.drawEnergyOrb(30, 30, this.player.energy, this.player.maxEnergy);
    
    // HP
    this.renderer.drawHPBar(70, 20, 220, 20, this.player.hp, this.player.maxHp, 'player');
    
    // Block
    if (this.player.block > 0) {
      ctx.font = 'bold 14px Georgia';
      ctx.fillStyle = '#60a8c8';
      ctx.textAlign = 'left';
      ctx.fillText(`Block: ${this.player.block}`, 70, 55);
    }
    
    // Buffs/Debuffs
    this.renderBuffs(this.player, 70, 55);
    
    // Enemy area
    const enemies = this.combat.enemies.filter(e => e.isAlive());
    enemies.forEach((enemy, i) => {
      const ex = this.canvas.width / 2;
      const ey = 150 + i * 120;
      
      // Enemy art
      ctx.font = '96px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(enemy.art, ex, ey);
      
      // Enemy name
      ctx.font = 'bold 16px Georgia';
      ctx.fillStyle = '#f8a8a8';
      ctx.fillText(enemy.name, ex, ey - 70);
      
      // HP bar
      this.renderer.drawHPBar(ex - 100, ey - 50, 200, 10, enemy.hp, enemy.maxHp, 'enemy');
      
      // Block
      if (enemy.block > 0) {
        ctx.font = 'bold 12px Georgia';
        ctx.fillStyle = '#60a8c8';
        ctx.fillText(`Block: ${enemy.block}`, ex - 100, ey - 55);
      }
      
      // Intent
      if (enemy.intent) {
        const multiText = enemy.intentMulti > 1 ? `x${enemy.intentMulti}` : '';
        this.renderer.drawIntent(ex - 60, ey + 30, enemy.intent, enemy.intentDamage, enemy.intentBlock, enemy.intentMulti);
      }
      
      // Buffs
      this.renderBuffs(enemy, ex - 100, ey - 70);
    });
    
    // Combat log
    this.renderer.drawLog(ctx, this.combat.combatLog, 10, this.canvas.height - 280, this.canvas.width - 20, 180);
    
    // Hand area
    this.renderHand();
    
    // Draw/Discard/Exhaust piles
    this.renderPiles();
    
    // End turn button
    const { x, y } = this.input.getMousePosition();
    const btnW = 180, btnH = 50;
    const btnX = this.canvas.width / 2 - btnW / 2;
    const btnY = this.canvas.height - 80;
    const hovered = x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH;
    this.renderer.drawButton(ctx, btnX, btnY, btnW, btnH, 'End Turn', { hovered, primary: true });
    
    // Potions
    this.renderPotions();
    
    // Targeting mode indicator
    if (this.targetingMode) {
      ctx.fillStyle = 'rgba(200, 184, 232, 0.1)';
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.font = 'bold 24px Georgia';
      ctx.fillStyle = '#c8b8e8';
      ctx.textAlign = 'center';
      ctx.fillText('Select a target...', this.canvas.width / 2, 100);
    }
  }

  renderBuffs(entity, x, y) {
    const ctx = this.renderer.ctx;
    let offset = 0;
    
    entity.buffs.forEach((value, name) => {
      if (value > 0) {
        ctx.font = '11px Georgia';
        ctx.fillStyle = '#c8a860';
        ctx.textAlign = 'left';
        ctx.fillText(`${name}: ${value}`, x + offset, y);
        offset += 60;
      }
    });
    
    entity.debuffs.forEach((value, name) => {
      if (value > 0) {
        ctx.font = '11px Georgia';
        ctx.fillStyle = '#c86060';
        ctx.textAlign = 'left';
        ctx.fillText(`${name}: ${value}`, x + offset, y);
        offset += 60;
      }
    });
  }

  renderHand() {
    const ctx = this.renderer.ctx;
    const hand = this.player.hand;
    if (hand.length === 0) return;

    const cardW = CONFIG.cardWidth * CONFIG.cardScale;
    const cardH = CONFIG.cardHeight * CONFIG.cardScale;
    const spacing = Math.min(CONFIG.cardSpacing, (this.canvas.width - hand.length * cardW) / Math.max(1, hand.length - 1));
    const totalW = hand.length * cardW + (hand.length - 1) * spacing;
    const startX = (this.canvas.width - totalW) / 2;
    const handY = CONFIG.handY;

    hand.forEach((card, i) => {
      const cx = startX + i * (cardW + spacing);
      const cy = handY - (this.selectedCard === card ? 40 : 0);
      const hovered = this.hoveredCard === card;
      const playable = this.combat.canPlayCard(card);
      
      this.renderer.drawCard(card, cx, cy, CONFIG.cardScale, this.selectedCard === card, hovered);
      
      // Gray out unplayable cards
      if (!playable) {
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = '#000';
        this.renderer.drawCard(card, cx, cy, CONFIG.cardScale, false, false);
        ctx.restore();
      }
    });
  }

  renderPiles() {
    const ctx = this.renderer.ctx;
    
    // Draw pile
    const drawX = 50, drawY = this.canvas.height - 180;
    this.renderer.drawPanel(drawX, drawY, 80, 114, 0.5);
    ctx.font = '24px serif';
    ctx.fillStyle = '#6a6078';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('📦', drawX + 40, drawY + 40);
    ctx.font = 'bold 18px Georgia';
    ctx.fillStyle = '#c8b8e8';
    ctx.fillText(this.player.drawPile.length.toString(), drawX + 40, drawY + 85);
    if (this.showingDrawPile) {
      this.renderPileTooltip(this.player.drawPile, drawX, drawY - 200);
    }
    
    // Discard pile
    const discX = this.canvas.width - 130, discY = this.canvas.height - 180;
    this.renderer.drawPanel(discX, discY, 80, 114, 0.5);
    ctx.font = '24px serif';
    ctx.fillStyle = '#6a6078';
    ctx.textAlign = 'center';
    ctx.fillText('🗑️', discX + 40, discY + 40);
    ctx.font = 'bold 18px Georgia';
    ctx.fillStyle = '#c8b8e8';
    ctx.fillText(this.player.discardPile.length.toString(), discX + 40, discY + 85);
    if (this.showingDiscard) {
      this.renderPileTooltip(this.player.discardPile, discX - 120, discY - 200);
    }
    
    // Exhaust pile
    const exhX = this.canvas.width - 70, exhY = this.canvas.height - 100;
    this.renderer.drawPanel(exhX, exhY, 60, 85, 0.5);
    ctx.font = '18px serif';
    ctx.fillStyle = '#8860a8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔥', exhX + 30, exhY + 35);
    ctx.font = 'bold 14px Georgia';
    ctx.fillStyle = '#a860c8';
    ctx.fillText(this.player.exhaustPile.length.toString(), exhX + 30, exhY + 65);
    if (this.showingExhaust) {
      this.renderPileTooltip(this.player.exhaustPile, exhX - 100, exhY - 200);
    }
  }

  renderPileTooltip(pile, x, y) {
    const ctx = this.renderer.ctx;
    if (pile.length === 0) return;
    
    const w = 200;
    const h = Math.min(pile.length * 24 + 16, 300);
    this.renderer.drawPanel(x, y, w, h);
    
    pile.slice(0, 12).forEach((card, i) => {
      ctx.font = '12px Georgia';
      ctx.fillStyle = '#e8e4dc';
      ctx.textAlign = 'left';
      ctx.fillText(`${card.name}${card.upgraded ? '+' : ''}`, x + 8, y + 12 + i * 24);
    });
    if (pile.length > 12) {
      ctx.font = '11px Georgia';
      ctx.fillStyle = '#888';
      ctx.fillText(`... and ${pile.length - 12} more`, x + 8, y + 12 + 12 * 24);
    }
  }

  renderPotions() {
    const ctx = this.renderer.ctx;
    const startX = 20;
    const y = this.canvas.height - 120;
    
    this.player.potions.forEach((potion, i) => {
      const x = startX + i * 50;
      // Potion vial
      ctx.save();
      ctx.translate(x, y);
      
      // Vial shape
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(18, 0);
      ctx.lineTo(20, 30);
      ctx.lineTo(8, 30);
      ctx.closePath();
      
      const colors = {
        attack: '#c86060', block: '#60a8c8', dexterity: '#60c880',
        strength: '#c8a860', energy: '#c8b8e8', heal: '#a8f8a8',
        explode: '#c88060', fear: '#a860c8'
      };
      const color = colors[potion.id] || '#c8b8e8';
      
      const gradient = ctx.createLinearGradient(0, 0, 0, 30);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, color.replace(')', ', 0.5)').replace('rgb', 'rgba'));
      ctx.fillStyle = gradient;
      ctx.fill();
      ctx.strokeStyle = '#3a3048';
      ctx.lineWidth = 1;
      ctx.stroke();
      
      // Cork
      ctx.fillStyle = '#8b6914';
      ctx.fillRect(8, -4, 12, 6);
      
      // Key hint
      ctx.font = 'bold 10px Georgia';
      ctx.fillStyle = '#ffe8a0';
      ctx.textAlign = 'center';
      ctx.fillText(`${i + 1}`, 14, 48);
      
      ctx.restore();
    });
  }

  renderReward() {
    const ctx = this.renderer.ctx;
    const centerX = this.canvas.width / 2;
    
    // Title
    ctx.font = 'bold 32px Georgia';
    ctx.fillStyle = '#c8a860';
    ctx.textAlign = 'center';
    ctx.fillText('Card Reward', centerX, 80);
    
    // Cards
    const startX = centerX - (this.rewardCards.length * 224) / 2;
    this.rewardCards.forEach((reward, i) => {
      const x = startX + i * 224;
      const y = this.canvas.height / 2 - 143;
      
      if (reward.skip) {
        this.renderer.drawPanel(x, y, 200, 286);
        ctx.font = '48px serif';
        ctx.fillStyle = '#6a6078';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🚫', x + 100, y + 100);
        ctx.font = 'bold 16px Georgia';
        ctx.fillStyle = '#a898c8';
        ctx.fillText('Skip', x + 100, y + 160);
        ctx.font = '12px Georgia';
        ctx.fillStyle = '#888';
        ctx.fillText('Take nothing', x + 100, y + 185);
      } else {
        this.renderer.drawCard(reward, x, y, 1.43, false, true);
      }
    });
    
    // Hint
    ctx.font = '14px Georgia';
    ctx.fillStyle = '#888';
    ctx.fillText('Click a card to add it to your deck', centerX, this.canvas.height - 40);
  }

  renderShop() {
    const ctx = this.renderer.ctx;
    const cols = 3;
    const itemW = 220, itemH = 280;
    const startX = (this.canvas.width - cols * itemW - (cols - 1) * 16) / 2;
    const startY = 120;
    
    // Header
    this.renderer.drawPanel(0, 0, this.canvas.width, 80);
    ctx.font = 'bold 24px Georgia';
    ctx.fillStyle = '#ffe8a0';
    ctx.textAlign = 'left';
    ctx.fillText('🏪 Merchant', 20, 45);
    ctx.textAlign = 'right';
    ctx.fillText(`💰 ${this.player.gold}`, this.canvas.width - 20, 45);
    
    // Items
    this.shopItems.forEach((item, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = startX + col * (itemW + 16);
      const y = startY + row * (itemH + 16);
      
      const { x: mx, y: my } = this.input.getMousePosition();
      const hovered = mx >= x && mx <= x + itemW && my >= y && my <= y + itemH;
      
      this.renderer.drawPanel(x, y, itemW, itemH);
      
      if (item.purchased) {
        ctx.globalAlpha = 0.4;
      }
      
      if (item.type === 'card') {
        this.renderer.drawCard(item.item, x + 10, y + 10, 1.2, false, hovered);
      } else if (item.type === 'relic') {
        this.renderer.drawRelic(item.item, x + 70, y + 20, 1.2, hovered);
      } else if (item.type === 'potion') {
        // Potion rendering
        ctx.save();
        ctx.translate(x + 110, y + 80);
        ctx.beginPath();
        ctx.moveTo(10, 0); ctx.lineTo(18, 0); ctx.lineTo(20, 40); ctx.lineTo(8, 40); ctx.closePath();
        ctx.fillStyle = item.item.id === 'attack' ? '#c86060' : item.item.id === 'heal' ? '#a8f8a8' : '#c8b8e8';
        ctx.fill();
        ctx.restore();
      } else if (item.type === 'remove') {
        ctx.font = '32px serif';
        ctx.fillStyle = '#c8b8e8';
        ctx.textAlign = 'center';
        ctx.fillText('🗑️', x + 110, y + 80);
      }
      
      if (!item.purchased) {
        // Price
        ctx.font = 'bold 16px Georgia';
        ctx.fillStyle = '#ffe8a0';
        ctx.textAlign = 'center';
        ctx.fillText(`${item.price} 💰`, x + itemW / 2, y + itemH - 30);
        
        // Name
        let name = item.type === 'card' ? item.item.name : item.type === 'relic' ? item.item.name : item.type === 'potion' ? item.item.name : 'Card Removal';
        ctx.font = '14px Georgia';
        ctx.fillStyle = '#e8e4dc';
        ctx.fillText(name, x + itemW / 2, y + itemH - 55);
      } else {
        ctx.font = 'bold 14px Georgia';
        ctx.fillStyle = '#60c880';
        ctx.textAlign = 'center';
        ctx.fillText('PURCHASED', x + itemW / 2, y + itemH - 30);
      }
      
      ctx.globalAlpha = 1;
    });
    
    // Leave button
    const { x: mx, y: my } = this.input.getMousePosition();
    const btnW = 200, btnH = 50;
    const btnX = this.canvas.width / 2 - btnW / 2;
    const btnY = this.canvas.height - 80;
    const hovered = mx >= btnX && mx <= btnX + btnW && my >= btnY && my <= btnY + btnH;
    this.renderer.drawButton(ctx, btnX, btnY, btnW, btnH, 'Leave Shop', { hovered, danger: true });
  }

  renderEvent() {
    const ctx = this.renderer.ctx;
    if (!this.eventData) return;
    
    const centerX = this.canvas.width / 2;
    
    // Art
    ctx.font = '120px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.eventData.art, centerX, 150);
    
    // Title
    ctx.font = 'bold 28px Georgia';
    ctx.fillStyle = '#c8b8e8';
    ctx.fillText(this.eventData.title, centerX, 240);
    
    // Text
    ctx.font = '16px Georgia';
    ctx.fillStyle = '#e8e4dc';
    ctx.textAlign = 'center';
    const lines = this.wrapText(this.eventData.text, 600);
    lines.forEach((line, i) => {
      ctx.fillText(line, centerX, 280 + i * 28);
    });
    
    // Choices
    const startY = this.canvas.height / 2 + 50;
    this.eventData.choices.forEach((choice, i) => {
      const btnW = 500, btnH = 50;
      const btnX = centerX - btnW / 2;
      const btnY = startY + i * 60;
      const { x, y } = this.input.getMousePosition();
      const hovered = x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH;
      this.renderer.drawButton(ctx, btnX, btnY, btnW, btnH, choice.text, { hovered, primary: i === 0 });
    });
  }

  wrapText(text, maxWidth) {
    const ctx = this.renderer.ctx;
    const words = text.split(' ');
    const lines = [];
    let currentLine = '';
    words.forEach(word => {
      const testLine = currentLine + (currentLine ? ' ' : '') + word;
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    });
    if (currentLine) lines.push(currentLine);
    return lines;
  }

  renderRest() {
    const ctx = this.renderer.ctx;
    const centerX = this.canvas.width / 2;
    
    // Art
    ctx.font = '96px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔥', centerX, 180);
    
    // Title
    ctx.font = 'bold 28px Georgia';
    ctx.fillStyle = '#c8a860';
    ctx.fillText('Rest Site', centerX, 260);
    
    // HP
    ctx.font = '18px Georgia';
    ctx.fillStyle = '#e8e4dc';
    ctx.fillText(`HP: ${this.player.hp}/${this.player.maxHp}`, centerX, 300);
    
    // Options
    const startY = this.canvas.height / 2;
    this.restOptions.forEach((opt, i) => {
      const btnW = 240, btnH = 60;
      const totalW = this.restOptions.length * btnW + (this.restOptions.length - 1) * 16;
      const btnX = centerX - totalW / 2 + i * (btnW + 16);
      const btnY = startY;
      const { x, y } = this.input.getMousePosition();
      const hovered = x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH;
      this.renderer.drawButton(ctx, btnX, btnY, btnW, btnH, opt.name, { hovered });
      
      // Description
      ctx.font = '11px Georgia';
      ctx.fillStyle = '#a898c8';
      ctx.textAlign = 'center';
      ctx.fillText(opt.description, btnX + btnW / 2, btnY + btnH + 18);
    });
  }

  renderDeck() {
    const ctx = this.renderer.ctx;
    
    // Back button
    const { x, y } = this.input.getMousePosition();
    const btnW = 150, btnH = 40;
    const btnX = 20, btnY = 20;
    const hovered = x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH;
    this.renderer.drawButton(ctx, btnX, btnY, btnW, btnH, 'Back', { hovered });
    
    // Title
    ctx.font = 'bold 24px Georgia';
    ctx.fillStyle = '#c8b8e8';
    ctx.textAlign = 'left';
    ctx.fillText('Your Deck', 20, 70);
    
    // Cards
    const allCards = [...this.player.deck, ...this.player.hand, ...this.player.discardPile, ...this.player.exhaustPile];
    const startY = 90;
    
    allCards.forEach((card, i) => {
      const cy = startY + i * 56;
      if (cy > this.canvas.height - 60) return;
      
      const cardHovered = x >= 40 && x <= this.canvas.width - 40 && y >= cy && y <= cy + 50;
      this.renderer.drawPanel(40, cy, this.canvas.width - 80, 50);
      
      // Mini card
      this.renderer.drawCard(card, 50, cy + 2, 0.5, false, cardHovered);
      
      // Info
      ctx.font = 'bold 14px Georgia';
      ctx.fillStyle = '#e8e4dc';
      ctx.textAlign = 'left';
      ctx.fillText(`${card.name}${card.upgraded ? '+' : ''}`, 120, cy + 20);
      
      ctx.font = '12px Georgia';
      ctx.fillStyle = '#a898c8';
      ctx.fillText(`${card.base.type} • Cost: ${card.cost} • ${card.description}`, 120, cy + 38);
      
      // Action hint
      if (this.removingCard) {
        ctx.font = '12px Georgia';
        ctx.fillStyle = '#c86060';
        ctx.textAlign = 'right';
        ctx.fillText('Click to REMOVE', this.canvas.width - 50, cy + 28);
      } else if (this.previousScreen === SCREENS.REST) {
        ctx.font = '12px Georgia';
        ctx.fillStyle = '#60c880';
        ctx.textAlign = 'right';
        ctx.fillText('Click to UPGRADE', this.canvas.width - 50, cy + 28);
      }
    });
  }

  renderVictory() {
    const ctx = this.renderer.ctx;
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    ctx.font = 'bold 48px Georgia';
    ctx.fillStyle = '#60c880';
    ctx.textAlign = 'center';
    ctx.fillText('VICTORY', centerX, centerY - 100);
    
    ctx.font = '20px Georgia';
    ctx.fillStyle = '#c8b8e8';
    ctx.fillText('You have conquered the Spire!', centerX, centerY - 50);
    
    // Stats
    const stats = [
      { label: 'Floors Climbed', value: this.player.floorsClimbed },
      { label: 'Enemies Defeated', value: this.player.enemiesKilled },
      { label: 'Cards in Deck', value: this.player.getTotalCards() },
      { label: 'Gold Collected', value: this.player.gold },
      { label: 'Relics Found', value: this.player.relics.length },
    ];
    
    stats.forEach((stat, i) => {
      const x = centerX - 200 + (i % 3) * 200;
      const y = centerY + 20 + Math.floor(i / 3) * 80;
      this.renderer.drawPanel(x - 80, y - 20, 160, 60);
      ctx.font = 'bold 24px Georgia';
      ctx.fillStyle = '#c8a860';
      ctx.textAlign = 'center';
      ctx.fillText(stat.value.toString(), x, y + 10);
      ctx.font = '11px Georgia';
      ctx.fillStyle = '#a898c8';
      ctx.fillText(stat.label, x, y + 35);
    });
    
    // Button
    const { x, y } = this.input.getMousePosition();
    const btnW = 200, btnH = 50;
    const btnX = centerX - btnW / 2;
    const btnY = centerY + 200;
    const hovered = x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH;
    this.renderer.drawButton(ctx, btnX, btnY, btnW, btnH, 'Main Menu', { hovered, primary: true });
  }

  renderDefeat() {
    const ctx = this.renderer.ctx;
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    ctx.font = 'bold 48px Georgia';
    ctx.fillStyle = '#c86060';
    ctx.textAlign = 'center';
    ctx.fillText('DEFEAT', centerX, centerY - 100);
    
    ctx.font = '20px Georgia';
    ctx.fillStyle = '#c8b8e8';
    ctx.fillText('Your journey ends here...', centerX, centerY - 50);
    
    // Stats
    const stats = [
      { label: 'Floors Reached', value: this.player.floorsClimbed },
      { label: 'Enemies Defeated', value: this.player.enemiesKilled },
      { label: 'Act Reached', value: this.currentAct },
    ];
    
    stats.forEach((stat, i) => {
      const x = centerX - 200 + i * 200;
      const y = centerY + 20;
      this.renderer.drawPanel(x - 80, y - 20, 160, 60);
      ctx.font = 'bold 24px Georgia';
      ctx.fillStyle = '#c8a860';
      ctx.textAlign = 'center';
      ctx.fillText(stat.value.toString(), x, y + 10);
      ctx.font = '11px Georgia';
      ctx.fillStyle = '#a898c8';
      ctx.fillText(stat.label, x, y + 35);
    });
    
    // Button
    const { x, y } = this.input.getMousePosition();
    const btnW = 200, btnH = 50;
    const btnX = centerX - btnW / 2;
    const btnY = centerY + 120;
    const hovered = x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH;
    this.renderer.drawButton(ctx, btnX, btnY, btnW, btnH, 'Main Menu', { hovered, danger: true });
  }

  renderTooltip() {
    const ctx = this.renderer.ctx;
    if (!this.tooltipCard) return;
    
    const card = this.tooltipCard;
    const x = Math.min(this.tooltipX, this.canvas.width - 280);
    const y = Math.min(this.tooltipY, this.canvas.height - 200);
    
    this.renderer.drawPanel(x, y, 260, 180);
    
    ctx.font = 'bold 14px Georgia';
    ctx.fillStyle = '#e8e4dc';
    ctx.textAlign = 'left';
    ctx.fillText(`${card.name}${card.upgraded ? '+' : ''}`, x + 10, y + 20);
    
    ctx.font = '11px Georgia';
    ctx.fillStyle = '#a898c8';
    ctx.fillText(`Type: ${card.base.type}`, x + 10, y + 40);
    ctx.fillText(`Cost: ${card.cost}`, x + 10, y + 55);
    
    ctx.font = '12px Georgia';
    ctx.fillStyle = '#c8b8e8';
    const descLines = this.wrapText(card.description, 240);
    descLines.forEach((line, i) => {
      ctx.fillText(line, x + 10, y + 80 + i * 18);
    });
  }

  renderShotFrame() {
    // Render the current screen without UI overlays that might animate
    switch (this.screen) {
      case SCREENS.TITLE:
        this.renderTitle();
        break;
      case SCREENS.MAP:
        this.renderMap();
        break;
      case SCREENS.COMBAT:
        this.renderCombat();
        break;
      case SCREENS.VICTORY:
        this.renderVictory();
        break;
    }
  }
}

// Start the game
const game = new Game();