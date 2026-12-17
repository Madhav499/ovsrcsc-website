import { describe, expect, it } from 'vitest';
import { MEDIA, criticalAngle, reflectance, refractionAngle } from './optics';

describe('refraction bench optics', () => {
  it('bends light towards the normal entering a denser medium (air → water at 45°)', () => {
    // sin θ2 = 1.0003 · sin 45° / 1.333 → θ2 ≈ 32.04°
    expect(refractionAngle(MEDIA.air, MEDIA.water, 45)).toBeCloseTo(32.04, 1);
  });

  it('passes straight through along the normal', () => {
    expect(refractionAngle(MEDIA.air, MEDIA.glass, 0)).toBeCloseTo(0, 6);
  });

  it('gives the critical angles θc = asin(n2 / n1)', () => {
    // Textbook values (with n_air = 1) are 48.6°, 41.1° and 24.4°; air's 1.0003 adds a few hundredths.
    expect(criticalAngle(MEDIA.water, MEDIA.air)).toBeCloseTo(48.63, 2);
    expect(criticalAngle(MEDIA.glass, MEDIA.air)).toBeCloseTo(41.15, 2);
    expect(criticalAngle(MEDIA.diamond, MEDIA.air)).toBeCloseTo(24.45, 2);
    expect(criticalAngle(MEDIA.air, MEDIA.water)).toBeNull();
  });

  it('reflects totally beyond the critical angle', () => {
    expect(refractionAngle(MEDIA.glass, MEDIA.air, 50)).toBeNull();
    expect(reflectance(MEDIA.glass, MEDIA.air, 50)).toBe(1);
  });

  it('reflects about 4% of light at normal incidence on glass', () => {
    // ((1.52 − 1.0003) / (1.52 + 1.0003))² ≈ 0.0425
    expect(reflectance(MEDIA.air, MEDIA.glass, 0)).toBeCloseTo(0.0425, 3);
  });

  it('reflects almost everything at grazing incidence', () => {
    expect(reflectance(MEDIA.air, MEDIA.water, 89)).toBeGreaterThan(0.85);
  });
});
