import type { ParseResultBase, Sex } from './types.js';
import { luhnCheckDigit } from './checksums.js';
import { IdentifierError, requireString } from './errors.js';
import { toCompactText } from './normalize.js';

const LENGTH_ERROR = 'NIN must be 18 digits';

export interface NinParsed extends ParseResultBase {
  /** Sex from the first two digits (10 → male, 11 → female). Any other pair leaves it out. */
  sex?: Sex;
  /**
   * Digits 1 and 2 as given: the sex, the mention of the birth act (bis, ter,
   * quater or presumed) and whether the birth was in Algeria or abroad.
   */
  indications?: string;
  /** Digits 3 to 5: the last three of the year of birth, "988" for 1988. The first is not encoded. */
  birthYearDigits?: string;
  /** Digits 6 to 9: the commune, or the country, that registered the birth. */
  communeCode?: string;
  /** Digits 10 to 14: the number of the birth act. */
  actNumber?: string;
  /** Digits 15 and 16: which register of that year. */
  registerSeries?: string;
  /** Digits 17 and 18: the control key. See {@link computeNinKey}. */
  key?: string;
}

/**
 * Parse an Algerian NIN (Numéro d'Identification National): 18 digits, cut the
 * way décret exécutif 23-316, art. 6, lays them out for people born in Algeria
 * and for Algerians born abroad. The decree lays out the 18 digits of other
 * foreigners and of legal persons differently, and nothing in the number says
 * which layout it follows.
 *
 * The key is checked when the number starts with 10 or 11, a man or a woman
 * whose birth act has no particular mention. For any other start its rule is not
 * known, and any key is accepted.
 *
 * @example
 * parseNin('119859999001230005').sex       // 'female'
 * parseNin('119859999001230005').actNumber // '00123'
 */
export function parseNin(input: string): NinParsed {
  requireString(input, 'NIN');
  const normalized = toCompactText(input);
  const base: NinParsed = { input, normalized, valid: false };

  if (!/^\d{18}$/.test(normalized)) {
    return { ...base, error: LENGTH_ERROR };
  }

  const indications = normalized.slice(0, 2);
  const sex = indications === '10' ? 'male' : indications === '11' ? 'female' : undefined;
  const parsed: NinParsed = {
    ...base,
    sex,
    indications,
    birthYearDigits: normalized.slice(2, 5),
    communeCode: normalized.slice(5, 9),
    actNumber: normalized.slice(9, 14),
    registerSeries: normalized.slice(14, 16),
    key: normalized.slice(16),
  };
  if (sex && parsed.key !== computeNinKey(normalized.slice(0, 16))) {
    return { ...parsed, error: 'Invalid NIN key' };
  }
  return { ...parsed, valid: true };
}

/** True if `input` is 18 digits, with the right key when it starts with 10 or 11. */
export function isValidNin(input: string): boolean {
  return parseNin(input).valid;
}

/**
 * Compute the 2-digit key of a NIN from its first 16 digits: a 0, then the digit
 * that makes all 18 pass the Luhn check.
 *
 * No official text gives the rule. It was found on real numbers, all of them
 * starting with 10 or 11, and holds for every one that was checked.
 *
 * @throws IdentifierError unless there are 16 digits.
 */
export function computeNinKey(first16: string): string {
  const digits = toCompactText(requireString(first16, 'NIN part'));
  if (!/^\d{16}$/.test(digits)) throw new IdentifierError(LENGTH_ERROR);
  return `0${luhnCheckDigit(`${digits}0`)}`;
}
