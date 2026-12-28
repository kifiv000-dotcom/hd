// What the bottle and the camera's shutter are doing at film time t (60-second FPV cut).
import { smoothstep, smoother, clamp, track } from '../core/math.js';
import { seaClock, PULL_START } from './script.js';

/** Motion blur length in 60 fps frames: crisp speed streaks on fast pagoda orbit, 360° rolls, and low wave skims. */
export function shutterAt(t) {
  if (t >= PULL_START) return track([[40, 1.05], [42, 0.72], [45.5, 0.35]], seaClock(t));
  return track([
    [0, 0.85], [1.6, 1.0], [5.4, 0.95], [8.4, 0.95], [12.5, 1.05],
    [16.8, 0.8], [19.8, 0.95], [23.0, 0.9], [26.8, 0.75], [29.0, 0.95],
    [32.4, 1.0], [35.0, 0.88], [37.5, 0.75], [40.5, 0.9], [45.8, 1.05], [49.0, 1.05],
  ], t);
}

export function revealAt(t) {
  return revealFrom(seaClock(t));
}

/** The bottle and the room at point `r` of the pull-back (40 where it starts, about 46 when it has settled). */
export function revealFrom(r) {
  const x = clamp((r - 40.25) / 3.7);
  return {
    active: r > 40.3,
    // size of the bottle around the sea: huge (invisible) down to its real size
    clip: r <= 40.3 ? 60 : Math.exp(Math.log(16) * (1 - smoother(x))),
    appear: smoothstep(40.7, 42.3, r),
    skyAlpha: 1 - smoothstep(42.1, 45.6, r) * 0.8,
  };
}
