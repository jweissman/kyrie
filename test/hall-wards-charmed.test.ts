import { describe, expect, test } from 'bun:test';
import type { CharmName, SlotName } from '../src/rules/charms';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallPlaces } from '../src/survival/hall-places';
import type { Body, FoeKind, Ground, Place, Receipt, SpellId } from '../src/survival/hall-types';

// What each charm makes of a shield, of the two wards that stop things in the air, and of a web (DR-758, OR-14433), by
// the rules of a run with nothing drawn.
class Charmed {
  private static readonly open: Ground = { stood: at => at, clear: () => true };
  private static many = 0;
  static foe(at: Place, kind: FoeKind = 'rat', pace = 0): Body {
    const foe = HallCast.comes(kind, this.many++, at);
    return { ...foe, ...kind === 'rat' && { pace }, fighter: { ...foe.fighter, hp: 9000, maxHp: 9000 } };
  }
  static on(spell: SpellId, charms: CharmName[], foes: readonly Body[], { slot, seconds = 6 }: { slot?: SlotName;
    seconds?: number } = {}): Receipt[] {
    const you = HallCast.you([0, 0]);
    Object.assign(you.fighter, { hp: 9000, maxHp: 9000 });
    const fight = new HallFight('charmed', this.open, you, { foes, slots: [] });
    fight.level = 16;
    fight.slots.holds([spell], { grafts: { [spell]: charms } }, slot ? { [spell]: slot } : {});
    return Array.from({ length: seconds * HallClock.ticks }, () => fight.on([0, 0])).flat();
  }
  static of<K extends Receipt['kind']>(all: readonly Receipt[], kind: K): Extract<Receipt, { kind: K }>[] {
    return all.filter((r): r is Extract<Receipt, { kind: K }> => r.kind === kind);
  }
}

describe('what a charm makes of', () => {
  for (const [spell, kind] of [['protection_from_arrows', 'archer'], ['invulnerability', 'adept']] as const) {
    const all = (): Body[] => ([[7, 0], [-7, 1], [0, 7.5]] as Place[]).map(at => Charmed.foe(at, kind));
    test(`${spell}: what it stops harms nobody, and one that returns sends it back at whoever it came from`, () => {
      const harmed = (played: readonly Receipt[]): string[] => Charmed.of(played, 'harms').map(h => h.who);
      const plain = Charmed.on(spell, [], all()), foes = all(), back = Charmed.on(spell, ['return'], foes);
      expect(harmed(plain)).toEqual([]);
      const sent = Charmed.of(back, 'throws').filter(t => t.who === 'you');
      expect(sent.length).toBeGreaterThan(2);
      const hurt = harmed(back);
      expect([hurt.length > 0, hurt.every(who => foes.some(f => f.fighter.id === who))]).toEqual([true, true]);
      // Each comes down where it went to, and none before it has flown there.
      for (const { stone, tick, far } of sent.slice(0, 2)) {
        const end = Charmed.of(back, 'breaks').find(b => b.stone === stone)!;
        expect(end.tick - tick).toBeGreaterThan(far / 20 * HallClock.ticks);
      }
    });
    test(`${spell}: one with an echo throws all who are near away, at every third that it stops`, () => {
      const near = Charmed.foe([1.2, 0]), played = Charmed.on(spell, ['echo'], [near, ...all()]);
      const stopped = [...Charmed.of(played, 'dies'), ...Charmed.of(played, 'hangs')].length;
      expect(Charmed.of(played, 'gives')).toHaveLength(Math.floor(stopped / 3));
      expect(stopped).toBeGreaterThan(2);
      expect(Charmed.of(played, 'flies').some(f => f.who === near.fighter.id)).toBe(true);
    });
  }
  test('a shield: with an echo, and nothing else, all that it took bursts out as it falls', () => {
    const near = (): Body[] => [0, 1, 2, 3, 4].map(n => Charmed.foe([1.4, (n - 2) * 0.6], 'rat', 2));
    expect(Charmed.of(Charmed.on('force_shield', [], near()), 'gives')).toEqual([]);
    const all = Charmed.on('force_shield', ['echo'], near());
    expect(Charmed.of(all, 'gives')[0]!.blows).toBeGreaterThan(0);
    expect(Charmed.of(all, 'flies').length).toBeGreaterThan(3);
    expect(Charmed.of(all, 'returns')).toEqual([]);
  });
  const crowd = ([x, y]: Place): Body[] => [[0, 0], [0.8, 0.4], [0.4, -0.8], [-0.5, 0.5]].map(([a, b]) =>
    Charmed.foe([x + a!, y + b!]));
  test('a web: a fork spins two lesser ones, each over a crowd of its own', () => {
    const [one] = Charmed.of(Charmed.on('web', [], [...crowd([6, 0]), ...crowd([-7, 0])], { seconds: 1 }), 'spins');
    const two = Charmed.of(Charmed.on('web', ['fork'], [...crowd([6, 0]), ...crowd([-7, 0])], { seconds: 1 }), 'spins');
    expect(two).toHaveLength(2);
    expect(two.map(w => Math.sign(w.at[0])).sort()).toEqual([-1, 1]);
    for (const { far } of two) { expect(far).toBeLessThan(one!.far); }
  });
  test('a web: one that returns draws in whoever is near it, and no others', () => {
    const near = crowd([6, 0]), beside = Charmed.foe([7, 5.5]), off = Charmed.foe([-11, 6]);
    const drawn = Charmed.of(Charmed.on('web', ['return'], [...near, beside, off], { seconds: 2 }), 'flies');
    const all = new Set(drawn.map(f => f.who));
    expect([all.has(beside.fighter.id), all.has(off.fighter.id)]).toEqual([true, false]);
    expect(drawn.every(f => f.low)).toBe(true);
  });
  test('a web: one with an echo takes fire by itself, with whoever is in it', () => {
    const all = Charmed.on('web', ['echo'], crowd([6, 0]), { seconds: 4 });
    const [spun] = Charmed.of(all, 'spins'), [burnt] = Charmed.of(all, 'frays');
    expect(burnt).toMatchObject({ burnt: true, web: spun!.web });
    expect(burnt!.tick - spun!.tick).toBe(2.5 * HallClock.ticks);
    expect(Charmed.of(all, 'harms').filter(h => h.tick === burnt!.tick).length).toBeGreaterThan(2);
  });
  test('each of them is another thing to put on it in every place, in eight words at the most', () => {
    for (const spell of ['force_shield', 'web', 'invulnerability', 'protection_from_arrows'] as const) {
      for (const slot of HallPlaces.all(spell)) {
        const says = (['fork', 'echo', 'return'] as const).flatMap(c => HallPlaces.charm(spell, slot, c) || []);
        expect(says.length).toBeGreaterThanOrEqual(2);
        for (const s of says) { expect(s.split(' ').length).toBeLessThanOrEqual(8); }
      }
    }
  });
});
