import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../../src/world/world-assembler';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { Turns } from '../../src/world/turns';
import type { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';

// A country beyond a march drawn ahead while the player reads gives the loop its turns, a writer at a time, so that a
// press made meanwhile is heard between them and not behind the whole of it (OR-8500: one block of 0.4 to 0.55 s in
// the engine's worker); and it is the country a crossing draws whole, file for file.
describe('a country drawn ahead', () => {
  const beyond = (turns?: Turns) => WorldAssembler.beyond('kite', NodeBundleSource.shared, { x: 0, y: 1, exclude: [],
    first: WorldAssembler.region('kite', [0, 0]).terrain }, turns);
  const said = (d: Awaited<ReturnType<typeof beyond>>) => ({ requests: d.requests, names: d.names,
    files: [...(d.source as OverlayBundleSource).written].sort(([a], [b]) => a < b ? -1 : 1) });
  it('hears what is waiting between its writers, and is the country drawn whole', async () => {
    let turned = 0, on = true;
    const beat = () => { turned++; if (on) { setTimeout(beat, 0); } };
    setTimeout(beat, 0);
    const ahead = said(await beyond(new Turns(0)).finally(() => { on = false; }));
    // Its land, its towns, its works, each writer after them and each of its files: some 117 turns.
    expect(turned).toBeGreaterThan(40);
    expect(ahead).toEqual(said(await beyond()));
  }, 20000);
  it('gives no turn before it has held the loop long enough', async () => {
    const turns = new Turns(60_000);
    let heard = false;
    setTimeout(() => { heard = true; }, 0);
    const parts = function* (): Generator<void, number> { for (let i = 0; i < 9; i++) { yield; } return 9; };
    expect([await turns.through(parts()), heard, Turns.whole(parts())]).toEqual([9, false, 9]);
  });
});
