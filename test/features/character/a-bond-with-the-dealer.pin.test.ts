import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { Runner, type Said } from '../../../src/cli/runner';
import { ModuleWriter } from 'kyr-lang';
import { TalkWay } from '../../support/talk-way';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › A bond with the dealer (OR-2521; the
// owner's play of 29 November, on s1938: "I wanted to ally/partner with Orym … or that there was at least a path to
// companionship"). Orym is Trader 2 of Tussaael, who deals in what the woods give and hears what is seen in them (a
// rational and a field marshal, drawn by his own id). Nothing is offered at first but to talk: asked what the matter
// is, he can be asked what fetches a price; once he knows the company's face he gives a lead (nobody has been up to
// the old stones since his father). What grows wild sold to him hangs over his fire, the lead followed and told back is
// chalked on the post by his door, and a find out of the ground sold to him rather than to Sel lies on top in his
// chest: each raises his standing (bonds.kyr), the errand by one more since a field marshal esteems it. The find here
// is the shrine's bell, sold to him: Peren, its keeper, says so. At six he can be asked along, says who keeps the
// house, and joins by the inn's recruit, for nothing; Sel keeps his fire meanwhile.
const P = (x: string) => `region__s1_${x}`;
describe('Character › A bond with the dealer', () => {
  it('walks Orym of s1938 from first meeting to companion', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's1938', '--as', 'human/warrior/Wenna',
      '--opening', 'none']));
    const r = new Runner(journey.session), c = journey.session.campaign, w = () => c.world;
    let s = r.said('look');
    const rows = () => TalkWay.rows(s), labels = () => rows().map(x => x.label);
    const say = async (id: string) => {
      const next = await r.ask(JSON.stringify({ act: id }));
      if ('error' in next) { throw new Error(`${id}: ${next.error}`); }
      s = next as Said;
    };
    const act = async (words: string) => {
      const way = await TalkWay.find(r, s, x => new RegExp(words, 'i').test(x.label));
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
    // Turned to him (the session's own command, as the page's row does where its words are a talk's act).
    const talk = async () => { if (!TalkWay.talking(s)) { await say(`focus:talk:${P('innkeeper')}`); } };
    const standing = (who: string) => w().number(ModuleWriter.call('standingWith', P(who), 'party'));
    const told = () => s.scene.lines.join(' ');
    const holds = (name: string, ...args: string[]) => w().test(ModuleWriter.call(name, ...args));
    // Drawn for him, by his own id: a rational, a field marshal (who esteems an errand carried out and a cause taken
    // up, and neither a question nor something brought to eat or burn).
    expect([holds('natureOf', P('innkeeper'), 'region__nature_rational'),
      holds('roleOf', P('innkeeper'), 'region__role_fieldmarshal')]).toEqual([true, true]);
    await to('green'); await to('taproom');
    // Met: a stranger, and nothing of what he values is offered yet, nor any companionship.
    await talk();
    expect(labels().some(l => /fetches a price|come with you|join the company/.test(l))).toBe(false);
    await act('^Ask Orym what the matter is');
    // He asks back what brings the company up to the woods (woods.kyrt), and is answered first.
    await act('^Say you have come for what grows there');
    await act('^Ask Orym what fetches a price here');
    expect(told()).toMatch(/what comes up out of the ground, if it comes here before Sel’s/);
    expect(standing('innkeeper')).toBe(1);
    expect(s.bonds).toEqual([expect.stringMatching(/^Orym, \w+: acquainted$/)]);
    // What grows wild, gathered on the green and sold to him: it hangs over his fire.
    await to('green');
    await act('^Gather a sprig of bay');
    await to('taproom');
    // He knows the company's face now: the lead, unasked.
    expect(told()).toMatch(/‘Nobody has been up to the stones since my father,’ says Orym/);
    await talk();
    await act('^Sell .*bay');
    expect(standing('innkeeper')).toBe(2);
    expect(told()).toMatch(/Among the old bunches over the fire hang fresh ones, of your gathering\./);
    // The lead followed: up the old ride to the stones, and the bell found under them on the stair.
    await to('green'); await to('wood_edge'); await to('wood_ride'); await to('wood_stones'); await to('ud');
    await say('light:region__party_1__torch');
    await say('company/0:Search here');
    await act('^Collect a bronze hand-bell');
    await to('green'); await to('taproom');
    await talk();
    // Still short of trust: no companionship to ask for.
    expect(labels().some(l => /come with you|join the company/.test(l))).toBe(false);
    await act('^Tell Orym what is up at the old stones');
    // An errand carried out, which a field marshal esteems: two, and warm; chalked up for whoever comes in.
    expect(standing('innkeeper')).toBe(4);
    expect(holds('region__s1_board_stones')).toBe(true);
    expect(told()).toMatch(/Chalked on the post by the door/);
    expect(s.bonds).toEqual(expect.arrayContaining([expect.stringMatching(/^Orym, \w+: warm$/)]));
    // A find out of the ground, sold to him rather than to Sel: on top in his chest, and he trusts the company.
    await act('^Sell a bronze hand-bell');
    expect(standing('innkeeper')).toBe(6);
    expect(told()).toMatch(/What you brought up out of the ground lies on top\./);
    expect(told()).toMatch(/‘You bring it to me before Sel,’ says Orym/);
    expect(s.bonds).toEqual(expect.arrayContaining([expect.stringMatching(/^Orym, \w+: trusted$/)]));
    // And now he can be asked along: he says who keeps the house, and joins for nothing.
    await act('^Ask Orym whether he would come with you');
    expect(told()).toMatch(/Sel will mind the fire and the chest\. I’ll come\./);
    const purse = s.purse!.coin;
    await act('^Ask Orym to join the company');
    expect(s.purse!.coin).toBe(purse);
    expect(holds('travelsWith', P('innkeeper'), 'party')).toBe(true);
    expect(told()).not.toMatch(/nothing is keeping me here/);
    expect(holds('tendsFor', P('merchant'), P('taproom'))).toBe(true);
    // The bell sold to him and not given back: its keeper says where it went.
    await to('green'); await to('shrine');
    expect(told()).toMatch(/I hear the bell is in Orym’s chest/);
  }, 60000);
});
