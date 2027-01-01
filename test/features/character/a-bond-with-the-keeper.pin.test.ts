import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { Runner, type Said } from '../../../src/cli/runner';
import { ModuleWriter } from 'kyr-lang';
import { TalkWay } from '../../support/talk-way';
import { Called } from '../../support/called';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › A bond with the keeper (OR-2520; the
// owner's play of 29 November: "I wanted to ally/partner with Orym. I wish I could invest in her temple, or build up a
// social relationship, or that there was at least a path to companionship, even if so indirect … it wouldn't register
// as an active offer"). On s0, the reference town's shrine-keeper (a guardian and a provider, droll) is walked
// from first meeting to companion. Nothing is offered at first but to talk: what the shrine is short of is seen there
// and asked after once she has been asked what the matter is; a gift into the shrine's purse, oil for its lamp and the
// bell found under the fallen stones each change the shrine as anyone sees it and raise her standing (bonds.kyr),
// by one more where a provider esteems the deed; her steps are said as they come, and on the character's page (the
// book's bonds). At six she can be asked along, says who keeps the fire, and joins by the inn's recruit, for nothing.
// Trader 1 (an inventor) beside her: asked well how the store keeps, she takes a coin off every ware.
// Re-homed 29 December (DR-510, OR-13406): a village's keepers keep the shrine's wants and the store's to themselves
// until the company has been below, so it is met first, goes below, and is told of them when it comes back.
const P = (x: string) => `region__s1_${x}`;
describe('Character › A bond with the keeper', () => {
  it('walks the shrine-keeper of s0 from first meeting to companion, and the trader to a coin off', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna',
      '--opening', 'none']));
    const r = new Runner(journey.session), c = journey.session.campaign, w = () => c.world;
    const called = Called.town(journey);
    let s = r.said('look');
    const rows = () => TalkWay.rows(s), labels = () => rows().map(x => x.label);
    const say = async (id: string) => {
      const next = await r.ask(JSON.stringify({ act: id }));
      if ('error' in next) { throw new Error(`${id}: ${next.error}`); }
      s = next as Said;
    };
    const act = async (words: string) => {
      const way = await TalkWay.find(r, s, TalkWay.called(called.like(new RegExp(words, 'i'))));
      s = way.said;
      if (!way.o) { throw new Error(`${words}: ${labels().join(' | ')}`); }
      await say(way.o.id);
    };
    const to = async (place: string) => {
      if (TalkWay.talking(s)) { await say('focus:place'); }
      const way = rows().find(x => x.id === `exit:${P(place)}` || x.id.startsWith(`exit:${P(place)}/`))
        ?? rows().find(x => x.id.startsWith('travel:') && x.id.includes(P(place)));
      if (!way) { throw new Error(`no way to ${place}`); }
      await say(way.id);
    };
    const standing = (who: string) => w().number(ModuleWriter.call('standingWith', P(who), 'party'));
    const told = () => s.scene.lines.join(' ');
    const holds = (name: string, ...args: string[]) => w().test(ModuleWriter.call(name, ...args));
    const gold = (who: string) => w().number(ModuleWriter.call('quantity', P(who), 'gold'));
    // Drawn for her, by her own id: a guardian, a provider.
    expect([holds('natureOf', P('priest'), 'nature_guardian'), holds('roleOf', P('priest'), 'role_provider')])
      .toEqual([true, true]);
    await to('green'); await to('shrine');
    // Met: a stranger, and nothing of the shrine's wants is offered yet, nor any companionship.
    // Turned to, and not asked of the crypt: told what the company came for, a keeper does not ask it (OR-13470).
    await say(`talk:${P('priest')}`);
    expect(labels().some(l => /missing bell|come with you|join the company/.test(l))).toBe(false);
    expect(s.bonds).toBeUndefined();
    await act('who would come along');
    expect(labels().some(l => /missing bell/.test(l))).toBe(false);
    // Below and back (the first level come into, the walk left out).
    c.commitWorld(w().apply([{ kind: 'assert', call: ModuleWriter.call('been', 'party', P('ud_barrow_mouth')) }]));
    await to('green'); await to('shrine');
    await act('the shrine.s missing bell');
    expect(told()).toMatch(called.like(/The bell went the night the last keeper did\. Ask {innkeeper} who had it/));
    expect(standing('priest')).toBe(1);
    expect(s.bonds).toEqual([expect.stringMatching(called.like(/^{priest}, \w+, a provider at heart: acquainted$/))]);
    // She asks unasked, by her nature (a guardian's: have you eaten?).
    expect(told()).toMatch(called.like(/‘Have you eaten\?’ says {priest}/));
    // Answered first: what is given her waits on her answer, the page's other two rows the questions not yet asked.
    await act('^Tell {priest} how far you have come');
    expect(standing('priest')).toBe(1);
    // A gift into the shrine's own purse: the coin goes from the company to hers, every piece of it.
    const coin = s.purse!.coin, hers = gold('priest');
    await act('^Give {priest} 5 coin for the shrine');
    expect([s.purse!.coin, gold('priest')]).toEqual([coin - 5, hers + 5]);
    // A provider esteems a gift: two, and warm, which she says herself, in her droll voice.
    expect(standing('priest')).toBe(3);
    expect(told()).toMatch(called.like(/‘You need not knock, another time,’ says {priest}\./));
    expect(s.bonds).toEqual([expect.stringMatching(called.like(/^{priest}, \w+, a provider at heart: warm$/))]);
    // Oil for the lamp, bought of the trader, who is asked how the store keeps.
    await to('green'); await to('shop');
    await act('who would come along');
    const rations = () => w().number(ModuleWriter.call('goodsPrice', P('merchant'), 'rations'));
    expect(rations()).toBe(2);
    await act('^Ask {merchant} how the store keeps');
    // The trader is an inventor, who esteems a question asked well: two, and a coin off every ware.
    expect(standing('merchant')).toBe(2);
    expect(told()).toMatch(/‘A coin off anything you buy here\.’/);
    expect(holds('grateful', P('merchant'), 'party')).toBe(true);
    await act('lamp.oil');
    await to('green'); await to('shrine');
    // (Her prices are lowered as the world's rules next pass: data/rules/services.kyr's thanks_priced.)
    expect(rations()).toBe(1);
    // Come back with the oil, she is led to for it (OR-12411): given at one press, where she had been talked to first.
    await act('flask of lamp oil');
    expect(told()).toMatch(/The shrine.s lamp is lit\./);
    expect(standing('priest')).toBe(5);
    // Still short of trust: no companionship to ask for.
    expect(labels().some(l => /come with you|join the company/.test(l))).toBe(false);
    // Under the fallen stones, the bell lies in the dust of the bottom step, found by searching: a find, before it is
    // an errand.
    await to('green'); await to('wood_edge'); await to('wood_ride'); await to('wood_stones'); await to('ud');
    await say('light:region__party_1__torch');
    await say('company/0:Search here');
    expect(told()).toMatch(/The bottom step rocks\. Under it lies a bronze hand-bell\./);
    await act('^Collect a bronze hand-bell');
    // The trader asks what the company wanted most below, and an answer is an account too, which an inventor esteems.
    await to('green'); await to('shop');
    await act('^Talk to {merchant}|^{merchant}: ');
    await act('^Say you wanted more light');
    expect(standing('merchant')).toBe(4);
    // The bell given back, for which she is led to as for the oil: it hangs in its frame, and she trusts the company.
    await to('green'); await to('shrine');
    await act('the bell from under the stones');
    expect(standing('priest')).toBe(8);
    expect(told()).toMatch(/The old bell hangs in its frame by the door again\./);
    expect(told()).toMatch(called.like(/‘I would lend you the god’s own lamp,’ says {priest}/));
    expect(s.bonds).toEqual(expect.arrayContaining([
      expect.stringMatching(called.like(/^{priest}, \w+, a provider at heart: trusted$/)),
      expect.stringMatching(called.like(/^{merchant}, \w+, an inventor at heart: warm$/))]));
    // And now she can be asked along: she says who keeps the fire, and joins for nothing.
    await act('^Ask {priest} whether she would come with you');
    expect(told()).toMatch(called.like(/{innkeeper} can tend the fire\. I will come\./));
    const purse = s.purse!.coin;
    await act('^Ask {priest} to join the company');
    expect(s.purse!.coin).toBe(purse);
    expect(holds('travelsWith', P('priest'), 'party')).toBe(true);
    expect(told()).not.toMatch(/nothing is keeping me here/);
    expect(holds('tendsFor', P('innkeeper'), P('shrine'))).toBe(true);
  }, 60000);
});
