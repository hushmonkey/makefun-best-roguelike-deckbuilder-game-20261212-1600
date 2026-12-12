// Map Generation
import { EventEmitter } from './utils.js';
import { ACT_PATHS, NODE_TYPE, ENEMIES } from './data.js';
import { Enemy } from './enemy.js';
import { shuffle, randomInt, randomChoice } from './utils.js';
import { RELICS, POTIONS } from './data.js';

export class MapNode {
  constructor(data) {
    this.id = data.id;
    this.type = data.type;
    this.x = data.x;
    this.y = data.y;
    this.connections = data.connections || [];
    this.visited = false;
    this.current = false;
    this.locked = false;
    this.enemy = data.enemy;
    this.event = data.event;
    this.shop = data.shop;
    this.reward = data.reward;
  }
}

export class GameMap extends EventEmitter {
  constructor(act = 1) {
    super();
    this.act = act;
    this.nodes = [];
    this.currentNode = null;
    this.path = [];
    this.actData = ACT_PATHS[act] || ACT_PATHS[1];
    this.generateMap();
  }

  generateMap() {
    this.nodes = [];
    const { nodes, elites, boss, enemyPool, elitePool } = this.actData;
    const cols = 7;
    const rows = Math.ceil(nodes / cols) + 2;
    
    // Create node grid positions
    const positions = [];
    for (let row = 0; row < rows; row++) {
      const numInRow = Math.min(cols, Math.max(2, cols - Math.abs(row - rows / 2)));
      for (let i = 0; i < numInRow; i++) {
        const x = 100 + (i * (800 / Math.max(numInRow, 1))) + (800 - (numInRow * (800 / Math.max(numInRow, 1)))) / 2;
        const y = 80 + row * 100;
        positions.push({ x, y, row });
      }
    }

    // Assign node types
    const nodeTypes = [];
    const startNode = { type: NODE_TYPE.COMBAT, row: 0 };
    nodeTypes.push(startNode);

    // Fill middle rows
    const middleRows = positions.filter(p => p.row > 0 && p.row < rows - 1);
    const middleByRow = {};
    middleRows.forEach(p => {
      if (!middleByRow[p.row]) middleByRow[p.row] = [];
      middleByRow[p.row].push(p);
    });

    const availableEnemyPool = [...enemyPool];
    const availableElitePool = [...elitePool];

    for (const row of Object.keys(middleByRow).sort((a, b) => a - b)) {
      const rowNodes = middleByRow[row];
      const numElites = rowNodes.length >= 4 ? 1 : 0;
      
      shuffle(rowNodes).forEach((pos, i) => {
        let type;
        if (i < numElites && availableElitePool.length > 0) {
          type = NODE_TYPE.ELITE;
        } else {
          const rand = Math.random();
          if (rand < 0.55) type = NODE_TYPE.COMBAT;
          else if (rand < 0.7) type = NODE_TYPE.REST;
          else if (rand < 0.8) type = NODE_TYPE.SHOP;
          else if (rand < 0.9) type = NODE_TYPE.EVENT;
          else type = NODE_TYPE.COMBAT;
        }
        nodeTypes.push({ type, row: pos.row, pos });
      });
    }

    // Boss node
    const bossRow = rows - 1;
    const bossPositions = positions.filter(p => p.row === bossRow);
    nodeTypes.push({ type: NODE_TYPE.BOSS, row: bossRow, pos: bossPositions[Math.floor(bossPositions.length / 2)] });

    // Create nodes with positions
    let nodeIndex = 0;
    nodeTypes.forEach((nt, i) => {
      const pos = nt.pos || { x: 400, y: 80 + nt.row * 100 };
      const node = new MapNode({
        id: `node_${i}`,
        type: nt.type,
        x: pos.x,
        y: pos.y,
      });
      
      // Assign enemy for combat/elite/boss nodes
      if (nt.type === NODE_TYPE.COMBAT && availableEnemyPool.length > 0) {
        const enemyId = randomChoice(availableEnemyPool);
        node.enemy = { ...ENEMIES[enemyId] };
      } else if (nt.type === NODE_TYPE.ELITE && availableElitePool.length > 0) {
        const enemyId = randomChoice(availableElitePool);
        node.enemy = { ...ENEMIES[enemyId] };
      } else if (nt.type === NODE_TYPE.BOSS) {
        node.enemy = { ...ENEMIES[boss] };
      }
      
      this.nodes.push(node);
      nodeIndex++;
    });

    // Create connections (each node connects to 1-3 nodes in next row)
    for (let row = 0; row < rows - 1; row++) {
      const currentRowNodes = this.nodes.filter(n => {
        const nodeData = nodeTypes.find(nt => nt.row === row);
        return n.y === (80 + row * 100);
      });
      const nextRowNodes = this.nodes.filter(n => n.y === (80 + (row + 1) * 100));
      
      currentRowNodes.forEach(node => {
        const numConnections = Math.min(nextRowNodes.length, randomInt(1, 3));
        const connections = shuffle(nextRowNodes).slice(0, numConnections);
        node.connections = connections.map(n => n.id);
      });
    }

    // Set starting node
    this.currentNode = this.nodes[0];
    this.currentNode.current = true;
    this.currentNode.locked = false;
    
    // Lock all other nodes initially
    this.nodes.slice(1).forEach(n => n.locked = true);
    this.updateLocks();
  }

  updateLocks() {
    // Unlock nodes connected to visited nodes
    this.nodes.forEach(node => {
      if (node.visited || node.current) {
        node.connections.forEach(connId => {
          const conn = this.nodes.find(n => n.id === connId);
          if (conn && !conn.visited) {
            conn.locked = false;
          }
        });
      }
    });
  }

  canTravelTo(nodeId) {
    const node = this.nodes.find(n => n.id === nodeId);
    if (!node) return false;
    if (node.visited || node.current) return false;
    if (node.locked) return false;
    
    // Check if connected to current node
    return this.currentNode.connections.includes(nodeId);
  }

  travelTo(nodeId) {
    if (!this.canTravelTo(nodeId)) return false;
    
    const node = this.nodes.find(n => n.id === nodeId);
    this.currentNode.current = false;
    this.currentNode.visited = true;
    this.currentNode = node;
    this.currentNode.current = true;
    this.currentNode.visited = true;
    this.path.push(nodeId);
    this.updateLocks();
    this.emit('nodeChanged', node);
    return true;
  }

  getCurrentNode() {
    return this.currentNode;
  }

  getConnectedNodes() {
    return this.currentNode.connections.map(id => this.nodes.find(n => n.id === id)).filter(Boolean);
  }

  isActComplete() {
    return this.currentNode && this.currentNode.type === NODE_TYPE.BOSS && this.currentNode.visited;
  }

  toSaveData() {
    return {
      act: this.act,
      nodes: this.nodes.map(n => ({
        id: n.id,
        type: n.type,
        x: n.x,
        y: n.y,
        connections: n.connections,
        visited: n.visited,
        current: n.current,
        locked: n.locked,
      })),
      currentNodeId: this.currentNode?.id,
      path: this.path,
    };
  }

  static fromSaveData(data) {
    const map = new GameMap(data.act);
    map.nodes = data.nodes.map(n => {
      const node = new MapNode(n);
      node.visited = n.visited;
      node.current = n.current;
      node.locked = n.locked;
      return node;
    });
    map.currentNode = map.nodes.find(n => n.id === data.currentNodeId);
    map.path = data.path;
    return map;
  }
}