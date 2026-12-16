import { KnownWays } from '../src/presentation/known-ways';
import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';
import { ActionFeedbackView } from '../src/presentation/action-feedback';
import { ScreenModel } from '../src/ui/screen-model';
import { Narrator } from '../src/presentation/narrator';
import { ModuleWriter } from 'kyr-lang';
import type { Region } from '../src/world/region-writer';

// The deep site a Delver country has, played as a player plays it, by the words on the page: heard of at the home
// inn, walked to by the way that was told, gone into by torchlight; the clock kept to the minute; its dwellers met
// with words as well as blows, at odds the page tells beforehand; and only the tries that suit a thing offered on it.
class Delve {
  static async start(cls: string, level?: number) {
    const w = await WorldAssembler.assemble('wren', NodeBundleSource.shared,
      { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: cls, ...level ? { level } : {} }] });
    return { s: await PlaySession.start(w.path, 'wren', w.source), region: w.report.region as Region };
  }
  // A band taken out of wherever it is, by its name.
  static clear(s: PlaySession, name: string) {
    const c = s.campaign as unknown as { world: { apply(c: unknown[]): unknown }; commit(w: unknown): void };
    const ids = new Set(s.campaign.module.entities.filter(e => e.type === 'group' && e.name === name).map(e => e.id));
    c.commit(c.world.apply(s.campaign.world.related('at').filter(r => ids.has(r.args[0]!))
      .map(r => ({ kind: 'retract', call: ModuleWriter.call('at', ...r.args) }))));
  }
  static names(s: PlaySession) { return PlayerView.choices(s.campaign).map(c => c.choice.name); }
  // Takes the first choice whose words match, and says what the player would read after it.
  static async take(s: PlaySession, pattern: RegExp) {
    // A door off a quarter's heart, taken from where the way to that heart is (ways follow topology, OR-8098).
    const all = PlayerView.choices(s.campaign), via = all.some(c => pattern.test(c.choice.name)) ? undefined
      : KnownWays.quarterWay(s.campaign, pattern.source, all.map(c => ({ command: c.choice.id })));
    if (via) { await s.leg(via.command); }
    const choice = PlayerView.choices(s.campaign).find(c => pattern.test(c.choice.name));
    if (!choice) { throw new Error(`No choice ${pattern}: ${this.names(s).join(' | ')}`); }
    const before = PlayerView.observe(s.campaign), event = await s.leg(choice.choice.id);
    const feedback = ActionFeedbackView.read(s.campaign, event, before), f = feedback;
    const leaf = Narrator.leaf(s.campaign, ScreenModel.build(s.campaign), { event, feedback, said: choice.choice.name,
      moved: before.location?.id !== s.campaign.world.one('at', 'party') });
    return [...(leaf.exchange?.lines ?? []).map(l => l.text), f.result, ...f.observations, ...f.events,
      ...f.immediate.map(l => l.text),
      ...f.discoveries].join(' ');
  }
  static async walk(s: PlaySession, patterns: RegExp[]) { for (const p of patterns) { await this.take(s, p); } }
  // The page as it reads now: what was just said, the place, who is there.
  static page(s: PlaySession) {
    const leaf = Narrator.leaf(s.campaign, ScreenModel.build(s.campaign));
    return [...(leaf.exchange?.lines ?? []).map(l => l.text), ...leaf.situation, ...leaf.presence].join(' ');
  }
  static readonly inn = [/^Take the road to the bailey/, /^Take the door of the Wooden Wolf/,
    /^Ask Fargrim what the matter is/];
  static readonly road = [/^Take the door of the Wooden Wolf/, /^Take the path up onto Ironedge to the foot/,
    /^Take .+ to the foot of Ironedge$/, /^Take the track to Goldhold$/,
    /^Take the way in to the adit mouth/, /^Take the passage to the adit$/];
}

describe('a deep site, from the inn', () => {
  it('stands out from the home town, and is told of at its inn, with the way to it', async () => {
    const { s, region } = await Delve.start('warrior');
    const deep = region.sites.find(x => x.work?.deep)!;
    const rooms = s.campaign.module.entities.filter(e => e.id.startsWith(`region__${deep.id}_`) && e.space?.kind === 'room');
    expect(rooms.length).toBeGreaterThanOrEqual(25);
    await Delve.walk(s, Delve.inn);
    const told = await Delve.take(s, /^Ask Fargrim about the old workings$/);
    expect(told).toContain('Goldhold');
    expect(told).toMatch(/The way to .+: to the foot of Ironedge, where the track to it starts/);
  }, 90000);
  it('is walked to by the way told, gone into by torchlight, a few minutes at a time', async () => {
    const { s } = await Delve.start('warrior');
    await Delve.walk(s, [...Delve.inn, /^Ask Fargrim about the old workings$/, ...Delve.road]);
    expect(Delve.page(s)).toContain('pitch dark');
    const lit = ScreenModel.build(s.campaign).clock;
    await Delve.walk(s, [/^Light a torch$/, /^Take the gallery to the crossing$/]);
    // A torch lit and a short gallery walked is minutes, not watches.
    const [h0, m0] = /(\d+):(\d+)/.exec(lit)!.slice(1).map(Number), [h1, m1] = /(\d+):(\d+)/.exec(
      ScreenModel.build(s.campaign).clock)!.slice(1).map(Number);
    expect((h1! * 60 + m1!) - (h0! * 60 + m0!)).toBeGreaterThan(0);
    expect((h1! * 60 + m1!) - (h0! * 60 + m0!)).toBeLessThan(10);
    // The scattered coin is gathered in one act, never tried (OR-8133); the wire across a way is looked at, or
    // prodded from a pace off (the crossing's trap is a wire since the deep's draws were keyed by room, OR-1234).
    const names = Delve.names(s);
    expect(names).toContain('Gather up the coins');
    expect(names).not.toContain('Look closely at scattered coins');
    const tried = /^(Prod|Pry at|Hold a flame to|Push and pull at|Listen at) scattered coins/;
    expect(names.filter(n => tried.test(n))).toEqual([]);
    // Called as it is seen until it is understood (CB-19's UNT-109).
    expect(names).toContain('Prod the wire across the way with the pole');
    expect(names.filter(n => /^(Listen at|Hold a flame to) the (trip)?wire/.test(n))).toEqual([]);
  }, 90000);
  it('meets its goblins with words, at the odds the page tells, and a word that goes badly is answered', async () => {
    const { s } = await Delve.start('warrior');
    await Delve.walk(s, [...Delve.inn, /^Ask Fargrim about the old workings$/, ...Delve.road, /^Light a torch$/,
      /^Take the gallery to the crossing$/]);
    // The wolves that came into the mine with OR-1230 taken out of the crossing: the goblins' words are the subject.
    Delve.clear(s, 'the wolves');
    const met = /draw back from you and|go still when you come/;
    expect(await Delve.take(s, /^Talk to the goblins$/)).toMatch(met);
    // Each is tried once, whatever comes of it, and says so before it is tried (the audit's SLIP-08).
    expect(Delve.names(s)).toEqual(expect.arrayContaining(['Ask the goblins to let you by · an even chance · one try',
      'Warn the goblins off · unlikely · one try']));
    const said = await Delve.take(s, /^Ask the goblins to let you by/);
    expect(said).toMatch(/persuasion check \(d20 \d+ \+ charisma -?\d+ = \d+ against 13\)/);
    const goblins = s.campaign.module.entities.find(e => e.name === 'the goblins')!.id;
    const test = (name: string, ...args: string[]) => s.campaign.world.test(ModuleWriter.call(name, ...args));
    // Tried once, whatever came of it; failing, they have no patience left and will come at a company that stays.
    expect(Delve.names(s).some(n => /^(Ask the goblins to let|Warn the goblins)/.test(n))).toBe(false);
    expect(test('tolerates', goblins, 'party') || test('warned', goblins, 'party')).toBe(true);
  }, 90000);
  it('fills again while the company is away: something moves into a room it cleared, and the room shows it', async () => {
    // A warrior of the second rank: the crossing's goblins, put to flight as their dead would be (OR-1864), now try
    // their morale, and a warrior of the first, alone against three, fell to the dice it drew after; this is the
    // renewal's case, not the fight's. On the dice keyed by who draws them (OR-6302) the crossing's three beat a lone
    // warrior of the second about one fight in four (29 of 40 won over other seeds), and this world's draws are one of
    // those, for one of the third and for two of the second too: a warrior of the fourth cleared it, with three Second
    // Winds in the one fight. Since the Second Wind is the SRD 5.1's, once until a rest (OR-9341), the fourth falls at
    // its forty-first turn: a warrior of the fifth clears it, with 3 hit points left of 41.
    const { s } = await Delve.start('warrior', 5);
    // A second torch from the smith, for the second day.
    await Delve.walk(s, [...Delve.inn, /^Ask Fargrim about the old workings$/, /^Take the door of the Wooden Wolf/,
      /^Take Ulfgar's door/, /^Buy a torch for Wenna/, /^Take Ulfgar's door/, ...Delve.road.slice(1), /^Light a torch$/,
      /^Take the gallery to the crossing$/, /^Attack the goblins$/, /^Take the gallery to the adit$/,
      /^Take the passage to the adit mouth$/, /^Take the way in to Goldhold$/, /^Wait until dark$/,
      /^Wait until first light$/, /^Take the way in to the adit mouth$/, /^Take the passage to the adit$/,
      /^Take the gallery to the crossing$/]);
    // The torch did not burn in the night, out under the sky: it shows what is here now.
    expect(Delve.names(s)).not.toContain('Light a torch');
    // What the company left (its dead dragged aside, or those it put to flight gone), and who came after.
    const left = /The dead you left here have been dragged into a corner|Those you put to flight from here have not/;
    expect(Delve.page(s)).toMatch(left);
    const newcomers = s.campaign.module.entities.find(e => e.id.endsWith('_adit_newcomers'))!.id;
    expect(s.campaign.world.one('at', newcomers)).toBe(s.campaign.world.one('at', 'party'));
  }, 120000);
});
