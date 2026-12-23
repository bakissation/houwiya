import type { ParseResultBase, Sex } from './types.js';
import { requireString } from './errors.js';
import { toCompactText } from './normalize.js';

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
  /** Digits 17 and 18: the control key. Its formula is not public, so it is not checked. */
  key?: string;
}

/**
 * Parse an Algerian NIN (Numéro d'Identification National): 18 digits, cut the
 * way décret exécutif 23-316, art. 6, lays them out for people born in Algeria
 * and for Algerians born abroad. The decree lays out the 18 digits of other
 * foreigners and of legal persons differently, and nothing in the number says
 * which layout it follows.
 *
 * @example
 * parseNin('119859999001230098').sex       // 'female'
 * parseNin('119859999001230098').actNumber // '00123'
 */
export function parseNin(input: string): NinParsed {
  requireString(input, 'NIN');
  const normalized = toCompactText(input);
  const base: NinParsed = { input, normalized, valid: false };

  if (!/^\d{18}$/.test(normalized)) {
    return { ...base, error: 'NIN must be 18 digits' };
  }

  const indications = normalized.slice(0, 2);
  return {
    ...base,
    valid: true,
    sex: indications === '10' ? 'male' : indications === '11' ? 'female' : undefined,
    indications,
    birthYearDigits: normalized.slice(2, 5),
    communeCode: normalized.slice(5, 9),
    actNumber: normalized.slice(9, 14),
    registerSeries: normalized.slice(14, 16),
    key: normalized.slice(16),
  };
}

/** True if `input` is a structurally-valid NIN (18 digits). */
export function isValidNin(input: string): boolean {
  return parseNin(input).valid;
}
