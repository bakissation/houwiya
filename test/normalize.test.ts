import { describe, it, expect } from 'vitest';
import { computeRibKey, formatIban, parseIban, parseNif, parseNin, parseNis, parseRc } from '../src/index.js';

describe('direction marks', () => {
  it.each([
    '\u200e', '\u200f', '\u061c', '\u202a', '\u202b', '\u202c', '\u202d', '\u202e', '\u2066', '\u2067', '\u2068', '\u2069',
  ])('are dropped, wherever they stand (%j)', (mark) => {
    for (const [parse, text] of [
      [parseNif, '100020003000407'],
      [parseNis, '000016101010101'],
      [parseNin, '100019999000420107'],
      [parseRc, '24B9000001'],
      [parseIban, 'dz00 0999'],
    ] as const) {
      const { input: _input, ...plain } = parse(text);
      const { input: _marked, ...marked } = parse(mark + text.slice(0, 4) + mark + text.slice(4) + mark);
      expect(marked).toEqual(plain);
    }
    expect(formatIban(`${mark}dz00 0999`)).toBe('DZ00 0999');
  });
});

describe('separators', () => {
  it.each([' ', '.', '-', '/', ' - '])('are dropped between the digits (%j)', (separator) => {
    const cut = (...parts: string[]) => parts.join(separator);
    expect(parseNif(cut('1000', '2000', '3000', '407')).core).toBe('100020003000407');
    expect(parseNis(cut('0000', '16', '10', '1010101')).normalized).toBe('000016101010101');
    expect(parseNin(cut('10', '001', '9999', '00042', '01', '07')).normalized).toBe('100019999000420107');
    expect(parseIban(cut('DZ95', '9990', '0042', '1000', '2000', '3078')).valid).toBe(true);
    expect(computeRibKey(cut('000', '42'), cut('10002', '00030'))).toBe('78');
    expect(formatIban(cut('dz95', '99', '90'))).toBe('DZ95 9990');
  });

  it('are the only signs dropped', () => {
    expect(parseNif('1000_2000_3000_407').valid).toBe(false);
  });
});
