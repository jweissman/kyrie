import { describe, expect, it } from 'bun:test';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import { Yard } from '../../src/autoplay/yard';
import { Sparring } from '../../src/autoplay/sparring';
import type { Creature } from '../../src/creature';

// The yard (the owner, 1 December: "people love configuring their little war machine"): a build climbs a ladder of
// fights of rising danger, and what it shows is said back. The feedback loop: change a weapon or an armour, spar again,
// and the machine read is a different one, each difference in the reading traceable to the change, never to the dice
// (every fight is seeded by its rung and trial alone).
const catalog = ItemCatalog.canon, content = new Content('yard-spec');
const base = content.createCreature(catalog, 'pc', { raceId: 'human', classId: 'warrior', level: 3 });
const equip = (c: Creature, id: string, slot: 'weapon' | 'armor'): Creature => ({ ...c, state: { ...c.state,
  inventory: [...(c.state.inventory ?? []).filter(i => !(i.equipped && catalog.get(i.definition)[slot])),
    { id: `pc__${id}`, definition: id, equipped: true }] } });
describe('the yard', () => {
  it('reads the same build the same way every time, and the whole ladder fast', () => {
    const first = Yard.read(catalog, [base]), again = Yard.read(catalog, [base]);
    expect(Sparring.words(again, 'Levan')).toBe(Sparring.words(first, 'Levan'));
    expect({ ...again, ms: 0 }).toEqual({ ...first, ms: 0 });
    // Headless, warm: the browser's target is the whole ladder under 300 ms (fewer trials before slower).
    expect(again.ms).toBeLessThan(1500);
    // Three sentences at most: where it stands, how a win goes, what it is weak to.
    expect(Sparring.words(first, 'Levan').split(/(?<=\.) /).length).toBeLessThanOrEqual(3);
  });
  it('reads a dagger as thrusts where the sword had been cuts, and nothing else of the change', () => {
    const sword = Yard.read(catalog, [base]), dagger = Yard.read(catalog, [equip(base, 'dagger', 'weapon')]);
    const most = (by: Record<string, number>) => Object.entries(by).sort((a, b) => b[1] - a[1])[0]?.[0];
    expect([most(sword.dealt), most(dagger.dealt)]).toEqual([catalog.get('longsword').weapon!.type,
      catalog.get('dagger').weapon!.type]);
    expect(Sparring.words(sword, 'Levan')).toContain('cuts');
    expect(Sparring.words(dagger, 'Levan')).toContain('mostly by thrusts');
  });
  // Over the yard's own seeds and two others (the same rungs, other dice): with each fight's draws keyed by who draws
  // them (OR-6302), a change reads as itself. Plate is harder to strike and no lower on the ladder, and says so; a
  // perk's +2 to act first has the company act first more often and costs it no rung. (Before the draws were keyed,
  // a Tactician had read a rung lower than the same build without it.)
  it('reads plate as harder to strike and a quicker build as quicker, no lower on the ladder, under any seeds', () => {
    // Late is read from each fight's first round alone, a dozen fights a ladder, and a +2 flips the order of one
    // fight in ten: on one ladder of three it can flip none (rising-s2 under the SRD's modifier, srd-b-1224: 0.38
    // and 0.38). So each ladder is never later, and over the three it is quicker.
    const quick = { ...base, traits: [...base.traits ?? [], 'tactician'] }, lates: [number, number][] = [];
    for (const ladder of [Yard.rising, { id: 'rising-s1', rungs: Yard.rising.rungs },
      { id: 'rising-s2', rungs: Yard.rising.rungs }]) {
      const mail = Yard.read(catalog, [base], ladder), plate = Yard.read(catalog, [equip(base, 'plate', 'armor')], ladder);
      const quicker = Yard.read(catalog, [quick], ladder);
      expect({ ladder: ladder.id, struck: plate.struck < mail.struck, stands: plate.stands >= mail.stands })
        .toEqual({ ladder: ladder.id, struck: true, stands: true });
      expect({ ladder: ladder.id, late: quicker.late <= mail.late, stands: quicker.stands >= mail.stands })
        .toEqual({ ladder: ladder.id, late: true, stands: true });
      lates.push([quicker.late, mail.late]);
    }
    expect(lates.reduce((n, [q]) => n + q, 0)).toBeLessThan(lates.reduce((n, [, m]) => n + m, 0));
    // And the reading says the difference (whether plate crosses "hard to strike", a fifth of blows landing, is the
    // dice's: 0.13 to 0.29 of them over eight seeds, mail 0.28 to 0.38).
    const [mail, plate] = [Yard.read(catalog, [base]), Yard.read(catalog, [equip(base, 'plate', 'armor')])];
    expect(Sparring.words(plate, 'Levan')).not.toBe(Sparring.words(mail, 'Levan'));
  });
  it('climbs any ladder it is given: a named run of seeded fights, read by its own rungs', () => {
    const arena = { id: 'arena', rungs: [{ id: 'one', kind: 'wolf', level: 1, count: 1, says: 'a wolf' },
      { id: 'two', kind: 'owlbear', level: 4, count: 1, says: 'an owlbear' }] };
    const r = Yard.read(catalog, [base], arena);
    expect(r.ladder.id).toBe('arena');
    expect(r.won.length).toBeLessThanOrEqual(2);
    expect(Sparring.words(r, 'Levan')).toMatch(/a wolf|an owlbear/);
  });
  it('reads a build without armour as easily struck, and one that stands nowhere as such', () => {
    const bare = { ...base, state: { ...base.state, inventory: (base.state.inventory ?? [])
      .filter(i => !(i.equipped && catalog.get(i.definition).armor)) } };
    expect(Yard.read(catalog, [bare]).weaknesses).toContain('soft');
    expect(Sparring.words({ ...Yard.read(catalog, [base]), stands: -1 }, 'Levan')).toMatch(/^Levan stops/);
  });
});
