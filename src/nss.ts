import type { ParseResultBase } from './types.js';
import { IdentifierError, requireString } from './errors.js';
import { toCompactText } from './normalize.js';

const LENGTH_ERROR = 'Social security number must be 12 digits';

export interface NssParsed extends ParseResultBase {
  /** The first 10 digits, without the key. */
  number?: string;
  /** The last two digits. See {@link computeNssKey}. */
  key?: string;
  /** Digits 1 and 2: the last two of the year of birth, as observed. */
  birthYearDigits?: string;
}

/**
 * Parse the number that the social security gives to an insured person: 10 digits
 * and a key of two. The key is checked when its rule is known for the number, see
 * {@link computeNssKey}.
 *
 * @example
 * parseNss('90 0000 0001 80').number // '9000000001'
 */
export function parseNss(input: string): NssParsed {
  requireString(input, 'Social security number');
  const normalized = toCompactText(input);
  const base: NssParsed = { input, normalized, valid: false };

  if (!/^\d{12}$/.test(normalized)) return { ...base, error: LENGTH_ERROR };

  const number = normalized.slice(0, 10);
  const key = normalized.slice(10);
  const parsed: NssParsed = { ...base, number, key, birthYearDigits: number.slice(0, 2) };
  if (key !== (computeNssKey(number) ?? key)) {
    return { ...parsed, error: 'Invalid social security number key' };
  }
  return { ...parsed, valid: true };
}

/** True if `input` is 12 digits, with the right key when its rule is known for the number. */
export function isValidNss(input: string): boolean {
  return parseNss(input).valid;
}

/**
 * Compute the 2-digit key of a social security number from its first 10 digits:
 * 99 less their sum, in which the first, the third, the fifth, the seventh and the
 * ninth count twice.
 *
 * `undefined` when that sum is over 99: what the key becomes there is not known. No
 * official text gives the rule. It was found on real numbers and holds for every
 * one that was checked.
 *
 * @throws IdentifierError unless there are 10 digits.
 */
export function computeNssKey(first10: string): string | undefined {
  const digits = toCompactText(requireString(first10, 'Social security number part'));
  if (!/^\d{10}$/.test(digits)) throw new IdentifierError(LENGTH_ERROR);
  const sum = [...digits].reduce((total, digit, i) => total + Number(digit) * (i % 2 === 0 ? 2 : 1), 0);
  return sum > 99 ? undefined : String(99 - sum).padStart(2, '0');
}
