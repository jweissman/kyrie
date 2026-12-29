import { describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import measured from '../../data/paintings/paint.json';
import seen from '../../data/paintings/seen.json';
import { CompanySitters } from '../../src/paintings/company-sitters';
import { Likeness } from '../../src/paintings/likeness';
import { LikenessWords } from '../../src/paintings/likeness-words';
import { Sitters, type Sought } from '../../src/paintings/sitters';
import { Sittings } from '../../src/paintings/sittings';
import { BgImport } from '../../scripts/bg-import';

// The sitters the owner painted for the talk page (OR-10940, DR-379): chosen before any old master for whoever they
// fit, by calling, sex and years, and never against what is said of the person. No world is drawn here: the choice
// alone, over everyone the sitters could be asked for. scripts/likeness-census.ts counts whole towns.
const ids = Object.keys(Sitters.callings);
const callings = [...new Set(Object.values(Sitters.callings).flatMap(c => [...c]))];
const ask = (role: string, more: Partial<Sought> = {}) =>
  Sitters.of({ role, sex: 'man', folk: 'human', key: `one ${role}`, ...more });
describe('a sitter for whoever they fit', () => {
  it('has every sitter looked at, with a sex, an age and callings, served in both sizes and cut out', () => {
    expect(ids.length).toBe(237);
    for (const id of ids) {
      const s = Likeness.sitter(id)!;
      expect([id, s.sex, s.age].join(' ')).toMatch(/^sitting-[\w-]+ (?:man|woman) (?:child|young|adult|old)$/);
      expect(Sitters.callings[id]!.size, id).toBeGreaterThan(4);
      for (const at of [id, `large/${id}`, `cut/${id}`]) {
        expect(existsSync(`web/reader/paintings/${at}.webp`), at).toBe(true);
      }
    }
  });
  // A company is laid out by where each looks (DR-537), and stands on one ground with its heads of one size: whoever
  // was painted from further off is of none until they are painted again.
  it('says where every sitter looks, and keeps whoever was painted from further off out of a company', () => {
    const looks = { left: 0, viewer: 0, right: 0 };
    for (const id of Object.keys(CompanySitters.stands)) { looks[Likeness.sittings[id]!.gaze]++; }
    for (const id of ids) { expect(['left', 'viewer', 'right'], id).toContain(Likeness.sittings[id]!.gaze); }
    expect(Math.min(...Object.values(looks))).toBeGreaterThan(11);
    const far = Object.entries(seen.paintings).filter(([, s]) => 'near' in s).map(([id]) => id);
    expect(far.length).toBe(18);
    expect(far.filter(id => CompanySitters.stands[id])).toEqual([]);
  });
  it('is of their calling and their sex, for every calling the sitters sit for', () => {
    for (const calling of callings) {
      for (const sex of ['man', 'woman'] as const) {
        const by = ask(calling, { sex }), words = Sitters.called({ role: calling });
        if (by) { expect([calling, Likeness.sitter(by)!.sex, words.some(w => Sitters.callings[by]!.has(w))])
          .toEqual([calling, sex, true]); }
      }
    }
  });
  it('is never against their years, their looks or their people', () => {
    // Whose they are says years of its own (a grandfather): only works are asked.
    for (const calling of callings.filter(c => !Likeness.ages[c])) {
      for (const [said, age] of [[`an old ${calling}`, 'old'], [`a young ${calling}`, 'young']] as const) {
        const by = ask(said);
        if (by) { expect([said, Likeness.sitter(by)!.age]).toEqual([said, age]); }
      }
      expect(ask(`a ${calling}, a boy of eight`), calling).toBeUndefined();
      expect(ask(`a one-eyed ${calling}`), calling).toBeUndefined();
      expect(ask(calling, { folk: 'dwarf' }), calling).toBeUndefined();
    }
    expect(ask('a moonhopper scholar')).toBeUndefined();
    expect(LikenessWords.years({ role: 'the old keeper\'s apprentice' })).toBeUndefined();
  });
  // Wat, a boy of eight on the green, had been a bald young man (OR-11571).
  it('is no child\'s where it is grown: a child is painted as a child of near their years, or by nobody (OR-12900)', () => {
    const boy = (role: string, at: { taken?: Set<string>; held?: Set<string>; near?: boolean } = {}) =>
      Likeness.of({ role, name: 'Wat', sex: 'man', key: 'wat', ...at });
    const wat = 'a boy of eight with a stick for a sword', taken = new Set<string>(), given: (string | undefined)[] = [];
    for (let i = 0; i < 4; i++) { const id = boy(wat, { taken }); given.push(id); if (id) { taken.add(id); } }
    // The small boy first, then the taller, two years older than he is; and then nobody, near or far.
    expect(given).toEqual(['charm-giver', 'fifer', undefined, undefined]);
    expect(boy(wat, { held: taken })).toBeUndefined();
    expect(boy(wat, { taken, near: true })).toBeUndefined();
    // As the boy on the road in is, by the words his meeting gives him (OR-12166: a grown man with a moustache).
    expect(boy('a boy of ten with a hare in a snare')).toBe('fifer');
    expect(Likeness.sitter(boy('a boy of fourteen, the miller\'s')!)!.age).toBe('young');
    expect(LikenessWords.childhood({ role: 'nine years old, who keeps a coal in a tin' })).toBe(9);
    expect(Likeness.of({ role: 'a Lifted boy of eleven', name: 'Ottie', key: 'ottie' })).toBe('fifer');
    expect(Likeness.of({ role: 'a child with a stub of chalk', name: 'Nettie', key: 'nettie' })).toBeUndefined();
    expect(LikenessWords.childhood({ role: 'the stoker Rudge\'s daughter, aged eight' })).toBe(8);
    // One only said to be a child is one, and one who is somebody's child is of any years.
    expect(boy('a child on a heap of iron')).toBe('charm-giver');
    expect(LikenessWords.small({ name: 'Simkin', role: 'a digger\'s child of Glenwatch, come down for the old ore' })).toBe(false);
    expect(LikenessWords.small({ name: 'the small boy', role: '' })).toBe(true);
    expect(LikenessWords.small({ name: 'Moll', role: 'the child\'s mother' })).toBe(false);
  });
  // The boy with the pipe had hung for a carter or a fisher of nearly every country, and the girls for their wives.
  it('is a child\'s for nobody grown, whatever their work, and every child\'s says their years', () => {
    const kids = [...Likeness.sitters].filter(([, s]) => s.age === 'child');
    expect(kids.filter(([, s]) => !s.years)).toEqual([]);
    expect([...Likeness.sitters].filter(([, s]) => s.years && s.age !== 'child')).toEqual([]);
    const child = new Set(kids.map(([id]) => id));
    for (const role of ['the fifer', 'a carter', 'a fisher', 'a lad from the mill', 'a stranger', 'the farmer\'s wife']) {
      for (const sex of ['man', 'woman'] as const) {
        for (let i = 0; i < 20; i++) {
          const by = Likeness.of({ role, sex, key: `${role} ${i}`, near: true });
          expect(!!by && child.has(by), `${role}: ${by}`).toBe(false);
        }
      }
    }
  });
  // The two sitters who are children: a small girl, for one of five to nine, and a taller, for one of ten to thirteen,
  // by the number their words say; and never a maid whose years nothing says, nor anybody's mother.
  it('is a child for a girl whose years are said, the one of those years, and for nobody else', () => {
    const girl = (role: string, more: Partial<Sought> = {}) => ask(role, { sex: 'woman', ...more });
    expect(girl('a girl of eight with a goose under her arm')).toBe('sitting-child');
    for (const role of ['a girl of ten or so', 'a girl of eleven, with a sandglass', 'a girl of thirteen']) {
      expect(girl(role), role).toBe('sitting-innocence');
    }
    // Where the one of her years hangs for somebody else, she is the smaller girl; then nobody, and never a grown one.
    const eleven = (taken: string[]) => Likeness.of({ role: 'a girl of eleven, with a sandglass', sex: 'woman', key: 'otty',
      taken: new Set(taken) });
    expect(girl('a girl of eleven, with a sandglass', { taken: new Set(['sitting-innocence']) })).toBeUndefined();
    expect(eleven(['sitting-innocence'])).toBe('sitting-child');
    expect(eleven(['sitting-innocence', 'sitting-child'])).toBeUndefined();
    const others = ['a goose-girl', 'a girl of fifteen', 'the scullion', 'a daughter of the house', 'a girl', 'an apprentice',
      'a companion', 'the mother of a girl of eight', 'the mother of a girl of twelve'];
    for (const role of others) {
      for (let i = 0; i < 20; i++) {
        const by = girl(role, { key: `${role} ${i}` });
        expect(by && Likeness.sitter(by)!.age, role).not.toBe('child');
      }
    }
  });
  // A calling said with a hyphen is one word: a man-at-arms had been cut short at his "at", and sat for by nobody.
  it('reads a calling of several words whole', () => {
    expect(Sitters.called({ role: 'a man-at-arms in the castellan\'s colours, set at the foot of the stair' })[0]).toBe('man-at-arms');
    expect(Sitters.called({ role: 'a master-at-arms, who teaches for 20 coin a lesson' })[0]).toBe('master-at-arms');
    expect(Sitters.called({ role: 'a steward at the hall' })[0]).toBe('steward');
  });
  it('hangs for one person of a country, and for nobody a country away while the world holds them', () => {
    const taken = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const by = ask(callings[(i * 7) % callings.length]!, { taken, key: String(i) });
      if (by) { expect(taken.has(by)).toBe(false); taken.add(by); }
    }
    expect(taken.size).toBeGreaterThan(10);
    expect(ask('smith', { held: new Set(ids) })).toBeUndefined();
  });
  it('is the same for the same person, and not one face for a town\'s innkeeper in every world', () => {
    const keepers = Array.from({ length: 12 }, (_, i) => ask('innkeeper', { key: `keeper ${i}` }));
    expect(new Set(keepers).size).toBeGreaterThan(1);
    expect(ask('innkeeper', { key: 'keeper 3' })).toBe(keepers[3]);
  });
  it('is never given by the old masters\' own choice, and is brought in under an id of its own', () => {
    for (const calling of callings.slice(0, 200)) {
      expect(ids).not.toContain(Likeness.of({ role: calling, sex: 'man', key: 'someone' }) ?? '');
    }
    expect(BgImport.id('assets/sittings/smith.png')).toBe('sitting-smith');
  });
  it('is shown cut out of the dark, and nobody else is', () => {
    for (const id of ids) { expect(Likeness.portrait(id).cut).toBe(`paintings/cut/${id}.webp`); }
    const old = [...Likeness.sitters.keys()].filter(id => !Sitters.is(id));
    expect(old.filter(id => Likeness.portrait(id).cut)).toEqual([]);
  });
  // A page sets them by their own edges (DR-548, OR-13523; the owner, 29 December: "some of the seated figures have
  // sharp discontinuities … flush with the bottom and right"), measured once from the copy.
  it('has its edges measured, for every one, and a side cut straight never left in the open unsaid', () => {
    const paint = measured.paint as Record<string, number[]>, sides = { left: 0, right: 0 };
    expect(Object.keys(paint).sort()).toEqual([...ids].sort());
    for (const id of ids) {
      const p = Likeness.portrait(id).paint!, [left, right] = paint[id]!.slice(5) as [number, number];
      expect(p.right - p.left > .3 && p.foot > .98 && p.crown < p.foot, id).toBe(true);
      // The face stands under the crown and is a face's length from it, whatever is held over the head.
      const face = Likeness.portrait(id).focus / 100 - p.crown;
      expect(face > .02 && face < .22, `${id}: ${face}`).toBe(true);
      // The side more of it is cut by lies along the page's own edge or the black; the other, where it is cut, is said.
      const l = left >= Likeness.sliver, r = right >= Likeness.sliver;
      expect(p.cut, id).toBe(l && r ? 'both' : l ? 'left' : r ? 'right' : undefined);
      if (p.cut) { expect(p.side, id).toBe(left > right ? 'left' : 'right'); }
      sides[p.side]++;
    }
    expect(Math.min(sides.left, sides.right)).toBeGreaterThan(50);
    expect([...Likeness.sitters.keys()].filter(id => !Sitters.is(id) && Likeness.portrait(id).paint)).toEqual([]);
  });
  // Whoever no sitter fits is an old master's of the years said of them, in their role or as they are met: a small grey
  // woman over her spectacles had been a girl with a guitar, and an old boatwoman a grown rogue (OR-11096).
  it('leaves nobody to an old master of other years than are said of them', () => {
    const asked = (role: string, seen: string[] = []) => Likeness.of({ role, seen, sex: 'woman', key: role })!;
    const years = (id: string) => Likeness.sitters.get(id)?.age;
    expect(years(asked("the players' prompter", ['A small grey woman sits on the tail-board with a book on her knee.'])))
      .toBe('old');
    expect(years(asked("the players' prompter"))).not.toBe('old');
    expect(years(asked('an old boatwoman playing patience at the window table'))).toBe('old');
    expect(years(asked("a girl of fourteen in a travelling cloak, the lord's ward"))).toBe('young');
  });
  // How someone greets is read for it too, less what they say themselves: the players' prompter is small and grey in
  // her greeting alone, which the casting had not been told.
  it('are told how someone is met by their greeting, less their own words', () => {
    const module = { observations: [{ about: 'hob', text: 'Hob mends a net.' }],
      entities: [{ id: 'hep_greeting', type: 'fact',
        name: "'An old man told me,' she says. A small grey woman sits sewing." }],
      initial: [{ kind: 'assert', call: { kind: 'call', name: 'greeting', args: ['hep', 'hep_greeting'] } }] };
    expect([...Sittings.seen({ module } as unknown as Parameters<typeof Sittings.seen>[0])])
      .toEqual([['hob', ['Hob mends a net.']], ['hep', ['she says. A small grey woman sits sewing.']]]);
  });
});
