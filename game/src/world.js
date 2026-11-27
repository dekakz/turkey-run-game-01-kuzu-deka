// The game's rules and state, with no drawing and no browser in it: the turkey's
// jump and duck, the scrolling farm, the farmer closing in, obstacles, pickups,
// stages from farmyard to kitchen, score, distance, lives and the escape. step()
// advances one fixed step and returns what happened as bit flags, so the caller can
// react without the world knowing about screens or sound. Nothing here allocates
// after createWorld returns.
import {
  ESCAPE_METRES, FARMER, FIELD, LIVES, OB, OBSTACLES, PICKUPS, POOL_SIZE,
  PX_PER_METRE, SPEED, STAGES, TURKEY,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_CAUGHT = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_STAGE = 16;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/** The obstacle kinds the run has reached, by distance in metres. */
function availableKinds(distanceM) {
  const kinds = [];
  for (const kind of Object.values(OB)) {
    if (OBSTACLES[kind].from <= distanceM) kinds.push(kind);
  }
  return kinds;
}

export function createWorld(random) {
  const turkey = {
    x: TURKEY.x, y: FIELD.groundY - TURKEY.height, width: TURKEY.width,
    height: TURKEY.height, vy: 0, onGround: true, ducking: false,
    invulnerable: 0, runPhase: 0,
  };
  const obstacles = [];
  const pickups = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    obstacles.push({ active: false, kind: OB.FENCE, x: 0, y: 0, width: 0, height: 0, passed: false, spin: 0 });
    pickups.push({ active: false, kind: 'corn', x: 0, y: 0, size: 0, bob: 0 });
  }
  const state = {
    turkey, obstacles, pickups, speed: SPEED.start, distancePx: 0, distanceM: 0,
    score: 0, lives: LIVES, stage: 0, farmerGap: FARMER.gapFull, clean: 0,
    spawnPx: 520, pickupStreak: 0,
  };

  function reset() {
    turkey.y = FIELD.groundY - TURKEY.height;
    turkey.height = TURKEY.height;
    turkey.vy = 0;
    turkey.onGround = true;
    turkey.ducking = false;
    turkey.invulnerable = 0;
    turkey.runPhase = 0;
    for (const item of obstacles) item.active = false;
    for (const item of pickups) item.active = false;
    state.speed = SPEED.start;
    state.distancePx = 0;
    state.distanceM = 0;
    state.score = 0;
    state.lives = LIVES;
    state.stage = 0;
    state.farmerGap = FARMER.gapFull;
    state.clean = 0;
    state.spawnPx = 520;
    state.pickupStreak = 0;
  }

  function freeObstacle() {
    for (let index = 0; index < obstacles.length; index += 1) {
      if (!obstacles[index].active) return obstacles[index];
    }
    return null;
  }

  function freePickup() {
    for (let index = 0; index < pickups.length; index += 1) {
      if (!pickups[index].active) return pickups[index];
    }
    return null;
  }

  /** Flying knives come at head height: a standing turkey is hit, a ducking one is safe. */
  function placeObstacle(item, kind, x) {
    const spec = OBSTACLES[kind];
    item.active = true;
    item.kind = kind;
    item.width = spec.width;
    item.height = spec.height;
    item.x = x;
    item.passed = false;
    item.spin = random() * Math.PI * 2;
    item.y = kind === OB.KNIFE_FLY ? FIELD.groundY - 58 : FIELD.groundY - spec.height;
  }

  function spawnPickup(kind, x, y) {
    const item = freePickup();
    if (item === null) return;
    item.active = true;
    item.kind = kind;
    item.size = PICKUPS[kind === 'corn' ? 'CORN' : kind === 'pie' ? 'PIE' : 'FEATHER'].size;
    item.x = x;
    item.y = y;
    item.bob = random() * Math.PI * 2;
  }

  /** One obstacle (sometimes a pair, two separate jumps), plus a pickup riding the jump arc over it. */
  function spawnObstacle() {
    const kinds = availableKinds(state.distanceM);
    const kind = kinds[Math.floor(random() * kinds.length)];
    const first = freeObstacle();
    if (first === null) return;
    const x = FIELD.width + 40;
    placeObstacle(first, kind, x);
    // A second low obstacle far enough behind the first to land between them and
    // jump again; never two ovens. The spawn gap below is measured from this one.
    let pairSpacing = 0;
    if (kind !== OB.OVEN && kind !== OB.KNIFE_FLY && random() < 0.3) {
      const second = freeObstacle();
      if (second !== null) {
        const jumpKinds = [OB.FENCE, OB.HAY, OB.PUMPKIN, OB.KNIFE_GROUND];
        pairSpacing = 420 + random() * 60;
        placeObstacle(second, jumpKinds[Math.floor(random() * jumpKinds.length)], x + pairSpacing);
      }
    }
    // Corn rides the arc over the obstacle; a pie waits on the ground after it.
    if (random() < 0.55) {
      spawnPickup('corn', x + 10, FIELD.groundY - 150);
      spawnPickup('corn', x + 44, FIELD.groundY - 168);
      spawnPickup('corn', x + 78, FIELD.groundY - 150);
    } else if (random() < 0.3) {
      spawnPickup('pie', x + 190, FIELD.groundY - PICKUPS.PIE.size);
    } else if (random() < 0.08) {
      spawnPickup('feather', x + 120, FIELD.groundY - 190);
    }
    // The next obstacle never arrives before the turkey has landed from this jump
    // and had room to jump again: the gap grows with speed, past one jump's travel,
    // and is measured from the last obstacle spawned (the pair's second, if any).
    const jumpTravel = state.speed * 0.84;
    state.spawnPx = pairSpacing + jumpTravel + 130 + random() * 260;
  }

  /**
   * One fixed step. `controls` is { jump, duck }: jump is a one-shot press, duck is held.
   * With `harmless` set (the title screen's backdrop) the farm scrolls but nothing touches
   * the turkey and nothing scores.
   */
  function step(dt, controls, harmless) {
    let events = 0;
    state.speed = Math.min(SPEED.max, SPEED.start + state.distanceM * SPEED.perMetre);
    state.distancePx += state.speed * dt;
    state.distanceM = state.distancePx / PX_PER_METRE;
    state.clean += state.speed * dt / PX_PER_METRE;

    const stage = STAGES.reduce((found, entry, index) => (state.distanceM >= entry.from ? index : found), 0);
    if (stage !== state.stage) {
      state.stage = stage;
      events |= EVENT_STAGE;
    }

    // The turkey: jump, gravity, landing, and ducking (ground only).
    if (controls.jump && turkey.onGround) {
      turkey.vy = TURKEY.jumpVelocity;
      turkey.onGround = false;
    }
    turkey.ducking = controls.duck && turkey.onGround;
    turkey.height = turkey.ducking ? TURKEY.duckHeight : TURKEY.height;
    if (!turkey.onGround) {
      turkey.vy += TURKEY.gravity * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y + turkey.height >= FIELD.groundY) {
        turkey.y = FIELD.groundY - turkey.height;
        turkey.vy = 0;
        turkey.onGround = true;
      }
    } else {
      turkey.y = FIELD.groundY - turkey.height;
    }
    turkey.runPhase += dt * (turkey.onGround ? state.speed / 28 : 0);
    if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);

    // The farmer eases toward his gap for the lives left; a clean run pushes him back.
    const gapTarget = 30 + state.lives * FARMER.gapPerLife + Math.min(35, state.clean * 0.08);
    state.farmerGap += (gapTarget - state.farmerGap) * Math.min(1, dt * 3);

    state.spawnPx -= state.speed * dt;
    if (state.spawnPx <= 0) spawnObstacle();

    for (let index = 0; index < obstacles.length; index += 1) {
      const item = obstacles[index];
      if (!item.active) continue;
      const drift = item.kind === OB.KNIFE_FLY ? 150 : 0;
      item.x -= (state.speed + drift) * dt;
      item.spin += dt * 9;
      if (item.x + item.width < -20) {
        item.active = false;
        continue;
      }
      if (!item.passed && item.x + item.width < turkey.x) {
        item.passed = true;
        if (!harmless) state.score += 5;
      }
      if (harmless || !overlaps(item, turkey)) continue;
      if (turkey.invulnerable === 0) {
        item.active = false;
        state.lives -= 1;
        state.clean = 0;
        turkey.invulnerable = TURKEY.invulnerable;
        events |= EVENT_HIT;
        if (state.lives === 0) {
          events |= EVENT_CAUGHT;
          return events;
        }
      }
    }

    for (let index = 0; index < pickups.length; index += 1) {
      const item = pickups[index];
      if (!item.active) continue;
      item.x -= state.speed * dt;
      item.bob += dt * 4;
      if (item.x + item.size < -20) {
        item.active = false;
        continue;
      }
      if (harmless) continue;
      const box = { x: item.x, y: item.y, width: item.size, height: item.size };
      if (overlaps(box, turkey)) {
        item.active = false;
        state.score += PICKUPS[item.kind === 'corn' ? 'CORN' : item.kind === 'pie' ? 'PIE' : 'FEATHER'].points;
        events |= EVENT_PICKUP;
      }
    }

    if (!harmless) state.score = Math.max(state.score, Math.floor(state.distanceM));
    if (state.distanceM >= ESCAPE_METRES) events |= EVENT_ESCAPED;
    return events;
  }

  reset();
  return { state, reset, step };
}
