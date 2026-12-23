import { describe, it, expect } from 'vitest';
import { parseNin, isValidNin, computeNinKey, parseNss, isValidNss, computeNssKey, IdentifierError, luhnCheckDigit, luhnValid } from '../src/index.js';

const nin = '119859999001230005'; // female (11), 985, commune 9999, act 00123, series 00, key 05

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
      key: '05',
    });
  });

  it('reads male from a 10 prefix, and no sex from another one', () => {
    expect(parseNin('100019999000420109').sex).toBe('male');
    expect(parseNin('120019999000420107').sex).toBeUndefined();
    expect(parseNin('120019999000420107').indications).toBe('12');
  });

  it('takes one key after 10 or 11, and any key after another start', () => {
    for (let n = 0; n < 100; n++) {
      const key = String(n).padStart(2, '0');
      expect(isValidNin(nin.slice(0, 16) + key)).toBe(key === '05');
      expect(isValidNin(`12${nin.slice(2, 16)}${key}`)).toBe(true);
    }
    expect(parseNin(`${nin.slice(0, 16)}13`)).toMatchObject({ valid: false, error: 'Invalid NIN key', actNumber: '00123' });
  });

  it('computes the key from 16 digits', () => {
    expect(computeNinKey(nin.slice(0, 16))).toBe('05');
    for (const text of ['', nin, '119859999001230X']) {
      expect(() => computeNinKey(text)).toThrow(IdentifierError);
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

describe('parseNss', () => {
  it('reads the number, its key and the year of birth', () => {
    expect(parseNss('90 0000 0001 80')).toEqual({
      input: '90 0000 0001 80', normalized: '900000000180', valid: true, number: '9000000001', key: '80', birthYearDigits: '90',
    });
  });

  it('refuses a wrong key, and none when the rule does not reach the number', () => {
    expect(parseNss('900000000181').error).toBe('Invalid social security number key');
    expect(computeNssKey('9990909090')).toBe('00');
    expect(computeNssKey('9999999999')).toBeUndefined();
    expect(isValidNss('999999999942')).toBe(true);
  });

  it('refuses what is not 12 digits', () => {
    for (const text of ['', 'NON ASSURE', '90000000018', '9000000001800']) {
      expect(parseNss(text).error).toBe('Social security number must be 12 digits');
    }
    expect(() => computeNssKey('90')).toThrow(IdentifierError);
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
