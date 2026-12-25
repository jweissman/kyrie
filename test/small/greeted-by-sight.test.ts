import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Played } from '../support/played';
import { Voice } from '../../src/narrative/voice';

// A stranger takes the company by what is seen of it (OR-11380: of twenty-two lives stood before the same people, not
// one had been greeted by what it is), and nobody greets it twice in the same words.
const world = (more = '') => `
  Place green "the green" is room at 0, 0 outdoors.
  Company party "You" of 1 at green.
  Person finnan "Finnan" at green { Role "an innkeeper". Ancestry dwarf. Peaceable. Pronouns he. Manner grim. }
  Person wend "Wend" at green { Role "a hayward". Ancestry human. Peaceable. Pronouns she. Manner grim. }
  Topic finnan_talk with finnan "Ask Finnan the news" when true { Says "None.". }
  Topic wend_talk with wend "Ask Wend the news" when true { Says "None.". }
  Initially Assert hearsTalk(finnan, green, inn_talk). ${more}
  Goal false.`;
class Greeted {
  // The ids of what each says as they are turned to, in turn.
  static async by(whom: string[], classId: string, more = '', raceId = 'human'): Promise<string[]> {
    const t = await Tiny.start(world(more), { horizon: ['station', 'dominion', 'bonds'], party: [{ name: 'Oswin', raceId, classId }] }), said: string[] = [];
    for (const who of whom) {
      const e = await Played.leg(t.session, `talk_to(t__${who})`);
      said.push((e.voiced ?? []).find(v => v.kind === 'address')?.id ?? 'nothing');
      await Played.leg(t.session, `take_leave(t__${who})`);
    }
    return said;
  }
}
describe('a greeting', () => {
  it('is by the calling of whoever comes, as the keeper of that house takes it', async () => {
    for (const calling of ['warrior', 'mage', 'thief', 'cleric', 'monk', 'ranger']) {
      expect(await Greeted.by(['finnan'], calling)).toEqual([`address.inn.${calling}`]);
      for (const house of ['shop', 'shrine']) {
        expect(Voice.fitting('address', { moment: 'first', kind: 'person', manner: 'grim', bond: 'stranger', calling, house })
          .map(l => l.id)).toEqual([`address.${house}.${calling}`]);
      }
    }
  });
  it('is by a station other than a hero\'s, and by one\'s own people', async () => {
    const of = async (station: string) => (await Greeted.by(['finnan', 'wend'], 'warrior', `Initially Assert stationOf(party, ${station}).`));
    expect((await of('station_commoner'))[0]).toMatch(/^address\.inn\.(commoner|warrior)$/);
    expect((await of('station_prince'))[0]).toMatch(/^address\.inn\.(aristocrat|warrior)$/);
    expect(await Greeted.by(['finnan'], 'warrior', 'Initially Retract hearsTalk(finnan, green, inn_talk).', 'dwarf')).toEqual(['address.first.own']);
  });
  it('is one\'s own family\'s, a grief\'s or a captive\'s before it is a stranger\'s', async () => {
    expect((await Greeted.by(['finnan'], 'thief', 'Initially Assert kin(party, finnan).'))[0]).toMatch(/^address\.kin\.first/);
    const held = await Greeted.by(['finnan', 'finnan', 'finnan', 'finnan'], 'thief', 'Initially Assert captured(wend, finnan).');
    expect(held.slice(0, 3).every(id => id.startsWith('address.bound.'))).toBe(true);
    expect([new Set(held).size, held[3]]).toEqual([4, 'own-again']);
  });
  it('is never twice in one speaker\'s mouth, and is another\'s only when nothing is left unsaid', async () => {
    const said = await Greeted.by(Array.from({ length: 9 }, () => 'finnan'), 'mage');
    const lines = said.filter(id => id !== 'own-again');
    expect(new Set(lines).size).toBe(lines.length);
    expect(lines.length).toBeGreaterThan(4);
    const two = await Greeted.by(['finnan', 'wend', 'finnan', 'wend', 'finnan', 'wend'], 'monk');
    expect(new Set(two).size).toBe(two.length);
  });
});
