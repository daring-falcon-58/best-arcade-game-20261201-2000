// Lumen Drift — boot and main loop. Serves the game at any static host:
// index.html opens, the loop runs on a fixed 1/60 step, and `?shot=` stages
// one of the screenshot scenes (shots.js) for a deterministic still frame.
// Also exposes window.__lumen for headless play-testing.
import { FIELD, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createRenderer, render } from './render.js';
import { createWorld, driveWorld } from './world.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');

const audio = createAudio();
const world = createWorld(seed, audio);
const input = createInput(canvas);
const renderer = createRenderer(canvas);

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

// Best score survives a session in local storage, guarded: the hosted site
// never needs it, and a blocked store must never break the game.
try {
  const saved = Number(window.localStorage.getItem('lumen-drift-best') || '0');
  if (Number.isFinite(saved) && saved > 0) world.state.best = saved;
} catch {
  // No storage: best stays in memory for this session.
}

window.__lumen = { world, FIELD, STEP };

if (shot !== null) {
  // Staged still: run the scene, draw one frame, stop. The frame is a real
  // render of the game's own code at the staged state.
  stageShot(shot, world);
  render(renderer, world);
  document.title = `Lumen Drift — ${shot}`;
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      audio.unlock();
      driveWorld(world, input);
      input.endStep();
    }
    render(renderer, world);
    // Keep the stored best fresh whenever a run ends.
    if (world.screen === 'over') {
      try {
        window.localStorage.setItem('lumen-drift-best', String(world.state.best));
      } catch {
        // Storage blocked: ignore.
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Announce state changes for screen readers (and for headless tests).
const status = document.getElementById('status');
let lastScreen = world.screen;
setInterval(() => {
  if (world.screen !== lastScreen) {
    lastScreen = world.screen;
    if (status) {
      status.textContent =
        world.screen === 'title' ? 'Lumen Drift. Press Enter to play.'
        : world.screen === 'play' ? `Playing. Score ${world.state.score}, wave ${world.state.wave}, lives ${world.state.lives}.`
        : world.screen === 'pause' ? 'Paused.'
        : `Game over. Final score ${world.state.score}. Press R to play again.`;
    }
  }
}, 200);
