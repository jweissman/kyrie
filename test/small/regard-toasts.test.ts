import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { StandingTown as S } from '../support/standing-town';
import { ToldWalk } from '../support/told-walk';
import { ConsequencePolicy } from '../../src/campaign/consequence-policy';
import { JourneyLeg } from '../../src/record/journey-leg';
import { TerminalScene } from '../../src/cli/terminal-scene';
import { Toasts } from '../../src/presentation/toasts';
import type { ActConsequence } from '../../src/record/act-consequence';
import type { CampaignEvent } from '../../src/record/command-event';
import type { Leaf } from '../../src/presentation/narrator';

// Someone's regard for the company, risen or fallen (OR-9681): a consequence of the command's, read from the world's
// change alone (RegardConsequences), of whoever the company could see think it, and said by one toast.
const party = [{ name: 'Tam', raceId: 'human', classId: 'warrior' }];
const green = `
  Place green "the green" is room at 0, 0 outdoors.
  Place lane "the lane" is room at 1, 0 outdoors.
  Place cellar "the cellar" is room at 0, 1 underground.
  Passage gate "the gate" is path between green and lane taking 1 hour.
  Passage steps "the steps" is steps between green and cellar.
  Company party "You" of 1 at green.
  Person ama "Ama, the carter" at green { Peaceable. Pronouns she. }
  Person hob "Hob" at green { Peaceable. Pronouns he. }
  Person far "Farrow" at lane { Peaceable. Pronouns he. }
  Relation asked(group). Relation left(group). Initially Set standingWith(hob, party) to 2.
  Rule far_hears when asked(party) once { Increase standingWith(far, party) by 1. Assert grateful(far, party). }
  Topic good with ama "Tell Ama the road is clear" when true once { Says "'Is it?' says Ama.".
    On discuss { Increase standingWith(ama, actor) by 1. Assert asked(actor). } }
  Topic both with ama "Give Ama and Hob the news" when true once { Says "'Well,' says Ama.".
    On discuss { Assert grateful(ama, actor). Increase standingWith(ama, actor) by 2. Assert grateful(hob, actor). } }
  Topic ill with hob "Tell Hob his gate wants mending" when true once { Says "'Does it?' says Hob.".
    On discuss { Decrease standingWith(hob, actor) by 1. } }
  Topic home with hob "Send Hob home" when true once { Says "'Then I will,' says Hob.".
    On discuss { Assert grateful(hob, actor). Retract at(hob, green). Assert at(hob, lane). } }
  Topic hide with ama "Ask Ama to keep out of sight" when true once { Says "'If you like.'".
    On discuss { Assert unseen(ama, actor). Assert left(actor). } }
  Rule ama_unseen when left(party) once { Increase standingWith(ama, party) by 1. Increase standingWith(hob, party) by 1. }
  Goal false.`;
const start = () => Tiny.start(green, { horizon: ['bonds', 'belongings'], party });
const regard = (leaf: Leaf) => (leaf.toasts ?? []).filter(t => t.id.startsWith('regard')).map(t => t.text);
const ask = async (t: Tiny, who: string, topic: string) => {
  const offered = (id: string) => t.campaign.offered().find(o => o.id.startsWith(id))?.id;
  if (!offered(`t__${topic}`)) { await t.perform(offered(`talk_to(party,t__${who}`)!); }
  const walk = new ToldWalk(t.journey);
  await walk.turn(() => t.perform(offered(`t__${topic}`)!), topic);
  expect(walk.breaches).toEqual([]);
  return regard(t.leaf);
};
const last = (t: Tiny) => t.campaign.history.at(-1)!;

describe('someone\'s regard for the company', () => {
  it('risen or fallen is a consequence of the act\'s, and one toast that says who and which way', async () => {
    const t = await start();
    expect(await ask(t, 'ama', 'good')).toEqual(['Ama thinks better of you']);
    expect(last(t).consequences).toContainEqual({ kind: 'regard', who: 't__ama', name: 'Ama', amount: 1, handled: 'told' });
    expect(await ask(t, 'hob', 'ill')).toEqual(['Hob thinks less of you']);
  });
  it('is one thing said of a person, those alike together: gratitude before the standing risen with it', async () => {
    const t = await start();
    expect(await ask(t, 'ama', 'both')).toEqual(['Ama and Hob are grateful to you']);
  });
  it('is no sentence of the story: the log\'s update, and nothing the voices say beside it', async () => {
    const t = await start();
    await ask(t, 'ama', 'both');
    const about = t.leaf.exchange!.lines.filter(l => /grateful|will not forget/.test(l.text));
    expect(about.map(l => [l.text, l.update])).toEqual([['Ama and Hob are grateful to you.', true]]);
    expect(new TerminalScene().lines(t.screen, t.leaf, 'act')).toContain('[Ama and Hob are grateful to you]');
  });
});

describe('what the company has no grounds to know', () => {
  it('is not said: someone elsewhere, whose regard moved by the same act', async () => {
    const t = await start();
    await ask(t, 'ama', 'good');
    expect(t.world.number({ kind: 'call', name: 'standingWith', args: ['t__far', 'party'] })).toBe(1);
    expect(last(t).consequences?.filter(c => c.kind === 'regard').map(c => 'who' in c && c.who)).toEqual(['t__ama']);
    // It is the world elsewhere's, and so classed: no change goes unclassified.
    const line = '+ standingWith(t__far, party) = 1';
    expect(ConsequencePolicy.classify(line, last(t).consequences!, 'party')).toBe('silent');
    expect(ConsequencePolicy.classify('+ standingWith(t__ama, party) = 1', last(t).consequences!, 'party')).toBe('told');
  });
  it('nor someone hidden from it, while one beside them is', async () => {
    const t = await start();
    expect(await ask(t, 'ama', 'hide')).toEqual(['Hob thinks better of you']);
  });
  it('but one it saw off, by the act that sent them, is', async () => {
    expect(await ask(await start(), 'hob', 'home')).toEqual(['Hob is grateful to you']);
  });
  it('and the shrine-keeper\'s bell sold across the green is hers to say, when next it comes', async () => {
    const t = await S.start(S.nature('provider')), c = t.campaign;
    const came = async (...steps: string[]) => {
      const from = c.history.length;
      await t.play(...steps);
      return c.history.slice(from).map(e => Toasts.line({ toasts: Toasts.of(c, e, {}) })).filter(x => /\byou$/.test(x));
    };
    await S.asked(t);
    expect(await came('^Give Samwise 5 coin for the shrine')).toEqual(['−5 coin (25 now) · Samwise thinks better of you']);
    const said = await came('?^Take your leave', 'To the green', '>t__oak_ud', 'Search here', 'Take', '>t__oak_green',
      'To Levan\'s store', '?^Talk to Levan', 'Sell › A bronze hand-bell', '?^Take your leave', 'Wait a while');
    expect([S.standing(t), said]).toEqual([1, []]);
  });
});

describe('over a journey\'s legs', () => {
  const part = (consequences: ActConsequence[]) => ({ action: 'deed(party)', result: 'success', elapsed: 1, changes: [],
    combat: [], consequences }) as unknown as CampaignEvent;
  const moved = (amount: number, grateful?: boolean): ActConsequence => ({ kind: 'regard', who: 'ama', name: 'Ama',
    amount, ...grateful === undefined ? {} : { grateful }, handled: 'told' });
  const over = (...all: ActConsequence[]) => {
    const legs = all.map((c, i) => i ? JourneyLeg.mark(part([c])) : part([c]));
    const view = { readout: { partyIds: ['tam'] }, history: legs } as unknown as Parameters<typeof Toasts.of>[0];
    const toasts = Toasts.of(view, legs.at(-1)!, {} as Leaf);
    // Each has the toast for its witness, unless they come to nothing.
    expect(toasts.flatMap(x => x.of)).toEqual(toasts.length ? all : []);
    return toasts.map(x => x.text);
  };
  it('it is what they come to, said once', () => {
    expect(over(moved(1), moved(1))).toEqual(['Ama thinks better of you']);
    expect(over(moved(1), moved(-2))).toEqual(['Ama thinks less of you']);
    // Thought of as before: the log's alone, since it makes no difference (OR-11371).
    expect(over(moved(1), moved(-1))).toEqual([]);
    expect(over(moved(0, true), moved(0, false))).toEqual(['Ama is no longer grateful to you']);
  });
});
