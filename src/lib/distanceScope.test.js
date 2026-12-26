import { describe, expect, it } from 'vitest';
import { distanceScope } from './distanceScope';

describe('marketplace distance presets', () => {
  const origin = { lat: 19, lng: 73 };
  it('leaves the default and invalid input to the catalog', () => {
    for (const value of [null, '', '15', '-1', '1.5', 'Infinity', '200']) {
      expect(distanceScope(value, origin)).toEqual({});
    }
  });
  it('requires an origin for numeric radii', () => {
    for (const value of ['2', '5', '10']) {
      expect(distanceScope(value, null)).toEqual({});
      expect(distanceScope(value, origin)).toEqual({ radiusKm: Number(value) });
    }
  });
  it('retains the existing explicit city-wide URL', () => {
    expect(distanceScope('city', origin)).toEqual({ radiusKm: null });
  });
});
