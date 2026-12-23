import type { ParseResultBase } from './types.js';
import { IdentifierError, requireString } from './errors.js';
import { toAsciiDigits, toCompactText } from './normalize.js';
import { mod97 } from './checksums.js';

export interface RibParsed extends ParseResultBase {
  /** 3-digit bank code (007 = Algérie Poste). */
  bank?: string;
  /** 5-digit agency code. */
  agency?: string;
  /** 10-digit account number. */
  account?: string;
  /** 2-digit RIB key (mod-97). */
  key?: string;
}

/**
 * Parse a 20-digit Algerian RIB: bank(3) · agency(5) · account(10) · key(2).
 * The key is validated by the mod-97 rule of Bank of Algeria Instruction 06-2004:
 * `agency·account·key` (17 digits) must be ≡ 0 (mod 97), with a key from 01 to 97.
 */
export function parseRib(input: string): RibParsed {
  requireString(input, 'RIB');
  const normalized = toAsciiDigits(input).replace(/\D/g, '');
  const base: RibParsed = { input, normalized, valid: false };

  if (normalized.length !== 20) {
    return { ...base, error: 'RIB must be 20 digits' };
  }

  const parsed: RibParsed = {
    ...base,
    bank: normalized.slice(0, 3),
    agency: normalized.slice(3, 8),
    account: normalized.slice(8, 18),
    key: normalized.slice(18, 20),
  };

  if (normalized.slice(18) !== computeRibKey(normalized.slice(3, 8), normalized.slice(8, 18))) {
    return { ...parsed, error: 'Invalid RIB key (mod-97)' };
  }
  return { ...parsed, valid: true };
}

/** True if `input` is a structurally- and checksum-valid RIB. */
export function isValidRib(input: string): boolean {
  return parseRib(input).valid;
}

/**
 * Compute the 2-digit mod-97 RIB key (01 to 97) of an agency of up to 5 digits
 * and an account of up to 10, both zero-padded. The bank code plays no part.
 *
 * @throws IdentifierError when either is empty, too long or not a number.
 */
export function computeRibKey(agency: string, account: string): string {
  const digits = padDigits(agency, 5) + padDigits(account, 10);
  return String(97 - mod97(`${digits}00`)).padStart(2, '0');
}

function padDigits(input: string, width: number): string {
  const digits = toCompactText(requireString(input, 'RIB part'));
  if (!/^\d+$/.test(digits) || digits.length > width) {
    throw new IdentifierError('RIB must be 20 digits');
  }
  return digits.padStart(width, '0');
}
