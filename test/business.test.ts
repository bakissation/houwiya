import { describe, it, expect } from 'vitest';
import {
  parseNif, isValidNif,
  parseNis, isValidNis,
  parseRc, isValidRc,
  parseCnasEmployer,
} from '../src/index.js';

describe('NIF', () => {
  it('accepts 15-digit core and exposes it', () => {
    const r = parseNif('100020003000407');
    expect(r.valid).toBe(true);
    expect(r.core).toBe('100020003000407');
    expect(r.extension).toBeUndefined();
  });

  it('accepts the 20-digit extended form and splits the suffix', () => {
    const r = parseNif('10002000300040700042');
    expect(r.valid).toBe(true);
    expect(r.core).toBe('100020003000407');
    expect(r.extension).toBe('00042');
  });

  it('rejects 14 digits', () => {
    expect(isValidNif('10002000300040')).toBe(false);
  });
});

describe('NIS', () => {
  it('validates 15 digits and extracts wilaya + commune', () => {
    const r = parseNis('000016101010101'); // wilaya 16 at positions 5-6
    expect(r.valid).toBe(true);
    expect(r.wilaya?.code).toBe('16');
    expect(r.wilaya?.name).toBe('Alger');
    expect(r.communeCode).toBe('10');
  });

  it('handles the 18-digit secondary form', () => {
    const r = parseNis('000016101010101042');
    expect(r.valid).toBe(true);
    expect(r.secondarySuffix).toBe('042');
  });

  it('rejects 14 digits', () => {
    expect(isValidNis('00001610101010')).toBe(false);
  });
});

describe('RC', () => {
  it('parses the modern form (B = morale)', () => {
    const r = parseRc('24B9000001');
    expect(r.valid).toBe(true);
    expect(r.entityType).toBe('morale');
    expect(r.year).toBe(2024);
    expect(r.sequence).toBe('9000001');
  });

  it('reads a year of four digits, and not the number for it', () => {
    for (const text of ['2024 B 9000001', '2024B9000001', 'RC N° 2024 B 9000001', '16/00-2024-B-9000001']) {
      expect(parseRc(text)).toMatchObject({ valid: true, year: 2024, sequence: '9000001' });
    }
    expect(parseRc('2024B24')).toMatchObject({ year: 2024, sequence: '2024' });
  });

  it('parses A = physique and a wilaya suffix', () => {
    const r = parseRc('20A9000001 00/16');
    expect(r.entityType).toBe('physique');
    expect(r.year).toBe(2020);
    expect(r.sequence).toBe('9000001');
    expect(r.wilaya?.name).toBe('Alger');
  });

  it.each([
    '21B9000001 00/16', '21B9000001-16/00', '21 B 9000001 - 00 / 16', '21B9000001/16', '16/00-21B9000001',
    '16/00-9000001B21', '16/00 9000001 B 21', '16/9000001B21', '16/00/9000001/B/21', '9000001 ب 21 00/16',
    '21B9000001-16', '16-21B9000001', '16/21B9000001', '9000001B21/16', '9000001 B 21 - 16/00', 'RC 21B9000001/16',
  ])('keeps the wilaya out of the number and the year: %s', (text) => {
    expect(parseRc(text)).toMatchObject({
      valid: true, entityType: 'morale', year: 2021, sequence: '9000001', wilaya: { code: '16' },
    });
  });

  it('reads the digits beside the letter as the year when the letter comes first or last', () => {
    for (const text of ['B21/9000001', 'B 21-9000001', 'RC B.21.9000001', 'B 2021/9000001', '9000001/21 B']) {
      expect(parseRc(text)).toMatchObject({ valid: true, year: 2021, sequence: '9000001', wilaya: undefined });
    }
    for (const text of ['B21/9000001-16/00', '16/00-B21/9000001', '9000001/21B 00/16']) {
      expect(parseRc(text)).toMatchObject({ year: 2021, sequence: '9000001', wilaya: { code: '16' } });
    }
    expect(parseRc('B 16/00-9000001')).toMatchObject({ year: undefined, sequence: '9000001', wilaya: { code: '16' } });
  });

  it('reads the wilaya behind dots and with one more code', () => {
    for (const text of ['21B9000001-16/00/01', '21.B.9000001.16.00', '16.00.9000001.B.21']) {
      expect(parseRc(text)).toMatchObject({ year: 2021, sequence: '9000001', wilaya: { code: '16' } });
    }
    expect(parseRc('21.B.900.0001')).toMatchObject({ sequence: '9000001', wilaya: undefined });
    expect(parseRc('21B9000001 tel 0999-12-34-56')).toMatchObject({ sequence: '9000001', wilaya: undefined });
  });

  it('reads four digits at the end as the year only when the wilaya stands elsewhere', () => {
    for (const text of ['16/00-9000001B2021', '9000001B2021-16/00', '9000001 B 2021/16']) {
      expect(parseRc(text)).toMatchObject({ year: 2021, sequence: '9000001', wilaya: { code: '16' } });
    }
    expect(parseRc('9000001B2016')).toMatchObject({ sequence: '9000001', year: undefined, wilaya: undefined });
  });

  it('keeps the wilaya out of a short number', () => {
    for (const text of ['24B9001/16', '24B9001-16', '16/00/9001/B/24']) {
      expect(parseRc(text)).toMatchObject({ year: 2024, sequence: '9001', wilaya: { code: '16' } });
    }
  });

  it('reads two digits behind a space, and any that are no code behind a hyphen, as part of the number', () => {
    expect(parseRc('24B9000001 16')).toMatchObject({ sequence: '900000116', wilaya: undefined });
    expect(parseRc('24B9000001-99')).toMatchObject({ sequence: '900000199', wilaya: undefined });
  });

  it('takes the wilaya before its branch in front of the number, after it behind', () => {
    expect(parseRc('16/05-9000001B21').wilaya?.code).toBe('16');
    expect(parseRc('21B9000001 05/16').wilaya?.code).toBe('16');
    expect(parseRc('21B9000001 00/99').wilaya).toBeUndefined();
  });

  it('keeps the first wilaya it finds', () => {
    expect(parseRc('21B9000001-16 du 12-05').wilaya?.code).toBe('16');
  });

  it('reads no wilaya in a date or in the number itself', () => {
    for (const date of ['12/05/2021', '12-05-2021', '2021-05-12', '05/2021']) {
      expect(parseRc(`21B9000001 du ${date}`)).toMatchObject({ sequence: '9000001', wilaya: undefined });
    }
    expect(parseRc('21/B/1600001')).toMatchObject({ year: 2021, sequence: '1600001', wilaya: undefined });
  });

  it('reads an Arabic letter however it is written', () => {
    for (const letter of ['بـ', 'ـبـ', 'ب']) {
      expect(parseRc(`24 ${letter} 9000001`)).toMatchObject({ entityType: 'morale', year: 2024 });
    }
    for (const letter of ['أ', '\u0627\u0654', 'إ', 'آ', 'ا']) {
      expect(parseRc(`24 ${letter} 9000001`)).toMatchObject({ entityType: 'physique', year: 2024 });
    }
  });

  it('dates 90 to 99 from the last century', () => {
    expect(parseRc('90B9000001').year).toBe(1990);
    expect(parseRc('9000001A99').year).toBe(1999);
    expect(parseRc('89B9000001').year).toBe(2089);
    expect(parseRc('00B9000001').year).toBe(2000);
  });

  it('takes a letter alone for the marker, not one inside a word', () => {
    expect(isValidRc('ABC9000001')).toBe(false);
    expect(isValidRc('ALGER 9000001')).toBe(false);
    expect(parseRc('RC N° 21B9000001').entityType).toBe('morale');
    expect(parseRc('Alger, A 9000001').entityType).toBe('physique');
  });

  it('still gives the number and the wilaya when there is no marker', () => {
    expect(parseRc('16/00-9000001')).toMatchObject({ valid: false, sequence: '9000001', wilaya: { code: '16' } });
  });

  it('stays fast on a long text', () => {
    const start = performance.now();
    expect(isValidRc('1/'.repeat(100_000))).toBe(false);
    expect(isValidRc(`${' '.repeat(200_000)}x`)).toBe(false);
    expect(isValidRc('x'.repeat(600_000) + ' 16/00'.repeat(600_000))).toBe(false);
    expect(isValidRc(`1${' .'.repeat(200_000)}`)).toBe(false);
    // Vitest lets a test without await run past its time limit.
    expect(performance.now() - start).toBeLessThan(5_000);
  });

  it('accepts Arabic letters (ب) and Arabic-Indic digits', () => {
    const r = parseRc('٢٤ب٩٠٠٠٠٠١');
    expect(r.valid).toBe(true);
    expect(r.entityType).toBe('morale');
    expect(r.year).toBe(2024);
  });

  it('rejects garbage', () => {
    expect(isValidRc('hello')).toBe(false);
  });
});

describe('CNAS employer number', () => {
  it('extracts the wilaya from the first two digits', () => {
    const r = parseCnasEmployer('1690000001');
    expect(r.valid).toBe(true);
    expect(r.wilaya?.name).toBe('Alger');
    expect(r.sequence).toBe('90000001');
  });

  it('rejects wrong length', () => {
    expect(parseCnasEmployer('169000001').valid).toBe(false);
  });
});
