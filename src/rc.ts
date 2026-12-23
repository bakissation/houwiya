import type { ParseResultBase, EntityType, Wilaya } from './types.js';
import { requireString } from './errors.js';
import { toCompactText, toPlainText } from './normalize.js';
import { lookupWilaya } from './wilaya.js';

export interface RcParsed extends ParseResultBase {
  /** physique (A / أ) or morale (B / ب). */
  entityType?: EntityType;
  /** 4-digit registration year, from the digits before or after the letter: 90 to 99 are 19YY. */
  year?: number;
  /** The digits of the number itself, without the year and the wilaya (best-effort). */
  sequence?: string;
  /** Wilaya, if a recognizable wilaya code is present in the number. */
  wilaya?: Wilaya;
}

// Arabic letter variants → Latin: alif family → A (personne physique), bā → B (personne morale).
// The stroke that lengthens a letter, and a hamza or a madda written apart from its alif, are dropped.
function toLatinLetters(s: string): string {
  return s.replace(/\u0640|[\u0653-\u0655]/g, '').replace(/[أإآاٱ]/g, 'A').replace(/ب/g, 'B');
}

/**
 * Parse an Algerian RC (Registre de Commerce) number. The format is CNRC
 * convention, not codified, and is written many ways, so parsing is lenient
 * and normalizing. Modern form is `YY` or `YYYY` + `A|B` (or `أ|ب`) + sequence
 * (`24B9000001`), older form the sequence + letter + `YY` (`9000001B21`). The
 * letter may also come first or last, with the year beside it (`B24/9000001`).
 * The wilaya may stand on either side, with its branch or alone, set off by a
 * slash, a hyphen or a dot: `00/16`, `16/00-`, `-16`.
 *
 * After a space alone, two digits are read as part of the number. Four digits
 * at the end are the year only when the text gives the wilaya elsewhere:
 * `9000001B2016` may be of 2016, or of 2020 in the wilaya 16, and gets no year.
 *
 * @example
 * parseRc('24B9000001').entityType           // 'morale'
 * parseRc('24B9000001 00/16').wilaya?.name   // 'Alger'
 * parseRc('16/00-9000001ب21').year           // 2021
 */
export function parseRc(input: string): RcParsed {
  requireString(input, 'RC');
  const normalized = toLatinLetters(toPlainText(input)).toUpperCase().replace(/\s+/g, ' ').trim();
  const { rest, wilaya } = takeWilaya(normalized);
  const compact = toCompactText(rest);

  let letter: string | undefined;
  let year: string | undefined;
  let sequence: string | undefined;

  const yearFirst = /^\D*(\d{2}|199\d|20\d{2})([AB])(\d{3,})/.exec(compact);
  const yearLast = /^\D*(\d{4,})([AB])(\d{2}|199\d|20\d{2})(?!\d)/.exec(compact);
  if (yearFirst) {
    [, year, letter, sequence] = yearFirst;
  } else if (yearLast && (wilaya || yearLast[3]?.length === 2)) {
    [, sequence, letter, year] = yearLast;
  } else {
    letter = LONE_B.test(rest) ? 'B' : LONE_A.test(rest) ? 'A' : undefined;
    sequence = /\d{4,}/.exec(compact)?.[0];
  }

  const valid = Boolean(letter && sequence);
  return {
    input,
    normalized,
    valid,
    error: valid ? undefined : 'Unrecognized RC format (expected an A/B (or أ/ب) marker and a number)',
    entityType: letter === 'A' ? 'physique' : letter === 'B' ? 'morale' : undefined,
    year: year ? fullYear(year) : undefined,
    sequence,
    wilaya,
  };
}

// A letter inside a word is not the marker.
const LONE_A = /(?:^|\P{Alphabetic})A(?!\p{Alphabetic})/u;
const LONE_B = /(?:^|\P{Alphabetic})B(?!\p{Alphabetic})/u;

/** The register dates from 1990. */
const FULL_YEAR = /^(199\d|20\d{2})$/;

function fullYear(year: string): number {
  return FULL_YEAR.test(year) ? Number(year) : Number(year) + (year >= '90' ? 1900 : 2000);
}

// The year between the letter and the number, B24/9000001 or 9000001/24B, with the wilaya on the other side or not.
const LETTER_FIRST = /^(\D*\d\d[/-]\d\d[ ./-]*|(?:\D*[^\d\p{Alphabetic}])?)([AB])[ ./-]*(\d{2}|199\d|20\d{2})[/-](?=\d{3})/u;
const LETTER_LAST =
  /(\d{3})[/-](\d{2}|199\d|20\d{2})[ ./-]*([AB])(?=[ ./-]*\d\d[/-]\d\d(?![/-]*\d)|(?!\p{Alphabetic}|[ ./-]*\d))/u;

/**
 * Takes the wilaya out of the text, with its branch if there is one, so that
 * their digits join neither the sequence nor the year.
 */
function takeWilaya(normalized: string): { rest: string; wilaya?: Wilaya } {
  const text = normalized
    .replace(/ ?([/-]) ?/g, '$1')
    // Dots cut a number into groups of digits, unless it stands between them in one piece.
    .replace(/[\d.]+/g, (digits) => (/\d{6}/.test(digits) ? digits.replace(/\./g, '-') : digits))
    .replace(LETTER_FIRST, '$1 $3$2')
    .replace(LETTER_LAST, '$1$3$2 ');

  // The groups of digits stand at the odd places, the text between them at the even ones.
  const pieces = text.split(/(\d[\d/-]*)/);
  const isLetterBetweenGroups = (i: number) =>
    i > 0 && i < pieces.length - 1 && /^[AB]$/.test(toCompactText(pieces[i] ?? ''));

  let wilaya: Wilaya | undefined;
  const rest = pieces.map((piece, i) => {
    if (i % 2 === 0) return piece;
    const group = readGroup(piece, i === 1, isLetterBetweenGroups(i - 1), isLetterBetweenGroups(i + 1));
    if (!group) return piece;
    wilaya ??= group.wilaya;
    return ` ${group.number} `;
  });
  return { rest: rest.join(''), wilaya };
}

/**
 * Digits joined by slashes or hyphens: the wilaya, alone or with its branch
 * (`16/00`), and the number or the year if one of them is there
 * (`9000001/16`, `16-24`).
 */
function readGroup(
  text: string,
  isFirst: boolean,
  isAfterLetter: boolean,
  isBeforeLetter: boolean,
): { number: string; wilaya?: Wilaya } | undefined {
  const parts = text.split(/[/-]/).filter(Boolean);
  // Four digits may be the year of a date. What stands beside the letter is the number or the year, never a code.
  let at = parts.findIndex((part) => part.length > 2 && !FULL_YEAR.test(part));
  if (at === -1 && isAfterLetter) at = 0;
  if (at === -1 && isBeforeLetter) at = parts.length - 1;

  const codes = parts.filter((_, i) => i !== at);
  if (parts.length < 2 || codes.some((code) => code.length !== 2)) return undefined;
  // One more code may stand behind the branch (16/00/01). Without a long number, three codes are a date or a phone number.
  if (codes.length > ((parts[at]?.length ?? 0) > 4 ? 3 : 2)) return undefined;

  // In front of the number the wilaya comes first (16/00), behind it last (00/16).
  const isInFront = at === -1 ? isFirst : at > 0;
  if (!isInFront && codes.length === 2) codes.reverse();
  const wilaya = codes.map(lookupWilaya).find(Boolean);
  // Hyphens cut a number too.
  if (!wilaya && !text.includes('/')) return undefined;
  return { number: parts[at] ?? '', wilaya };
}

/** True if `input` looks like a valid RC (has an entity marker and a number). */
export function isValidRc(input: string): boolean {
  return parseRc(input).valid;
}
