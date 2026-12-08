import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { EngineHost } from '../../../web/engine/engine-host';
import type { Frame } from '../../../src/creation/protocol';
import type { PlaySession } from '../../../src/session/play-session';
import type { Battle } from '../../../src/battle';
import { AlikeLines } from '../../../src/alike-lines';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Conflict › Foes by their kind (the owner's play of
// 4 December, OR-7456: "weird to call things 'The First Beetle'… number suffixes are cleaner"), always told apart (the
// design of 8 December, its Decided §4, over the 4 December ruling that numbered them only as targets: three cards
// had read "The banshee"). Two of a band are "the rat I" and "the rat II", never "the first rat", on their cards, in
// the order, in the targets and in the telling. The engine names them (FightNames), so the page, the Spectrum and the
// terminal say the same.
const fight = async (kyr: string): Promise<Frame> => {
  const t = await Tiny.start(kyr, { horizon: ['inhabitants'], party: [{ name: 'Ilse', raceId: 'human', classId: 'warrior' }] });
  const posts: Frame[] = [], host = new EngineHost(m => { if (m.kind === 'frame') { posts.push(m.frame); } });
  (host as unknown as { session: PlaySession }).session = t.session;
  void host.handle({ kind: 'perform', command: 'attack(t__band)' });
  for (let i = 0; i < 200 && !(host as unknown as { turn?: { battle: Battle } }).turn; i++) {
    await new Promise(r => setTimeout(r, 0));
  }
  return posts.at(-1)!;
};
describe('Conflict › Foes by their kind', () => {
  it('calls each of a band by its kind, told apart by a numeral everywhere', async () => {
    const f = await fight(`
      Place cellar "the cellar" is room at 0, 0 indoors.
      Person band "the rats" at cellar { Role "rats". Species rat. Numbers 2. Level 1. Lair cellar. }
      Company party "You" of 1 at cellar.`);
    const c = f.combat!;
    expect(c.foes.map(x => x.name)).toEqual(['the rat I', 'the rat II']);
    const said = [...c.order, ...c.log, ...c.exchanges.flatMap(e => JSON.stringify(e))].join(' ');
    expect(said).not.toMatch(/\b(first|second) (rat|of)\b/i);
    const targets = c.abilities.flatMap(a => a.targets.map(t => t.name));
    expect(targets.length).toBeGreaterThan(0);
    expect([...new Set(targets)].filter(n => /rat/i.test(n))).toEqual(['the rat I', 'the rat II']);
    expect(c.order.filter(n => /rat/.test(n)).sort()).toEqual(['the rat I', 'the rat II']);
    // Several of one kind meaning the same are said once, in the plural (AlikeLines): never "The rat …" twice over.
    expect(new Set(c.coming ?? []).size).toBe((c.coming ?? []).length);
    expect(AlikeLines.said(['The banshee squares up to Naivara.', 'The banshee squares up to Naivara.']))
      .toEqual(['The banshees square up to Naivara.']);
  });
});
