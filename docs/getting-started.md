# Getting started

## Install

```bash
npm install @bakissation/houwiya
```

Requires **Node.js ≥ 18**. Ships ESM + CommonJS with bundled types; zero runtime dependencies.

## The pattern: parse, then read what you need

Every identifier has a `parse*` function that returns a typed object, and a thin `isValid*` boolean wrapper.

```typescript
import { parseRc } from '@bakissation/houwiya';

const rc = parseRc('24B9000001');
rc.valid;       // true
rc.entityType;  // 'morale'  (A/أ → physique, B/ب → morale)
rc.year;        // 2024
rc.sequence;    // '9000001'
rc.wilaya;      // { code, name } when a wilaya code is present
```

You only read the field you care about — "give me just the wilaya of this RC" is `parseRc(x).wilaya`.

### Lenient by design

Parsing fills in whatever it can even when the value is invalid, so you can still inspect parts:

```typescript
const r = parseRib('999 00042 1000200030 00'); // wrong key
r.valid;  // false
r.agency; // '00042', still extracted
r.error;  // 'Invalid RIB key (mod-97)'
```

### As people write them

Spaces, dots, slashes and hyphens between the digits are dropped:

```typescript
parseNif('1000-2000-3000-407').normalized; // '100020003000407'
```

Store and compare `normalized`, except for an RC or a CCP, where one number has several forms: compare their parts.

```typescript
parseCcp('9000000001 21').account === parseCcp('007 99999 9000000001 61').account; // true
```

## Checksums

The NIN (when it starts with 10 or 11), the social security number, the RIB, the CCP and the IBAN are checked by their key; `valid` reflects it. The others validate structure only: the NIF and the NIS hold a key, but its rule is not known.

```typescript
import { isValidNin, isValidRib, isValidIban } from '@bakissation/houwiya';

isValidNin('119859999001230005'); // 18 digits and their key
isValidRib('999 00042 1000200030 78');          // mod-97
isValidIban('DZ95 9990 0042 1000 2000 3078');   // ISO mod-97
```

## Banking: RIB, CCP, IBAN

```typescript
import { parseRib, parseCcp, parseIban, computeRibKey } from '@bakissation/houwiya';

parseRib(rib).account;     // bank/agency/account/key, mod-97 verified
parseIban(iban).rib;       // the 20-digit RIB embedded in the IBAN

computeRibKey('00042', '1000200030'); // '78'

// A bare CCP is postal-only and has its own key; the interbank RIB has another one
const ccp = parseCcp('9000000001 21');
ccp.bridged; // false (bare form)
ccp.ccpKey;  // '21'
ccp.ribKey;  // '61'
ccp.rib;     // '00799999900000000161', the interbank "BaridiMob RIB"
```

## Arabic input

Latin and Arabic are both accepted: RC entity letters `أ`/`ب`, Arabic-Indic and Persian digits anywhere. The invisible direction marks that come with a number copied out of Arabic text are dropped.

```typescript
parseRc('٢٤ب٩٠٠٠٠٠١').entityType; // 'morale'
```

## Wilayas

```typescript
import { lookupWilaya, WILAYAS } from '@bakissation/houwiya';
lookupWilaya('16');        // { code: '16', name: 'Alger' }
Object.keys(WILAYAS).length; // 69
```
