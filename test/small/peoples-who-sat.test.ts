import { afterEach, describe, expect, it } from 'bun:test';
import { CompanyPortraits } from '../../src/paintings/company-portraits';
import { CompanySitters } from '../../src/paintings/company-sitters';
import { Likeness } from '../../src/paintings/likeness';
import { CreationFlow } from '../../src/creation/creation-flow';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import type { Region } from '../../src/world/region-writer';
import { Creation } from '../../web/engine/creation';
import type { Setting } from '../../src/creation/protocol';

// A people nobody has sat for is not offered (DR-487, OR-12854): the worlds rain, wren and s8 had begun a life as a
// dwarf, and every world but the reference game's had asked which of the peoples it was of. The peoples offered are
// read from the sitters' own records, so that one of another people who sits is all it takes.
const country = { settlements: [] } as unknown as Region;
const names = { human: { she: ['Wenna'], he: ['Hamo'], they: ['Wren'] }, dwarf: { she: ['Diesa'], he: ['Eberk'], they: ['Kildrak'] } };
const flow = (people: string) => new CreationFlow({ title: 'Streamtown', generated: true, pitch: { heading: '', text: '' },
  origins: [{ id: 'debt', title: 'A debt', choice: 'You owe money' }], names,
  offers: ReferenceSettlement.offers(country) as Setting['offers'],
  party: [Creation.protagonist(people, 'rain', names)] }, Creation.catalog());
const asked = (f: CreationFlow) => f.steps().find(s => s.id === 'you')?.cards.map(c => c.id);

describe('the peoples a life may be of', () => {
  const sat = Likeness.sittings['sitting-hector']!;
  afterEach(() => { delete sat.people; });
  it('are those somebody has sat for, and are not asked where there is one', () => {
    expect([...CompanySitters.peoples]).toEqual(['human']);
    const dwarf = flow('dwarf');
    expect([asked(dwarf), dwarf.member.raceId, dwarf.member.name]).toEqual([undefined, 'human', 'Wenna']);
  });
  it('are one more on the day one of another people sits, and nobody else is painted as them', () => {
    sat.people = 'dwarf';
    expect(asked(flow('dwarf'))?.sort()).toEqual(['dwarf', 'human']);
    expect(flow('dwarf').member.raceId).toBe('dwarf');
    const face = (raceId: string, n: number) => CompanyPortraits.member({ id: `m${n}`, name: `Kin ${n}`, raceId, classId: 'warrior' },
      { pronoun: n % 2 ? 'pron_she' : 'pron_he' })!.id;
    expect([face('dwarf', 0), face('dwarf', 1)]).toEqual(['sitting-hector', 'sitting-hector']);
    for (let n = 0; n < 60; n++) { expect(face('human', n)).not.toBe('sitting-hector'); }
  });
  // An authored life of another people plays on in the portrait of its own people (play --as, a kept game, the play
  // service's character), and a child who comes along stays the child they were met as.
  it('leave a life written as another its own people\'s portrait', () => {
    const met = (raceId: string, likeness?: string) => CompanyPortraits.member({ id: 'm', name: 'Gesk', raceId,
      classId: 'warrior' }, { pronoun: 'pron_he', ...likeness ? { likeness } : {} })?.id;
    expect(met('lizardfolk')).toMatch(/lizardfolk/);
    expect(met('human', 'fifer')).toBeUndefined();
    expect(met('elf', 'fifer')).toBeUndefined();
  });
});
