import { describe, expect, it } from 'bun:test';
import { AimAside } from '../../src/presentation/aim-aside';
import { FourWhys } from '../../src/presentation/four-why';
import type { Glance } from '../../src/presentation/glance-types';
import { PlayerFrame } from '../../src/presentation/player-frame';
import type { PlaySession } from '../../src/session/play-session';
import { EngineHost } from '../../web/engine/engine-host';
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
const begun = async () => {
  const t = await Tiny.start(row, { horizon: ['conflict', 'people'], party: [{ name: 'Alma', raceId: 'human',
    classId: 'warrior' }] });
  t.journey.coin(10);
  return t.follow('slay');
};
const asked = { of: 't__slay', by: 'band', what: 't__troll', why: 'beyond',
  hand: { who: 't__hob', at: 't__green', paid: true, near: true } };

// The frame a client is sent, by the page's own host: what crosses to it is the message alone.
const sent = async (session: PlaySession): Promise<Glance> => {
  const host = new EngineHost(() => undefined);
  (host as unknown as { session: PlaySession }).session = session;
  const frame = JSON.stringify(await host.handle({ kind: 'unbind' }));
  return (JSON.parse(frame) as { leaf: { glance: Glance } }).leaf.glance;
};

// The acts the gold's rows are, as the campaign does them.
const gold = (t: Tiny) => t.gold.map(a => PlayerFrame.of(t.campaign).row(a.for ?? a.command ?? a.choice)?.action.id);

describe('who is to be asked along for an aim', () => {
  it('is one record, whoever reads it: the gold, the need, the aside, the reasons, the client', async () => {
    const t = await begun(), { recourse } = t.glance;
    expect(recourse).toMatchObject(asked);
    const act = recourse!.hand!.act!;
    expect(t.campaign.offered().find(o => o.id === act)).toMatchObject({ schema: 'recruit', speaker: 't__hob' });
    expect(gold(t)).toEqual([act]);
    expect(t.glance.continuance?.said).toBe('Your aim\'s fight is beyond you alone: ask Hob, at the green, to go with you.');
    expect(AimAside.helped(t.campaign, { here: 't__green' })).toBe(recourse!);
    expect(t.glance.why!.recourse).toBe(recourse!);
    expect(FourWhys.lines(t.glance.why!)[0]).toBe(`> the aim's band t__troll [beyond] ask t__hob, at t__green: ${act}`);
    expect((await sent(t.session)).recourse).toEqual(recourse!);
  }, 60000);
  it('stands as it was after a change it does not turn on, and is made again for one that it does', async () => {
    const t = await begun(), was = t.glance.recourse!;
    await t.perform('t__ring');
    expect(t.glance.recourse).toBe(was);
    // The purse short of his price: nobody is to be asked, he is still said, with his price, and the fight is no less
    // beyond them (OR-12516).
    t.journey.coin(3);
    expect(t.look().glance.recourse).toEqual({ of: 't__slay', by: 'band', what: 't__troll', why: 'beyond',
      dear: { who: 't__hob', at: 't__green', hire: 4 } });
    t.journey.coin(4);
    expect(t.look().glance.recourse).toEqual(was);
    await t.perform('t__offend');
    expect(t.glance.recourse!.hand).toBeUndefined();
    expect(gold(t)).not.toContain(was.hand!.act);
  }, 60000);
  it('has the way to them where they are elsewhere, and nobody once they are along', async () => {
    const t = await begun();
    await t.perform('go(t__track,t__mouth)');
    const { hand } = t.glance.recourse!;
    expect(hand).toMatchObject({ who: 't__hob', at: 't__green', by: 't__green', near: true });
    expect(hand!.act).toBe('go(party,t__track,t__mouth,t__green)');
    expect(gold(t)).toEqual([hand!.act]);
    // Two ways off, toward them by the first; and not said to be at hand, so that the gold does not lead there yet
    // (OR-12661).
    await t.perform('go(t__spur,t__ridge)');
    expect(t.glance.recourse!.hand).toEqual({ who: 't__hob', at: 't__green', paid: true, by: 't__mouth',
      act: 'go(party,t__spur,t__ridge,t__mouth)' });
    await t.perform('go(t__spur,t__mouth)');
    await t.perform('go(t__track,t__green)');
    await t.perform('recruit(t__hob)');
    expect(t.glance.recourse?.hand).toBeUndefined();
  }, 60000);
});
