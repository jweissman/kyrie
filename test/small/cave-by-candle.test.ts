import { describe, expect, it, spyOn } from 'bun:test';
import { AimCase } from '../../src/presentation/aim-case';
import { AimOrder } from '../../src/presentation/aim-order';
import { Promotion } from '../../src/presentation/promotion';
import { Tiny } from '../support/tiny';
import { DeepSounds } from '../../src/world/deep/deep-sounds';

// A cave gone through in the dark, a candle in the pack (OR-13286). A monk was led into three dark rooms of a cave for
// a stolen bell and out of each unlit, the bell in the first; told then that she had been everywhere in it, she was led
// in and out five times, and at the last nowhere. Fragment: a town, a cave a walk from it whose store is unlit, and an
// aim that names the cave whole.
const cave = (dark: boolean, kept = false) => `
  Place vale "the vale" is region.
  Place mere "Mere" is settlement within vale.
  Place green "the green" is room within mere outdoors.
  Place slope "the slope" is wilderness within vale.
  Place cave "the cave" is site within vale.
  Place mouth "the cave mouth" is room within cave outdoors.
  Place hall "the smoky hall" is room within cave indoors.
  Place store "the dry store" is room within cave underground.
  Passage lane "the lane" is path between green and slope taking 10 minutes.
  Passage thorn "the thorn" is path between slope and mouth taking 10 minutes.
  Passage throat "the throat" is passage between mouth and hall.
  Passage crawl "the crawl" is crawl between hall and store.
  ${dark ? 'Initially Assert unlit(store).' : ''}
  ${kept ? `Place den "the den" is room within cave indoors.
  Passage gap "the gap" is passage between hall and den.
  Person bears "the bears" at den { Role "bears". Species bear. Numbers 3. Temperament territorial. Lair den. }
  ${DeepSounds.beside({ id: 'bears', room: 'den', temperament: 'territorial' }, ['hall']).join('\n')}` : ''}
  Company party "You" of 1 at green.
  Relation brought(entity).
  Thing bell "the bell" at store { State kept "A bell of the green, wrapped in sacking.". }
  Objective bell when not brought(bell) "Bring the bell's clapper back out of {cave}.".
  Goal false.`;
const horizon = ['belongings', 'probing', 'needs', 'services', 'inhabitants', 'conflict'] as const;
class Cave {
  static async entered(dark: boolean, gear: string[], kept = false): Promise<Tiny> {
    const party = [{ name: 'Marjory', raceId: 'human', classId: 'warrior', outfit: 'own', gear }] as never;
    const t = await Tiny.start(cave(dark, kept), { party, horizon: [...horizon] });
    t.follow('bell');
    await t.play('To the slope', 'To the cave mouth', 'To the smoky hall', 'To the dry store');
    return t.look();
  }
  static gold(t: Tiny): string[] { return t.gold.map(a => a.label); }
}
const seen = 'You have been everywhere in the cave that you know a way to. What your aim waits on is still to be found.';

describe('a cave whose store is dark', () => {
  // The way out gold by the glance's own reading, being toward the aim, as it was in the monk's cave: past the bears in
  // the den is all that is left, and she was told so and sent home for hands.
  it('is lit by the candle to hand before the way out is led for what is left of it', async () => {
    const asked = spyOn(AimOrder, 'answer'), t = await Cave.entered(true, ['candle'], true);
    expect(Cave.gold(t)).toEqual(['Light a candle']);
    const [c] = asked.mock.calls.at(-1)!, out = c.open.find(x => !!x.exit)!;
    asked.mockRestore();
    const at = { ...c.at, acts: [{ ...Promotion.gild(out), continues: true as const }] };
    expect(AimOrder.answer(new AimCase(t.campaign, t.screen, at, c))).toMatchObject({
      acts: [{ label: 'Light a candle', continues: true }, { label: 'Up to the smoky hall' }] });
  }, 30000);
  it('is not said to be seen through from outside its dark store, left unlit', async () => {
    const t = await Cave.entered(true, ['candle']);
    await t.play('To the smoky hall');
    expect(Cave.gold(t)).toEqual(['Down to the dry store']);
    expect(t.glance.need).not.toContain(seen);
    await t.play('Down to the dry store');
    await t.perform(t.gold[0]!.command!);
    t.look();
    expect(t.glance.continuance).toMatchObject({ kind: 'gilded', said: `${seen} Look for word of it at Mere.` });
  }, 30000);
  it('once seen, leads home for word of it, from within and from outside, and never back in', async () => {
    const t = await Cave.entered(false, []);
    // Out in one walk, by the hall and the mouth (OR-13449), and home.
    for (const place of ['t__store', 't__slope']) {
      expect(t.where()).toBe(place);
      expect(t.glance.continuance).toMatchObject({ kind: 'gilded', said: `${seen} Look for word of it at Mere.` });
      expect(t.gold).toHaveLength(1);
      await t.perform(t.gold[0]!.command!);
      t.look();
    }
    expect(t.where()).toBe('t__green');
    expect(t.glance.need).toContain(seen);
    expect(Cave.gold(t)).toEqual([]);
  }, 30000);
});
