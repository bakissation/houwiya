import type { ParseResultBase } from './types.js';
import { IdentifierError, requireString } from './errors.js';
import { toAsciiDigits, toCompactText } from './normalize.js';
import { computeRibKey } from './rib.js';

/** Algérie Poste's bank code and the fixed agency code used to bridge a CCP onto the interbank network. */
export const CCP_BANK_CODE = '007';
export const CCP_BRIDGE_AGENCY = '99999';

const FORM_ERROR = 'CCP must be an account + 2-digit key, or the 20-digit 007 99999 form';

export interface CcpParsed extends ParseResultBase {
  /** 10-digit account number. */
  account?: string;
  /** The CCP key ("clé"), computed from the account. */
  ccpKey?: string;
  /** The mod-97 RIB key, which ends the 20-digit form, computed from the account. It is another number. */
  ribKey?: string;
  /**
   * Which of the two keys the input gives, left out when it gives neither. An account
   * whose two keys are equal has the key of the form it is given in.
   */
  givenKey?: 'ccp' | 'rib';
  /** True when the input was given as the 20-digit interbank RIB form (007 99999 …). */
  bridged?: boolean;
  /**
   * The 20-digit interbank form, the RIP or "BaridiMob RIB": 007, 99999, the
   * account and `ribKey`. Left out when the key given is wrong, because the
   * account may be the part that was mistyped.
   */
  rib?: string;
}

/**
 * Parse an Algérie Poste CCP, given either way:
 *
 * - bare, the account and one of its two keys: the CCP key (`9000000001 21`), see
 *   {@link computeCcpKey}, or the RIB key (`9000000001/61`), as deposit receipts print it;
 * - as the 20-digit interbank RIB, `007 99999 account key`, checked by the mod-97 RIB key.
 *
 * {@link CcpParsed.givenKey} says which key was given, {@link CcpParsed.rib} turns the first form into the second.
 */
export function parseCcp(input: string): CcpParsed {
  requireString(input, 'CCP');
  const digits = toAsciiDigits(input).replace(/\D/g, '');
  const base: CcpParsed = { input, normalized: digits, valid: false };

  const bridge = CCP_BANK_CODE + CCP_BRIDGE_AGENCY;
  const bridged = digits.length === 20;
  if (bridged && !digits.startsWith(bridge)) {
    return { ...base, error: 'A 20-digit CCP must start with 007 99999 (the interbank bridge prefix)' };
  }
  if (!bridged && (digits.length < 3 || digits.length > 12)) {
    return { ...base, error: FORM_ERROR };
  }

  const account = digits.slice(bridged ? 8 : 0, -2).padStart(10, '0');
  // The keys of an account of zeros are right too, but nobody holds one.
  if (!/[1-9]/.test(account)) return { ...base, error: FORM_ERROR };

  const ccpKey = computeCcpKey(account);
  const ribKey = computeRibKey(CCP_BRIDGE_AGENCY, account);
  const parsed: CcpParsed = { ...base, account, ccpKey, ribKey, bridged };

  const given = digits.slice(-2);
  const givenKey = !bridged && given === ccpKey ? 'ccp' : given === ribKey ? 'rib' : undefined;
  if (!givenKey) return { ...parsed, error: 'Invalid CCP key' };
  return { ...parsed, valid: true, givenKey, rib: bridge + account + ribKey };
}

/** True if `input` is a structurally- and checksum-valid CCP. */
export function isValidCcp(input: string): boolean {
  return parseCcp(input).valid;
}

/**
 * Compute the 2-digit key of a bare CCP account of up to 10 digits: the sum of
 * its digits, weighted 4, 5, 6 … 13 from the right, modulo 100.
 *
 * No official text gives the rule. It is what open-source calculators use, and
 * it gives the keys printed for three published accounts, two of them by Algérie
 * Poste. Those accounts have six digits at most, so the weights 10 to 13 rest on
 * the calculators alone.
 *
 * @throws IdentifierError when the account is empty, too long or not a number.
 */
export function computeCcpKey(account: string): string {
  const digits = toCompactText(requireString(account, 'CCP account'));
  if (!/^\d{1,10}$/.test(digits)) throw new IdentifierError(FORM_ERROR);
  const sum = [...digits].reverse().reduce((total, digit, i) => total + Number(digit) * (i + 4), 0);
  return String(sum % 100).padStart(2, '0');
}
