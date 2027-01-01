import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Undertakings } from '../../src/presentation/undertakings';
import { AimContinuity } from '../../src/presentation/aim-continuity';
import { GoldBreach } from '../support/gold-breach';

// With an aim held and none followed, what stands is said, and nothing is gold (OR-9649). The gold on the deployed
// page (OR-8094), a life come with the lost sister's letter, had found her cloak-pin at the wood's top and stood there
// with nothing gold and nothing said: the errand seen through, nothing followed, the old stones held and offered to be
// taken up, and the glance silent. Gold comes only with an aim chosen (the owner, 12 November), so a new character, or
// one whose errand is done, sees none; the glance says so (a frontier), never a silent stop. With nothing held at all
// it says nothing (GoldBreach: no aim followed nor held, no continuance).
const path = (held: boolean) => `
  Place wood "the wood" is room outdoors.
  Place far "the far end of the path" is room outdoors.
  Place stones "the old stones" is room outdoors.
  Passage on_path "the path on" is path between wood and far taking 10 minutes.
  Passage stone_path "the path to the stones" is path between far and stones taking 10 minutes.
  Company party "You" of 1 at wood.
  Objective onward when not been(party, far) toward far "Go on to the far end of the path.".
  ${held ? 'Objective stones_go when not been(party, stones) toward stones "The old stones lie past the path\'s end.".' : ''}
  Goal false.`;
const unled = (t: Tiny) => ({ followed: Undertakings.followed(t.campaign)?.id,
  gold: t.glance.acts.filter(a => a.continues).map(a => a.label), going: t.glance.continuance,
  breach: GoldBreach.of(t.campaign, t.glance, t.screen) });
const said = { kind: 'frontier' as const, said: AimContinuity.unfollowed };

describe('the gold with an aim held and none followed', () => {
  it('says what stands to a new character, nothing gold', async () => {
    const t = await Tiny.start(path(true), { horizon: [] });
    expect(unled(t)).toEqual({ followed: undefined, gold: [], going: said, breach: undefined });
    // The way there takes the aim up (HeldWay).
    expect(t.glance.acts.filter(a => a.aim).map(a => a.label)).toEqual(['Set out on to the far end of the path']);
  });
  it('says what stands once the aim followed is seen through, nothing gold', async () => {
    const t = await Tiny.start(path(true), { horizon: [], follow: 'onward' });
    expect(t.gold.map(a => a.label)).toEqual(['To the far end of the path']);
    await t.play('To the far end of the path');
    expect(t.where()).toBe('t__far');
    expect(unled(t)).toEqual({ followed: undefined, gold: [], going: said, breach: undefined });
    // The stones' aim is offered in the row of the way there (OR-13284), and not gold until it is gone by.
    expect(t.glance.acts.filter(a => a.aim === 't__stones_go').map(a => a.label)).toEqual(['To the old stones']);
  });
  it('says nothing where nothing is held', async () => {
    const t = await Tiny.start(path(false), { horizon: [], follow: 'onward', unread: true });
    await t.play('To the far end of the path');
    expect(unled(t)).toEqual({ followed: undefined, gold: [], going: undefined, breach: undefined });
  });
});
