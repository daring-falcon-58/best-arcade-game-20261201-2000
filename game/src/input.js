// Lumen Drift — keyboard + mouse input. One object holds the live state;
// the world reads it each step, never the DOM events directly.
export const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  dash: ['Space'],
  start: ['Enter'],
  restart: ['KeyR'],
  pause: ['KeyP'],
  mute: ['KeyM'],
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set(); // edge-triggered: cleared by world each step
  const pointer = { x: 0, y: 0, active: false, down: false };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 960,
      y: ((event.clientY - rect.top) / rect.height) * 640,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
    pointer.down = true;
    pressed.add('PointerDash');
  });
  window.addEventListener('pointerup', () => {
    pointer.down = false;
  });

  function has(codes) {
    return codes.some((code) => held.has(code));
  }
  function wasPressed(codes) {
    return codes.some((code) => pressed.has(code));
  }

  return {
    pointer,
    /** Move vector from keys, or toward the pointer while it is held. */
    moveVector(player) {
      let x = 0;
      let y = 0;
      if (has(KEYS.left)) x -= 1;
      if (has(KEYS.right)) x += 1;
      if (has(KEYS.up)) y -= 1;
      if (has(KEYS.down)) y += 1;
      if (x !== 0 || y !== 0) {
        const len = Math.hypot(x, y);
        return { x: x / len, y: y / len, byPointer: false };
      }
      if (pointer.down && pointer.active) {
        const dx = pointer.x - player.x;
        const dy = pointer.y - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) return { x: dx / dist, y: dy / dist, byPointer: true };
      }
      return { x: 0, y: 0, byPointer: false };
    },
    dashPressed: () => wasPressed(KEYS.dash) || pressed.has('PointerDash'),
    startPressed: () => wasPressed(KEYS.start) || pressed.has('PointerDash'),
    restartPressed: () => wasPressed(KEYS.restart),
    pausePressed: () => wasPressed(KEYS.pause),
    mutePressed: () => wasPressed(KEYS.mute),
    /** Call at the end of every step: edge presses live for one step only. */
    endStep() {
      pressed.clear();
    },
  };
}
