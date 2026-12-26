import { describe, expect, it } from 'bun:test';
import type { Frame } from '../../src/creation/protocol';
import type { DevelopmentOption } from '../../src/presentation/character-sheet';
import type { CreatureStore } from '../../src/creature-store';
import { QuestionMenu } from '../../src/frame/question-menu';
import { Glanced } from '../support/glanced';
import { Tiny } from '../support/tiny';

// A development spent says what it made of whoever it was spent on, on the page it was spent from (OR-11593): a player
// raised a strength of eighteen, and the character's page, which stays open, said nothing, its modifier as before.
class Spent {
  // One of the company with so many developments to spend.
  static async with(left: number): Promise<Tiny> {
    const t = await Tiny.start('Place yard "the yard" is room outdoors. Company party "You" of 1 at yard.', {
      horizon: ['care', 'canon'], party: [{ name: 'Brock', raceId: 'human', classId: 'warrior' }] });
    const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([t.campaign.readout.partyIds[0]!]), c = lease.creatures[0]!;
    c.state.advances = { qualities: left, spells: 0, perks: 0 };
    lease.commit(lease.creatures, { advancement: true }); lease.release();
    t.campaign.refreshProjection();
    return t.look();
  }
  static frame(t: Tiny): Frame { return Glanced.of(t.session).frame(); }
  static page(t: Tiny, page = '') {
    const frame = this.frame(t), member = frame.screen.party[0]!.id;
    return QuestionMenu.drawn(frame, 'company', [], { member, page }).page!;
  }
  // A point of a quality that tells at once, or at the next after it.
  static quality(t: Tiny, tells: boolean): DevelopmentOption {
    return this.frame(t).screen.party[0]!.development!.options
      .find(o => o.kind === 'quality' && o.changes.some(c => c.startsWith('Nothing yet')) !== tells)!;
  }
}
describe('a development spent', () => {
  it('says once what stays the same before and after', async () => {
    const t = await Spent.with(1), all = Spent.frame(t).screen.party[0]!.development!.options.flatMap(o => o.changes);
    const carry = all.find(c => c.startsWith('Can carry'))!;
    expect(carry).toMatch(/^Can carry: \d+ → \d+, carrying \d+$/);
  }, 20_000);
  it('says what it made of them where its row was, and no longer once something else is done', async () => {
    const t = await Spent.with(1);
    expect(Spent.page(t).says).toEqual([]);
    expect(Spent.page(t).rows.map(r => r.label)).toContain('Spend a development');
    const of = Spent.quality(t, true);
    await t.perform(of.command!);
    const { says, rows } = Spent.page(t, 'spend');
    expect(rows.map(r => r.label)).not.toContain('Spend a development');
    expect(says).toEqual([`${of.name} is now ${of.text!.split(' → ')[1]}. ${of.changes.join('. ')}.`]);
    await t.play('Wait a while');
    expect(Spent.page(t).says).toEqual([]);
  }, 20_000);
  it('says so where it changes nothing yet, over what is left to spend', async () => {
    const t = await Spent.with(2);
    const of = Spent.quality(t, false);
    await t.perform(of.command!);
    expect(Spent.page(t, 'spend').says[0]).toBe(
      `${of.name} is now ${of.text!.split(' → ')[1]}. Nothing yet: the next point after it will tell.`);
    expect(Spent.page(t).says).toHaveLength(1);
  }, 20_000);
  it('says what a skill taken up comes to', async () => {
    const t = await Spent.with(1), skill = Spent.frame(t).screen.party[0]!.development!.options
      .find(o => o.kind === 'skill' && o.command)!;
    await t.perform(skill.command!);
    expect(Spent.page(t).says).toEqual([`${skill.name} taken up. ${skill.changes.join('. ')}.`]);
  }, 20_000);
});
