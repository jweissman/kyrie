import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { Played } from '../support/played';
import { ToldContract } from '../support/told-contract';
import { FightBegun } from '../../src/presentation/fight-begun';
import { PlayerView } from '../../src/presentation/player-view';
import { ScreenModel } from '../../src/ui/screen-model';
import { ActionFeedbackView } from '../../src/presentation/action-feedback';
import { TalkLines } from '../../src/frame/talk-lines';
import type { Frame } from '../../src/creation/protocol';
import { PlayTranscript } from '../../src/session/play-transcript';
import { Spoken } from '../../src/presentation/spoken';
import { Narrator } from '../../src/presentation/narrator';
import type { CampaignEvent } from '../../src/record/command-event';
import type { Screen } from '../../src/presentation/screen-types';
import type { CreatureStore } from '../../src/creature-store';

// The telling's contract (OR-10066; the cold runs of 24 December failed mostly on telling that disagreed with the
// act): a change of note told by a line made from what covers it, never by its words; no one drawn here whom the world
// has elsewhere or dead; and a row's promise (a bout, a forecast, a thing taken) held to what its act did.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place lane "the lane" is room at 1, 0 outdoors.
  Passage gate "the gate" is path between yard and lane.
  Company party "You" of 1 at yard.
  Person tam "Tam" at yard { Role "a carter". Ancestry human. Peaceable. Pronouns he. }
  Entity route: fact "The carters' road".
  Item comb "a bone comb" is jeweled_box at yard.
  Action ask_road(actor: group, site: place) "Ask Tam the road" {
    Requires at(actor, site) and at(actor, yard) and not knows(party, route).
    On success { Assert knows(party, route). }
    Result "Tam points you down the lane.".
  }
  Goal false.`;
const party = [{ name: 'Hild', raceId: 'human', classId: 'warrior' }];
const start = () => Tiny.start(yard, { horizon: ['belongings'], party });
const act = (t: Tiny, pattern: RegExp) => t.journey.choices().find(x => pattern.test(x.command))!.command;

describe('a change of note', () => {
  it('omits the echo only for a wait told by the engine as passing time', async () => {
    const t = await start(), c = t.campaign, before = PlayerView.observe(c);
    const event = await Played.leg(t.session, 'wait'), screen = ScreenModel.build(c);
    const feedback = ActionFeedbackView.read(c, event, before);
    expect(feedback).toMatchObject({ fallback: 'wait', result: 'It is still morning.' });
    const leaf = Narrator.leaf(c, screen, { event, feedback, moved: false });
    const first = leaf.exchange!.lines[0]!;
    expect(first.passageOfTime).toBe(true);
    const echoes = (line: typeof first) => TalkLines.lines({ leaf: { exchange: { lines: [line] } } } as Frame,
      { id: 'pause', label: 'Wait a while', tone: 'way' }, 'Wait a while').some(l => l.kind === 'you');
    expect(echoes({ ...first, text: 'The bells toll.' })).toBe(false);
    expect(echoes({ text: 'Time passes.', kind: 'speech' })).toBe(true);
  });
  it('omits the plain arrival but keeps authored consequences beginning the same way (OR-9547)', async () => {
    const t = await start(), c = t.campaign, before = PlayerView.observe(c);
    const event = await Played.leg(t.session, act(t, /^go\(/)), screen = ScreenModel.build(c);
    const plain = ActionFeedbackView.read(c, event, before);
    expect(plain.fallback).toBe('arrival');
    const response = 'You arrive at the gate too late. The cart has gone.';
    const authored = ActionFeedbackView.read(c, { ...event, response }, before);
    expect(authored.fallback).toBeUndefined();
    const lines = (feedback: typeof plain) => Narrator.leaf(c, screen, { event, feedback, moved: true })
      .exchange?.lines.map(l => l.text) ?? [];
    expect(lines({ ...plain, result: 'Here is the lane.' })).not.toContain('Here is the lane.');
    expect(lines(authored)).toContain(response);
    const witnessed = 'Tam drops the reins.', other = 'You witness: the seal is broken.';
    const withNews = { ...plain, immediate: [{ text: 'At the gate: ' + witnessed, witnessed }, { text: other }] };
    expect(ActionFeedbackView.fought(withNews).immediate).toEqual([withNews.immediate[0]!]);
    expect(lines(withNews)).toEqual(expect.arrayContaining([witnessed, other]));
    const step = { id: 0, said: 'Go', move: true, moved: true, place: 'lane', placeName: 'the lane', elapsed: event.elapsed };
    const entry = PlayTranscript.entry(event, withNews, step);
    expect(entry.lines).toEqual(expect.arrayContaining([witnessed, other]));
    expect(entry.lines).not.toContain(plain.result);
    expect(PlayTranscript.entry(event, authored, step).lines.join(' ')).toContain(response);
  });
  it('keeps the end of a reply that opens with a discovery and filters only the facts behind a summary', async () => {
    const t = await start(), c = t.campaign, before = PlayerView.observe(c);
    const event = await Played.leg(t.session, act(t, /ask_road/)), action = { ...c.operator(event.action)!, schema: 'talk_to' };
    const summary = ActionFeedbackView.read(c, { ...event, response: undefined }, before);
    expect(summary.fromFacts?.ids).toEqual(['t__route']);
    const response = summary.discoveries[0]! + '. Take care at the ford.';
    const answer = ActionFeedbackView.read(c, { ...event, response }, before);
    expect(Spoken.kept(c, action, { feedback: answer }).result).toBe(response);
    const warning = 'Take help.';
    const kept = Spoken.kept(c, action, { feedback: { ...summary,
      discoveries: ['Mist rises.', ...summary.discoveries], learned: ['mist', 't__route'],
      fromFacts: { ids: ['mist', 't__route'], warning }, result: 'Mist rises. The road. Take help.' } });
    expect(kept.learned).toEqual(['t__route']);
    expect(kept.discoveries).toEqual(summary.discoveries);
    expect(kept.result).toBe(summary.result + ' ' + warning);
  });
  it('is told by the line made from what covers it, never by words alike', async () => {
    const t = await start(), c = t.campaign, contract = new ToldContract();
    const from = c.history.length, snapshot = PlayerView.observe(c);
    contract.before(ScreenModel.build(c));
    const event = await Played.leg(t.session, act(t, /ask_road/));
    const screen = ScreenModel.build(c);
    expect(contract.turn(c, { from, snapshot, screen })).toEqual([]);
    // The same words, made from nothing that covers it: untold.
    const feedback = ActionFeedbackView.read(c, event, snapshot);
    const lines = Narrator.leaf(c, screen, { event, feedback, moved: false }).exchange!.lines
      .map(({ source: _, ...l }) => l);
    expect(lines.some(l => /points you down the lane/.test(l.text))).toBe(true);
    expect(ToldContract.untold(c, event, { lines, observed: [], noted: new Set() }).map(b => b.change))
      .toEqual(['+ knows(party, t__route): covered by act:t__ask_road, not drawn']);
  });
});
describe('someone drawn here', () => {
  it('is where the world has them, and as alive as it has them', async () => {
    const t = await start(), c = t.campaign, drawn = ScreenModel.build(c);
    expect(drawn.people.map(p => p.id)).toContain('t__tam');
    expect(ToldContract.present(c, drawn)).toEqual([]);
    const at = (place: string) => ModuleWriter.call('at', 't__tam', place);
    c.commitWorld(c.world.apply([{ kind: 'retract', call: at('t__yard') }, { kind: 'assert', call: at('t__lane') }]));
    expect(ToldContract.present(c, drawn).map(b => `${b.kind}: ${b.change}`))
      .toEqual(['false: t__tam said here at t__yard; the world has it at t__lane']);
    c.commitWorld(c.world.apply([{ kind: 'retract', call: at('t__lane') }, { kind: 'assert', call: at('t__yard') },
      { kind: 'assert', call: ModuleWriter.call('dead', 't__tam') }]));
    expect(ToldContract.present(c, drawn).map(b => b.change)).toEqual(['t__tam drawn standing; the world has no body of theirs standing (dead)']);
  });
});
describe('a companion fallen', () => {
  it('is drawn down, never standing, beside their own line at nothing (OR-10068)', async () => {
    const t = await Tiny.start(`${yard}\n  Initially Assert willing(tam, party).`, { horizon: ['belongings'], party });
    const c = t.campaign, tam = () => ScreenModel.build(c).people.find(p => p.id === 't__tam');
    await Played.leg(t.session, act(t, /^recruit/));
    const member = ScreenModel.build(c).party.find(m => m.id !== c.readout.partyIds[0]);
    expect(tam()?.state).toBeUndefined();
    const store = (c as unknown as { creatures: CreatureStore }).creatures, lease = store.acquire([member!.id]);
    try { lease.creatures[0]!.state.hp = 0; lease.commit(lease.creatures); } finally { lease.release(); }
    c.refreshProjection();
    expect(tam()?.state).toBe('down');
  });
});
describe("a row's promise", () => {
  it('is a thing carried once it is taken', async () => {
    const t = await start(), c = t.campaign, take = act(t, /^take_item\(.*comb/);
    const id = PlayerView.resolve(c, take);
    const event = { action: id, result: 'success', combat: [] } as unknown as CampaignEvent;
    expect(ToldContract.resolved(c, event)).toEqual([expect.stringMatching(/^t__comb not carried by /)]);
    expect(ToldContract.resolved(c, await Played.leg(t.session, take))).toEqual([]);
  });
  it('is a bout ended at its first fall, no one killed, and a fight forecast won not lost', async () => {
    const t = await start(), c = t.campaign, contract = new ToldContract();
    const row = { key: 'k', label: 'Spar with Tam', act: 'spar(t__tam)',
      reckoned: { danger: 'fair', text: 'You should beat him.', bout: true } };
    contract.before({ people: [{ acts: [row] }] } as unknown as Screen);
    const fight = { action: 'spar(t__tam)', result: 'success', changes: ['+ dead(t__tam)'], combat: [
      { type: 'initiative', turn: 0, order: [] }, { type: 'death', turn: 1, actor: 't__party_1' },
      { type: 'damage', turn: 2, actor: 't__tam', target: 't__party_1', rolled: 3, amount: 3, hp: 0 },
      { type: 'end', turn: 2, outcome: 'goblins', reason: 'elimination' }] } as unknown as CampaignEvent;
    const lies = contract.event(c, fight, { lines: [], screen: ScreenModel.build(c) }).filter(b => b.kind === 'lie');
    expect(lies.map(b => b.change)).toEqual([
      'Spar with Tam: a bout, no one killed; t__tam dead',
      'Spar with Tam: a bout, to the first fall; fought on after a fall',
      'Spar with Tam: forecast fair ("You should beat him."); the fight ended goblins, elimination']);
  });
});

// A bargain struck with the company is kept in an aim that names the other side (OR-10066; careful-reader-v3-3,
// P118-121: Garrick Thorne's wolves for twelve coin had been the talk's words alone, in no aim).
describe('a bargain struck', () => {
  const deal = (kept: boolean) => `${yard}
  Action strike(actor: group, site: place) "Shake on it with Tam" {
    Requires at(actor, site) and at(actor, yard) and not inDebtTo(tam, party).
    On success { Assert inDebtTo(tam, party). }
    Result "Tam spits on his palm.".
  }${kept ? `
  Objective tam_owed when inDebtTo(tam, party) toward tam "Tam owes you a cart-ride.".` : ''}`;
  const struck = async (kept: boolean) => {
    const t = await Tiny.start(deal(kept), { horizon: ['belongings'], party }), c = t.campaign;
    const event = await Played.leg(t.session, act(t, /strike/));
    return ToldContract.bargains(c, event, ScreenModel.build(c)).map(b => b.change);
  };
  it('is untold where no aim names the other side', async () => {
    expect(await struck(false)).toEqual(['a bargain struck with t__tam, kept in no aim']);
  });
  it('is kept where an aim does', async () => {
    expect(await struck(true)).toEqual([]);
  });
});

// A roll drawn is matched as the narrator draws it, a sentence (OR-10120; the quality lane's prince of s0, turn 35:
// "the pedlar makes the persuasion check" had been read as untold beside the narrator's "The pedlar makes …").
describe('a roll made', () => {
  it('is said as a sentence, one of the company named in lower case or not', () => {
    // By a companion, named; by the one who plays, "you" (OR-10936).
    const by = (partyIds: string[]) => ({ readout: { creatures: [{ id: 'p', name: 'the pedlar' }], partyIds },
      module: { entities: [] } }) as unknown as Parameters<typeof FightBegun.rolls>[0];
    const check = { type: 'check', turn: 0, actor: 'p', skill: 'persuasion', rolled: 22, die: 20, difficulty: 13,
      success: true, stat: 'charisma', modifier: 2, trained: 0 };
    const said = (partyIds: string[]) =>
      FightBegun.rolls(by(partyIds), { combat: [check] } as unknown as CampaignEvent);
    expect(said(['a', 'p'])).toEqual(['The pedlar makes the persuasion check (d20 20 + charisma 2 = 22 against 13).']);
    expect(said(['p', 'a'])).toEqual(['You make the persuasion check (d20 20 + charisma 2 = 22 against 13).']);
  });
});

