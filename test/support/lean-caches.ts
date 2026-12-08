import { Caches } from 'kyr-lang';
import { CompiledModules } from '../../src/campaign/compiled-modules';
import { EngineHost } from '../../web/engine/engine-host';

// A spec worker starts many different worlds, and keeps little of one for the next: its caches are kept lean, so that
// the machine can run more of them at once (the lead's measure of 27 November: a spec of every seed peaked at 979 MB
// with the player's budgets, 12 MB of parsed text and 64 compiled modules, and at 691 MB with these, for 9% more time).
// A spec that measures what the player's caches keep (a cold set-out's parses, test/cold-start) asks for the player's.
export class LeanCaches {
  // parsed: the caches' one budget (Caches, OR-7971), in bytes as they hold them.
  static readonly player = { parsed: Caches.player, compiled: 64 };
  static readonly lean = { parsed: Caches.lean, compiled: 16 };
  static use(budgets: { parsed: number; compiled: number }): void {
    Caches.budget = budgets.parsed; CompiledModules.keptMost = budgets.compiled;
  }
}
LeanCaches.use(LeanCaches.lean);
// Nor does a spec worker keep its games as it goes, unless it proves keeping (EngineHost.keeps; OR-7963).
EngineHost.keeps = false;
