import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Offers } from '../../src/presentation/offer';
import type { Candidate } from '../../src/presentation/promotion';
import type { Promoted } from '../../src/presentation/glance-types';
import { TerminalDoable } from '../../src/cli/terminal-doable';
import { PlayerView } from '../../src/presentation/player-view';
import { SceneModel } from '../../src/presentation/scene';
import { Doable } from '../../src/presentation/doable';

// Four promoted, everywhere, and the same four in both clients (the owner, 14 November: TB-01, TB-02): where a scene
// has four or more choices with a reason to be led it offers four, each a different kind of act, and keeps every other
// in the rest; where it has fewer it offers those and invents none (AT-01: the four had been filled to four with any
// legal act of a kind not yet shown, a reasonless wait or way among them, which this spec had pinned); and the
// terminal leads with the very four the engine offers. A yard with a well, a dog, a carter, a gate and a door, and a
// bare loft.
const yard = `
  Place yard "the yard" is room outdoors.
  Place lane "the lane" is room outdoors.
  Place kitchen "the kitchen" is room.
  Passage gate "the yard gate" is path between yard and lane.
  Passage door "the back door" is path between yard and kitchen.
  Thing well "the well" at yard { State full "The well is full.". Change draw "Draw a bucket" from full to full. }
  Person dog "Fly" at yard { Role "the yard dog". Species dog. Peaceable. }
  Person wat "Wat" at yard { Role "the carter". Ancestry human. Peaceable. Pronouns he. }
  Company party "You" of 1 at yard.`;
describe('the scene\'s offer', () => {
  it('is what has a reason, every other kept, the terminal leading with the same', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing', 'services'] }), offer = t.glance.offer!;
    // Only the well has a reason here (the place's own act), and the ways are the glance's own (Glance.ways); the dog
    // and the carter have none.
    expect(offer.primary.map(o => o.choice)).toEqual(['t__well#look', ...t.glance.ways]);
        const legal = new Set(PlayerView.choices(t.campaign).map(r => r.choice.id));
    // The rest keeps what is not among the four, and nothing is offered twice.
    const all = [...offer.primary, ...offer.rest].map(o => o.choice);
    expect(new Set(all).size).toBe(all.length);
    expect(offer.rest.length).toBeGreaterThan(0);
    // The terminal's four are the engine's, each a command the company can do now, or an opener whose rows are (TB-12).
    const led = TerminalDoable.led(t.glance, t.screen), rows = Doable.flat(Doable.of(t.glance, t.screen));
    const opens = (id: string) => rows.find(r => r.id === id)?.opens?.every(k => !k.does || legal.has(k.does));
    expect(led).toHaveLength(offer.primary.length);
    const ordinary = rows.filter(r => r.step);
    expect(ordinary.map(r => r.to).sort()).toEqual(['t__kitchen', 't__lane']);
    expect(led.filter(id => !legal.has(id) && !id.startsWith('travel:') && !opens(id))).toEqual([]);
  });
  it('names an animal’s acts by schema even if another act uses the old words', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing', 'services'] });
    const acts = ['lead', 'part_ways', 'send_off', 'examine'].map((does, i) => ({
      key: does, command: does, does, label: i === 3 ? 'Ask her to come with you' : 'Other words'
    }));
    const scene = SceneModel.build({ ...t.screen, people: [{ id: 'fly', kind: 'animal', name: 'Fly', acts }] });
    expect(scene.subjects.find(s => s.id === 'fly')?.choices.map(c => c.label))
      .toEqual(['Lead along', 'Let go', 'Leave be', 'Ask her to come with you']);
  });
  it('keeps the company\'s own gear behind what can be done here in the rest, whatever order they came in (TP-06)', () => {
    const c = (choice: string, kind: Candidate['kind'], order: number): Candidate =>
      ({ choice, label: choice, command: choice, kind, whys: kind === 'other' ? [] : ['own'], order, marks: [] });
    // The four are filled first, each of a kind, never with the company's upkeep; the rest is ranked, upkeep last.
    const cands = [c('drop', 'other', 0), c('pack', 'other', 1), c('pull', 'act', 2), c('look', 'search', 3),
      c('lane', 'way', 4), c('nap', 'wait', 5), c('ask', 'talk', 9), c('tell', 'talk', 10)];
    const offer = Offers.scene([], [], cands);
    expect(offer.primary.map(o => o.choice)).toEqual(['pull', 'look', 'lane', 'nap']);
    expect(offer.rest.map(o => o.choice)).toEqual(['ask', 'tell', 'drop', 'pack']);
  });
  // Rule 5 (doc/design/menu-items.md): one danger risked and one fight among the four, whoever goes first and whichever
  // band it is, the aim's own of two; the others in the rest (28 December: a lit switch had been risked twice).
  it('holds one risk and one fight among the four while there is anything else to do', () => {
    const c = (choice: string, kind: Candidate['kind'], order: number, does?: string): Candidate =>
      ({ choice, label: choice, command: choice, kind, whys: ['own'], order, marks: [], ...does ? { does } : {} });
    const cands = [c('hounds', 'attack', 0), c('charge', 'attack', 1), c('risk_sibyl', 'way', 2, 'risk'),
      c('risk_benet', 'way', 3, 'risk'), c('look', 'act', 4), c('back', 'way', 5)];
    const filled = Offers.scene([], [], cands);
    expect(filled.primary.map(o => o.choice)).toEqual(['hounds', 'risk_sibyl', 'look', 'back']);
    expect(filled.rest.map(o => o.choice).sort()).toEqual(['charge', 'risk_benet']);
    const led = (choice: string, continues?: true): Promoted => ({ choice, command: choice, label: choice,
      aspects: [], marks: [], whys: ['own'], ...continues ? { continues } : {} }) as never;
    const gold = Offers.scene([led('hounds'), led('charge', true)], [], cands).primary.map(o => o.choice);
    expect(gold.filter(x => ['hounds', 'charge'].includes(x))).toEqual(['charge']);
  });
  // Where there is less, what there is, and nothing made up; one wait among the four while there is anything else to
  // do, its other lengths the Wait lens's ("Wait" beside "Wait an hour" was one choice told twice: M22's review).
  it('offers what there is where there is less, nothing made up, and one wait beside the rest', async () => {
    const t = await Tiny.start(`Place loft "the loft" is room. Company party "You" of 1 at loft.`, { horizon: ['probing', 'services'] });
    const offer = t.glance.offer!, legal = PlayerView.choices(t.campaign).length;
    expect(offer.primary.length).toBeGreaterThan(0);
    expect(offer.primary.length).toBeLessThanOrEqual(Math.min(4, legal));
    expect(offer.primary.length + offer.rest.length).toBeLessThanOrEqual(legal);
    expect(offer.primary.filter(o => o.type === 'wait').length).toBe(1);
  });
  // Four waits side by side had been a whole menu, where a place gone through held nothing else to do.
  it('offers one wait where waiting is all there is to do, the one until something changes, the others in the rest', () => {
    const c = (choice: string, order: number): Candidate =>
      ({ choice, label: choice, command: choice, kind: 'wait', whys: [], order, marks: [], does: choice });
    const offer = Offers.scene([], [], [c('wait', 0), c('wait_hour', 1), c('wait_for_dark', 2), c('wait_watch', 3)]);
    expect(offer.primary.map(o => o.choice)).toEqual(['wait_watch']);
    expect(offer.rest.map(o => o.choice)).toEqual(['wait', 'wait_hour', 'wait_for_dark']);
  });
});
