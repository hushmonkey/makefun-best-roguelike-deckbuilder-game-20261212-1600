// Input System
export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.mouse = { x: 0, y: 0, down: false, clicked: false, rightClicked: false };
    this.keys = new Set();
    this.keysPressed = new Set();
    this.keysReleased = new Set();
    this.touch = { x: 0, y: 0, active: false };
    
    this.bindEvents();
  }

  bindEvents() {
    this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
    this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
    this.canvas.addEventListener('mouseup', (e) => this.onMouseUp(e));
    this.canvas.addEventListener('click', (e) => this.onClick(e));
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.canvas.addEventListener('wheel', (e) => this.onWheel(e), { passive: false });
    
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));
    
    this.canvas.addEventListener('touchstart', (e) => this.onTouchStart(e), { passive: false });
    this.canvas.addEventListener('touchmove', (e) => this.onTouchMove(e), { passive: false });
    this.canvas.addEventListener('touchend', (e) => this.onTouchEnd(e));
  }

  getMousePos(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (this.canvas.width / rect.width),
      y: (e.clientY - rect.top) * (this.canvas.height / rect.height)
    };
  }

  onMouseMove(e) {
    const pos = this.getMousePos(e);
    this.mouse.x = pos.x;
    this.mouse.y = pos.y;
  }

  onMouseDown(e) {
    if (e.button === 0) this.mouse.down = true;
    if (e.button === 2) this.mouse.rightClicked = true;
  }

  onMouseUp(e) {
    if (e.button === 0) {
      this.mouse.down = false;
      this.mouse.clicked = true;
    }
    if (e.button === 2) this.mouse.rightClicked = false;
  }

  onClick(e) {
    // Click handled via mouseup
  }

  onWheel(e) {
    e.preventDefault();
    this.mouse.wheel = e.deltaY;
  }

  onKeyDown(e) {
    this.keys.add(e.code);
    this.keysPressed.add(e.code);
  }

  onKeyUp(e) {
    this.keys.delete(e.code);
    this.keysReleased.add(e.code);
  }

  onTouchStart(e) {
    e.preventDefault();
    if (e.touches.length > 0) {
      const rect = this.canvas.getBoundingClientRect();
      this.touch.x = (e.touches[0].clientX - rect.left) * (this.canvas.width / rect.width);
      this.touch.y = (e.touches[0].clientY - rect.top) * (this.canvas.height / rect.height);
      this.touch.active = true;
      this.mouse.x = this.touch.x;
      this.mouse.y = this.touch.y;
      this.mouse.down = true;
    }
  }

  onTouchMove(e) {
    e.preventDefault();
    if (e.touches.length > 0) {
      const rect = this.canvas.getBoundingClientRect();
      this.touch.x = (e.touches[0].clientX - rect.left) * (this.canvas.width / rect.width);
      this.touch.y = (e.touches[0].clientY - rect.top) * (this.canvas.height / rect.height);
      this.mouse.x = this.touch.x;
      this.mouse.y = this.touch.y;
    }
  }

  onTouchEnd(e) {
    this.touch.active = false;
    this.mouse.down = false;
    this.mouse.clicked = true;
  }

  update() {
    this.keysPressed.clear();
    this.keysReleased.clear();
    this.mouse.clicked = false;
    this.mouse.rightClicked = false;
    this.mouse.wheel = 0;
  }

  isKeyDown(code) {
    return this.keys.has(code);
  }

  isKeyPressed(code) {
    return this.keysPressed.has(code);
  }

  isKeyReleased(code) {
    return this.keysReleased.has(code);
  }

  getMousePosition() {
    return { x: this.mouse.x, y: this.mouse.y };
  }

  isMouseDown() {
    return this.mouse.down;
  }

  isMouseClicked() {
    return this.mouse.clicked;
  }

  isRightClicked() {
    return this.mouse.rightClicked;
  }

  getWheelDelta() {
    return this.mouse.wheel || 0;
  }
}