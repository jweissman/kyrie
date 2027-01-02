import { describe, expect, test } from 'bun:test';
import { Charms, type Charmed } from '../src/rules/charms';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallChoices } from '../src/survival/hall-choices';
import { HallLevels } from '../src/survival/hall-levels';
import { HallRun } from '../src/survival/hall-run';
import { HallSpace } from '../src/survival/hall-space';
import type { Body, Ground, Place, Receipt, SpellId, Standing } from '../src/survival/hall-types';
import { HallRoom } from '../web/arenas/hall/hall-room';

// One charm whole (OR-14338, OR-14340): fork, alone in each of the slots and grafted on a spell of each family that the
// hall has a way for.
const open: Ground = { stood: at => at, clear: () => true };
let many = 0;
const straw = (at: Place, more: Partial<Body> = {}): Body => {
  const rat = HallCast.foe(many++, at);
  return { ...rat, pace: 0, ...more, fighter: { ...rat.fighter, hp: 9000, maxHp: 9000 } };
};
const begun = (foes: readonly Body[], charmed: Charmed, spell?: SpellId): HallFight => {
  const you = HallCast.you([0, 0]), first = HallCast.spells();
  Object.assign(you.fighter, { hp: 9000, maxHp: 9000 });
  const cast = Charms.cast('missile', charmed.grafts?.magic_missile);
  const fight = new HallFight('one', open, you, { foes, signature: first.signature,
    slots: spell === 'magic_missile' ? [{ ...first.slot, cast }] : [] });
  fight.level = 5;
  fight.slots.holds(spell ? [spell] : [], charmed);
  return fight;
};
const played = (fight: HallFight, seconds: number): Receipt[] =>
  Array.from({ length: seconds * HallClock.ticks }, () => fight.on([0, 0])).flat();
const on = (spell: SpellId): Charmed => ({ grafts: { [spell]: ['fork'] } });
const touched = (all: readonly Receipt[], ability: string): Set<string> =>
  new Set(all.flatMap(r => r.kind === 'touches' && r.ability === ability ? [r.who] : []));

describe('fork alone in a slot', () => {
  test('in the area has likenesses run out, and foes go after them', () => {
    const foes = [0, 1, 2, 3].map(n => straw([5, n - 1.5], { pace: 3 })), fight = begun(foes, { slots: { area: 'fork' } });
    played(fight, 1);
    expect(fight.slots.likenesses.map(l => l.as)).toEqual(['likeness', 'likeness']);
    // Aside of the straight way to whoever plays, by so many squares.
    const aside = foes.map(({ at: [x, y] }, n) => Math.abs(x * (n - 1.5) - y * 5) / 5);
    expect(aside.some(far => far > 0.5)).toBe(true);
    expect(aside.some(far => far < 0.1)).toBe(true);
  });
  test('in the aura gives mirror images, which take blows, to whoever has it', () => {
    const fight = begun([straw([0.8, 0], { pace: 5 })], { slots: { aura: 'fork' } });
    played(fight, 0.1);
    const { length } = fight.slots.likenesses;
    expect(length).toBeGreaterThan(0);
    expect(played(fight, 6).some(r => r.kind === 'shivers')).toBe(true);
    expect(fight.slots.likenesses.length).toBeLessThan(length);
  });
  test('as a reaction shares a blow with whoever stands nearest, and is nothing until there is a blow', () => {
    const far = straw([3, 0]), fight = begun([far], { slots: { reaction: 'fork' } });
    expect(played(fight, 3).filter(r => r.kind === 'shared')).toEqual([]);
    const near = straw([0.8, 0], { pace: 5 }), both = begun([near, straw([0, 2])], { slots: { reaction: 'fork' } });
    expect(played(both, 6).filter(r => r.kind === 'shared').length).toBeGreaterThan(0);
  });
  test('in the signature has two cast for a while, and then one', () => {
    // Near enough that it throws neither out of their reach.
    const fight = begun([straw([3.8, 0]), straw([-3.8, 0])], { slots: { signature: 'fork' } }, 'magic_missile');
    fight.on([0, 0], { signs: [5, 0] });
    for (let i = 0; i < 30; i++) { fight.on([0.1 * i, 0]); }
    expect(fight.slots.doubles.map(d => d.at)).toEqual([[0, 0]]);
    const from = Array.from({ length: 30 }, () => fight.on([3, 0])).flat()
      .flatMap(r => r.kind === 'looses' ? [HallSpace.far(r.at, [0, 0]) < 1] : []);
    expect(new Set(from)).toEqual(new Set([true, false]));
    played(fight, 6);
    expect(fight.slots.doubles).toEqual([]);
  });
});

describe('fork on a spell', () => {
  test('has a missile part in two where it strikes, each with half of its force', () => {
    const fight = begun([straw([4, 0]), straw([5, 2]), straw([5, -2])], on('magic_missile'), 'magic_missile');
    const all = played(fight, 1), parted = all.filter(r => r.kind === 'looses' && r.from);
    expect(parted.length).toBeGreaterThanOrEqual(2);
    expect(Charms.next(Charms.cast('missile', ['fork']).on, 1)).toMatchObject({ many: 2, force: 0.5, on: [] });
  });
  test('has flames go out behind one too, and a second shield stand there', () => {
    const before = straw([2, 0]), behind = straw([-2, 0]), fire = begun([before, behind], on('burning_hands'), 'burning_hands');
    expect(touched(played(fire, 1), 'burning_hands').size).toBe(2);
    const { slots } = begun([], on('force_shield'), 'force_shield');
    expect([slots.turns(straw([2, 0])), slots.turns(straw([-2, 0])), slots.panes.length]).toEqual([true, true, 2]);
  });
  test('has a ball of fire part where it strikes, and a fireball go to two crowds', () => {
    const roll = begun([straw([3, 0]), straw([5, 2]), straw([5, -2])], on('flaming_sphere'), 'flaming_sphere');
    let most = 0;
    for (let i = 0; i < 90; i++) { roll.on([0, 0]); most = Math.max(most, roll.slots.balls.length); }
    expect(most).toBe(2);
    const crowds = [7, 7.5, 8, 8.5].flatMap(x => [straw([x, 0]), straw([-x, 0])]);
    const thrown = played(begun(crowds, on('fireball'), 'fireball'), 2).filter(r => r.kind === 'hurls');
    expect(thrown.map(h => Math.sign(h.to[0])).sort()).toEqual([-1, 1]);
  });
  test('grows no more for being there twice than a bound', () => {
    const fight = begun(Array.from({ length: 40 }, (_, n) => straw([4 + n % 5, n % 8 - 4])),
      { grafts: { magic_missile: ['fork', 'fork'] } }, 'magic_missile');
    const all = played(fight, 5);
    expect(all.filter(r => r.kind === 'looses').length).toBeGreaterThan(50);
    expect(fight.bolts.length).toBeLessThanOrEqual(120);
  });
});

const begins = (key: string): { run: HallRun; levels(): void } => {
  const floor = HallRoom.room(), run = new HallRun(key, HallRoom.ground(floor), floor);
  const own = run as unknown as { got: number; rises(): void };
  return { run, levels: () => { own.got = run.needs; own.rises(); } };
};

describe('a level of charms', () => {
  test('offers three beside one another, each for every slot it does something in, in at most eight words each, and it stays there', () => {
    const { run, levels } = begins('two'), { start } = HallRoom.room();
    levels();
    const offers = run.offers!, told = HallChoices.told(offers), at = offers.slots!.findIndex(s => s.slot === 'aura');
    expect([offers.spells, new Set(offers.slots!.map(s => s.charm)).size]).toEqual([[], 3]);
    expect(offers.slots!.filter(s => s.charm === 'fork').map(s => s.slot)).toEqual(['primary', 'area', 'aura', 'reaction', 'signature']);
    for (const { says } of told) { expect(says.split(' ').length).toBeLessThanOrEqual(8); }
    expect((run as unknown as { next: number }).next - run.fight.tick).toBe(HallLevels.wait(run.level));
    run.on(start, { takes: at });
    expect(run.pack.creature.state.charms).toEqual({ slots: { aura: 'fork' }, grafts: {} });
    run.on(start);
    const { likenesses }: Standing = run.standing;
    expect(likenesses.length).toBeGreaterThan(0);
  });
  test('never begins with the same charm as the last while there is another, and never offers a spell one that it has', () => {
    for (const key of ['one', 'two', 'three', 'four', 'five', 'six']) {
      const { run, levels } = begins(key);
      let led: string | undefined;
      for (let n = 0; n < 12; n++) {
        levels();
        const { offers } = run, { grafts = {} } = run.pack.creature.state.charms ?? {}, { slots = [] } = offers ?? {};
        for (const { spell, charm } of slots) { expect(grafts[spell ?? ''] ?? []).not.toContain(charm!); }
        // The signature's own are others, by whatever name.
        const own = slots.every(s => s.slot === 'signature' && !s.spell);
        if (!own && new Set(slots.map(s => s.charm)).size > 1) { expect(offers!.charm).not.toBe(led as never); }
        led = own ? led : offers!.charm;
        if (offers) { run.on([5, 5], { takes: 0 }); }
      }
    }
  });
});
