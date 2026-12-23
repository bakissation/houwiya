/**
 * Convert Eastern Arabic (٠-٩) and Persian (۰-۹) digits to ASCII 0-9, so the
 * parsers work whether identifiers are written in Latin or Arabic numerals.
 * Letters are left untouched (RC handles أ/ب separately).
 */
export function toAsciiDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/**
 * ASCII digits, without the invisible direction marks that a number copied out
 * of Arabic text brings along.
 */
export function toPlainText(input: string): string {
  return toAsciiDigits(input).replace(/[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g, '');
}

/** Plain text without its spaces and separators: the form in which most numbers are checked. */
export function toCompactText(input: string): string {
  return toPlainText(input).replace(/[\s./-]/g, '');
}
