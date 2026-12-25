import { describe, expect, it } from 'bun:test';
import { GoldRounds } from './support/gold-rounds';

// The gold over twenty lives, the second ten (test/gold-rounds.test.ts holds the first ten and why they are apart).
describe('the gold over twenty lives, the second ten', () => {
  it('never goes round between two places, nor stops without a word', async () => {
    const found: string[] = [];
    for (let i = 10; i < 20; i++) {
      const r = await GoldRounds.walk(i, 80);
      found.push(...r.rounds.map(x => `${r.life}: ${x}`), ...r.stopped ? [`${r.life}: ${r.stopped}`] : [],
        ...r.breaches.map(x => `${r.life}: ${x}`));
    }
    expect(found).toEqual([]);
  }, 900000);
});

// The gold never ends at "no map" (OR-8852; the owner's play of 19 December, night, on pufopude: "I got told to go
// climb a tower at cloudtower ... but there's no map, so I can't go. Golden path still seems to peter out"). A
// commoner's life (the owner's was a thief, before OR-8850) begun as creation begins it, the opening walked by the
// page's leads alone (HonestPlayer), then told of a work across the hex (a harness's reach: the word the priest or the
// innkeeper tells) and its aim followed. With no map carried, the gold leads to the map in the first town (asked after
// at the inn, bought of the surveyor up the outside stair: MapEarned.sought), and then sets out across the country
// (the map's ways). Every turn keeps the gold's contract (GoldRounds.breach) and no frontier stands unmoved
// (GoldRounds.stalls). On pufopude and s1; CI's suite and the night's (about fifteen seconds a life). Told that what
// keeps the tower wants more seasoning than a commoner has, pufopude's goes over the woods above the town first, find
// by find (Explore: OR-8560), and sets out the next morning. Hers is the life it was found on, begun in the oubliette
// for the dead man's map; s1's begins on the road, as a new life does (DR-376). Begun on the road, pufopude's is led
// between the town and the woods for the aims held, and has no map in sixty moves (OR-10869, open).
describe('an aim across the hex with no map carried', () => {
  for (const life of [{ seed: 'pufopude', reason: 'map', opening: 'oubliette' }, { seed: 's1' }] as const) {
    it(`leads to the map in the first town and sets out (${life.seed})`, async () => {
      const r = await GoldRounds.mapless({ ...life, standing: 'commoner', calling: '' });
      expect({ work: !!r.work, mapped: r.mapped >= 0, set: r.set, breaches: r.breaches }, r.log.join('\n'))
        .toEqual({ work: true, mapped: true, set: true, breaches: [] });
    }, 300000);
  }
});

// And on past setting out, into the tower (OR-8980; the same play: "there is _not_ a tower there"). On pufopude the
// work is Cloudtower, its broken stair to the door wanting climbing or a coil of rope, which a commoner has not got:
// at its foot the need is said with who sells what meets it, and the gold goes back across the country to
// Streamvillage's store (AimMeans: its shop known, never entered), buys the iron spikes, and goes back and in.
// Before, the foot said "Nothing here bears on your aim now" and the gold wandered the fells. What keeps the tower
// is far beyond a lone commoner: that is said before the journey is led, what the town has to do leads first, and
// within, the way up to it is not led (OR-10761; it had been, to the ring-room).
// In at move 136 of 160 (24 December): what is nearer leads, and the woods above the town have finds in them now
// (OR-8560). A hundred of 176 had been between the store and the stones, two aims held leading to each other; a journey
// for an aim only held is led once now until something happens (OR-10869), and the bound came down from 200.
// The life it was found on, begun in the oubliette for the dead man's map, with the coin and the company it comes out
// with: one begun on the road alone has neither, and is led to earn them first (OR-10869, where that goes round).
describe('an aim at a tower whose way in wants what the company has not got', () => {
  it('leads to whoever sells it and on in, what keeps it told of first (pufopude)', async () => {
    const r = await GoldRounds.mapless({ seed: 'pufopude', standing: 'commoner', calling: '', reason: 'map',
      opening: 'oubliette' }, 'in');
    expect({ work: r.work, within: r.within >= 0, far: r.far, breaches: r.breaches }, r.log.join('\n'))
      .toEqual({ work: 'region__w1_sought', within: true, far: true, breaches: [] });
  }, 300000);
});
