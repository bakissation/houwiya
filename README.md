# @bakissation/houwiya

**Validate, parse, and extract Algerian identifiers** in TypeScript — NIN, social security number, NIF, NIS, RC, RIB/CCP/IBAN, CNAS. Don't just check validity: pull out exactly the part you need (the wilaya of an RC, the sex from a NIN, the account from a RIB). **Zero runtime dependencies.**

[![npm](https://img.shields.io/npm/v/@bakissation/houwiya?label=npm&color=cb3837)](https://www.npmjs.com/package/@bakissation/houwiya)
[![CI](https://github.com/bakissation/houwiya/actions/workflows/ci.yml/badge.svg)](https://github.com/bakissation/houwiya/actions/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)

- 🔎 **Parse, don't just validate** — every `parse*` returns a typed object you can read one field from.
- ✅ **Real checksums**: NIN, social security number, RIB, CCP and IBAN. Structural validation for the rest, whose keys are not known.
- 🧩 **Semantic extraction**: wilaya (NIS, RC, CNAS), entity type (RC `A/B`), sex + birth year (NIN), bank/agency/account (RIB).
- 🇩🇿 **Algeria-aware** — 69 wilayas (2026 reform), Latin **and** Arabic input (`أ/ب`, Arabic-Indic digits), the CCP↔RIB "BaridiMob" bridge.
- 🧱 **Strict TypeScript, ESM + CommonJS, zero dependencies.**

## Install

```bash
npm install @bakissation/houwiya
```

Requires **Node.js ≥ 18**.

## Quick start

```typescript
import { parseRc, parseNin, parseRib, isValidIban } from '@bakissation/houwiya';

// Extract just the part you need
parseRc('24B9000001 00/16').wilaya; // { code: '16', name: 'Alger' } (when present)
parseRc('24B9000001').entityType;   // 'morale'   (A/أ → physique, B/ب → morale)
parseNin('119859999001230005').sex; // 'female'   (+ birthYearDigits, communeCode, actNumber…)
parseRib('999 00042 1000200030 78').account; // '1000200030'; mod-97 verified
isValidIban('DZ95 9990 0042 1000 2000 3078'); // true; ISO mod-97
```

Lenient by design: even when `valid` is `false`, any parts that could be extracted are still returned. `normalized` is the form to store and compare, except for an RC or a CCP: one number has several forms there, so compare the parts.

## Supported identifiers

| Identifier | Function | Checksum | Extracts |
|---|---|---|---|
| **NIN** (national ID) | `parseNin` | 0 + Luhn digit, after 10 or 11 | sex, birth year, commune, act number, register series, key |
| **Social security** (person) | `parseNss` | weighted sum | number, key, birth year |
| **NIF** (tax) | `parseNif` | none | 15-digit core, establishment suffix |
| **NIS** (statistical) | `parseNis` | none | wilaya, commune, secondary suffix |
| **RC** (trade register) | `parseRc` | none | entity type (A/B/أ/ب), year, sequence, wilaya |
| **RIB** (bank) | `parseRib` | mod-97 | bank, agency, account, key |
| **CCP / RIP** (postal) | `parseCcp` | CCP key or RIB key | account, both keys, which one was given, interbank RIB |
| **IBAN** (DZ) | `parseIban` | ISO mod-97 | country, check, underlying RIB |
| **CNAS** (employer) | `parseCnasEmployer` | none | wilaya, sequence |

Plus `WILAYAS` / `lookupWilaya` (the 69 provinces) and the `computeNinKey` / `computeNssKey` / `computeRibKey` / `computeCcpKey` / `mod97` / `luhnValid` / `luhnCheckDigit` helpers.

## Documentation

Full docs in **[`docs/`](./docs/)**: [getting started](./docs/getting-started.md) · [API reference](./docs/api-reference.md) · [identifiers reference](./docs/identifiers.md) (formats, checksums, legal basis) · [architecture](./docs/architecture.md).

## A note on accuracy

Where the law fixes a format (e.g. NIS = 15 digits, décret 97-396) the library enforces it. Where it doesn't (e.g. the RC digit layout, which is CNRC convention) the library parses **leniently** and never invents a checksum. No official text gives the key of a NIN, of a social security number or of a CCP: those rules were checked on real numbers, and a number outside what was seen is not refused on its key. See [docs/identifiers.md](./docs/identifiers.md) for the per-identifier legal basis and caveats. These values are PII — don't log them in clear.

## Contributing

Issues and PRs welcome — see [CONTRIBUTING.md](./CONTRIBUTING.md) and the [Code of Conduct](./CODE_OF_CONDUCT.md). Releases are automated from [Conventional Commits](https://www.conventionalcommits.org/); don't bump the version or edit the changelog by hand.

## Credits

Built and maintained by **Abdelbaki Berkati** — [berkati.xyz](https://berkati.xyz) · [@bakissation](https://github.com/bakissation).

## License

[MIT](./LICENSE)
