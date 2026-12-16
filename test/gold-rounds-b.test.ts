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
// (GoldRounds.stalls). On pufopude and s1; CI's suite and the night's (about fifteen seconds a life).
describe('an aim across the hex with no map carried', () => {
  for (const seed of ['pufopude', 's1']) {
    it(`leads to the map in the first town and sets out (${seed})`, async () => {
      const r = await GoldRounds.mapless({ seed, standing: 'commoner', calling: '' });
      expect({ work: !!r.work, mapped: r.mapped >= 0, set: r.set, breaches: r.breaches }, r.log.join('\n'))
        .toEqual({ work: true, mapped: true, set: true, breaches: [] });
    }, 300000);
  }
});
