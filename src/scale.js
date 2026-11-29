// The time rail is non-linear: a cube-root scale that stretches toward today,
// so the last 300,000 years get about a third of the rail instead of 4%.
export const TMAX = 7, TMIN = 0.01; // million years ago
export const toPos = T => 1 - Math.cbrt((Math.min(TMAX, Math.max(TMIN, T)) - TMIN) / (TMAX - TMIN));
export const toTime = p => TMIN + (TMAX - TMIN) * Math.pow(1 - p, 3);
export const TICKS = [7, 5, 3, 2, 1, 0.5, 0.2, 0.05, 0.01];
// Anchors of the line leading to us, used to morph objects while time moves.
export const LINE = [['sahelanthropus', 7], ['ardipithecus', 4.4], ['anamensis', 4.1], ['afarensis', 3.4], ['habilis', 2.1], ['erectus', 1.4], ['heidelbergensis', .5], ['sapiens', .2]];
