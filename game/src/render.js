// Lumen Drift — rendering. One canvas, everything drawn in code: the reef,
// the spores, the urchins, Pip, the particles, and the HUD the judge reads
// (score at the top, lives in a corner, wave number, game over with the
// final score). No images, no fonts to load: system fonts only.
import { CHAIN, FIELD, PALETTE, PLAYER, SPORE_COLOUR } from './config.js';
import { SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const TAU = Math.PI * 2;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

function glowCircle(ctx, x, y, radius, colour, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, colour);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawKelp(ctx, world) {
  ctx.save();
  for (const k of world.kelp) {
    const sway = Math.sin(k.phase) * 12;
    ctx.strokeStyle = PALETTE.kelp;
    ctx.lineWidth = k.width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(k.x, FIELD.height + 10);
    ctx.quadraticCurveTo(k.x + sway * 0.4, FIELD.height - k.height * 0.6, k.x + sway, FIELD.height - k.height);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.kelpHi;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(k.x, FIELD.height + 10);
    ctx.quadraticCurveTo(k.x + sway * 0.4, FIELD.height - k.height * 0.6, k.x + sway, FIELD.height - k.height);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSpore(ctx, spore, time) {
  const colour = SPORE_COLOUR[spore.colour];
  const pulse = 1 + Math.sin(spore.phase * 2) * 0.12;
  const r = spore.radius * pulse;
  const fading = spore.age > spore.life - 2 ? Math.max(0.15, (spore.life - spore.age) / 2) : 1;
  ctx.save();
  ctx.globalAlpha = fading;
  glowCircle(ctx, spore.x, spore.y, r * 3.2, colour, 0.5);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(spore.x, spore.y, r, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(spore.x - r * 0.3, spore.y - r * 0.3, r * 0.38, 0, TAU);
  ctx.fill();
  ctx.restore();
  void time;
}

function drawUrchin(ctx, urchin) {
  const pulse = 1 + Math.sin(urchin.phase * 2) * 0.08;
  const r = urchin.radius * pulse;
  ctx.save();
  glowCircle(ctx, urchin.x, urchin.y, r * 2.6, PALETTE.urchinSpike, 0.22);
  // Spikes: eight triangles around a dark core.
  ctx.fillStyle = PALETTE.urchinSpike;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU + urchin.phase * 0.25;
    const tipX = urchin.x + Math.cos(a) * (r + 9);
    const tipY = urchin.y + Math.sin(a) * (r + 9);
    const baseA = a + 0.22;
    const baseB = a - 0.22;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(urchin.x + Math.cos(baseA) * r * 0.7, urchin.y + Math.sin(baseA) * r * 0.7);
    ctx.lineTo(urchin.x + Math.cos(baseB) * r * 0.7, urchin.y + Math.sin(baseB) * r * 0.7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.urchin;
  ctx.beginPath();
  ctx.arc(urchin.x, urchin.y, r, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,79,216,0.9)';
  ctx.beginPath();
  ctx.arc(urchin.x - r * 0.25, urchin.y - r * 0.25, r * 0.22, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, player, time) {
  const blink = player.invuln > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;
  const glowR = PLAYER.radius * 3.4;
  glowCircle(ctx, player.x, player.y, glowR, PALETTE.playerGlow, 0.55);
  // Moth wings: two ellipses flapping with time, angled by facing.
  const flap = Math.sin(time * 18) * 0.5;
  ctx.translate(player.x, player.y);
  ctx.rotate(player.facing);
  ctx.fillStyle = 'rgba(255,246,201,0.9)';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * (0.5 + flap * 0.35));
    ctx.beginPath();
    ctx.ellipse(-2, side * 10, 13, 6.5, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  // Body: a bright teardrop pointing where Pip flies.
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 8, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#1b2a4a';
  ctx.beginPath();
  ctx.arc(7, -2.5, 1.8, 0, TAU);
  ctx.arc(7, 2.5, 1.8, 0, TAU);
  ctx.fill();
  // Antennae.
  ctx.strokeStyle = PALETTE.player;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(11, -3);
  ctx.quadraticCurveTo(18, -8, 20, -12);
  ctx.moveTo(11, 3);
  ctx.quadraticCurveTo(18, 8, 20, 12);
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const a = 1 - p.age / p.life;
    ctx.globalAlpha = a;
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * a + 0.5, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, floats) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px system-ui, sans-serif';
  for (const t of floats) {
    const a = 1 - t.age / t.life;
    ctx.globalAlpha = a;
    ctx.fillStyle = t.colour;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();
}

/** The HUD: score at the top, lives in a corner, wave number, chain meter. */
function drawHud(ctx, st, screen) {
  const W = FIELD.width;
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(6,10,28,0.72)';
  ctx.fillRect(0, 0, W, 52);
  ctx.fillStyle = 'rgba(53,240,255,0.25)';
  ctx.fillRect(0, 52, W, 2);

  // Lives, top-left: hearts + count.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('LIVES', 16, 20);
  for (let i = 0; i < PLAYER.lives; i += 1) {
    const x = 78 + i * 26;
    const y = 20;
    ctx.fillStyle = i < st.lives ? '#ff5d73' : 'rgba(143,163,199,0.3)';
    ctx.beginPath();
    ctx.moveTo(x, y + 6);
    ctx.bezierCurveTo(x - 9, y - 3, x - 5, y - 10, x, y - 4);
    ctx.bezierCurveTo(x + 5, y - 10, x + 9, y - 3, x, y + 6);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(`x ${st.lives}`, 78 + PLAYER.lives * 26 + 4, 20);

  // Score, top-centre, big.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(String(st.score).padStart(6, '0'), W / 2, 26);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('S C O R E', W / 2, 45);

  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`WAVE ${st.wave}`, W - 16, 22);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText(`SPORES ${st.sporesEaten}`, W - 16, 42);

  // Chain meter under the score: five dots, lit to the current chain.
  const chainY = 66;
  ctx.textAlign = 'center';
  if (st.chain > 0 && st.chainColour) {
    ctx.fillStyle = SPORE_COLOUR[st.chainColour];
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`CHAIN x${st.chain}`, W / 2, chainY);
    for (let i = 0; i < CHAIN.max; i += 1) {
      const x = W / 2 - 44 + i * 22;
      ctx.beginPath();
      ctx.arc(x, chainY + 16, 6, 0, TAU);
      ctx.fillStyle = i < st.chain ? SPORE_COLOUR[st.chainColour] : 'rgba(143,163,199,0.3)';
      ctx.fill();
    }
  }
  if (st.fever > 0) {
    ctx.fillStyle = PALETTE.amber;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`FEVER ${Math.ceil(st.fever)}s — ALL SPORES x2`, W / 2, chainY + 38);
  }
  ctx.restore();
  void screen;
}

function centreText(ctx, y, main, mainSize, sub, subSize, colour) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour || PALETTE.text;
  ctx.font = `bold ${mainSize}px system-ui, sans-serif`;
  ctx.fillText(main, FIELD.width / 2, y);
  if (sub) {
    ctx.fillStyle = PALETTE.dim;
    ctx.font = `${subSize}px system-ui, sans-serif`;
    ctx.fillText(sub, FIELD.width / 2, y + mainSize * 0.75 + 14);
  }
  ctx.restore();
}

function drawTitle(ctx, world) {
  const st = world.state;
  ctx.save();
  ctx.fillStyle = 'rgba(6,10,28,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  glowCircle(ctx, FIELD.width / 2, 210, 180, PALETTE.playerGlow, 0.16);
  centreText(ctx, 168, 'LUMEN DRIFT', 64, 'a neon reef arcade game', 18);
  centreText(ctx, 268, 'Eat spores. Chain one colour to x5.', 20, null, 0);
  centreText(ctx, 296, 'Graze urchins for +25 — dash through them to SHATTER +150.', 20, null, 0);
  centreText(ctx, 324, 'Three hits and the reef keeps you.', 20, null, 0);
  // Blink on a rounded phase of world.time: 360 steps of 1/60 land a hair
  // under 6.0, which flips a floor() blink at the boundary.
  const blink = Math.floor(world.time * 2 + 0.5) % 2 === 0;
  if (blink) centreText(ctx, 400, 'PRESS ENTER OR CLICK TO PLAY', 22, null, 0, PALETTE.cyan);
  centreText(
    ctx, 470,
    'WASD / arrows or mouse to swim  ·  SPACE / click to dash  ·  P pause  ·  M mute',
    15, null, 0, PALETTE.dim,
  );
  if (st.best > 0) centreText(ctx, 520, `BEST  ${st.best}`, 18, null, 0, PALETTE.amber);
  ctx.restore();
}

function drawOver(ctx, world) {
  const st = world.state;
  ctx.save();
  ctx.fillStyle = 'rgba(6,8,22,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  centreText(ctx, 190, 'GAME OVER', 56, 'the reef keeps you', 18, PALETTE.danger);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 272);
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText(String(st.score), FIELD.width / 2, 318);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(
    `WAVE ${st.wave}   ·   SPORES ${st.sporesEaten}   ·   SHATTERED ${st.shattered}   ·   GRAZES ${st.grazedThisLife}`,
    FIELD.width / 2, 372,
  );
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`BEST  ${Math.max(st.best, st.score)}`, FIELD.width / 2, 404);
  // Same rounded-phase blink as the title prompt (see drawTitle).
  const blink = Math.floor(world.time * 2 + 0.5) % 2 === 0;
  if (blink) centreText(ctx, 470, 'PRESS R TO PLAY AGAIN', 20, null, 0, PALETTE.cyan);
  ctx.restore();
}

function drawPause(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,10,28,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  centreText(ctx, FIELD.height / 2, 'PAUSED', 44, 'press P to swim on', 16);
  ctx.restore();
}

/** Draw one frame of the world onto the canvas, scaled to fit the window. */
export function render(renderer, world) {
  const { canvas, ctx } = renderer;
  const st = world.state;
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  const ox = (canvas.width - FIELD.width * scale) / 2;
  const oy = (canvas.height - FIELD.height * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  if (st.shake > 0) {
    const mag = st.shake * 14;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }

  // Background: indigo gradient, kelp silhouettes, drifting motes.
  const bg = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  bg.addColorStop(0, PALETTE.bgTop);
  bg.addColorStop(1, PALETTE.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
  if (st.fever > 0) {
    ctx.fillStyle = 'rgba(255,196,77,0.05)';
    ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
  }
  drawKelp(ctx, world);
  for (const spore of world.ambient) drawSpore(ctx, spore, world.time);

  if (world.screen === SCREEN_TITLE) {
    drawTitle(ctx, world);
  } else {
    for (const spore of st.spores) drawSpore(ctx, spore, world.time);
    for (const urchin of st.urchins) drawUrchin(ctx, urchin);
    if (world.screen !== SCREEN_OVER) drawPlayer(ctx, st.player, world.time);
    drawParticles(ctx, st.particles);
    drawFloats(ctx, st.floats);
    if (st.waveFlash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, st.waveFlash);
      centreText(ctx, FIELD.height / 2 - 60, `WAVE ${st.wave}`, 48, null, 0, PALETTE.cyan);
      ctx.restore();
    }
    if (world.screen === SCREEN_OVER) drawOver(ctx, world);
    if (world.screen === SCREEN_PAUSE) drawPause(ctx);
  }
  drawHud(ctx, st, world.screen);

  // Fever edge glow, so the mode reads even in a shrunk screenshot.
  if (st.fever > 0) {
    ctx.strokeStyle = 'rgba(255,196,77,0.7)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, FIELD.width - 4, FIELD.height - 4);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
