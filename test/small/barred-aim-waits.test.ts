import { describe, expect, it } from 'bun:test';
import { DeepSounds } from '../../src/world/deep/deep-sounds';
import { LevelEarned } from '../support/level-earned';
import { Tiny } from '../support/tiny';

const many = 'bear. Numbers 3', held = 'The way on, to the king\'s hall, is held by more than';
// An aim whose way on is held by more than the company can take waits until something has changed that bears on it,
// and is led to no more meanwhile (AimAside.held, WaysOfAim.stopped). It was so of a room not yet seen, or where no
// more of the site was left; not of a room the aim names, with more of its site still to be seen. S0's warrior, told at
// the king's door that the hall was more than they could take, slept, bought a candle, was joined by one who made no
// odds, and was led down to the door to be told so again, three times over (28 December, DR-510).
class Barrow {
  // band: what holds the hall. drawn: whether it can be called out of it, and no row leads in to it at all. other: a
  // third aim held.
  static world(band: string, drawn: boolean, other: boolean): string {
    return `Place town "Ley" is settlement. Place green "the green" is room within town outdoors.
  Place mill "the mill" is room within town indoors.
  Place barrow "the barrow" is site. Place mouth "the forecourt" is room within barrow outdoors.
  Place foot "the stair foot" is room within barrow underground.
  Place ante "the antechamber" is room within barrow underground.
  Place heart "the king's hall" is room within barrow underground.
  Place bones "the ossuary" is room within barrow underground.
  Passage milldoor "the mill door" is doorway between green and mill.
  Passage lane "the lane" is path between green and mouth taking 5 minutes.
  Passage stair "the stair" is stair between mouth and foot. Passage door "the king's door" is doorway between foot and ante.
  Passage crawl "the crawl" is path between ante and heart. Passage arch "the arch" is path between foot and bones.
  Person wights "the king's guard" at heart { Role "the king's guard". Species ${band}. Temperament territorial. Lair heart. }
  ${drawn ? 'Initially Assert drawable(wights).' : ''}
  ${DeepSounds.beside({ id: 'wights', room: 'heart', temperament: 'territorial' }, ['ante']).join('\n  ')}
  Item sheet "a sheet in her hand" is torch at heart.
  Person hob "Hob" at mill { Role "a ditcher". Ancestry human. Calling warrior. Peaceable. Pronouns he. }
  Person maud "Maud" at mill { Role "a miller". Profession priest. Peaceable. Pronouns she.
    Offers lodging "a pallet by the stones" for 1 coin. }
  Relation asked(group). Relation mended(group). Relation heard(group).
  Topic rain with maud "Ask {maud} about the rain" when true once { Says "'Wet,' says {maud}.". On discuss { Assert asked(actor). } }
  Topic sacks_torn with maud "Ask {maud} what is torn" when true once { Says "'The sacks,' says {maud}, and it is soon mended.".
    On discuss { Assert mended(actor). } }
  Topic along with hob "Ask {hob} along" when true once { Says "'Gladly,' says {hob}.".
    On discuss { Assert willing(hob, actor). } }
  Initially Set hire(hob) to 0.
  Objective after when not carries(party, sheet) toward heart "Find your sister in {heart}.".
  Objective sacks when not mended(party) toward mill "See what the mill wants.".
  ${other ? 'Objective ditch when not heard(party) toward hob "Ask Hob about the ditch.".' : ''}
  Company party "You" of 1 at green. Initially Set quantity(party, gold) to 5.
  Goal false.`;
  }
  // Down to the antechamber, where the page says what holds the way, and home again.
  static async told(band: string, { drawn = false, other = false, earned = false } = {}):
    Promise<{ t: Tiny; said: string | undefined }> {
    const t = await Tiny.start(this.world(band, drawn, other), {
      horizon: ['conflict', 'inhabitants', 'probing', 'belongings', 'bonds', 'services', 'needs'],
      party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }] });
    if (earned) { LevelEarned.by(t.campaign); t.look(true); }
    t.follow('after');
    for (const way of ['lane,t__mouth', 'stair,t__foot', 'door,t__ante']) { await t.perform(`go(t__${way})`); }
    const said = t.glance.continuance?.said;
    for (const way of ['door,t__foot', 'stair,t__mouth', 'lane,t__green']) { await t.perform(`go(t__${way})`); }
    return { t, said };
  }
  static async waits(drawn: boolean): Promise<void> {
    const { t, said } = await this.told(many, { drawn });
    expect(said).toStartWith(held);
    const down = [this.down(t)];
    for (const act of ['To the mill', 'Ask Maud about the rain', 'Wait until dark', 'Ask Hob along',
      'Ask Hob to join', 'To the green']) {
      await t.play(act);
      down.push(this.down(t));
    }
    expect(down).toEqual(Array(7).fill(false));
    expect(t.glance.continuance?.said).toStartWith(held);
    expect(t.glance.acts.map(a => a.label)).toContain('Resolve to see what the mill wants');
  }
  // The aims offered to be taken up, the mill's done and none followed; other: whether there is a third.
  static async offered(other: boolean): Promise<string[]> {
    const { t } = await this.told(many, { other });
    t.follow('sacks');
    await t.play('To the mill', 'Ask Maud what is torn');
    return t.glance.acts.filter(a => a.why === 'held').map(a => a.label);
  }
  // Whether the page leads down to it from here, by gold or by a plain way.
  static down(t: Tiny): boolean { return t.glance.acts.some(a => a.exit === 'exit:t__mouth' || /barrow|forecourt/.test(a.label)); }
}
describe('an aim whose way on is more than the company can take', () => {
  it('waits, whatever else is done, and other work leads', async () => { await Barrow.waits(false); });
  it('waits so where what holds it could be called out, and no row leads in', async () => { await Barrow.waits(true); });
  it('is led to again once somebody has come along who makes the odds', async () => {
    const { t } = await Barrow.told('goblin. Level 1. Numbers 2');
    expect(Barrow.down(t)).toBe(false);
    await t.play('To the mill', 'Ask Hob along', 'Ask Hob to join', 'To the green');
    expect([Barrow.down(t), t.glance.continuance?.kind]).toEqual([true, 'step']);
    expect(t.glance.continuance?.said ?? '').not.toContain('is held by');
  });
  it('is offered again, the other work done, after what can be gone on with', async () => {
    expect(await Barrow.offered(true)).toEqual(['Resolve to ask Hob about the ditch']);
  });
  it('is offered again, the other work done, where nothing else is', async () => {
    expect(await Barrow.offered(false)).toEqual(['Resolve to find your sister in the king\'s hall']);
  });
  it('is said to want what it wants now, and never a night that has been slept', async () => {
    const { t, said } = await Barrow.told(many, { earned: true });
    expect(said).toContain('a night under a roof first');
    await t.play('To the mill', 'Ask Hob along', 'Ask Hob to join');
    await t.perform(t.gold[0]!.command!);
    expect(t.screen.party[0]!.toward).toMatchObject({ level: 3, ready: false });
    await t.play('To the green');
    expect(t.glance.continuance?.said).toStartWith(held);
    expect(t.glance.continuance?.said).not.toContain('a night under a roof');
  });
});
