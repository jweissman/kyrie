import { describe, expect, test } from 'bun:test';
import { PackTelling } from '../src/presentation/pack-told';
import { charmNames, slotNames, type CharmName, type SlotName } from '../src/rules/charms';
import { substanceNames } from '../src/rules/coats';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallHeld } from '../src/survival/hall-held';
import { HallJoins } from '../src/survival/hall-joins';
import { HallLessons } from '../src/survival/hall-lessons';
import { HallRun } from '../src/survival/hall-run';
import { HallSentence, type Word } from '../src/survival/hall-sentence';
import { HallTerms, terms } from '../src/survival/hall-terms';
import type { Body, Ground, Place, Receipt, SpellId } from '../src/survival/hall-types';
import { HallWork } from '../src/survival/hall-work';
import { PackMarks } from '../web/arenas/pack/pack-marks';

// Whatever stands in a slot is a sentence of a few parts (OR-14378, DR-740), and is seen on the sheet as one.
const spells: readonly SpellId[] = ['magic_missile', ...HallLessons.ids];
const said = (slot: SlotName, spell: SpellId, charms: CharmName[] = []): Word[] =>
  HallSentence.of({ slot, spell, ...HallHeld.cast(spell, 9, { grafts: { [spell]: charms } }) });
const open: Ground = { stood: at => at, clear: () => true };
const straw = (n: number, at: Place, hp = 9000): Body => {
  const foe = HallCast.foe(900 + n, at);
  return { ...foe, pace: 0, to: 'stays', fighter: { ...foe.fighter, hp, maxHp: hp } };
};
const run = (own: SpellId[], charms: Record<string, CharmName[]> = {}): HallRun => {
  const all = new HallRun('sentence', open, { start: [0, 0], doors: [[30, 0]] });
  all.resumes({ tick: 600, at: [0, 0], level: 12, got: 0, spells: own, found: [], foes: [], gold: [], things: [],
    whole: true, charms: { grafts: charms } });
  return all;
};

describe('what stands in a slot, as a sentence', () => {
  test('every word of the rules has a picture, a name and a place on the sheet', () => {
    for (const slot of slotNames) {
      for (const spell of spells) {
        for (const charm of [undefined, ...charmNames]) {
          const words = said(slot, spell, charm && [charm]);
          for (const { part, is, by } of words) {
            expect(HallTerms.says(part, is)).toBeString();
            expect([is, PackMarks.has(is)]).toEqual([is, true]);
            expect(!by || PackMarks.has(by)).toBe(true);
          }
          expect(new Set(words.map(w => w.part)).has('when')).toBe(true);
        }
      }
      for (const alone of Object.keys(HallLessons.charms.fork!.alone) as SlotName[]) {
        expect(HallSentence.of({ slot: alone, many: 3, charms: [], room: 0, alone: 'fork' }).some(w => w.by === 'fork')).toBe(true);
      }
    }
    const all = Object.values(terms).flatMap(t => Object.keys(t));
    expect(all.filter(is => !PackMarks.has(is))).toEqual([]);
    expect(new Set(all).size).toBe(all.length);
  });
  test('whatever the rules have a spell do is a word of it: its harm, what it lays, and that it throws', () => {
    for (const spell of spells) {
      const words = said('area', spell).map(w => w.is as string), { lays, throws } = HallLessons.all[spell];
      for (const harm of HallJoins.harm(spell)) { expect(words).toContain(HallSentence.harms[harm]!); }
      for (const of of substanceNames) { expect(words.includes(of)).toBe(HallJoins.makes(spell).includes(of)); }
      expect(!lays || words.includes(lays)).toBe(true);
      expect(words.includes('push')).toBe(!!throws);
    }
  });
  test('when is for the slot to say, whatever the spell', () => {
    const when = { primary: 'often', area: 'timer', aura: 'always', reaction: 'struck', signature: 'signed' } as const;
    for (const slot of slotNames) { for (const spell of spells) { expect(said(slot, spell)[0]!.is).toBe(when[slot]); } }
  });
  test('each charm that there is a card for changes one part of the spell, and is seen there; and on a card that is lit', () => {
    for (const [charm, { on }] of Object.entries(HallLessons.charms) as [CharmName, { on: object }][]) {
      for (const spell of Object.keys(on) as SpellId[]) {
        const lit = HallSentence.after(said('area', spell), said('area', spell, [charm])).filter(w => w.lit);
        expect([spell, charm, lit.length > 0, lit.every(w => w.by === charm)]).toEqual([spell, charm, true, true]);
        const twice = HallSentence.after(said('area', spell, [charm]), said('area', spell, [charm, charm]));
        expect(twice.length).toBeGreaterThan(0);
      }
    }
  });
  test('a level tells each of its cards so', () => {
    const one = new HallRun('told', open, { start: [0, 0], doors: [[30, 0]] });
    Object.assign(one.fight.player.fighter, { hp: 9000, maxHp: 9000 });
    for (let n = 0; n < 900 && !one.offers; n++) { Object.assign(one, { got: one.standing.needs }); one.on([0, 0]); }
    const { spells: of, slots, words } = one.offers!;
    expect(words).toHaveLength(slots?.length ?? of.length);
    expect(words!.every(w => w[0]!.part === 'when')).toBe(true);
  });
});

describe('the last minute of each slot', () => {
  const played = (own: SpellId[], charms: Record<string, CharmName[]>, foes: Body[], seconds = 20) => {
    const one = run(own, charms), all: Receipt[] = [];
    for (const foe of foes) { one.fight.enters(foe); }
    for (let n = 0; n < seconds * HallClock.ticks && !one.offers; n++) { all.push(...one.on([0, 0])); }
    return { one, all, told: new PackTelling(one.pack, one.work).told };
  };
  test('is what the record of blows says of it, and what a coat does is whose it was', () => {
    const foes = Array.from({ length: 9 }, (_, n) => straw(n, [4 + n % 3, n / 3 - 1]));
    const { one, all, told } = played(['grease', 'flaming_sphere', 'fireball'], { magic_missile: ['chain'] }, foes);
    const harm = (by: string): number => all.reduce((n, r) => n + (r.kind === 'harms' && r.who !== 'you' && r.with === by ? Math.min(r.harm, r.had) : 0), 0);
    expect(one.work.of('fireball').harm).toBe(harm('fireball'));
    expect(one.work.of('magic_missile').harm).toBe(harm('magic_missile'));
    expect(one.work.of('grease').harm).toBe(harm('grease') + harm('oiled'));
    expect(told.spells.find(s => s.name === 'Magic Missile')!.did!.says).toStartWith('harm, to');
    expect(told.spells.find(s => s.name === 'Grease')!.did!.says).toBe('made to slide');
  });
  test('whoever makes a thing is joined to whoever uses it, as often as it was used', () => {
    const foes = Array.from({ length: 9 }, (_, n) => straw(n, [4 + n % 3, n / 3 - 1]));
    const { all, told } = played(['grease', 'flaming_sphere', 'fireball'], { magic_missile: ['chain'] }, foes);
    const { joins } = told, used = all.filter(r => r.kind === 'blasts' && r.of === 'oiled' && r.from === 'grease' && r.by === 'flaming_sphere').length;
    const key = (name: string): string => told.spells.find(s => s.name === name)!.key;
    expect(joins.find(j => j.to === key('Flaming Sphere') && j.of === 'oiled')).toMatchObject({ from: key('Grease'), with: 'fire', times: used });
    expect(joins.find(j => j.to === key('Magic Missile'))).toMatchObject({ at: 'oiled', with: 'leaps' });
    for (const { from, at, to, with: uses } of joins) {
      expect(told.spells.find(s => s.key === from)!.words.some(w => w.is === at)).toBe(true);
      expect(told.spells.find(s => s.key === to)!.words.some(w => w.is === uses)).toBe(true);
    }
  });
  test('a ward is for the blows that it takes, and no more than a minute is told', () => {
    const work = new HallWork(), blow = (tick: number): Receipt => ({ kind: 'turned', who: 'you', from: [1, 0], pane: 0, way: 0, covers: 1, until: 0, tick });
    for (const tick of [10, 20, 30]) { work.hears([blow(tick)]); }
    expect(work.of('force_shield').took).toBe(3);
    work.hears([blow(25 + HallWork.seconds * HallClock.ticks)]);
    expect(work.of('force_shield').took).toBe(2);
    work.hears([{ kind: 'shivers', who: 'image-3', at: [0, 0], left: 2, tick: 900 }]);
    expect(work.of('aura:fork').took).toBe(1);
  });
  test('a slot with nothing in it says what could stand there', () => {
    const { told } = played([], {}, [], 1), empty = told.spells.filter(s => !s.name);
    expect(empty.map(s => s.slot)).toEqual(['area', 'aura', 'reaction']);
    for (const s of empty) {
      expect(s.words).toHaveLength(1);
      expect(s.says).toStartWith('Room for a spell, such as ');
    }
  });
});
