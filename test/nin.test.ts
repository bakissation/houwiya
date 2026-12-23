import { describe, it, expect } from 'vitest';
import { parseNin, isValidNin, luhnCheckDigit, luhnValid } from '../src/index.js';

const nin = '119859999001230098'; // female (11), 985, commune 9999, act 00123, series 00, key 98

describe('parseNin', () => {
  it('cuts the 18 digits as the law lays them out', () => {
    expect(parseNin(nin)).toEqual({
      input: nin,
      normalized: nin,
      valid: true,
      sex: 'female',
      indications: '11',
      birthYearDigits: '985',
      communeCode: '9999',
      actNumber: '00123',
      registerSeries: '00',
      key: '98',
    });
  });

  it('reads male from a 10 prefix, and no sex from another one', () => {
    expect(parseNin('100019999000420107').sex).toBe('male');
    expect(parseNin('120019999000420107').sex).toBeUndefined();
    expect(parseNin('120019999000420107').indications).toBe('12');
  });

  it('takes any key, since no law says how to compute it', () => {
    for (let key = 0; key < 100; key++) {
      expect(isValidNin(nin.slice(0, 16) + String(key).padStart(2, '0'))).toBe(true);
    }
  });

  it('rejects wrong length', () => {
    expect(parseNin('123').valid).toBe(false);
    expect(parseNin(nin.slice(1)).error).toBe('NIN must be 18 digits');
    expect(isValidNin(`${nin}0`)).toBe(false);
  });

  it('accepts Arabic-Indic digits', () => {
    const arabic = nin.replace(/\d/g, (d) => String.fromCharCode(0x0660 + Number(d)));
    expect(parseNin(arabic).normalized).toBe(nin);
    expect(isValidNin(arabic)).toBe(true);
  });
});

describe('Luhn helpers', () => {
  it('agree with each other', () => {
    for (const digits of ['0', '18', '9000000001', '10001999900042010']) {
      expect(luhnValid(digits + luhnCheckDigit(digits))).toBe(true);
      expect(luhnValid(digits + ((luhnCheckDigit(digits) + 1) % 10))).toBe(false);
    }
    expect(luhnValid('')).toBe(false);
    expect(luhnValid('12a')).toBe(false);
  });
});
