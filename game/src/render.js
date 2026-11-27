// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. Warm autumn art throughout: a dawn sky that deepens
// from farmyard to kitchen, a running turkey with a fanned tail, the farmer
// chasing with his carving knife, fences, hay, pumpkins, barrels, the oven and
// flying knives, and a HUD with score, distance, feather lives and an escape
// progress bar. Canvas shapes and text only — no image files.
import { ESCAPE_METRES, FARMER, FIELD, FONT, LIVES, OB, PALETTE, PX_PER_METRE, STAGES, TURKEY } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

/** A deterministic hash of a world slot, for decorations that never move. */
function slotHash(slot) {
  let value = (slot * 2654435761) >>> 0;
  value ^= value >>> 13;
  value = Math.imul(value, 0x5bd1e995) >>> 0;
  return ((value ^ (value >>> 15)) >>> 0) / 4294967296;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'left', baseline = 'alphabetic') {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = baseline;
    context.fillText(value, x, y);
  }

  function circle(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }

  function rect(x, y, width, height, color) {
    context.fillStyle = color;
    context.fillRect(x, y, width, height);
  }

  // ------------------------------------------------------------ scenery ----
  function drawSky(state) {
    const stage = STAGES[state.stage];
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, stage.sky[0]);
    gradient.addColorStop(1, stage.sky[1]);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low autumn sun and three slow clouds.
    circle(1080, 110, 46, '#fff2c8');
    circle(1080, 110, 34, '#ffe9a0');
    const scroll = state.distancePx * 0.15;
    for (let index = 0; index < 3; index += 1) {
      const cx = (((index * 520 - scroll) % 1400) + 1400) % 1400 - 60;
      const cy = 70 + index * 46;
      context.fillStyle = 'rgba(255, 248, 230, 0.85)';
      context.beginPath();
      context.ellipse(cx, cy, 64, 20, 0, 0, Math.PI * 2);
      context.ellipse(cx + 44, cy + 6, 44, 16, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Far hills and the stage's silhouette: farmhouse, corn rows, barn, kitchen house.
    context.fillStyle = stage.far;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      context.lineTo(x, FIELD.groundY - 60 - 26 * Math.sin((x + state.distancePx * 0.3) * 0.004));
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
    const far = state.distancePx * 0.35;
    context.fillStyle = stage.hill;
    if (state.stage === 0) {
      const hx = (((-far) % 1500) + 1500) % 1500 - 120;
      rect(hx, FIELD.groundY - 96, 150, 96, stage.hill);
      context.beginPath();
      context.moveTo(hx - 12, FIELD.groundY - 96);
      context.lineTo(hx + 75, FIELD.groundY - 140);
      context.lineTo(hx + 162, FIELD.groundY - 96);
      context.closePath();
      context.fill();
    } else if (state.stage === 1) {
      for (let index = 0; index < 9; index += 1) {
        const sx = (((index * 150 - far) % 1500) + 1500) % 1500 - 110;
        context.beginPath();
        context.moveTo(sx, FIELD.groundY);
        context.lineTo(sx + 8, FIELD.groundY - 110);
        context.lineTo(sx + 16, FIELD.groundY);
        context.closePath();
        context.fill();
      }
    } else if (state.stage === 2) {
      const bx = (((-far) % 1700) + 1700) % 1700 - 140;
      rect(bx, FIELD.groundY - 110, 190, 110, stage.hill);
      context.beginPath();
      context.moveTo(bx - 10, FIELD.groundY - 110);
      context.lineTo(bx + 95, FIELD.groundY - 158);
      context.lineTo(bx + 200, FIELD.groundY - 110);
      context.closePath();
      context.fill();
      rect(bx + 78, FIELD.groundY - 62, 34, 62, '#3a2410');
    } else {
      const kx = (((-far) % 1700) + 1700) % 1700 - 140;
      rect(kx, FIELD.groundY - 92, 170, 92, stage.hill);
      rect(kx + 128, FIELD.groundY - 140, 22, 48, stage.hill);
      context.fillStyle = 'rgba(120, 110, 100, 0.7)';
      context.beginPath();
      context.ellipse(kx + 139, FIELD.groundY - 158, 16, 10, 0, 0, Math.PI * 2);
      context.ellipse(kx + 152, FIELD.groundY - 172, 20, 12, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawGround(state) {
    rect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY, PALETTE.ground);
    rect(0, FIELD.groundY, FIELD.width, 10, PALETTE.groundTop);
    rect(0, FIELD.groundY - 6, FIELD.width, 6, PALETTE.grass);
    // Grass tufts and pebbles, fixed to the world so they scroll past.
    const startSlot = Math.floor(state.distancePx / 90);
    for (let slot = startSlot; slot < startSlot + 16; slot += 1) {
      const wx = slot * 90 - state.distancePx;
      if (wx < -20 || wx > FIELD.width + 20) continue;
      const hash = slotHash(slot);
      if (hash < 0.45) {
        context.strokeStyle = PALETTE.grass;
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(wx, FIELD.groundY);
        context.lineTo(wx - 4, FIELD.groundY - 12);
        context.moveTo(wx + 4, FIELD.groundY);
        context.lineTo(wx + 8, FIELD.groundY - 10);
        context.stroke();
      } else if (hash < 0.6) {
        circle(wx, FIELD.groundY + 34, 4, '#5a3410');
      } else if (hash < 0.72) {
        circle(wx, FIELD.groundY + 8, 12, '#e8a33c');
        context.fillStyle = '#6b3d20';
        context.fillRect(wx - 2, FIELD.groundY - 4, 4, 6);
      }
    }
  }

  // ------------------------------------------------------------ actors ----
  /** The turkey, drawn at (x, top) with this width and height. `phase` runs its legs. */
  function drawTurkeyAt(x, top, width, height, phase, ducking) {
    const cx = x + width / 2;
    const base = top + height;
    const scale = width / TURKEY.width;
    const legSwing = Math.sin(phase) * 10 * scale;
    // Legs: two, swinging while running; tucked while jumping (phase holds still).
    context.strokeStyle = PALETTE.leg;
    context.lineWidth = 5 * scale;
    context.beginPath();
    context.moveTo(cx - 8 * scale, base - 6 * scale);
    context.lineTo(cx - 8 * scale + legSwing, base + 2);
    context.moveTo(cx + 8 * scale, base - 6 * scale);
    context.lineTo(cx + 8 * scale - legSwing, base + 2);
    context.stroke();
    // Tail fan: five autumn feathers, swaying with the run.
    for (let index = 0; index < 5; index += 1) {
      const angle = -Math.PI / 2 + (index - 2) * 0.42 + Math.sin(phase * 0.7) * 0.05;
      const length = (ducking ? 26 : 44) * scale;
      const tx = cx + Math.cos(angle) * length;
      const ty = base - height * 0.55 + Math.sin(angle) * length;
      context.strokeStyle = PALETTE.tail[index];
      context.lineWidth = 11 * scale;
      context.beginPath();
      context.moveTo(cx, base - height * 0.55);
      context.lineTo(tx, ty);
      context.stroke();
      circle(tx, ty, 5 * scale, PALETTE.tail[index]);
    }
    // Body, wing and head.
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath();
    context.ellipse(cx, base - height * 0.42, width * 0.36, height * 0.42, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(cx - 4 * scale, base - height * 0.4, width * 0.2, height * 0.26, -0.5, 0, Math.PI * 2);
    context.fill();
    circle(cx + width * 0.26, base - height * 0.78, 13 * scale, PALETTE.head);
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(cx + width * 0.26 + 8 * scale, base - height * 0.8);
    context.lineTo(cx + width * 0.26 + 24 * scale, base - height * 0.74);
    context.lineTo(cx + width * 0.26 + 8 * scale, base - height * 0.68);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.wattle;
    context.beginPath();
    context.ellipse(cx + width * 0.26 + 4 * scale, base - height * 0.62, 4 * scale, 7 * scale, 0, 0, Math.PI * 2);
    context.fill();
    circle(cx + width * 0.26 + 4 * scale, base - height * 0.82, 2.5 * scale, '#1a1a1a');
  }

  /** The farmer, chasing from the left: straw hat, red shirt, overalls, knife raised. */
  function drawFarmer(state) {
    const gap = state.farmerGap;
    const x = state.turkey.x - gap - FARMER.width;
    const base = FIELD.groundY;
    const bob = Math.abs(Math.sin(state.turkey.runPhase * 1.4)) * 6;
    const top = base - FARMER.height + bob;
    // Legs pumping.
    const swing = Math.sin(state.turkey.runPhase * 1.4) * 14;
    context.strokeStyle = PALETTE.farmerPants;
    context.lineWidth = 9;
    context.beginPath();
    context.moveTo(x + 28, base - 52);
    context.lineTo(x + 28 + swing, base);
    context.moveTo(x + 46, base - 52);
    context.lineTo(x + 46 - swing, base);
    context.stroke();
    // Overalls and red shirt.
    rect(x + 16, top + 52, 44, 56, PALETTE.farmerPants);
    rect(x + 12, top + 34, 52, 26, PALETTE.farmerShirt);
    // Raised arm with the carving knife, glinting.
    context.strokeStyle = PALETTE.farmerSkin;
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(x + 58, top + 40);
    context.lineTo(x + 84, top + 6);
    context.stroke();
    context.save();
    context.translate(x + 88, top + 2);
    context.rotate(-0.7);
    rect(0, -6, 10, 26, PALETTE.knifeHandle);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(0, -6);
    context.lineTo(10, -6);
    context.lineTo(5, -44);
    context.closePath();
    context.fill();
    context.restore();
    // Head, straw hat, angry brows.
    circle(x + 38, top + 20, 17, PALETTE.farmerSkin);
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.ellipse(x + 38, top + 8, 26, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.ellipse(x + 38, top + 2, 15, 9, 0, Math.PI, 0);
    context.fill();
    context.strokeStyle = '#1a1a1a';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x + 44, top + 16);
    context.lineTo(x + 52, top + 19);
    context.moveTo(x + 30, top + 19);
    context.lineTo(x + 24, top + 16);
    context.stroke();
    // The net on his back.
    context.strokeStyle = '#d8c8a0';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(x + 12, top + 58, 14, 0, Math.PI * 2);
    context.stroke();
  }

  // ------------------------------------------------------------ obstacles ----
  function drawObstacle(item) {
    const { x, y, width, height, kind } = item;
    if (kind === OB.FENCE) {
      context.strokeStyle = '#8a5a24';
      context.lineWidth = 6;
      context.beginPath();
      context.moveTo(x, y + 8);
      context.lineTo(x + width, y + 8);
      context.moveTo(x, y + height - 8);
      context.lineTo(x + width, y + height - 8);
      context.stroke();
      rect(x + 4, y, 7, height, '#a06a2e');
      rect(x + width - 11, y, 7, height, '#a06a2e');
    } else if (kind === OB.HAY) {
      context.fillStyle = '#d8a83c';
      context.beginPath();
      context.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#a87e22';
      context.lineWidth = 3;
      for (let line = -1; line <= 1; line += 1) {
        context.beginPath();
        context.ellipse(x + width / 2, y + height / 2, width / 2 - 8, height / 2 - 6 + line * 4, 0, 0, Math.PI * 2);
        context.stroke();
      }
    } else if (kind === OB.PUMPKIN) {
      context.fillStyle = '#e8762a';
      context.beginPath();
      context.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#b85a1a';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(x + width / 2, y + 4);
      context.lineTo(x + width / 2, y + height - 4);
      context.stroke();
      rect(x + width / 2 - 3, y - 6, 6, 10, '#5d7a2a');
    } else if (kind === OB.BARREL) {
      context.fillStyle = '#7a4a26';
      context.beginPath();
      context.ellipse(x + width / 2, y + 6, width / 2, 10, 0, 0, Math.PI * 2);
      context.fill();
      rect(x + 2, y + 6, width - 4, height - 12, '#8a5a30');
      context.beginPath();
      context.ellipse(x + width / 2, y + height - 6, width / 2, 10, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#3a2410';
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(x, y + 18);
      context.lineTo(x + width, y + 18);
      context.moveTo(x, y + height - 18);
      context.lineTo(x + width, y + height - 18);
      context.stroke();
    } else if (kind === OB.OVEN) {
      rect(x, y, width, height, PALETTE.ovenBody);
      rect(x + 6, y + 6, width - 12, 26, '#1a1a1e');
      // Glowing oven door with fire inside.
      context.fillStyle = PALETTE.ovenGlow;
      context.beginPath();
      context.ellipse(x + width / 2, y + height - 34, 26, 20, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#ffd23c';
      context.beginPath();
      context.ellipse(x + width / 2, y + height - 30, 14, 11, 0, 0, Math.PI * 2);
      context.fill();
      rect(x + width - 18, y - 22, 12, 24, '#3a3a3e');
      context.fillStyle = 'rgba(120, 110, 100, 0.75)';
      context.beginPath();
      context.ellipse(x + width - 12, y - 34, 10, 7, 0, 0, Math.PI * 2);
      context.ellipse(x + width - 4, y - 46, 13, 9, 0, 0, Math.PI * 2);
      context.fill();
      text('HOT', x + width / 2, y + 24, 16, '#fff3d6', 'center');
    } else if (kind === OB.KNIFE_GROUND) {
      context.save();
      context.translate(x + width / 2, y + height);
      context.rotate(-0.5);
      rect(-5, -26, 10, 26, PALETTE.knifeHandle);
      context.fillStyle = PALETTE.knife;
      context.beginPath();
      context.moveTo(-7, -26);
      context.lineTo(7, -26);
      context.lineTo(0, -62);
      context.closePath();
      context.fill();
      context.restore();
    } else if (kind === OB.KNIFE_FLY) {
      context.save();
      context.translate(x + width / 2, y + height / 2);
      context.rotate(item.spin);
      rect(-5, -4, 22, 8, PALETTE.knifeHandle);
      context.fillStyle = PALETTE.knife;
      context.beginPath();
      context.moveTo(17, -7);
      context.lineTo(44, 0);
      context.lineTo(17, 7);
      context.closePath();
      context.fill();
      context.restore();
    }
  }

  function drawPickup(item) {
    const bobY = Math.sin(item.bob) * 4;
    const cx = item.x + item.size / 2;
    const cy = item.y + item.size / 2 + bobY;
    if (item.kind === 'corn') {
      context.fillStyle = PALETTE.corn;
      context.beginPath();
      context.ellipse(cx, cy, item.size / 3, item.size / 2, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#c89a1e';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(cx, cy - item.size / 2 + 4);
      context.lineTo(cx, cy + item.size / 2 - 4);
      context.stroke();
    } else if (item.kind === 'pie') {
      context.fillStyle = PALETTE.pie;
      context.beginPath();
      context.moveTo(cx - item.size / 2, cy + item.size / 3);
      context.lineTo(cx + item.size / 2, cy + item.size / 3);
      context.lineTo(cx, cy - item.size / 2);
      context.closePath();
      context.fill();
      context.fillStyle = '#f7e3b0';
      context.beginPath();
      context.ellipse(cx, cy + item.size / 3 - 2, item.size / 2 - 2, 5, 0, 0, Math.PI * 2);
      context.fill();
    } else {
      context.strokeStyle = PALETTE.feather;
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(cx, cy + 10);
      context.quadraticCurveTo(cx + 10, cy - 6, cx, cy - 12);
      context.stroke();
      circle(cx, cy - 12, 3, PALETTE.feather);
    }
  }

  // ------------------------------------------------------------ HUD ----
  function drawHud(state, muted) {
    text(`SCORE ${state.score}`, 24, 34, 28, PALETTE.text);
    const stage = STAGES[state.stage];
    text(`${Math.floor(state.distanceM)}m  ·  ${stage.name}`, FIELD.width / 2, 34, 28, PALETTE.text, 'center');
    // Feather lives, right: filled gold feathers, dimmed when spent.
    text('LIVES', FIELD.width - 24 - LIVES * 30, 34, 28, PALETTE.text, 'right');
    for (let life = 0; life < LIVES; life += 1) {
      const lx = FIELD.width - 24 - (LIVES - life) * 30 + 12;
      context.fillStyle = life < state.lives ? PALETTE.feather : '#5a4a30';
      context.beginPath();
      context.ellipse(lx + 4, 32, 5, 11, 0.4, 0, Math.PI * 2);
      context.fill();
    }
    // Escape progress: barn to forest, turkey marker ahead, farmer behind.
    const barY = 56;
    const barX0 = 60;
    const barX1 = FIELD.width - 60;
    context.strokeStyle = 'rgba(255, 243, 214, 0.6)';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(barX0, barY);
    context.lineTo(barX1, barY);
    context.stroke();
    // Barn at the start of the bar, pine forest at the end.
    rect(barX0 - 20, barY - 8, 14, 12, '#8a5a24');
    context.fillStyle = '#a0522d';
    context.beginPath();
    context.moveTo(barX0 - 22, barY - 8);
    context.lineTo(barX0 - 13, barY - 16);
    context.lineTo(barX0 - 4, barY - 8);
    context.closePath();
    context.fill();
    context.fillStyle = '#3d6b2a';
    context.beginPath();
    context.moveTo(barX1 + 6, barY - 16);
    context.lineTo(barX1 + 14, barY + 2);
    context.lineTo(barX1 - 2, barY + 2);
    context.closePath();
    context.fill();
    context.fillStyle = '#3d6b2a';
    context.beginPath();
    context.moveTo(barX1 + 6, barY - 22);
    context.lineTo(barX1 + 12, barY - 8);
    context.lineTo(barX1, barY - 8);
    context.closePath();
    context.fill();
    const progress = Math.min(1, state.distanceM / ESCAPE_METRES);
    const farmerProgress = Math.max(0, (state.distancePx - state.farmerGap) / (ESCAPE_METRES * PX_PER_METRE));
    circle(barX0 + farmerProgress * (barX1 - barX0), barY, 6, PALETTE.danger);
    circle(barX0 + progress * (barX1 - barX0), barY, 7, PALETTE.good);
    if (muted) text('MUTED (M)', FIELD.width - 24, 92, 18, PALETTE.muted, 'right');
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 640;
    const height = 150 + lines.length * 36 + 70;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, width, height);
    context.strokeStyle = accent || PALETTE.panelEdge;
    context.lineWidth = 4;
    context.strokeRect(x, y, width, height);
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 128 + index * 36, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 24, PALETTE.corn, 'center');
  }

  /** Paint one frame: the farm, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, muted) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    drawGround(state);
    for (const item of state.pickups) if (item.active) drawPickup(item);
    for (const item of state.obstacles) if (item.active) drawObstacle(item);
    drawFarmer(state);
    const turkey = state.turkey;
    // Blink while invulnerable after a hit: hidden on every other tenth of a second.
    if (turkey.invulnerable === 0 || Math.floor(turkey.invulnerable * 10) % 2 === 1) {
      drawTurkeyAt(turkey.x, turkey.y, turkey.width, turkey.height, turkey.runPhase, turkey.ducking);
    }
    if (screen === SCREEN_TITLE) {
      context.fillStyle = 'rgba(20, 12, 4, 0.35)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      drawTurkeyAt(FIELD.width / 2 - 70, 44, 140, 115, 1.2, false);
      drawPanel(
        "GOBBLE'S GREAT ESCAPE",
        ['The farmer wants dinner. You ARE the dinner.', 'Jump fences, hay, the oven. Duck the knives.', 'Grab corn and pie. Reach the forest: 2500m.', 'Space / ↑ / click: jump · ↓: duck · P: pause', `Best escape: ${best}m`],
        'Press Space or click to run for your life',
        PALETTE.panelEdge,
      );
      return;
    }
    drawHud(state, muted);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The farmer is catching his breath too.'], 'Press P to keep running');
    } else if (screen === SCREEN_CAUGHT) {
      drawPanel(
        'CAUGHT FOR DINNER',
        [`The farmer got you at ${Math.floor(state.distanceM)}m.`, `Score ${state.score}   ·   Best escape ${best}m`],
        'Press Space or click to run again',
        PALETTE.danger,
      );
    } else if (screen === SCREEN_ESCAPED) {
      drawPanel(
        'ESCAPED!',
        ['You made it to the forest. You are free!', `Score ${state.score}   ·   Best escape ${best}m`],
        'Press Space or click to run again',
        PALETTE.good,
      );
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
