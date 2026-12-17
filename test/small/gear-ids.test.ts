import { describe, expect, it } from 'bun:test';
import { ModuleParser } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { Overlays } from '../../src/overlays';
import { CanonRuntime } from '../../src/canon/canon-runtime';
import { ItemOverlays } from '../../src/canon/item-overlays';
import { Canon } from '../../src/canon/canon';
import { PlayerView } from '../../src/presentation/player-view';
import { Played } from '../support/played';

// Every piece of a creature's gear has an id Kyr can read (OR-4703, P0, found by guard-1130's escape walkers: a fallen
// small foe's bow, shortbow/small, could not be taken; "Invalid predicate", its id keeping the composed kind's slash).
// The class: every kind of the catalog, and every kind its variations compose (one of each axis at most, as a kind
// takes them), gives a gear id that parses as Kyr, and no two kinds give the same one. Each of the 22,712 ids is read
// by Kyr's own rule for a name (the grammar's ident), and every fiftieth in a predicate whole (OR-8706: a predicate
// parsed for each had been 1.7 of the file's 2.8 seconds warm).
const kinds = (): string[] => {
  const out: string[] = [];
  for (const base of CanonRuntime.itemIds()) {
    let made = [base];
    for (const axis of ItemOverlays.axes) {
      const of = Object.entries(ItemOverlays.overlays).filter(([, o]) => o.axis === axis).map(([id]) => id);
      made = [...made, ...made.flatMap(k => of.map(o => `${k}/${o}`))];
    }
    out.push(...made.filter(k => k === base || Canon.item(k)));
  }
  return out;
};
describe('the gear a creature carries', () => {
  it('has an id Kyr can read, for every kind the catalog and its variations make, and no two the same', () => {
    const all = kinds(), unread: string[] = [], ids = new Map<string, string>();
    expect(all.some(k => k.includes('/'))).toBe(true);
    for (const [n, kind] of all.entries()) {
      const id = Overlays.gearId('region__s1_ud_adit_race_head_dwellers_person', kind);
      if (ModuleParser.grammar.match(id, 'ident').failed()) { unread.push(`${kind}: ${id}`); }
      if (n % 50 === 0) { try { ModuleParser.predicate(`itemKind(${id}, x)`); } catch { unread.push(`${kind}: ${id}`); } }
      if (ids.has(id) && ids.get(id) !== kind) { unread.push(`${kind} and ${ids.get(id)}: ${id}`); }
      ids.set(id, kind);
    }
    expect(unread).toEqual([]);
  });
  it('is taken from a fallen small foe, its weapon of its own size', async () => {
    const t = await Tiny.start(`
      Place yard "the yard" is room at 0, 0 outdoors.
      Person snig "Snig" at yard { Role "a goblin archer". Ancestry goblin. Calling ranger. Temperament savage. }
      Company party "You" of 1 at yard.
      Goal false.`, { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 5 }],
      horizon: ['belongings', 'inhabitants'] });
    const ids = () => PlayerView.choices(t.campaign).map(c => c.choice.id);
    await Played.perform(t.session, ids().find(i => i.startsWith('attack('))!);
    const take = ids().find(i => /^take_item\([^,]*_small,/.test(i))!;
    expect(take).toBeDefined();
    await Played.perform(t.session, take);
    expect(ids()).not.toContain(take);
  });
});
