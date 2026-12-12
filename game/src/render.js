// Render System
import { drawRoundedRect, easeOutCubic, easeOutBack } from './utils.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;
    this.images = new Map();
    this.fontsLoaded = false;
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.canvas.width = width;
    this.canvas.height = height;
  }

  clear() {
    this.ctx.fillStyle = '#0a0a0f';
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  drawBackground() {
    const gradient = this.ctx.createRadialGradient(
      this.width / 2, this.height / 2, 0,
      this.width / 2, this.height / 2, Math.max(this.width, this.height)
    );
    gradient.addColorStop(0, '#1a1620');
    gradient.addColorStop(1, '#0a0a0f');
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, this.width, this.height);

    // Decorative particles
    this.ctx.fillStyle = 'rgba(200, 184, 232, 0.03)';
    for (let i = 0; i < 50; i++) {
      const x = (Math.sin(Date.now() * 0.0001 + i) * 0.5 + 0.5) * this.width;
      const y = (Math.cos(Date.now() * 0.00008 + i * 2) * 0.5 + 0.5) * this.height;
      this.ctx.beginPath();
      this.ctx.arc(x, y, 1, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  drawPanel(x, y, w, h, alpha = 0.95) {
    this.ctx.save();
    this.ctx.globalAlpha = alpha;
    drawRoundedRect(this.ctx, x, y, w, h, 8);
    this.ctx.fillStyle = '#100e16';
    this.ctx.fill();
    this.ctx.strokeStyle = '#3a3048';
    this.ctx.lineWidth = 1;
    this.ctx.stroke();
    this.ctx.restore();
  }

  drawCard(card, x, y, scale = 1, selected = false, hovered = false) {
    const w = 140 * scale;
    const h = 200 * scale;
    this.ctx.save();
    this.ctx.translate(x, y);
    
    if (selected) {
      this.ctx.shadowColor = 'rgba(120, 100, 180, 0.6)';
      this.ctx.shadowBlur = 24;
      this.ctx.shadowOffsetY = -8;
    } else if (hovered) {
      this.ctx.shadowColor = 'rgba(200, 184, 232, 0.4)';
      this.ctx.shadowBlur = 16;
      this.ctx.shadowOffsetY = -4;
    }

    // Card background
    drawRoundedRect(this.ctx, 0, 0, w, h, 8 * scale);
    const gradient = this.ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, '#2a2530');
    gradient.addColorStop(1, '#1a1620');
    this.ctx.fillStyle = gradient;
    this.ctx.fill();

    // Card border
    let borderColor = '#4a4058';
    if (card.base.type === 'attack') borderColor = '#c86060';
    else if (card.base.type === 'skill') borderColor = '#60a8c8';
    else if (card.base.type === 'power') borderColor = '#c8a860';
    else if (card.base.type === 'curse') borderColor = '#808080';
    
    this.ctx.strokeStyle = borderColor;
    this.ctx.lineWidth = 2 * scale;
    this.ctx.stroke();

    // Cost
    if (card.cost >= 0) {
      this.ctx.save();
      const costR = 14 * scale;
      const costX = 16 * scale;
      const costY = 16 * scale;
      this.ctx.beginPath();
      this.ctx.arc(costX, costY, costR, 0, Math.PI * 2);
      this.ctx.fillStyle = '#1a1620';
      this.ctx.fill();
      this.ctx.strokeStyle = '#c8a860';
      this.ctx.lineWidth = 2 * scale;
      this.ctx.stroke();
      this.ctx.fillStyle = '#ffe8a0';
      this.ctx.font = `bold ${16 * scale}px Georgia`;
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(card.cost.toString(), costX, costY);
      this.ctx.restore();
    }

    // Type badge
    this.ctx.font = `bold ${10 * scale}px Georgia`;
    this.ctx.fillStyle = borderColor;
    this.ctx.textAlign = 'right';
    this.ctx.fillText(card.base.type.toUpperCase(), w - 10 * scale, 20 * scale);

    // Name
    this.ctx.font = `bold ${13 * scale}px Georgia`;
    this.ctx.fillStyle = '#e8e4dc';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(card.name, w / 2, 42 * scale);

    // Art
    this.ctx.font = `${48 * scale}px serif`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(this.getCardArt(card), w / 2, h / 2 - 10 * scale);

    // Description
    this.ctx.font = `${11 * scale}px Georgia`;
    this.ctx.fillStyle = '#c8b8e8';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'top';
    const descLines = this.wrapText(card.description, w - 20 * scale);
    descLines.forEach((line, i) => {
      this.ctx.fillText(line, w / 2, h - 70 * scale + i * 14 * scale);
    });

    // Exhaust indicator
    if (card.exhaust) {
      this.ctx.font = `bold ${9 * scale}px Georgia`;
      this.ctx.fillStyle = '#a860c8';
      this.ctx.textAlign = 'right';
      this.ctx.fillText('EXHAUST', w - 10 * scale, h - 14 * scale);
    }

    // Upgrade indicator
    if (card.upgraded) {
      this.ctx.font = `bold ${10 * scale}px Georgia`;
      this.ctx.fillStyle = '#c8a860';
      this.ctx.textAlign = 'left';
      this.ctx.fillText('+', 10 * scale, h - 14 * scale);
    }

    this.ctx.restore();
  }

  getCardArt(card) {
    const arts = {
      strike: '⚔️', defend: '🛡️', bash: '🔨', cleave: '🌀', pierce: '🗡️',
      wildStrike: '🌪️', pommelStrike: '⚔️', heavyBlade: '⚔️', swordBoomerang: '🪃', clash: '⚔️',
      survive: '🛡️', neutralize: '🛡️', shrugItOff: '🛡️', battleTrance: '🃏', wildStrikeSkill: '🃏',
      warcry: '📣', feelNoPain: '🛡️', inflame: '🔥', metallicize: '⚙️', rupture: '💔',
      whirlwind: '🌪️', impervious: '🛡️', reaper: '💀', offering: '🩸', doubleTap: '⚡',
      seeingRed: '👁️', bludgeon: '🔨', disarm: '🤲', darkEmbrace: '🌑', barricade: '🧱',
      bodySlam: '💪', corruption: '☠️', feed: '🩸', reaperRare: '💀', limitBreak: '💥',
      offer: '🩸', wound: '🩹', pain: '💢',
    };
    return arts[card.id] || '✨';
  }

  wrapText(text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let currentLine = '';
    words.forEach(word => {
      const testLine = currentLine + (currentLine ? ' ' : '') + word;
      const metrics = this.ctx.measureText(testLine);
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

  drawEnergyOrb(x, y, energy, maxEnergy, scale = 1) {
    const r = 22 * scale;
    this.ctx.save();
    this.ctx.translate(x, y);
    
    // Glow
    const glow = this.ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.5);
    glow.addColorStop(0, 'rgba(255, 232, 160, 0.4)');
    glow.addColorStop(1, 'rgba(200, 168, 96, 0)');
    this.ctx.fillStyle = glow;
    this.ctx.beginPath();
    this.ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2);
    this.ctx.fill();

    // Orb
    const gradient = this.ctx.createRadialGradient(-r * 0.3, -r * 0.3, 0, 0, 0, r);
    gradient.addColorStop(0, '#ffe8a0');
    gradient.addColorStop(0.5, '#c8a860');
    gradient.addColorStop(1, '#886820');
    this.ctx.beginPath();
    this.ctx.arc(0, 0, r, 0, Math.PI * 2);
    this.ctx.fillStyle = gradient;
    this.ctx.fill();

    // Border
    this.ctx.strokeStyle = '#4a4058';
    this.ctx.lineWidth = 3 * scale;
    this.ctx.stroke();

    // Energy text
    this.ctx.fillStyle = '#1a1620';
    this.ctx.font = `bold ${20 * scale}px Georgia`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(energy.toString(), 0, 2 * scale);

    // Max energy indicator
    this.ctx.font = `${10 * scale}px Georgia`;
    this.ctx.fillStyle = 'rgba(26, 22, 34, 0.7)';
    this.ctx.fillText(`/${maxEnergy}`, 0, 18 * scale);

    this.ctx.restore();
  }

  drawHPBar(x, y, w, h, current, max, type = 'player') {
    this.ctx.save();
    this.ctx.translate(x, y);
    
    // Background
    drawRoundedRect(this.ctx, 0, 0, w, h, 4);
    this.ctx.fillStyle = '#1a1620';
    this.ctx.fill();
    this.ctx.strokeStyle = '#3a3048';
    this.ctx.lineWidth = 1;
    this.ctx.stroke();

    // Fill
    const ratio = Math.max(0, current / max);
    if (ratio > 0) {
      drawRoundedRect(this.ctx, 1, 1, (w - 2) * ratio, h - 2, 3);
      const gradient = this.ctx.createLinearGradient(0, 0, w * ratio, 0);
      if (type === 'player') {
        gradient.addColorStop(0, '#60c880');
        gradient.addColorStop(1, '#40a860');
      } else {
        gradient.addColorStop(0, '#c86060');
        gradient.addColorStop(1, '#a84040');
      }
      this.ctx.fillStyle = gradient;
      this.ctx.fill();
    }

    // Text
    this.ctx.fillStyle = '#e8e4dc';
    this.ctx.font = `bold ${12}px Georgia`;
    this.ctx.textAlign = 'right';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(`${current}/${max}`, w - 4, h / 2);

    this.ctx.restore();
  }

  drawIntent(x, y, intent, damage = 0, block = 0, multi = 1) {
    const icons = {
      attack: '⚔️', block: '🛡️', buff: '⬆️', debuff: '⬇️'
    };
    const colors = {
      attack: { bg: 'rgba(200, 96, 96, 0.2)', border: '#c86060', text: '#f8a8a8' },
      block: { bg: 'rgba(96, 168, 200, 0.2)', border: '#60a8c8', text: '#a8d8f8' },
      buff: { bg: 'rgba(200, 168, 96, 0.2)', border: '#c8a860', text: '#f8e8a8' },
      debuff: { bg: 'rgba(168, 96, 200, 0.2)', border: '#a860c8', text: '#e8a8f8' }
    };

    const c = colors[intent] || colors.attack;
    const icon = icons[intent] || '❓';
    
    let text = '';
    if (intent === 'attack') {
      text = multi > 1 ? `${damage}x${multi}` : damage.toString();
    } else if (intent === 'block') {
      text = block.toString();
    } else {
      text = intent.toUpperCase();
    }

    this.ctx.save();
    this.ctx.translate(x, y);
    
    const paddingX = 12;
    const paddingY = 6;
    this.ctx.font = 'bold 11px Georgia';
    const textWidth = this.ctx.measureText(text).width;
    const iconWidth = this.ctx.measureText(icon).width;
    const w = paddingX * 2 + iconWidth + 6 + textWidth;
    const h = 24;

    drawRoundedRect(this.ctx, 0, 0, w, h, 12);
    this.ctx.fillStyle = c.bg;
    this.ctx.fill();
    this.ctx.strokeStyle = c.border;
    this.ctx.lineWidth = 1;
    this.ctx.stroke();

    this.ctx.fillStyle = c.text;
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(icon, paddingX, h / 2);
    this.ctx.fillText(text, paddingX + iconWidth + 6, h / 2);

    this.ctx.restore();
  }

  drawRelic(relic, x, y, scale = 1, hovered = false) {
    const size = 80 * scale;
    this.ctx.save();
    this.ctx.translate(x, y);
    
    if (hovered) {
      this.ctx.shadowColor = 'rgba(200, 184, 232, 0.3)';
      this.ctx.shadowBlur = 16;
    }

    drawRoundedRect(this.ctx, 0, 0, size, size, 12 * scale);
    const gradient = this.ctx.createLinearGradient(0, 0, size, size);
    gradient.addColorStop(0, '#2a2530');
    gradient.addColorStop(1, '#1a1620');
    this.ctx.fillStyle = gradient;
    this.ctx.fill();

    this.ctx.strokeStyle = hovered ? '#c8b8e8' : '#4a4058';
    this.ctx.lineWidth = 2 * scale;
    this.ctx.stroke();

    // Icon
    this.ctx.font = `${32 * scale}px serif`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(this.getRelicIcon(relic), size / 2, size / 2 - 8 * scale);

    // Name
    this.ctx.font = `${10 * scale}px Georgia`;
    this.ctx.fillStyle = '#e8e4dc';
    this.ctx.textBaseline = 'bottom';
    this.ctx.fillText(relic.name, size / 2, size - 6 * scale);

    this.ctx.restore();
  }

  getRelicIcon(relic) {
    const icons = {
      burningBlood: '🩸', strawberry: '🍓', tooth: '🦷', penNib: '✒️', kunai: '🗡️', shuriken: '🥢',
      runicPyramid: '🔺', sneckoEye: '👁️', chemicalX: '⚗️', caffeine: '☕', blueCandle: '🕯️', fusionHammer: '🔨',
      runicDome: '🏛️', deadBranch: '🌿', corruption: '☠️', philStone: '💎', voidStone: '🕳️', goldPlatedCables: '🔌',
    };
    return icons[relic.id] || '✨';
  }

  drawMapNode(node, current = false, scale = 1) {
    const r = 20 * scale;
    this.ctx.save();
    this.ctx.translate(node.x, node.y);
    
    let borderColor = '#4a4058';
    let fillColor = '#1a1620';
    let iconColor = '#888';
    let icon = '❓';

    switch (node.type) {
      case 'combat': borderColor = '#c86060'; iconColor = '#c86060'; icon = '⚔️'; break;
      case 'elite': borderColor = '#c8a860'; iconColor = '#c8a860'; icon = '👑'; break;
      case 'boss': borderColor = '#a860c8'; iconColor = '#a860c8'; icon = '👹'; break;
      case 'rest': borderColor = '#60c880'; iconColor = '#60c880'; icon = '🔥'; break;
      case 'shop': borderColor = '#60a8c8'; iconColor = '#60a8c8'; icon = '🏪'; break;
      case 'event': borderColor = '#a880c8'; iconColor = '#a880c8'; icon = '❓'; break;
    }

    if (node.visited) {
      borderColor = '#3a3048';
      iconColor = '#555';
      this.ctx.globalAlpha = 0.3;
    }
    if (node.locked) {
      this.ctx.globalAlpha = 0.5;
    }
    if (current) {
      this.ctx.shadowColor = '#c8b8e8';
      this.ctx.shadowBlur = 16;
      this.ctx.globalAlpha = 1;
    }

    // Draw connections first (handled separately)

    // Node circle
    this.ctx.beginPath();
    this.ctx.arc(0, 0, r, 0, Math.PI * 2);
    this.ctx.fillStyle = fillColor;
    this.ctx.fill();
    this.ctx.strokeStyle = borderColor;
    this.ctx.lineWidth = 3 * scale;
    this.ctx.stroke();

    // Icon
    this.ctx.font = `${20 * scale}px serif`;
    this.ctx.fillStyle = iconColor;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(icon, 0, 2 * scale);

    this.ctx.restore();
  }

  drawMapPath(fromNode, toNode, active = false) {
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.moveTo(fromNode.x, fromNode.y);
    this.ctx.lineTo(toNode.x, toNode.y);
    this.ctx.strokeStyle = active ? '#c8b8e8' : '#3a3048';
    this.ctx.lineWidth = active ? 3 : 2;
    if (active) this.ctx.shadowColor = 'rgba(200, 184, 232, 0.6)';
    this.ctx.stroke();
    this.ctx.restore();
  }

  drawLog(ctx, logs, x, y, w, h) {
    ctx.save();
    ctx.translate(x, y);
    
    // Background
    drawRoundedRect(ctx, 0, 0, w, h, 8);
    ctx.fillStyle = 'rgba(10, 8, 14, 0.8)';
    ctx.fill();
    ctx.strokeStyle = '#3a3048';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Log entries
    ctx.font = '11px Georgia';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    
    const lineHeight = 16;
    const visibleLines = Math.floor((h - 16) / lineHeight);
    const start = Math.max(0, logs.length - visibleLines);
    
    logs.slice(start).forEach((log, i) => {
      let color = '#c8b8e8';
      if (log.type === 'player') color = '#a8d8a8';
      else if (log.type === 'enemy') color = '#f8a8a8';
      else if (log.type === 'heal') color = '#a8f8a8';
      else if (log.type === 'damage') color = '#f88888';
      
      ctx.fillStyle = color;
      ctx.fillText(log.message, 8, 8 + i * lineHeight);
    });

    ctx.restore();
  }

  drawText(ctx, text, x, y, options = {}) {
    ctx.save();
    ctx.font = options.font || '16px Georgia';
    ctx.fillStyle = options.color || '#e8e4dc';
    ctx.textAlign = options.align || 'left';
    ctx.textBaseline = options.baseline || 'top';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  drawButton(ctx, x, y, w, h, text, options = {}) {
    ctx.save();
    ctx.translate(x, y);
    
    const hovered = options.hovered;
    const disabled = options.disabled;
    const primary = options.primary;
    const danger = options.danger;

    drawRoundedRect(ctx, 0, 0, w, h, 8);
    
    let bgColor = '#2a2530';
    let borderColor = '#4a4058';
    let textColor = '#e8e4dc';

    if (primary) { bgColor = '#3a3050'; borderColor = '#6080c8'; }
    if (danger) { bgColor = '#502a30'; borderColor = '#c86060'; }
    if (hovered && !disabled) { 
      borderColor = primary ? '#80a0e8' : danger ? '#e88080' : '#c8b8e8';
    }
    if (disabled) { textColor = '#6a6078'; borderColor = '#3a3048'; bgColor = '#1a1620'; }

    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, bgColor);
    gradient.addColorStop(1, disabled ? '#100e18' : '#1a1620');
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = options.font || 'bold 16px Georgia';
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2);

    ctx.restore();
    
    return { x, y, w, h };
  }
}