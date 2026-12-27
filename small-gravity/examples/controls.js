// Walking with keyboard, mouse, touch or a gamepad. Both examples use it. Copy it, or bring your own.
//
//   const controls = new Controls(canvas, follow);
//   const { move, jump, holding, running } = controls.read(seconds);      // every frame
//
// Keyboard: arrow keys or WASD walk, Shift runs, Space jumps, Q and E look around.
// Mouse: drag to look around, wheel for closer and farther.
// Touch: the left half of the screen is a stick, the right half looks around, a tap there jumps.
const KEYS = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', Shift: 'run', ' ': 'jump', q: 'lookLeft', e: 'lookRight' };

export class Controls {
  constructor(canvas, follow) {
    this.follow = follow; this.keys = new Set(); this.fingers = new Map(); this.stick = null; this.pressed = false; this.wasDown = false;
    canvas.style.touchAction = 'none';

    addEventListener('keydown', (e) => {
      const key = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (!key || e.metaKey || e.ctrlKey || e.altKey || /^(BUTTON|INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      e.preventDefault(); if (key === 'jump' && !e.repeat) this.pressed = true; this.keys.add(key);
    });
    addEventListener('keyup', (e) => this.keys.delete(KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]));
    addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, fromX: e.clientX, fromY: e.clientY, at: e.timeStamp, moved: 0, walks: e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.45 });
    });
    canvas.addEventListener('pointermove', (e) => {
      const f = this.fingers.get(e.pointerId); if (!f) return;
      const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; f.moved += Math.hypot(dx, dy);
      if (!f.walks) { follow.turn(dx, dy); return; }
      const x = f.x - f.fromX, y = f.y - f.fromY, far = Math.hypot(x, y) || 1, push = Math.min(far, 46) / 46; this.stick = { x: (x / far) * push, y: (-y / far) * push };
    });
    const up = (e) => {
      const f = this.fingers.get(e.pointerId); if (!f) return; this.fingers.delete(e.pointerId);
      if (f.walks) this.stick = null; else if (e.type === 'pointerup' && e.pointerType !== 'mouse' && f.moved < 8 && e.timeStamp - f.at < 300) this.pressed = true;
    };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); follow.zoom(Math.max(-120, Math.min(120, e.deltaY)) * 0.004); }, { passive: false });
  }

  read(seconds) {
    const { keys, follow } = this, on = (key) => (keys.has(key) ? 1 : 0), pad = [...(navigator.getGamepads?.() || [])].find((p) => p?.connected), axis = (i) => (pad && Math.abs(pad.axes[i] || 0) > 0.16 ? pad.axes[i] : 0), button = (i) => !!pad?.buttons[i]?.pressed;
    const move = this.stick || { x: on('right') - on('left') + axis(0), y: on('up') - on('down') - axis(1) };
    const lookX = (on('lookRight') - on('lookLeft')) * 300 + axis(2) * 420, lookY = axis(3) * 260; if (lookX || lookY) follow.turn(-lookX * seconds, lookY * seconds);
    const jump = this.pressed || (button(0) && !this.wasDown); this.pressed = false; this.wasDown = button(0); follow.held = [...this.fingers.values()].some((f) => !f.walks);
    return { move, jump, holding: keys.has('jump') || button(0), running: keys.has('run') || button(1) || Math.hypot(this.stick?.x || 0, this.stick?.y || 0) > 0.92 };
  }
}
