// The film's clock, in seconds (60-second FPV one-take). Everything animated is a function of it.
//
// The golden run past the breakwater and the pull-back out of the crystal globe run on `seaClock`
// (25.2 at the breakwater, 35.75 at the hero wave, 40 where the pull-back begins).

export const SEA_SHIFT = 13.0;
/** The drone finishes skimming the sunset wave and begins pulling out of the crystal globe. */
export const PULL_START = 50.6;
/** Seconds of film for each second of the pull-back's own clock. */
const STRETCH = 1.05;
export const PULL_END = PULL_START + 7.4 * STRETCH;
/** From here the crystal globe reads as arrived, and the camera only breathes gently toward it. */
export const SETTLE = PULL_END - 1.37;
export const FILM_LENGTH = 60;
// the sea's own clock ramps smoothly over this final second to reach 40 exactly at PULL_START
const RAMP = 1.0;

export function seaClock(t) {
  if (t >= PULL_START) return 40 + (t - PULL_START) / STRETCH;
  const from = PULL_START - RAMP;
  if (t <= from) return t - SEA_SHIFT;
  const u = (t - from) / RAMP, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * (from - SEA_SHIFT) + (u3 - 2 * u2 + u) * RAMP
    + (-2 * u3 + 3 * u2) * 40 + (u3 - u2) * (RAMP / STRETCH);
}
