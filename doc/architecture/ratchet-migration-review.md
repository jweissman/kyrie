# Ratchet migration review

Measured from `origin/artifact-boundary-1204:ratchets.json` to this rebased ledger. The exact key, direction and value of every original entry are compared mechanically by `test/small/ratchet-merge.test.ts`; no key may be missing, change direction, or move against its direction.

| Family | Old keys | Ledger keys | Tighter | Unchanged | Looser |
| --- | ---: | ---: | ---: | ---: | ---: |
| `spec-horizons` | 2 | 2 | 0 | 2 | 0 |
| `world-starters` | 1 | 1 | 0 | 1 | 0 |
| `quality` | 54 | 54 | 0 | 54 | 0 |
| `quantity` | 17 | 17 | 0 | 17 | 0 |
| `contrast` | 3 | 3 | 0 | 3 | 0 |
| `speech` | 11 | 11 | 0 | 11 | 0 |
| `empty-words` | 3 | 3 | 0 | 3 | 0 |
| `canon-ports` | 5 | 5 | 0 | 5 | 0 |
| `canon-reads` | 62 | 62 | 0 | 62 | 0 |
| `layers` | 51 | 51 | 0 | 51 | 0 |
| `cycles` | 28 | 28 | 0 | 28 | 0 |
| `frame-census` | 1 | 1 | 0 | 1 | 0 |
| `knowledge-door` | 160 | 160 | 0 | 160 | 0 |
| `reads-census` | 7 | 7 | 0 | 7 | 0 |
| `clause-load` | 2 | 2 | 0 | 2 | 0 |
| `sheet-census` | 3 | 3 | 0 | 3 | 0 |
| `perk-map` | 2 | 2 | 0 | 2 | 0 |
| `kyr-writers` | 12 | 12 | 0 | 12 | 0 |
| `kyr-modern` | 65 | 65 | 0 | 65 | 0 |
| `answer-census` | 1 | 1 | 0 | 1 | 0 |
| `label-lint` | 1 | 1 | 0 | 1 | 0 |
| `subtitle-census` | 1 | 1 | 0 | 1 | 0 |
| `thread-census` | 5 | 5 | 0 | 5 | 0 |
| `repetition-census` | 5 | 5 | 0 | 5 | 0 |

Totals: 504 original keys, 504 ledger keys, 0 missing, 0 tighter, 504 unchanged, 0 looser. A falling limit keeps only its minimum, and a rising limit keeps only its maximum. Independent branches merge only the stronger value; a candidate that moves a limit in the wrong direction throws.
