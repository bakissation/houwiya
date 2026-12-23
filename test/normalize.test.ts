import { describe, it, expect } from 'vitest';
import { formatIban, parseIban, parseNif, parseNin, parseNis, parseRc } from '../src/index.js';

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
