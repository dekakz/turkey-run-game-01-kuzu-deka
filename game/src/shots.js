// The screenshot scenes behind ?shot=start|play|kitchen|escaped. Each one plays the
// real rules forward from a fresh world, steered by a simple autopilot (jump the
// ground obstacles in time, duck under the flying knives), so the frame is what a
// real run looks like and the same seed always gives the same frame.
import { OB, STEP } from './config.js';
import { EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import {
  SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE,
} from './render.js';

const START_SECONDS = 5;
const STEP_LIMIT = 60 * 180;

/**
 * The autopilot: look at the nearest obstacle ahead. A flying knife means duck
 * while it is close; a ground obstacle means jump once it is inside the jump
 * window (a quarter of a second of travel away). It never jumps while airborne.
 */
function autopilot(state) {
  const turkey = state.turkey;
  const front = turkey.x + turkey.width;
  let nearest = null;
  let nearestGap = Infinity;
  for (let index = 0; index < state.obstacles.length; index += 1) {
    const item = state.obstacles[index];
    if (!item.active) continue;
    const gap = item.x - front;
    // An obstacle is fully past only when its back edge clears the turkey's
    // back edge, not merely its front: a knife still over the turkey must
    // keep the turkey ducking until it is truly gone.
    if (gap < -(item.width + turkey.width)) continue;
    if (gap < nearestGap) {
      nearestGap = gap;
      nearest = item;
    }
  }
  if (nearest === null) return { jump: false, duck: false };
  if (nearest.kind === OB.KNIFE_FLY) {
    return { jump: false, duck: nearestGap < 320 };
  }
  const jump = turkey.onGround && nearestGap > 0 && nearestGap < state.speed * 0.2;
  return { jump, duck: false };
}

/** Run the world forward until `stop` says so; returns the events seen. */
function playUntil(world, stop) {
  let events = 0;
  for (let index = 0; index < STEP_LIMIT; index += 1) {
    events = world.step(STEP, autopilot(world.state), false);
    if (stop(world.state, events)) break;
    if (events & EVENT_CAUGHT) break;
  }
  return events;
}

/**
 * Set `world` to the named scene (start, play, kitchen or escaped; any other name
 * is start) and return the screen to draw over it and the best distance to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'escaped') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { jump: false, duck: false }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // A busy mid-run frame: stop once an obstacle is close ahead of the turkey,
    // so the shot shows the chase, the jump and the danger together.
    playUntil(world, (state) => {
      if (state.distanceM < 350) return false;
      const front = state.turkey.x + state.turkey.width;
      for (const item of state.obstacles) {
        if (!item.active) continue;
        const gap = item.x - front;
        if (gap >= 60 && gap <= 300) return true;
      }
      return false;
    });
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.distanceM) };
  }
  if (name === 'kitchen') {
    playUntil(world, (state, events) => state.distanceM >= 1750 || (events & EVENT_CAUGHT) !== 0);
    const caught = (world.state.lives === 0);
    return { screen: caught ? SCREEN_CAUGHT : SCREEN_PLAY, best: Math.floor(world.state.distanceM) };
  }
  const events = playUntil(world, (state, ev) => (ev & EVENT_ESCAPED) !== 0 || (ev & EVENT_CAUGHT) !== 0);
  const escaped = (events & EVENT_ESCAPED) !== 0;
  return { screen: escaped ? SCREEN_ESCAPED : SCREEN_CAUGHT, best: Math.floor(world.state.distanceM) };
}
