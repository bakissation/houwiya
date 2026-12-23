import { describe, it, expect } from 'vitest';
import {
  parseRib, isValidRib, computeRibKey,
  parseCcp, isValidCcp, computeCcpKey,
  parseIban, isValidIban,
  mod97,
  IdentifierError,
} from '../src/index.js';

const agency = '99999';
const account = '9000000001';
const ribKey = computeRibKey(agency, account);
const rib = '007' + agency + account + ribKey; // 20-digit RIB / RIP

describe('RIB', () => {
  it('validates a mod-97-correct RIB and decomposes it', () => {
    const r = parseRib(rib);
    expect(r.valid).toBe(true);
    expect(r.bank).toBe('007');
    expect(r.agency).toBe('99999');
    expect(r.account).toBe('9000000001');
    expect(r.key).toBe(ribKey);
  });

  it('rejects a tampered key', () => {
    const wrongKey = String((Number(ribKey) + 1) % 100).padStart(2, '0');
    expect(isValidRib('007' + agency + account + wrongKey)).toBe(false);
  });

  it('rejects wrong length', () => {
    expect(isValidRib('12345')).toBe(false);
  });

  it('takes 97 for a key and not 00, which divides as well', () => {
    expect(computeRibKey('00042', '9000000061')).toBe('97');
    expect(isValidRib('999 00042 9000000061 97')).toBe(true);
    expect(parseRib('999 00042 9000000061 00').error).toBe('Invalid RIB key (mod-97)');
  });

  it('computes a key whatever the bank, and only from parts that fit', () => {
    expect(isValidRib(`997${agency}${account}${ribKey}`)).toBe(true);
    expect(computeRibKey('42', '1000200030')).toBe('78');
    expect(computeRibKey('٠٠٠٤٢', '10002 00030')).toBe('78');
    for (const [a, b] of [['1234567', '1'], ['1', '12345678901'], ['', '1'], ['1', ''], ['1', '12x']] as const) {
      expect(() => computeRibKey(a, b)).toThrow(IdentifierError);
    }
  });
});

describe('CCP', () => {
  it('validates the bare postal form and yields the interbank RIB', () => {
    const r = parseCcp(account + computeCcpKey(account));
    expect(r.valid).toBe(true);
    expect(r.bridged).toBe(false);
    expect(r.account).toBe('9000000001');
    expect(r.rib).toBe(rib);
    expect(isValidRib(r.rib!)).toBe(true);
  });

  it('gives both keys in either form', () => {
    const bare = parseCcp('9000000001 21');
    expect(bare).toMatchObject({ valid: true, bridged: false, ccpKey: '21', ribKey: '61' });
    const bridged = parseCcp('007 99999 9000000001 61');
    expect(bridged).toMatchObject({ valid: true, bridged: true, ccpKey: '21', ribKey: '61' });
    expect(bare.rib).toBe('00799999900000000161');
    expect(bridged.rib).toBe(bare.rib);
  });

  it('takes either key behind a bare account and says which', () => {
    expect(parseCcp('9000000001 21').givenKey).toBe('ccp');
    expect(parseCcp('9000000001/61')).toMatchObject({ valid: true, givenKey: 'rib', bridged: false, rib });
    expect(parseCcp('007 99999 9000000001 61').givenKey).toBe('rib');
  });

  it('refuses any other key, and the CCP key in the 20-digit form, and then gives no RIB', () => {
    for (const text of ['9000000001 62', '007 99999 9000000001 21']) {
      const r = parseCcp(text);
      expect(r.error).toBe('Invalid CCP key');
      expect(r.account).toBe('9000000001');
      expect(r.rib).toBeUndefined();
      expect(r.givenKey).toBeUndefined();
    }
  });

  it('weighs each digit of the account from the right', () => {
    for (let i = 0; i < 10; i++) {
      expect(computeCcpKey('1' + '0'.repeat(i))).toBe(String(i + 4).padStart(2, '0'));
    }
    expect(computeCcpKey('9999999999')).toBe('65');
    for (const text of ['', '12345678901', '12x']) {
      expect(() => computeCcpKey(text)).toThrow(IdentifierError);
    }
  });

  it('refuses an account of zeros in either form, though its keys are right', () => {
    for (const text of ['0000000000 00', '000', '007 99999 0000000000 97']) {
      const r = parseCcp(text);
      expect(r.error).toBe('CCP must be an account + 2-digit key, or the 20-digit 007 99999 form');
      expect(r.account).toBeUndefined();
    }
    expect(computeCcpKey('0')).toBe('00');
  });

  it('validates the 20-digit BaridiMob form and flags it bridged', () => {
    const r = parseCcp(rib);
    expect(r.valid).toBe(true);
    expect(r.bridged).toBe(true);
    expect(r.account).toBe('9000000001');
  });

  it('rejects a 20-digit number that is not 007 99999', () => {
    expect(isValidCcp('00112345' + account + ribKey)).toBe(false);
  });
});

describe('IBAN', () => {
  const bban = rib;
  const cd = String(98 - mod97(bban + '1335' + '00')).padStart(2, '0');
  const iban = 'DZ' + cd + bban;

  it('validates a correct DZ IBAN and exposes the underlying RIB', () => {
    const r = parseIban(iban);
    expect(r.valid).toBe(true);
    expect(r.country).toBe('DZ');
    expect(r.rib).toBe(bban);
  });

  it('rejects a tampered IBAN', () => {
    expect(isValidIban('DZ00' + bban)).toBe(false);
  });

  it('takes check digits from 02 to 98 only', () => {
    // 00, 01 and 99 leave the same remainder as 97, 98 and 02.
    for (const [right, wrong, bank] of [['97', '00', '947'], ['98', '01', '921'], ['02', '99', '992']] as const) {
      const tail = `${bank}00042900000000183`;
      expect(isValidIban(`DZ${right}${tail}`)).toBe(true);
      expect(isValidIban(`DZ${wrong}${tail}`)).toBe(false);
    }
  });

  it('tolerates spaces', () => {
    const spaced = iban.replace(/(.{4})/g, '$1 ').trim();
    expect(isValidIban(spaced)).toBe(true);
  });
});
