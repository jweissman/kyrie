import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Tiny } from '../../support/tiny';
import { EngineHost } from '../../../web/engine/engine-host';
import type { Frame } from '../../../src/creation/protocol';
import type { PlaySession } from '../../../src/session/play-session';
import type { Battle } from '../../../src/battle';
import { RoundsTold } from '../../../src/ui/rounds-told';
import { Emblems } from '../../../src/presentation/emblems';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Conflict › The fight's head (the owner's play of 4
// December, OR-7457: the fight page's head said "A Fight", and its only icon was "an inscrutable red square"). The
// engine names the head for every client: a sword and the round in words, "Round one" (CombatScreen.head); and the
// fight page draws no red that is not an Atlas indicator on a row: no ember diamond, no red ground, no foe's card
// edged or its bar filled in red.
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
describe('Conflict › The fight\'s head', () => {
  it('is a sword and the round in words, and the fight page draws no red of its own', async () => {
    const f = await fight(`
      Place cellar "the cellar" is room at 0, 0 indoors.
      Person band "the rats" at cellar { Role "rats". Species rat. Numbers 2. Level 1. Lair cellar. }
      Company party "You" of 1 at cellar.`);
    expect(f.combat!.head).toEqual({ emblem: 'fight', title: 'Round one' });
    expect(Emblems.has('fight')).toBe(true);
    expect(RoundsTold.head(3).title).toBe('Round three');
    const css = readFileSync('web/reader/fight.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css.match(/[^\n]*(--ember|255, 107, 69)[^\n]*/g) ?? []).toEqual([]);
  });
});
