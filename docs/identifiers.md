# Identifiers reference

Per-identifier format, what each part means, whether it's checksum-verifiable, and its legal basis. **All examples are synthetic.**

> Where the law fixes a format, the library enforces it. Where it's convention (RC), the library parses leniently and never invents a checksum. NIF/NIS control-key algorithms are not known.

## NIN — Numéro d'Identification National (person)
- **18 digits.** `[2]` indications: sex (10 = M, 11 = F, as observed), mention of the birth act, born in Algeria or abroad · `[3]` last three digits of the birth year · `[4]` commune or country of registration · `[5]` number of the birth act · `[2]` series of the register · `[2]` control key.
- This is the layout for people born in Algeria and for Algerians born abroad. Other foreigners (`3 + 13 + 2`) and legal persons (`1 + 2 + 13 + 2`) have their own, and the number does not say which one it follows.
- **Checksum:** a 0, then the digit that makes all 18 pass Luhn ✅, checked after 10 or 11 only. The law names a key and gives no formula. This one was found on real numbers, all starting with 10 or 11, and holds for every one that was checked. After another start (another mention of the birth act, a foreigner, a legal person) any key is accepted.
- **Example numbers in manuals** often end in 00 and fail: they are not numbers of real people. **Legal basis:** décret exécutif 23-316 of 6 September 2023, art. 6 (JO 60/2023), which repealed décret 10-210.

## Social security number (person)
- **12 digits:** number `[10]` · key `[2]`. Digits 1 and 2 are the last two of the year of birth, as observed. The meaning of the others is not known.
- **Checksum:** 99 less the sum of the ten digits, in which the first, third, fifth, seventh and ninth count twice ✅. No official text gives the rule. It was found on real numbers and holds for every one that was checked. When the sum is over 99 the key is not known, and any is accepted.

## NIF — Numéro d'Identification Fiscale (person + business)
- **15 digits** legal core; **15–20** in the printed/extended form (core + establishment suffix). Leading zeros significant.
- **Checksum:** control key exists but algorithm not public → structure only. **Legal basis:** LF 2006 art. 41–42.
- The NIF is progressively superseding the NIS (2023 unification) — both still appear on documents.

## NIS — Numéro d'Identification Statistique (business)
- **15 digits** (décret 97-396 art. 4); **18** for a secondary establishment (art. 5: 15 + 3-digit suffix).
- Wilaya + commune sit in the leading geographic group (positions 5–8) — extracted best-effort.
- **Checksum:** none public → structure only.

## RC — Registre de Commerce (business / merchant)
- **Format is CNRC convention, not codified.** Modern (Sidjilcom): `YY` or `YYYY` + `A|B` + ~7-digit chrono (e.g. `24B9000001`); the wilaya may be appended with its branch (`… 00/16`). Legacy: `wilaya/antenne-chrono TYPE year` (`16/00-9000001 B 21`). The letter may also come first or last, with the year beside it (`B24/9000001`).
- **Wilaya:** first in front of the number (`16/00-…`), last behind it (`… 00/16`). Its code may stand alone behind a slash or a hyphen (`24B9000001-16`), or behind a dot when the number is written in one piece (`24.B.9000001.16`). After a space alone two digits are read as part of the number, and beside the letter as the year.
- **Year:** `90` to `99` are 19YY, the rest 20YY; the register dates from 1990. Four digits at the end are the year only when the text gives the wilaya elsewhere (`16/00-9000001B2016`): `9000001B2016` may be of 2016, or of 2020 in the wilaya 16, and gets no year.
- **`A`/`أ` = personne physique, `B`/`ب` = personne morale.** Written inconsistently → parsed leniently.
- **Checksum:** none. **Legal frame:** décret 15-111 (2015, superseded 97-41) + Code de commerce + décret 92-68 (CNRC).

## CNAS employer number (business / employer)
- **10 digits**, `WW.xxx.xxx.xx`, first 2 = wilaya. **Legal basis:** Loi 83-14 art. 6. **Checksum:** none.

## RIB — Relevé d'Identité Bancaire (person + business)
- **20 digits:** bank `[3]` · agency `[5]` · account `[10]` · key `[2]`.
- **Checksum:** mod-97 ✅: `agency·account·key` ≡ 0 (mod 97). **Legal basis:** Bank of Algeria Instruction 06-2004, art. 3: the 20 digits in this order, and a key by the "Modulo 97" method of its annex, which the copy on the bank's site leaves out. Art. 7 replaces Instruction 62-94.

## CCP / RIP — Algérie Poste (person + business)
- A bare **CCP** (account + 2-digit key) is written for use inside the post. Prefix bank `007` + agency `99999` → the 20-digit interbank **"BaridiMob RIB"** that bridges CCP ↔ banks. To recover the bare CCP, take the account out (digits 9 to 18) and put its key behind it.
- **Two keys.** Account 9000000001 has the CCP key ("clé") 21 and the RIB key 61. A bare account is printed with either: `9000000001 clé 21`, or `9000000001/61` on deposit receipts. Both are accepted, and `givenKey` says which one it was. The 20-digit form takes the RIB key only.
- An account of zeros is refused in both forms.
- **CCP key:** the ten digits weighted 4, 5, 6 … 13 from the right, summed, modulo 100 ✅. No official text gives the rule. It is what open-source calculators use, and it gives the keys printed for three published accounts, two of them by Algérie Poste. Those accounts have six digits at most, so the weights 10 to 13 rest on the calculators alone.
- **RIB key:** mod-97 ✅, as for any RIB.

## IBAN (Algeria)
- **24 chars:** `DZ` + 2 ISO check digits + the 20-digit RIB (BBAN).
- **Checksum:** ISO 13616 mod-97 ✅. Algeria is **not** in the official SWIFT IBAN registry → best-effort support.

## Not (yet) covered
AI (article d'imposition, no legal format), CASNOS / CACOBATPH / CNR / CNAC affiliation numbers (no public digit structure), NAA activity code, passport / permis. None of them has a public structure to validate against.
