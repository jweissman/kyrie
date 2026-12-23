import { ToldNames } from '../../src/campaign/told-names';
import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ToldWalk } from '../support/told-walk';
import type { Campaign } from '../../src/campaign/campaign';
import type { CampaignEvent } from '../../src/record/command-event';
import { VisitedPlaces } from '../../src/presentation/visited-places';
import { LeadsOn } from '../../src/presentation/leads-on';
import { ScreenModel } from '../../src/ui/screen-model';
import { Runner } from '../../src/cli/runner';

// A place named in what the company is told is a lead (careful-reader-v3-5, P114-P119, OR-10202: Myriil named the
// house where work is heard of, and the market's rows had no way there until an aim was taken up; she named a notice
// by the well the world did not hold). Read by the entity the words were written with ({lane}), never by a name found
// in them, and kept with the history (CampaignEvent.places): come somewhere a way leads straight there, it is led
// with, saying who told of it, and the four where it was told do not move under it; and a place told of that no
// known way reaches breaks the telling's contract.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place court "the well-court" is room at 0, 1 outdoors.
  Place lane "the tanners' lane" is room at 1, 1 outdoors.
  Place vault "the sealed vault" is room at 5, 5.
  Passage arch "the arch" is path between yard and court.
  Passage alley "the alley" is path between court and lane.
  Company party "You" of 1 at yard.
  Person tam "Tam" at yard { Role "a carter". Ancestry human. Peaceable. Pronouns he. }
  Topic road with tam "Ask Tam where work is" when able(actor) once { Says "'Try {lane},' says Tam.". }
  Topic vaulted with tam "Ask Tam what lies under the town" when able(actor) once { Says "'{vault}, they say,' says Tam.". }
  Goal false.`;
const party = [{ name: 'Hild', raceId: 'human', classId: 'warrior' }];
const start = () => Tiny.start(yard, { horizon: [], party });

describe('a place told of', () => {
  it('keeps only the directions the company heard, including a failure and an act completed before a fight', async () => {
    const { campaign } = await start();
    const topic = campaign.offered()[0]!;
    const act = { ...topic, report: 'Try {t__lane}.', otherwise: 'Back to {t__court}.', told: undefined };
    const tried = ToldNames.act(campaign, act, false);
    expect(tried.places).toEqual(['t__court']);
    expect(ToldNames.response('Interrupted.', tried.places, { text: 'Interrupted.' }, true)).not.toHaveProperty('places');
    expect(ToldNames.response(tried.response, tried.places, { text: 'Interrupted.' }, false).places).toEqual(['t__court']);
    expect(ToldNames.act(campaign, act, true).places).toEqual(['t__lane']);
  });
  it('keeps a bound direction and the voice that gave it when an event answers an act', async () => {
    const t = await Tiny.start(yard + `
      Relation pointed(place).
      Action ask(actor: group) "Call out" { Requires true. On success { Assert pointed(lane). } }
      Event reply at yard when pointed(?road) "Listen.", "Work in {?road}." said by tam.
    `, { horizon: [], party });
    await t.play('Call out');
    const c = t.campaign, said = c.history.at(-1)!;
    expect(said.perceptions?.find(p => p.id.startsWith('t__reply@'))?.text).toContain("tanners' lane");
    expect(said.places).toEqual(['t__lane']);
    await t.play('To the well-court');
    expect([...LeadsOn.told(c, ScreenModel.build(c))]).toEqual([['exit:t__lane', 'as Tam told you']]);
  });
  it('reads a direction once on leaving, even if named late, and forgets a discarded visit', async () => {
    const { campaign: c } = await start(), history: CampaignEvent[] = [];
    const view = { history, module: c.module, world: c.world, changed: c.changed.bind(c) } as unknown as Campaign;
    const leads = () => [...VisitedPlaces.account(view, 'party').told];
    let reads = 0;
    const turn = (changes: string[]): CampaignEvent => ({ action: 'wait', changes, combat: [], elapsed: 1,
      result: 'success' });
    const first = turn([]);
    history.push(first);
    expect(leads()).toEqual([]);
    Object.defineProperty(first, 'places', { get() { reads++; return ['lane']; } });
    history.push({ ...turn([]), places: ['lane'], speaker: 'tam' }, { ...turn(['+ at(party, court)']), places: ['yard'] });
    expect(leads()).toEqual([['lane', undefined]]);
    history.push(turn([]));
    expect(leads()).toEqual([['lane', undefined]]);
    expect(reads).toBe(1);
    history.length = 1;
    expect(leads()).toEqual([]);
    history[0] = { ...turn([]), places: ['vault'], speaker: 'tam' };
    history.push(turn(['+ at(party, court)']));
    expect(leads()).toEqual([['vault', 'tam']]);
  });
  it('is kept with the history, and come near it, the way there is led with, saying who told of it', async () => {
    const t = await start(), c = t.campaign;
    await t.play('Talk to Tam', 'Ask Tam where work is', 'Take your leave');
    expect(c.history.flatMap(e => e.places ?? [])).toEqual(['t__lane']);
    expect([...LeadsOn.told(c, ScreenModel.build(c))]).toEqual([]);
    await t.play('To the well-court');
    expect([...LeadsOn.told(c, ScreenModel.build(c))]).toEqual([['exit:t__lane', 'as Tam told you']]);
    const four = (new Runner(t.session).said() as { offer: { primary: { label: string }[] } }).offer.primary;
    expect(four.map(o => o.label)).toContain('To the tanners\' lane');
  });
  it('that no known way reaches breaks the telling\'s contract', async () => {
    const walk = new ToldWalk((await start()).journey);
    await walk.played('Talk to Tam', 'Ask Tam where work is', 'Ask Tam what lies under the town');
    expect(walk.breaches.filter(b => / false: /.test(b))).toEqual([expect.stringContaining('t__vault told of, and no '
      + 'way from t__yard reaches it')]);
  });
});
