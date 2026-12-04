import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Progression } from '../../src/campaign/progression';
import { CreatureStore } from '../../src/creature-store';
import { SeenThrough } from '../../src/presentation/seen-through';
import { Promotion } from '../../src/presentation/promotion';
import type { Campaign } from '../../src/campaign/campaign';
import type { CombatEvent } from '../../src/model';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import type { World } from 'kyr-lang';

// AR-05's seen-through and outcome words: what the company saw through is the experience event's own field (seen, set
// by Progression where it is granted), and the record of what it saw through (SeenThrough: the Book's "Seen through")
// reads it, not the detail's words ("experience: the fever, seen through"); a led row's note that says only that it is
// the aim's is the engine's field (Promoted.aimSaid), not the page's match of "your aim"; and the log's notes are drawn
// as the narrator wrote them, with no prefix rewritten.
const campaign = (combat: CombatEvent[]) => ({ history: [{ elapsed: 0, combat }] }) as unknown as Campaign;

describe('what was seen through, typed', () => {
  it('is said by the gain the engine grants for it, and kept by its name', () => {
    const aud = new Content('seen-typed').createCreature(ItemCatalog.canon, 'aud', { raceId: 'human', classId: 'warrior' });
    const store = new CreatureStore(ItemCatalog.canon, [aud]), events: CombatEvent[] = [];
    const definition = { actors: [], installations: [{ id: 'fever', name: 'The fever', experience: 300, goal: {} }] };
    Progression.resolutions({ test: () => true, relates: () => false } as unknown as World, definition as never, {},
      { elapsed: 0, store, party: [aud.id], events, own: true });
    const gain = events.find(e => e.type === 'gain');
    expect(gain && 'seen' in gain ? gain.seen : undefined).toBe('the fever');
    expect(SeenThrough.of(campaign(events)).map(s => s.split(' — ')[0])).toEqual(['The fever']);
  });
  it('reads nothing seen through out of a gain\'s words (mutation-checked)', () => {
    const said: CombatEvent = { type: 'gain', turn: 0, actor: 'a', target: 'a', amount: 300,
      detail: 'experience: the fever, seen through' };
    expect(SeenThrough.of(campaign([said]))).toEqual([]);
    expect(SeenThrough.of(campaign([{ ...said, seen: 'the fever' }])).length).toBe(1);
  });
  it('says a note is only the aim\'s by the engine\'s own words for it, which the page no longer matches', () => {
    expect([...Promotion.aimWords].sort()).toEqual(['toward your aim', 'where your aim is', 'your aim']);
    const page = ['stage/glance.tsx', 'sheet.tsx'].map(f => readFileSync(join(import.meta.dir, '../../web/reader', f),
      'utf8')).join('\n');
    for (const gone of ['aimWords', 'In the journal']) { expect(page).not.toContain(gone); }
    expect(readFileSync(join(import.meta.dir, '../../src/presentation/seen-through.ts'), 'utf8')).not.toContain('.exec(');
  });
});
