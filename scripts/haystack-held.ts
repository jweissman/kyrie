import '../src/boot/preload';
import { readFileSync } from 'node:fs';
import { HeldNumbers } from './held-numbers';
import { Ratchets } from './ratchet-ledger';

// The cheap held numbers for haystack, as a provider's manifest and by one command (.haystack [provider.held],
// OR-14095): `hs verify` judges them beside our own specs, which decide.
if (import.meta.main) {
  const ratchets = HeldNumbers.beside(HeldNumbers.read(), Ratchets.read('ratchets.json'), readFileSync('ratchets.json', 'utf8'));
  const revision = Bun.spawnSync(['git', 'rev-parse', 'HEAD']).stdout.toString().trim();
  console.log(JSON.stringify({ schema: 1, revision, ratchets }));
}
