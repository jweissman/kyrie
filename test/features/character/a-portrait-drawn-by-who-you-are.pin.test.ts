import { describe, expect, it } from 'bun:test';
import { CompanyPortraits } from '../../../src/paintings/company-portraits';
import { CompanySitters } from '../../../src/paintings/company-sitters';
import { Likeness } from '../../../src/paintings/likeness';
import { CreationFlow } from '../../../src/creation/creation-flow';
import { CreationPortrait } from '../../../src/creation/creation-portrait';
import { Creation } from '../../../web/engine/creation';
import { CreationDefaults } from '../../../src/creation/creation-defaults';
import type { Setting } from '../../../src/creation/protocol';

// Where a people has several portraits of one calling and presentation (humans, elves and dwarves: the owner's sheets
// of 29 November), the one a character has is drawn by who they are: the one whose id, with their name, hashes highest.
// It is the same in every session and every save, in whatever order the manifest lists them, and a portrait painted
// later takes someone's place only where it would be drawn over theirs; the life made at creation sets out in the face
// creation showed it.
const names = { human: { she: ['Wenna'], he: ['Hamo'], they: ['Wren'] } };
const setting: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' },
  origins: [{ id: 'debt', title: 'A debt', choice: 'You owe money' }], names,
  party: [Creation.protagonist('human', 'portrait-drawn', names)] };

describe('a portrait drawn by who you are', () => {
  const fit = CompanyPortraits.usable.filter(p => p.class === 'warrior' && p.ancestry === 'human' && p.presentation === 'man');
  const keys = Array.from({ length: 60 }, (_, i) => `Hamo ${i}`);
  it('is the same for the same name, whatever the order of the paintings, and spread among them', () => {
    expect(fit.length).toBeGreaterThan(1);
    const drawn = keys.map(k => CompanyPortraits.draw(fit, k)!.id);
    expect(keys.map(k => CompanyPortraits.draw([...fit].reverse(), k)!.id)).toEqual(drawn);
    expect(new Set(drawn).size).toBe(fit.length);
  });
  it('keeps everyone\'s portrait when one is painted later, but whoever it is drawn for', () => {
    const before = fit.slice(1), later = fit[0]!;
    for (const k of keys) {
      const was = CompanyPortraits.draw(before, k)!, now = CompanyPortraits.draw(fit, k)!;
      expect([k, now.id === was.id || now.id === later.id]).toEqual([k, true]);
    }
  });
  it('sets out in the face creation showed', () => {
    const flow = new CreationFlow(setting, Creation.catalog());
    flow.choose('calling', 'warrior');
    flow.choose('presenting', 'he');
    // One of the owner's sitters who could be a warrior, and a man (DR-487).
    const face = CreationPortrait.face(flow)!, m = flow.member;
    expect([CompanySitters.stands.get(face.id)?.includes('warrior'), Likeness.sitter(face.id)?.sex]).toEqual([true, 'man']);
    // The company's page draws the member by the name they set out with and the words the world says them in.
    const name = CreationDefaults.named(m, setting);
    expect(CompanyPortraits.member({ id: 'region__party_1', name, raceId: 'human', classId: 'warrior' },
      { pronoun: 'pron_he' })).toEqual(face);
  });
});
