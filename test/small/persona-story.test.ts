import { describe, expect, it } from 'bun:test';
import { VoiceWords } from 'kyr-lang';
import { PersonaStory, type Seen } from '../../src/presentation/persona-story';
import { CharacterSheets } from '../../src/presentation/character-sheet';
import { Persona } from '../../src/ports/persona';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import { PeopleTold } from '../../scripts/people-told';

// Who somebody is, told by what stands out in them (DR-415; the owner, 25 December: "The most damning thing is how
// repetitious the character descriptions are"; OR-11310): something seen first, then what three of their words have
// them do, none of them a word at the middle; every word they have kept beside it, for their sheet.
const plain = (): Record<string, number> => Object.fromEntries(Persona.order.map((a, i) => [a, 3 + i % 2]));
const seen: Seen = { trade: 'thatcher', worn: 'ring mail', hand: 'axe', kind: 'dwarf warrior' };
const told = (words: Record<string, number>, at = seen, name = 'Tilda', pronouns = 'she') =>
  PersonaStory.of(name, pronouns, { ...plain(), ...words }, at);
const callings = ['warrior', 'thief', 'mage', 'cleric', 'ranger', 'bard'];
// Eight people of each of twelve countries, each told as their page tells them.
const people = () => Array.from({ length: 12 }, (_, s) => Array.from({ length: 8 }, (_x, i) => {
  const c = new Content(`s${s}`).createCreature(ItemCatalog.canon, `p${i}`,
    { raceId: 'human', classId: callings[(i * 5 + s) % 6]!, ...i % 3 ? { backgroundId: i % 2 ? 'sage' : 'acolyte' } : {} });
  return { name: c.name, told: CharacterSheets.told(ItemCatalog.canon, c, Persona.unpack(c.persona!),
    { pronouns: ['she', 'he', 'they'][i % 3]! }).told };
}));

describe('somebody told by what stands out in them', () => {
  const lives = people();
  it('tells the three words farthest from the middle by a thing they do, an end before the rest, and no other', () => {
    const words = { valor: 1, faith: 6, wit: 5, wealth: 1, sway: 6 }, t = told(words).told;
    const lines = (a: string, v: number) => Persona.of.telling[`${a}+${v}`]!
      .map(l => VoiceWords.render(l, { actor: 'Tilda', pronoun: 'she' }));
    for (const [a, v] of [['valor', 1], ['faith', 6], ['wit', 5]] as const) {
      expect(lines(a, v).some(l => t.includes(l))).toBe(true);
    }
    expect(PersonaStory.farthest({ ...plain(), ...words }, 'k').slice(0, 2).sort()).toEqual(['faith', 'valor']);
    expect(PersonaStory.farthest({ ...plain(), ...words }, 'k')).toHaveLength(3);
  });
  it('says something seen of them first, and only what can be seen', () => {
    const of = (at: Seen) => told({ valor: 5, wit: 2, faith: 5 }, at).told.split('. ')[0]!;
    expect(of(seen)).toMatch(/thatcher|ring mail|axe/);
    expect(of({ kind: 'dwarf warrior', hand: 'axe' })).toMatch(/\baxe\b/);
    expect(of({ kind: 'elf mage' })).toMatch(/elf mage|unarmed|plain clothes|no weapon/);
    expect(of({})).toMatch(/unarmed|plain clothes|no weapon/);
  });
  it('turns once at most, and only where one thing is well said of them and the next ill', () => {
    expect(told({ valor: 5, faith: 2 }).like).toMatch(/^Tilda .+, and she /);
    expect(told({ valor: 5, demeanor: 1 }).like).toMatch(/^Tilda .+, but she /);
    for (const p of lives.flat()) { expect(p.told.match(/\bbut\b/gi)?.length ?? 0).toBeLessThanOrEqual(1); }
  });
  it('is the same whatever they are called, and agrees with who they are', () => {
    const words = { valor: 5, resolve: 2, integrity: 6 }, tilda = told(words).told;
    expect(told(words, seen, 'Bram').told).toBe(tilda.replaceAll('Tilda', 'Bram'));
    expect(told({ valor: 1, vigor: 5 }, seen, 'Tilda', 'they').like)
      .toMatch(/^Tilda jumps at a dropped spoon, but they (wake|walk|shrug) /);
    const plainer: Record<string, number>[] = [{}, { valor: 5 }, { valor: 5, wit: 2 }];
    for (const few of plainer) {
      const p = told(few);
      expect(`${p.told} ${p.like}`).not.toMatch(/undefined|\{|\[/);
      expect(p.like).toStartWith('Tilda ');
    }
  });
  it('is told unlike the others of one life', () => {
    const all = lives.map(l => PeopleTold.alike(l)), mean = (of: 'words' | 'sentences') =>
      all.reduce((n, a) => n + a[of], 0) / all.length;
    // The four fixed sentences had shared 0.42 of their words, and more than half of their sentences were built alike.
    expect(mean('words')).toBeLessThan(0.16);
    expect(mean('sentences')).toBeLessThan(0.12);
  });
  // Edwy had "not been ill a day in his life" beside Tilda, who had not in hers (careful-reader-v3-13, P108; OR-12761).
  it('is told apart from the others of the company: by another line of the same word, else by their next word', () => {
    const [one, two] = [{ ...plain(), vigor: 6, valor: 5 }, { ...plain(), vigor: 6, faith: 5, wit: 2 }];
    const apart = PersonaStory.apart([one]), ill = Persona.of.telling['vigor+6']![0]!;
    expect(apart.has(ill)).toBe(true);
    const of = (at: Seen) => PersonaStory.of('Edwy', 'he', two, at).told;
    expect(of(seen)).toContain('not been ill a day in his life');
    expect(of({ ...seen, apart })).not.toContain('ill a day');
    expect(of({ ...seen, apart })).not.toMatch(/undefined|\{|\[/);
    // With nothing else that stands out in them, they are told by it all the same.
    expect(PersonaStory.of('Edwy', 'he', { ...plain(), vigor: 6 }, { ...seen, apart }).told).toContain('ill a day');
  });
  it('has every scale of six words, no word on two, each judged, and a line for each end of every word it tells', () => {
    const scales = Object.entries(Persona.of.words), words = scales.flatMap(([, w]) => w);
    expect(scales.map(([a, w]) => [a, w.length, Persona.of.well[a]!.length])).toEqual(scales.map(([a]) => [a, 6, 6]));
    expect(new Set(words).size).toBe(words.length);
    const wanted = PersonaStory.said.filter(a => !['wealth', 'sway'].includes(a)).flatMap(a => [1, 2, 5, 6].map(v => `${a}+${v}`));
    expect(Object.keys(Persona.of.telling).sort()).toEqual(wanted.sort());
    // Each line is a verb that agrees with who does it, or one that never changes; no word of a scale judges them.
    for (const l of Object.values(Persona.of.telling).flat()) {
      expect(l).toMatch(/^(?:(?:still|never) )?\[\w+\|\w+\] |^(?:can|cannot|will|would) /);
      expect(words.filter(w => new RegExp(`\\b${w}\\b`).test(l)).map(w => `${w}: ${l}`)).toEqual([]);
    }
  });
});
