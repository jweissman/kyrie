import { describe, expect, it } from 'bun:test';
import { CompanyPortraits } from '../../src/paintings/company-portraits';
import { CompanySitters } from '../../src/paintings/company-sitters';
import { Likeness } from '../../src/paintings/likeness';
import { CreationDefaults } from '../../src/creation/creation-defaults';
import { CreationFlow } from '../../src/creation/creation-flow';
import { CreationPortrait } from '../../src/creation/creation-portrait';
import { StandingCallings } from '../../src/creation/standing-callings';
import { LifeOffers } from '../../src/world/life-offers';
import { Creation } from '../../web/engine/creation';
import type { Setting } from '../../src/creation/protocol';

// The face a life sets out with is one of the owner's sitters who fit it, and another of them is a press away
// (DR-487, OR-12619): in turn, round to its own again; let go when the life is changed into one it does not fit; and
// kept with the life that sets out.
const names = { human: { she: ['Wenna'], he: ['Hamo'], they: ['Wren'] } };
const setting: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' },
  origins: [{ id: 'debt', title: 'A debt', choice: 'You owe money' }], names,
  party: [Creation.protagonist('human', 'another-face', names)] };

describe('another face for a life', () => {
  const catalog = Creation.catalog();
  const made = (calling: string, as: string) => {
    const flow = new CreationFlow(setting, catalog);
    flow.choose('calling', calling); flow.choose('presenting', as);
    return flow;
  };
  const shown = (flow: CreationFlow) => CreationPortrait.face(flow)!.id;
  it('gives each who fits in turn, its own first and round to it again', () => {
    for (const [calling, as, sex] of [['warrior', 'she', 'woman'], ['mage', 'he', 'man']] as const) {
      const flow = made(calling, as), own = shown(flow), all = CreationPortrait.faces(flow), seen = [own];
      expect(all[0]).toBe(own);
      for (let n = 1; n < all.length; n++) { CreationPortrait.next(flow); seen.push(shown(flow)); }
      expect(seen).toEqual(all);
      expect(all.length).toBeGreaterThan(3);
      const fits = (id: string) => CompanySitters.stands[id]!.includes(calling) && Likeness.sitter(id)!.sex === sex;
      expect(all.filter(id => !fits(id))).toEqual([]);
      CreationPortrait.next(flow);
      expect(shown(flow)).toBe(own);
    }
  });
  // Every face a life could be given, over every birth, calling and way of presenting creation offers (OR-13382).
  it('is a hero\'s, of the calling it follows, and of the standing it was born to where one is left', () => {
    const { heroes, standing, stands } = CompanySitters, { callings, standings } = LifeOffers.reference();
    const { low, middling, high } = standing, drawn = new Set<string>(), wrong: unknown[] = [];
    const suits: Record<string, string[]> = { commoner: [...low], hero: [...low, ...middling], aristocrat: [...high],
      prince: [...high] };
    for (const birth of standings) {
      const own = StandingCallings.own(catalog, birth);
      for (const [calling, as] of (own ? [own] : callings).flatMap(c => [[c, 'she'], [c, 'he']] as const)) {
        const flow = made(calling, as), sex = as === 'she' ? 'woman' : 'man';
        flow.choose('standing', birth);
        const fit = [...heroes].filter(id => stands[id]!.includes(calling) && Likeness.sitter(id)!.sex === sex);
        const theirs = fit.filter(id => suits[birth]!.includes(id)), all = CreationPortrait.faces(flow);
        expect([birth, calling, as, all.toSorted()]).toEqual([birth, calling, as, fit.toSorted()]);
        expect(all.slice(0, theirs.length).toSorted()).toEqual(theirs.toSorted());
        if (birth === 'hero' && theirs.length < 4) { wrong.push([calling, as, 'too few', theirs]); }
        for (const name of ['Alma', 'Bet', 'Corin', 'Dag', 'Ebb', 'Fen']) {
          flow.choose('name', name);
          const face = shown(flow);
          drawn.add(face);
          if (!(theirs.length ? theirs : fit).includes(face)) { wrong.push([birth, calling, as, name, face]); }
        }
      }
    }
    expect(wrong).toEqual([]);
    expect(drawn.size).toBeGreaterThan(50);
  });
  it('is let go when the life becomes one it does not fit, and kept while it fits', () => {
    const flow = made('warrior', 'she');
    CreationPortrait.next(flow);
    const taken = shown(flow);
    CreationPortrait.keep(flow, 'perk', taken);
    expect(shown(flow)).toBe(taken);
    flow.choose('presenting', 'he'); CreationPortrait.keep(flow, 'presenting', taken);
    expect(flow.member.likeness).toBeUndefined();
    expect(Likeness.sitter(shown(flow))!.sex).toBe('man');
  });
  it('stays the one shown beside the names whichever name is taken (the blind reader, OR-12535)', () => {
    const flow = made('ranger', 'she'), first = shown(flow);
    const moved = ['Mabel', 'Alma', 'Tilda', 'Ysolde', 'Bet'].filter(name => {
      const other = made('ranger', 'she');
      other.choose('name', name);
      return shown(other) !== first;
    });
    expect(moved.length).toBeGreaterThan(0);
    for (const name of moved) {
      const before = shown(flow);
      flow.choose('name', name); CreationPortrait.keep(flow, 'name', before);
      expect([name, shown(flow)]).toEqual([name, first]);
    }
  });
  it('is the face the company\'s page shows once it has set out', () => {
    const flow = made('cleric', 'she');
    CreationPortrait.next(flow);
    const m = flow.member, likeness = m.likeness!, name = CreationDefaults.named(m, setting);
    expect(CompanyPortraits.member({ id: 'region__party_1', name, raceId: 'human', classId: 'cleric' },
      { pronoun: 'pron_she', likeness })).toEqual(CreationPortrait.face(flow)!);
  });
  // (The owner, 29 December, DR-610: "maybe we could even have those portraits be ranked slightly higher so you're more
  // likely to see them".)
  it('is a little oftener one seen across the title, never before one who fits better, and as ever where none was', () => {
    const seen = [...CompanySitters.heroes].filter((_, i) => i % 6 === 0), lives = Array.from({ length: 300 }, (_, i) => `Life ${i}`);
    const face = (name: string, birth: string, across?: string[]) => CompanySitters.fitting({ classId: 'warrior', sex: 'man',
      key: name, born: birth, ...across ? { seen: across } : {} })[0]!;
    const of = (across?: string[]) => lives.map(name => face(name, 'aristocrat', across));
    const often = (ids: string[]) => ids.filter(id => seen.includes(id)).length;
    expect(of([])).toEqual(of());
    expect(often(of(seen))).toBeGreaterThan(often(of()) * 1.3);
    expect(often(of(seen))).toBeLessThan(lives.length * .75);
    // Those as good are the same people, whoever was seen.
    expect(new Set(of(seen))).toEqual(new Set(of()));
    const flow = made('ranger', 'she'), all = CreationPortrait.faces(flow);
    flow.seen = all.slice(3);
    expect(CreationPortrait.faces(flow).toSorted()).toEqual(all.toSorted());
    expect(CreationPortrait.faces(flow)[0]).toBe(shown(flow));
  });
});
