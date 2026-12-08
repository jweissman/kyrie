import { describe, expect, it } from 'bun:test';
import { ActionIdentities } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { FourAsks } from '../../src/presentation/four-asks';
import { Attending } from '../../src/presentation/attending';
import { PlayerView } from '../../src/presentation/player-view';
import { SceneModel } from '../../src/presentation/scene';
import { QuestionAsked } from '../../src/frame/question-asked';
import type { Frame } from '../../src/creation/protocol';
import type { Choice } from '../../src/presentation/choice-list';

// Every offered row carries the act it performs by its bound identity (OR-8079; OR-7968's second consumer, after the
// receipt): the row's Choice.act is its act's ActionIdentity, and what a talk is led for carries it too
// (Promoted.forAct), so that one of the four titled by a question asks it by identity (FourAsks, OR-2324's one
// press), never by its command's spelling; and the session knows a word said by the act it performs (PlaySession).
const kitchen = `
  Place kitchen "the kitchen" is room at 0, 0 indoors.
  Company party "You" of 1 at kitchen.
  Person brother "Wat" at kitchen { Role "your brother". Ancestry human. Peaceable. Pronouns he. }
  Initially Assert kin(party, brother).
  Topic father with brother "Ask Wat about Father" when true {
    Says "'He took the cart to the fair at Brough,' says Wat.".
  }
  Topic cart with brother "Ask Wat about the cart" when true {
    Says "'It came back on its own,' says Wat.".
  }
  Goal false.`;
const rows = (t: Tiny): Choice[] => Attending.all(SceneModel.build(t.screen).subjects.flatMap(s => s.choices));
describe('a row carries the act it performs (OR-8079)', () => {
  it('by its bound identity, the same as the act offered by its command', async () => {
    const t = await Tiny.start(kitchen, { horizon: [] });
    const asks = rows(t).filter(c => c.act?.installation === 't');
    expect(asks.map(c => c.act)).toEqual([{ installation: 't', declaration: 'father' },
      { installation: 't', declaration: 'cart' }]);
    // Each is the act its command offers: a row's command and its act are the one act's (the talk's too).
    for (const c of rows(t)) {
      expect(t.campaign.operator(PlayerView.resolve(t.campaign, c.command!))?.identity).toEqual(c.act);
    }
    // What the four lead the talk for is the act, by its identity.
    const led = t.glance.acts.find(a => a.for);
    expect(led?.forAct).toEqual({ installation: 't', declaration: 'father' });
  });
  it('is what the word within a talk is found by: its identity, not its command\'s spelling', () => {
    const father = { installation: 't', declaration: 'father' }, cart = { installation: 't', declaration: 'cart' };
    const talk: Choice = { id: 'wat', label: 'Talk to Wat', tone: 'neutral' as never, command: 'talk_to(party,wat)',
      opens: 'talk', children: [
        { id: 'wat/a', label: 'Ask Wat about the cart', tone: 'neutral' as never, command: 't__father(party)', act: cart },
        { id: 'wat/b', label: 'Ask Wat about Father', tone: 'neutral' as never, command: 't__x(party)', act: father }] };
    // Led for Father by identity, it asks Father, whatever its command is spelt.
    expect(FourAsks.word(undefined, { for: 't__father(party)', forAct: father }, talk)?.id).toBe('wat/b');
    expect(ActionIdentities.same(FourAsks.word(undefined, { for: 'nothing', forAct: cart }, talk)?.act, cart)).toBe(true);
    // An act the engine makes (no identity) is found by its command, as before.
    expect(FourAsks.word(undefined, { for: 't__x(party)' }, talk)?.id).toBe('wat/b');
  });
  it('asks the question at one press, the session knowing the word by its act', async () => {
    const t = await Tiny.start(kitchen, { horizon: [] });
    const place = QuestionAsked.settle(t.session, { screen: t.screen, leaf: t.leaf } as Frame).place!;
    await t.perform(place.rows[0]!.command!);
    // Two receipts at one press: the talk opened, then the question asked in it, by its act.
    expect(t.session.receipts.slice(-2).map(r => r.act?.declaration)).toEqual(['talk_to', 'father']);
  });
  // As it is installed, a person's acts are the acts their list names, by those acts' identities (OR-8079): their own
  // wait, stored apart from the shared rules' (own_wait: ModuleShadow), is theirs; the shared rules' are the world's.
  it('gives a person, installed, the acts their list names, each by its identity', async () => {
    const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  Person carter "Ama" at yard { Role "a carter". Peaceable. Uses wait, haul, wait_hour. }
  Action haul(actor: group) "Haul the sacks" { Requires able(actor). Time 1. }
  Action wait(actor: group) "Wait by the cart" { Requires able(actor). Time 1. }
  Goal false.`;
    const t = await Tiny.start(yard, { horizon: [] });
    const carter = t.campaign.actors.find(a => a.id === 't__carter')!;
    const ops = new Map(t.campaign.module.actions.map(a => [a.id, a.identity]));
    expect(carter.actions.map(id => [id, ops.get(id)])).toEqual([
      ['t__own_wait', { installation: 't', declaration: 'wait' }], ['t__haul', { installation: 't', declaration: 'haul' }],
      ['wait_hour', { installation: 'world_core', declaration: 'wait_hour' }]]);
  });
});
