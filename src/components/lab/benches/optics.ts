/*
 * Geometrical optics used by the refraction bench. Pure functions, unit-tested
 * in optics.test.ts. Angles are measured from the normal, in degrees.
 */

export const MEDIA = {
  air: 1.0003,
  water: 1.333,
  glass: 1.52, // crown glass, yellow sodium light
  diamond: 2.417,
} as const;

export type Medium = keyof typeof MEDIA;

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Critical angle (degrees) going from n1 into n2, or null when n1 ≤ n2. */
export function criticalAngle(n1: number, n2: number): number | null {
  if (n1 <= n2) return null;
  return deg(Math.asin(n2 / n1));
}

/** Refraction angle from Snell's law n1·sin θ1 = n2·sin θ2; null on total internal reflection. */
export function refractionAngle(n1: number, n2: number, incidence: number): number | null {
  const s = (n1 / n2) * Math.sin(rad(incidence));
  if (s > 1) return null;
  return deg(Math.asin(s));
}

/**
 * Fraction of unpolarised light reflected at the boundary (Fresnel equations,
 * average of s and p polarisations). 1 on total internal reflection.
 */
export function reflectance(n1: number, n2: number, incidence: number): number {
  const t1 = rad(incidence);
  const refracted = refractionAngle(n1, n2, incidence);
  if (refracted === null) return 1;
  const t2 = rad(refracted);
  const c1 = Math.cos(t1);
  const c2 = Math.cos(t2);
  const rs = ((n1 * c1 - n2 * c2) / (n1 * c1 + n2 * c2)) ** 2;
  const rp = ((n1 * c2 - n2 * c1) / (n1 * c2 + n2 * c1)) ** 2;
  return (rs + rp) / 2;
}
