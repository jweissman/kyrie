import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { DeepTime } from '../../src/world/deep/deep-time';
import type { DeepContent } from '../../src/world/deep/deep-pacing';
import type { DeepLayout, DeepRoom } from '../../src/world/deep/deep-layout';
import type { DeepPurpose } from '../../src/world/deep/deep-purposes';
import { Comings } from '../../src/process';
import { EmptyBelow } from '../../src/presentation/empty-below';
import { PlayerRevision } from '../../src/presentation/player-revision';
import { SnareRound } from '../../src/presentation/snare-round';
import type { Candidate } from '../../src/presentation/promotion';
import type { Promoted } from '../../src/presentation/glance-types';
import type { Screen } from '../../src/presentation/screen-types';

// A company that empties the first level of a deep site goes down again the same day to nothing (OR-10570): who follows
// its dead comes only at a dawn. Until then the page says that no one is left there that the company can take on, and
// that others move in by first light, and leads a bed.
const room = (id: string): DeepRoom => ({ id, level: 0, role: id, x: 0, y: 0, name: id, scene: '', lit: true });
const top = [room('mouth'), room('hall')];
const layout: DeepLayout = { site: 'pit', levels: [{ id: 'pit_top', index: 0, name: 'the top', flooded: false,
  rooms: top }], links: [{ id: 'mouth_hall', a: 'mouth', b: 'hall', kind: 'tunnel', name: 'the passage', minutes: 2 }] };
const rats = { species: 'rat', count: 4, label: 'the rats', role: 'rats', temperament: 'wary' };
const robbers = { ancestry: 'human', calling: 'thief', count: 3, label: 'the robbers', role: 'robbers',
  temperament: 'wary', bargains: false };
const content = [{ room: top[1]!, guide: 'mob', dwellers: { id: 'rats', level: 1, group: rats } }] as DeepContent[];
const purpose = { dwellers: [{ depth: 0, groups: [rats, robbers] }] } as unknown as DeepPurpose;
const lines = (key: string, waves = DeepTime.waves) => DeepTime.lines(purpose, layout, content, { key, waves });
const kyr = (o: { aim?: boolean } = {}) => [`  Place town "Holm" is settlement at 0, 0.
  Place green "the green" is room within town at 0, 0 outdoors.
  Place inn "the inn" is room within town at 0, 1 indoors.
  Passage inn_door "the inn's door" is door between green and inn.
  Person keeper "Branwen" at inn { Profession priest. Peaceable. Offers lodging "a pallet by the fire" for 1 coin. }
  Place pit "the pit" is site at 3, 0.
  Place pit_top "the upper pit" is level within pit.
  Place mouth "the mouth" is room within pit_top at 0, 0 underground.
  Place hall "the hall" is room within pit_top at 1, 0 underground.
  Relation deepLevelOf(place, place).
  Initially Assert deepLevelOf(mouth, pit_top). Initially Assert deepLevelOf(hall, pit_top).
  Passage track "the track to the pit" is path between green and mouth taking 5 minutes.
  Passage mouth_hall "the passage" is tunnel between mouth and hall taking 2 minutes.
  Company party "You" of 1 at green. Initially Set quantity(party, gold) to 5.
  Person rats "the rats" at hall { Role "rats". Species rat. Level 1. Temperament wary. }
  ${o.aim ? 'Relation told(group). Objective home when not told(party) toward inn "See to the inn.".' : ''}`,
  ...lines('empty'), '  Goal false.'].join('\n');
const start = async (o: { aim?: boolean } = {}) => Tiny.start(kyr(o), { horizon: ['inhabitants', 'probing', 'services',
  'needs'], party: [{ name: 'Aud', raceId: 'human', classId: 'warrior', level: 3 }] });
const change = (t: Tiny, kind: 'assert' | 'retract', name: string, ...args: string[]) =>
  t.campaign.commitWorld(t.world.apply([{ kind, call: ModuleWriter.call(name, ...args) }]));
// Down to the hall and back to the green, the rats put to flight there (or left, where they stand).
const emptied = async (o: Parameters<typeof start>[0] & { left?: boolean } = {}) => {
  const t = await start(o);
  for (const step of ['go(t__track,t__mouth)', 'go(t__mouth_hall,t__hall)']) { await t.perform(step); }
  if (!o.left) { change(t, 'assert', 'routed', 't__rats'); change(t, 'retract', 'at', 't__rats', 't__hall'); }
  for (const step of ['go(t__mouth_hall,t__mouth)', 'go(t__track,t__green)']) { await t.perform(step); }
  return t.look();
};

describe('a level emptied until first light', () => {
  const said = 'No one you could take on is left in the upper pit. Others will have moved in by first light.';
  it('is known by the rules that move others in, never by a word declared', async () => {
    const before = await start(), at = (t: Tiny) => Comings.due({ module: t.campaign.module, world: t.world,
      playerActor: 'party' });
    expect(at(before)).toEqual([]);
    expect(at(await emptied())).toEqual([{ who: 't__pit_top_newcomers', from: 't__pit_top_beyond' }]);
  }, 30000);
  it('is said where a bed is let, and the bed leads, plain, among four rows at most', async () => {
    const t = await emptied();
    expect(t.glance.acts[0]!.label).toBe('To the inn, for a bed');
    await t.play('To the inn');
    expect(t.glance.need).toContain(said);
    expect(t.glance.acts[0]).toMatchObject({ why: 'night', label: 'Wait until dark', note: 'then a bed until first light' });
    expect(t.glance.acts.length).toBeLessThanOrEqual(4);
    expect(t.gold).toEqual([]);
    // In the morning a bed is eight hours, and no way to first light: the day is waited out, and then the bed leads.
    await t.perform(t.glance.acts[0]!.command!);
    expect(t.glance.acts[0]).toMatchObject({ why: 'night', label: 'Talk to Branwen about a bed and supper' });
    await t.perform(t.glance.acts[0]!.for ?? t.glance.acts[0]!.command!);
    // Morning: those who follow the dead have moved in, and nothing is said of a level left empty.
    expect(t.world.one('at', 't__pit_top_newcomers')).toBe('t__hall');
  }, 30000);
  it('is said at the way in, and not there once another has come in unseen', async () => {
    const t = await emptied();
    await t.perform('go(t__track,t__mouth)');
    expect(t.glance.need).toContain(said);
    change(t, 'retract', 'at', 't__pit_top_newcomers', 't__pit_top_beyond');
    change(t, 'assert', 'at', 't__pit_top_newcomers', 't__hall');
    t.look();
    expect(t.glance.need ?? []).not.toContain(said);
  }, 30000);
  it('leads the bed itself by day once its night reaches first light, and says so of the way to it', async () => {
    const t = await emptied();
    await t.play('=13:00');
    expect(t.glance.acts[0]).toMatchObject({ label: 'To the inn, for a bed', why: 'night', note: 'until first light' });
    await t.play('To the inn');
    expect(t.glance.acts[0]).toMatchObject({ why: 'night', note: 'until first light: take a pallet by the fire, 1 coin' });
    await t.perform(t.glance.acts[0]!.for!);
    expect(t.world.one('at', 't__pit_top_newcomers')).toBe('t__hall');
  }, 30000);
  // The second band's rule reads the room the first fell in, one part of what it asks finding it for another.
  it('is known of the next band too, whose rule finds the room it comes to', async () => {
    const t = await emptied();
    change(t, 'retract', 'at', 't__pit_top_newcomers', 't__pit_top_beyond');
    change(t, 'assert', 'deepHeld', 't__pit_top_newcomers', 't__hall');
    change(t, 'assert', 'routed', 't__pit_top_newcomers');
    expect(Comings.due({ module: t.campaign.module, world: t.world, playerActor: 'party' }).map(c => c.who))
      .toEqual(['t__pit_top_newcomers2']);
  }, 30000);
  it('is not said while the company knows of someone there it would fight, nor before it has been down', async () => {
    const t = await start();
    expect([EmptyBelow.of(PlayerRevision.of(t.campaign)), t.glance.need ?? []]).toEqual([undefined, []]);
    const down = await emptied({ left: true });
    expect([down.where(), down.where('t__rats')]).toEqual(['t__green', 't__hall']);
    expect(EmptyBelow.of(PlayerRevision.of(down.campaign))).toBeUndefined();
  }, 30000);
  // Life 7 of the gold's census: the priest whose talk the aim went on by lets the bed too, and the bed took its place.
  it('leaves the aim\'s own step its gold where the one it goes on by lets the bed', () => {
    const bed = { choice: 'keeper#talk', label: 'Talk to Branwen', command: 'keeper#talk', kind: 'talk',
      whys: ['night'], order: 0, marks: [] } as unknown as Candidate;
    const step = { choice: 'keeper#talk', continues: true } as unknown as Promoted;
    expect(EmptyBelow.led([step], [bed], true)).toEqual([step]);
    expect(EmptyBelow.led([], [bed], true)[0]).toMatchObject({ choice: 'keeper#talk', why: 'night' });
  });
  it('gives way to an aim followed that has a step to take', async () => {
    const t = (await emptied({ aim: true })).follow('home');
    expect(t.gold.map(a => a.label)).toEqual(['To the inn']);
    expect(EmptyBelow.home(PlayerRevision.of(t.campaign), { path: [{ kind: 'settlement' }], place: { id: 't__green' } } as Screen))
      .toBeUndefined();
  }, 30000);
});

// At the foot of the singing halls' stair on s10 the dust stood beside a rune, and the way on past it was made safe
// from where the company stood (the pole's end laid on the rune), among the rest, while the page led back up the stair.
describe('a way past a band the company refuses, by its snare', () => {
  const cand = (choice: string, o: Partial<Candidate> = {}): Candidate => ({ choice, label: choice, command: choice,
    kind: 'way', exit: 'exit:choir', whys: [], order: 0, marks: [], ...o }) as Candidate;
  const mark = (kind: string) => [{ kind, said: kind }] as unknown as Candidate['marks'];
  const screen = { warned: { by: 'the dust', left: 7, id: 'dust' }, place: { id: 'foot' },
    exits: [{ id: 'exit:choir', destination: { id: 'choir' } }] } as unknown as Screen;
  const risk = cand('risk(rune)', { does: 'risk', marks: mark('trap') }), look = cand('look_closely(rune)', { does: 'look_closely' });
  const pole = cand('change_thing(pole)', { does: 'change_thing' });
  const past = (cands: Candidate[], held: string[], s = screen) =>
    SnareRound.past(s, cands, ['trap', 'fight'], place => held.includes(place))?.choice;
  it('is the act that sets the snare off, never the look that only tells of it, nor the risk', () => {
    expect(past([risk, look, pole], ['foot'])).toBe('change_thing(pole)');
    expect(past([risk, look], ['foot'])).toBeUndefined();
    expect(past([risk], ['foot'])).toBeUndefined();
  });
  it('is none the band would not wait for, none into a room held as ill, and none where no one stands it off', () => {
    expect(past([risk, cand('change_thing(pole)', { does: 'change_thing', marks: mark('warned') })], ['foot']))
      .toBeUndefined();
    expect(past([risk, pole], ['foot', 'choir'])).toBeUndefined();
    expect(past([risk, pole], [])).toBeUndefined();
    expect(past([risk, pole], ['foot'], { ...screen, warned: undefined } as unknown as Screen)).toBeUndefined();
  });
});
