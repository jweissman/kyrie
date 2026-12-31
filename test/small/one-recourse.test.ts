import { describe, expect, it } from 'bun:test';
import { AimAside } from '../../src/presentation/aim-aside';
import { FourWhys } from '../../src/presentation/four-why';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { Sent } from '../support/sent';
import { Tiny } from '../support/tiny';

// One decision about who is to be asked along for an aim, and why (Recourses, OR-8751; the owner's review of 27
// December): made once by the runtime, and read by the menu's gold, the need beside it, what stands beside the aim,
// the page's reasons and whoever is sent the frame. Each had worked it out for itself.
const row = `
  Place holm "Holm" is settlement.
  Place green "the green" is room within holm outdoors.
  Place workings "the workings" is site.
  Place mouth "the adit mouth" is room within workings outdoors.
  Place hall "the troll's hall" is room within workings underground.
  Passage track "the track" is path between green and mouth taking 10 minutes.
  Place ridge "the ridge" is room outdoors.
  Passage arch "the arch" is path between mouth and hall.
  Passage spur "the spur" is path between mouth and ridge taking 10 minutes.
  Person hob "Hob" at green { Role "a hired hand". Ancestry human. Calling warrior. Peaceable. Pronouns he. }
  Person troll "the troll" at hall { Role "a troll". Species troll. Level 6. }
  Initially Assert willing(hob, party). Initially Set hire(hob) to 4.
  Objective slay when not dead(troll) toward troll "Put down {troll}.".
  Company party "You" of 1 at green.
  Relation rung(place).
  Action ring(actor: group) "Ring the green's bell" { Requires able(actor) and at(actor, green).
    On success { Assert rung(green). } }
  Action offend(actor: group) "Laugh at the hired hand" {
    Requires able(actor) and at(actor, green) and willing(hob, actor).
    On success { Retract willing(hob, actor). } }
  Goal false.`;
const begun = async (more = '') => {
  const t = await Tiny.start(row.replace('Goal false.', `${more} Goal false.`), { horizon: ['conflict', 'people'], party: [{ name: 'Alma', raceId: 'human',
    classId: 'warrior' }] });
  t.journey.coin(10);
  return t.follow('slay');
};
const asked = { of: 't__slay', by: 'band', what: 't__troll', why: 'beyond',
  hand: { who: 't__hob', at: 't__green', paid: true, near: true } };

// What the glance has of whoever is to be asked along: all that stands in the aim's way here.
const help = (t: Tiny) => t.glance.recourses?.[0];

// The acts the gold's rows are, as the campaign does them.
const gold = (t: Tiny) => t.gold.map(a => PlayerFrame.of(t.campaign).row(a.for ?? a.command ?? a.choice)?.action.id);

describe('who is to be asked along for an aim', () => {
  it('is one record, whoever reads it: the gold, the need, the aside, the reasons, the client', async () => {
    const t = await begun(), recourse = help(t);
    expect(recourse).toMatchObject(asked);
    const act = recourse!.hand!.act!;
    expect(t.campaign.offered().find(o => o.id === act)).toMatchObject({ schema: 'recruit', speaker: 't__hob' });
    expect(gold(t)).toEqual([act]);
    expect(t.glance.continuance?.said).toBe('Your aim\'s fight is beyond you alone: ask Hob, at the green, to go with you.');
    expect(AimAside.helped(t.campaign, { here: 't__green' })).toBe(recourse!);
    expect(t.glance.why!.recourses![0]).toBe(recourse!);
    expect(FourWhys.lines(t.glance.why!)[0]).toBe(`> the aim's band t__troll [beyond] ask t__hob, at t__green: ${act}`);
    expect((await Sent.glance(t.session)).recourses).toEqual([recourse!]);
  }, 60000);
  it('stands as it was after a change it does not turn on, and is made again for one that it does', async () => {
    const t = await begun(), was = help(t)!;
    await t.perform('t__ring');
    expect(help(t)).toBe(was);
    // The purse short of his price: nobody is to be asked, he is still said, with his price, and the fight is no less
    // beyond them (OR-12516).
    t.journey.coin(3);
    expect(help(t.look())).toEqual({ of: 't__slay', by: 'band', what: 't__troll', why: 'beyond',
      dear: { who: 't__hob', at: 't__green', hire: 4 } });
    t.journey.coin(4);
    expect(help(t.look())).toEqual(was);
    await t.perform('t__offend');
    expect(help(t)!.hand).toBeUndefined();
    expect(gold(t)).not.toContain(was.hand!.act);
  }, 60000);
  it('has the way to them where they are elsewhere, and nobody once they are along', async () => {
    const t = await begun();
    await t.perform('go(t__track,t__mouth)');
    const { hand } = help(t)!;
    expect(hand).toMatchObject({ who: 't__hob', at: 't__green', by: 't__green', near: true });
    expect(hand!.act).toBe('go(party,t__track,t__mouth,t__green)');
    expect(gold(t)).toEqual([hand!.act]);
    // Two ways off, toward them by the first, and led to and said there as from anywhere (OR-12661).
    await t.perform('go(t__spur,t__ridge)');
    expect(help(t)!.hand).toEqual({ who: 't__hob', at: 't__green', paid: true, near: true, by: 't__mouth',
      act: 'go(party,t__spur,t__ridge,t__mouth)' });
    expect(t.gold.map(a => a.command)).toEqual(['travel:t__holm']);
    expect(t.glance.continuance?.said).toBe('Your aim\'s fight is beyond you alone: ask Hob, at the green, to go with you.');
    await t.perform('go(t__spur,t__mouth)');
    await t.perform('go(t__track,t__green)');
    await t.perform('recruit(t__hob)');
    expect(help(t)?.hand).toBeUndefined();
  }, 60000);
  // On kite the inn's keeper sent a warrior to the herb-shop for Emeny Rook, a priest, and the shop's page named only
  // the mystic beside her, whom nobody had spoken of (OR-14020).
  it('is the one it was told of by name, of several in one place, from there and from a way off', async () => {
    const beside = `Person ada "Ada" at green { Role "a hired hand". Ancestry human. Calling warrior. Peaceable. Pronouns she. }
      Initially Assert willing(ada, party). Initially Set hire(ada) to 4.`;
    const said = (who: string) => `${beside} Entity word: fact "Somebody at the green is looking for work.".
      Initially Assert established(word). Initially Assert knows(party, word). Initially Assert tellsWhere(word, ${who}, green).`;
    for (const who of ['hob', 'ada']) {
      const t = await begun(said(who));
      expect(help(t)!.hand!.who).toBe(`t__${who}`);
      expect(gold(t)).toEqual([expect.stringMatching(new RegExp(`^recruit\\(.*t__${who}`))]);
      await t.perform('go(t__track,t__mouth)');
      expect([help(t)!.hand!.who, help(t)!.hand!.act]).toEqual([`t__${who}`, 'go(party,t__track,t__mouth,t__green)']);
    }
  }, 60000);
});
