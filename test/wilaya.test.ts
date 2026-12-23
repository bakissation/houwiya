import { describe, it, expect } from 'vitest';
import { WILAYAS, lookupWilaya } from '../src/index.js';

describe('wilayas', () => {
  it('has the full 69-wilaya set (2026 reform)', () => {
    expect(Object.keys(WILAYAS).length).toBe(69);
  });

  it('gives the codes from 49 on as décrets 21-117 and 26-206 do', () => {
    const names = Object.entries(WILAYAS).filter(([code]) => code > '48').sort().map(([, name]) => name);
    expect(names).toEqual([
      'Timimoun', 'Bordj Badji Mokhtar', 'Ouled Djellal', 'Béni Abbès', 'In Salah',
      'In Guezzam', 'Touggourt', 'Djanet', "El M'Ghaier", 'El Meniaa',
      'Aflou', 'Barika', 'El Kantara', 'Bir El Ater', 'El Aricha', 'Ksar Chellala',
      'Aïn Ouessara', 'Messaad', 'Ksar El Boukhari', 'Bou Saâda', 'El Abiodh Sidi Cheikh',
    ]);
  });

  it('resolves known codes', () => {
    expect(lookupWilaya('16')?.name).toBe('Alger');
    expect(lookupWilaya('31')?.name).toBe('Oran');
    expect(lookupWilaya('69')?.name).toBe('El Abiodh Sidi Cheikh');
  });

  it('returns undefined for unknown codes', () => {
    expect(lookupWilaya('99')).toBeUndefined();
    expect(lookupWilaya('00')).toBeUndefined();
    expect(lookupWilaya('constructor')).toBeUndefined();
  });
});
