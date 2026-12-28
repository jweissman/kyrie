import { describe, expect, it } from 'bun:test';
import { ModuleWriter, type World } from 'kyr-lang';
import { PlaySession } from '../../src/session/play-session';
import { Tiny } from '../support/tiny';

// A thing handed on, kept as it was done (OR-11005, DR-508): the engine writes each hand it goes through as the act or
// the rule that moves it is committed (dominion.kyr's handedOn), whoever the two are, and who was by has heard of it.
class Candle {
  static person(id: string, name: string, at: string, more = ''): string {
    return `Person ${id} "${name}" at ${at} { Role "a neighbour". Ancestry human. Peaceable. Pronouns she. ${more} }`;
  }
  // Ann, given a candle, has it to Ben the same minute; Cal is by, and Dee and Eve in the loft are not.
  static start(rules = 'Rule ann_passes when keeps(ann, ?i) { Retract keeps(ann, ?i). Assert keeps(ben, ?i). }') {
    return Tiny.start(`
      Place yard "the yard" is room outdoors. Place loft "the loft" is room indoors.
      Passage stair "the stair" is doorway between yard and loft taking 1 minute.
      ${this.person('ann', 'Ann', 'yard')} ${this.person('ben', 'Ben', 'yard')} ${this.person('cal', 'Cal', 'yard')}
      ${this.person('dee', 'Dee', 'loft')} ${this.person('eve', 'Eve', 'loft')}
      Initially Assert overhears(eve).
      Initially Assert wants(ann, candle).
      Company party "You" of 1 at yard.
      Relation sent(group). Relation asked(group).
      Action send_cal "Send Cal up to the loft" at yard { Requires not sent(actor). On success { Assert sent(actor). Assert at(cal, loft). } }
      Action ask_ben "Ask Ben to give it back" at yard { Requires not asked(actor). On success { Assert asked(actor). } }
      Rule ben_returns when asked(party) and keeps(ben, ?i) { Retract keeps(ben, ?i). Assert keeps(ann, ?i). }
      ${rules} Goal false.`, { horizon: ['belongings', 'dominion', 'belief'] });
  }
  static async given(rules?: string): Promise<Tiny> {
    const t = await this.start(rules);
    return t.perform(this.row(t, 'give('));
  }
  static row(t: Tiny, act: string): string { return t.campaign.offered().find(o => o.id.startsWith(act))!.id; }
  // Each handing, in its order: from whom, to whom.
  static hands(w: World): string[] {
    return [...w.related('handedOn')].sort((a, b) => this.number(w, a.args[3]!) - this.number(w, b.args[3]!))
      .map(c => c.args.slice(0, 3).map(a => a.replace(/t__(party_1__)?/, '')).join(' '));
  }
  private static number(w: World, id: string): number { return w.number(ModuleWriter.call('handingNumber', id)); }
  static heard(w: World, who: string): number { return w.related('heardOf', `t__${who}`).length; }
  static said(w: World, who: string): string[] {
    return ['party', 't__ann', 't__ben'].filter(g => w.test(ModuleWriter.call('saidToHave', `t__${who}`, g, 't__party_1__candle')))
      .map(g => g.replace('t__', ''));
  }
}
const twice = ['party ann candle', 'ann ben candle'];
describe('a thing handed on', () => {
  it('is kept once for each hand it goes through, two in one command as well, and is there after a resuming', async () => {
    const t = await Candle.given();
    expect(t.campaign.history.at(-1)!.act).toBeDefined();
    expect(Candle.hands(t.world)).toEqual(twice);
    expect(t.world.related('handedOn').map(c => c.args[3])).toEqual([expect.stringMatching(/:act:give:1$/), 't__ann_passes:2']);
    const again = PlaySession.resume(JSON.parse(JSON.stringify(t.session.checkpoint())) as never).campaign.world;
    expect([Candle.hands(again), Candle.said(again, 'cal')]).toEqual([twice, ['ben']]);
  });
  it('is known to both of them and to whoever was by, and to another when somebody brings word of it', async () => {
    const t = await Candle.given();
    expect(['ann', 'ben', 'cal', 'dee', 'eve'].map(p => Candle.heard(t.world, p))).toEqual([2, 2, 2, 0, 0]);
    await t.play('Send Cal up to the loft');
    expect(['dee', 'eve'].map(p => Candle.said(t.world, p))).toEqual([[], ['ben']]);
  });
  it('is said to be with whoever each last heard had it, given back or not', async () => {
    const t = await Candle.given('Relation passed(group). Rule ann_passes when not passed(ann) '
      + 'and keeps(ann, ?i) { Assert passed(ann). Retract keeps(ann, ?i). Assert keeps(ben, ?i). }');
    await t.play('Send Cal up to the loft', 'Ask Ben to give it back');
    expect(Candle.hands(t.world)).toEqual([...twice, 'ben ann candle']);
    expect(['ben', 'cal', 'eve'].map(p => Candle.said(t.world, p))).toEqual([['ann'], ['ben'], ['ben']]);
  });
  it('is not kept of an act refused, nor of one undone', async () => {
    const t = await Candle.start(), give = Candle.row(t, 'give('), mark = t.session.mark();
    await expect(t.session.command({ key: give.replace('t__ann', 't__dee') })).rejects.toThrow();
    expect(Candle.hands(t.world)).toEqual([]);
    await t.perform(give);
    t.session.retract(mark, 'candle');
    expect([Candle.hands(t.world), Candle.heard(t.world, 'cal')]).toEqual([[], 0]);
  });
});
