import { describe, expect, it } from 'bun:test';
import { CompanyChapters } from '../../../src/handbook/phb-company';
import { PeopleFacts } from '../../../src/handbook/phb-peoples';
import { Creation } from '../../../web/engine/creation';
import { CreationFlow } from '../../../src/creation/creation-flow';
import type { Setting } from '../../../src/creation/protocol';

// Feature pins: see test/features/choice/consequence.pin.test.ts. The encyclopedia's peoples carry what matters (the
// owner, 27 November: "The details from the encyclopedia don't cover anything interesting or important (demography,
// sociology…?)"; OR-1802): where each people lives, how many and in what settlements; how it lives together and how it
// is seen; and for the peoples a life may begin as, what that means for one. Since the owner's play of 13 December
// ("prose still broken apart by 'how they are seen' and 'life begun as one'"; OR-8552) it is one continuous account,
// woven, never under heads. Written in data, terse and concrete, read by the encyclopedia and creation's book alike.
const peoples = CompanyChapters.ancestries().entries ?? [];
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const setting: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [Creation.protagonist('human', 'told', names)] };
const heads = new Set<string>(PeopleFacts.heads);
const counted = new RegExp('\\b(few|fewer|dozen|hundreds?|thousand|twenty|thirty|forty|fifty|two|three|four|five|'
  + 'counted|numerous|one)\\b', 'i');

describe('Character › Each people told by where it lives, how it lives, and a life begun as one', () => {
  it('tells every people as one account, where it lives and how many among it, never under heads', () => {
    for (const e of peoples) {
      // What is seen of it (Entry.seen) first; its account is its text.
      const account = e.text ?? [];
      // What more its records tell stands after it under its own heads (OR-9721), never splitting it.
      expect([e.id, account.length >= 2, counted.test(account.join(' ')), (e.parts ?? []).every(([h]) => heads.has(h))])
        .toEqual([e.id, true, true, true]);
      // A people a life may begin as is told to the end: how others see it, and what a life begun as one is.
      if (e.kind === 'playable ancestry') { expect([e.id, account.length >= 3]).toEqual([e.id, true]); }
    }
  });
  it('says it tersely, in plain words', () => {
    for (const e of peoples) {
      for (const words of e.text ?? []) {
        const sentences = words.split(/(?<=[.!?])\s+/);
        expect([e.id, sentences.length <= 6 && words.length <= 700]).toEqual([e.id, true]);
        expect([e.id, /\bsome(one|thing|body)\b|, and [^,.;]+, and /i.test(words)]).toEqual([e.id, false]);
      }
    }
  });
  it('is the page creation turns a card over to', () => {
    const elf = new CreationFlow(setting, Creation.catalog()).steps().find(x => x.id === 'you')!.cards
      .find(c => c.id === 'elf')!.entry!;
    expect(elf.book).toBe('Ancestries');
    expect(elf.text?.map(p => p.heading)).toEqual([undefined, undefined, undefined, undefined, 'Neighbours',
      'As the towns tell it']);
    expect(elf.text?.[3]?.text).toMatch(/^Humans think them proud/);
  });
});
