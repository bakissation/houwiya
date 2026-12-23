# Architecture

## Layout

```
src/
  checksums.ts   mod97 (overflow-safe), luhnValid, luhnCheckDigit
  normalize.ts   toAsciiDigits (Arabic-Indic / Persian → ASCII)
  wilaya.ts      WILAYAS (69 provinces) + lookupWilaya
  types.ts       EntityType, Sex, Wilaya, ParseResultBase
  errors.ts      IdentifierError + requireString
  nin.ts nif.ts nis.ts rc.ts rib.ts ccp.ts iban.ts cnas.ts   one identifier each
  index.ts       public re-exports
```

Zero runtime dependencies. Built to ESM + CommonJS with type declarations via tsup.

## The parse contract

Each identifier exposes `parseX(input): XParsed` and `isValidX(input): boolean`. Every parser:

1. Coerces input via `toAsciiDigits` (so Arabic-Indic numerals work) and drops direction marks, then normalizes (strip spaces, dots, slashes and hyphens, upper-case, RC also maps `أ/ب` → `A/B`).
2. Checks structure (length / shape). On failure returns `{ valid: false, error }` — **but still fills any parts it can** (lenient).
3. Where a checksum exists (RIB, CCP, IBAN), verifies it and reflects the result in `valid`.

`isValidX` is just `parseX(input).valid`. Invalid *values* never throw; only non-string input throws `IdentifierError`.

## Why "lenient + don't fabricate"

Algerian identifiers are written inconsistently (RC especially), mix Latin/Arabic, and several have **no publicly-specified digit format or checksum**. So the library:

- enforces a format/checksum **only** when it's law-backed (e.g. NIS = 15, décret 97-396) or empirically confirmed (RIB mod-97, Bank of Algeria Instruction 06-2004);
- otherwise validates structure and **parses leniently**, never inventing a checksum (the control keys of the NIF and NIS are not known). A key rule that no text gives is used only after it was checked on real numbers, and only for the numbers it was seen on.

This keeps false negatives low on messy real-world data while never asserting correctness it can't back.

## Checksum algorithms

- **CCP key (bare CCP):** the digits of the account weighted 4, 5, 6 … 13 from the right, summed, modulo 100 (`computeCcpKey`).
- **mod-97 (RIB, and the 20-digit form of a CCP):** the 17 digits `agency·account·key`, read as an integer, must be ≡ 0 (mod 97). The key is `97 − ((agency·account × 100) mod 97)` (`computeRibKey`), so it runs from 01 to 97: a 00 is refused although it divides as well. Per Bank of Algeria Instruction 06-2004, art. 3.
- **mod-97 (IBAN, ISO 13616):** move the first 4 chars to the end, map letters `A=10 … Z=35`, the integer mod 97 must equal 1. Check digits run from 02 to 98, so 00, 01 and 99 are refused.

`luhnValid` and `luhnCheckDigit` are exported helpers; no identifier here uses them. `mod97` folds the value digit-by-digit so arbitrarily long inputs never overflow `Number`.

## Reference data

`wilaya.ts` carries the 69 provinces by the codes of décret 84-79 (01 to 48), completed by the décrets présidentiels 21-117 (49 to 58) and 26-206 (59 to 69). Loi 26-06, which created the last eleven, gives no code: take a new one from the decree, not from the law.
