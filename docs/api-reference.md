# API reference

Everything is exported from the package root.

## Result shape

Every `parse*` returns an object extending:

```typescript
interface ParseResultBase {
  input: string;       // original, untouched
  normalized: string;  // the form to store and compare; for an RC or a CCP compare the parts
  valid: boolean;      // structure + checksum (where one exists)
  error?: string;      // set when valid is false
}
```

Parsing is **lenient**: extracted parts are present even when `valid` is `false`.

## Identifiers

| Function | Returns (extra fields) |
|---|---|
| `parseNin(s)` / `isValidNin(s)` | `sex`, `indications` (2), `birthYearDigits` (3), `communeCode` (4), `actNumber` (5), `registerSeries` (2), `key` (2): structure only |
| `parseNif(s)` / `isValidNif(s)` | `core` (15), `extension` (suffix if 16–20) — structure only |
| `parseNis(s)` / `isValidNis(s)` | `wilaya`, `communeCode`, `secondarySuffix` (18-digit form) — structure only |
| `parseRc(s)` / `isValidRc(s)` | `entityType` (`'physique'`/`'morale'`), `year`, `sequence`, `wilaya` — lenient |
| `parseRib(s)` / `isValidRib(s)` | `bank`, `agency`, `account`, `key` — mod-97 validated |
| `parseCcp(s)` / `isValidCcp(s)` | `account`, `ccpKey`, `ribKey`, `bridged`, `rib` (when valid): bare form validated by its CCP key, 20-digit form by mod-97 |
| `parseIban(s)` / `isValidIban(s)` | `country`, `checkDigits`, `rib` — ISO mod-97 validated |
| `parseCnasEmployer(s)` / `isValidCnasEmployer(s)` | `wilaya`, `sequence` — structure only |

## Helpers

| Export | Description |
|---|---|
| `WILAYAS` | `Record<string,string>` — the 69 wilaya codes → names |
| `lookupWilaya(code)` | `{ code, name }` or `undefined` |
| `computeRibKey(agency, account)` | the 2-digit mod-97 RIB key; throws when the agency (up to 5 digits) or the account (up to 10) does not fit |
| `computeCcpKey(account)` | the 2-digit key of a bare CCP; throws when the account (up to 10 digits) does not fit |
| `mod97(numeric)` | overflow-safe mod 97 of a digit string |
| `luhnValid(numeric)` / `luhnCheckDigit(numericWithoutCheck)` | Luhn check / generate |
| `toAsciiDigits(s)` | Arabic-Indic / Persian digits → ASCII |
| `IdentifierError` | thrown for non-string input, and by `computeRibKey` and `computeCcpKey` for a part that does not fit; `parse*` reports invalid *values* via `valid` |

## Types

`EntityType` (`'physique' \| 'morale'`), `Sex` (`'male' \| 'female'`), `Wilaya` (`{ code, name }`), `ParseResultBase`, and one `*Parsed` interface per identifier (`NinParsed`, `NifParsed`, `NisParsed`, `RcParsed`, `RibParsed`, `CcpParsed`, `IbanParsed`, `CnasEmployerParsed`).

## Constants

`CCP_BANK_CODE` (`'007'`), `CCP_BRIDGE_AGENCY` (`'99999'`).
