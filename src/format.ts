import { parseRib } from './rib.js';
import { toCompactText } from './normalize.js';

/**
 * Group a RIB for display: `bank agency account key` (e.g. `999 00042 1000200030 78`).
 * Returns the digits unchanged if the input isn't a 20-digit RIB.
 */
export function formatRib(input: string): string {
  const r = parseRib(input);
  if (!r.bank) return r.normalized;
  return `${r.bank} ${r.agency} ${r.account} ${r.key}`;
}

/**
 * Group an IBAN into blocks of 4 for display (e.g. `DZ58 0002 1000 …`).
 */
export function formatIban(input: string): string {
  const normalized = toCompactText(input).toUpperCase();
  return normalized.replace(/(.{4})/gu, '$1 ').trim();
}
