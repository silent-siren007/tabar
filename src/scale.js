// The time rail is non-linear: a cube-root scale that stretches toward today,
// so the last 300,000 years get about a third of the rail instead of 4%.
export const TMAX = 7, TMIN = 0.01; // million years ago
export const toPos = T => 1 - Math.cbrt((Math.min(TMAX, Math.max(TMIN, T)) - TMIN) / (TMAX - TMIN));
export const toTime = p => TMIN + (TMAX - TMIN) * Math.pow(1 - p, 3);
export const TICKS = [7, 5, 3, 2, 1, 0.5, 0.2, 0.05, 0.01];
// Anchors of the line leading to us, used to morph objects while time moves.
export const LINE = [['sah', 7], ['ard', 5], ['afa', 3.5], ['hab', 2.2], ['ere', 1.5], ['hei', 0.5], ['sap', 0.2]];
