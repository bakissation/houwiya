import type { ParseResultBase } from './types.js';
import { requireString } from './errors.js';
import { toCompactText } from './normalize.js';
import { mod97 } from './checksums.js';

/** ISO 13616 check digits, from 02 to 98, of "DZ" (D counts as 13, Z as 35) and a RIB. */
function computeCheckDigits(rib: string): string {
  return String(98 - mod97(`${rib}133500`)).padStart(2, '0');
}

export interface IbanParsed extends ParseResultBase {
  /** Country code (DZ for Algeria). */
  country?: string;
  /** 2 ISO check digits. */
  checkDigits?: string;
  /** The 20-digit BBAN — which is exactly the Algerian RIB. */
  rib?: string;
}

/**
 * Parse an Algerian IBAN: `DZ` + 2 ISO check digits + the 20-digit RIB (BBAN),
 * 24 characters total, validated by ISO 13616 mod-97. Note Algeria is not in
 * the official SWIFT IBAN registry, so support is best-effort. The key of the
 * RIB inside is not checked: pass `rib` to parseRib for that.
 */
export function parseIban(input: string): IbanParsed {
  requireString(input, 'IBAN');
  const normalized = toCompactText(input).toUpperCase();
  const base: IbanParsed = { input, normalized, valid: false };

  if (!/^DZ\d{22}$/.test(normalized)) {
    return { ...base, error: 'Algerian IBAN must be "DZ" + 22 digits (24 chars total)' };
  }

  const checkDigits = normalized.slice(2, 4);
  const rib = normalized.slice(4);
  const parsed: IbanParsed = { ...base, country: 'DZ', checkDigits, rib };

  if (checkDigits !== computeCheckDigits(rib)) {
    return { ...parsed, error: 'Invalid IBAN checksum (mod-97)' };
  }
  return { ...parsed, valid: true };
}

/** True if `input` is a structurally- and checksum-valid Algerian IBAN. */
export function isValidIban(input: string): boolean {
  return parseIban(input).valid;
}
