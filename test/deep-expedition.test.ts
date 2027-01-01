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
import { DeepTime } from '../src/world/deep/deep-time';
import { Played } from './support/played';
import { Wounded } from './support/wounded';
import { LooseCoin } from './support/loose-coin';
import { Called } from './support/called';

// The deep site a Delver country has, played as a player plays it, by the words on the page: heard of at the home
// inn, walked to by the way that was told, gone into by torchlight; the clock kept to the minute; its dwellers met
// with words as well as blows, at odds the page tells beforehand; and only the tries that suit a thing offered on it.
class Delve {
  static async start(cls: string, level?: number) {
    const w = await WorldAssembler.assemble('wren', NodeBundleSource.shared,
      { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: cls, ...level ? { level } : {} }] });
    return { s: await PlaySession.start(w.path, 'wren', w.source), region: w.report.region as Region };
  }
  // A band taken out of wherever it is, by its name (one alone is named with what it is after it).
  static clear(s: PlaySession, name: string) {
    const c = s.campaign as unknown as { world: { apply(c: unknown[]): unknown }; commit(w: unknown): void };
    const ids = new Set(s.campaign.module.entities.filter(e => e.type === 'group' && e.name.split(', ')[0] === name)
      .map(e => e.id));
    c.commit(c.world.apply(s.campaign.world.related('at').filter(r => ids.has(r.args[0]!))
      .map(r => ({ kind: 'retract', call: ModuleWriter.call('at', ...r.args) }))));
  }
  static names(s: PlaySession) { return PlayerView.choices(s.campaign).map(c => c.choice.name); }
  // Takes the first choice whose words match, and says what the player would read after it.
  // Whoever is meant is said by what they are in the town (Called).
  static async take(s: PlaySession, words: RegExp) {
    const pattern = Called.town(s).like(words);
    // A door off a quarter's heart, taken from where the way to that heart is (ways follow topology, OR-8098).
    const all = PlayerView.choices(s.campaign), via = all.some(c => pattern.test(c.choice.name)) ? undefined
      : KnownWays.quarterWay(s.campaign, pattern.source, all.map(c => ({ command: c.choice.id })));
    if (via) { await Played.leg(s, via.command); }
    const choice = PlayerView.choices(s.campaign).find(c => pattern.test(c.choice.name));
    if (!choice) { throw new Error(`No choice ${pattern}: ${this.names(s).join(' | ')}`); }
    const before = PlayerView.observe(s.campaign), event = await Played.leg(s, choice.choice.id);
    const feedback = ActionFeedbackView.read(s.campaign, event, before), f = feedback;
    const leaf = Narrator.leaf(s.campaign, ScreenModel.build(s.campaign), { event, feedback, said: choice.choice.name,
      moved: before.location?.id !== s.campaign.world.one('at', 'party') });
    return [...(leaf.exchange?.lines ?? []).map(l => l.text), f.result, ...f.observations, ...f.events.map(e => e.text),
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
    /^Ask {innkeeper} how things are/];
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
    const told = await Delve.take(s, /^Ask {innkeeper} about the old workings$/);
    expect(told).toContain('Goldhold');
    expect(told).toMatch(/The way to .+: to the foot of Ironedge, where the track to it starts/);
  }, 90000);
  it('is walked to by the way told, gone into by torchlight, a few minutes at a time', async () => {
    const { s } = await Delve.start('warrior');
    await Delve.walk(s, [...Delve.inn, /^Ask {innkeeper} about the old workings$/, ...Delve.road]);
    expect(Delve.page(s)).toContain('pitch dark');
    const lit = ScreenModel.build(s.campaign).clock;
    await Delve.walk(s, [/^Light a torch$/, /^Take the gallery to the crossing$/]);
    // A torch lit and a short gallery walked is minutes, not watches.
    const [h0, m0] = /(\d+):(\d+)/.exec(lit)!.slice(1).map(Number), [h1, m1] = /(\d+):(\d+)/.exec(
      ScreenModel.build(s.campaign).clock)!.slice(1).map(Number);
    expect((h1! * 60 + m1!) - (h0! * 60 + m0!)).toBeGreaterThan(0);
    expect((h1! * 60 + m1!) - (h0! * 60 + m0!)).toBeLessThan(10);
    // The scattered coin is gathered in one act, never tried (OR-8133); what is set across a way (which snare is each
    // world's own draw, OR-11175) is looked at, or prodded from a pace off.
    const names = Delve.names(s);
    expect(names).toContain('Gather up the coins');
    const tried = /^(Look closely at|Prod|Pry at|Hold a flame to|Push and pull at|Listen at) /;
    expect(names.filter(n => tried.test(n) && LooseCoin.named.test(n))).toEqual([]);
    // Called as it is seen until it is understood (CB-19's UNT-109).
    const snare = names.flatMap(n => /^Prod (the .+) with the pole$/.exec(n)?.[1] ?? [])[0]!;
    expect(names).toContain(`Look closely at ${snare}`);
    expect(names.filter(n => n === `Listen at ${snare}` || n.startsWith(`Hold a flame to ${snare}`))).toEqual([]);
  }, 90000);
  it('meets its goblins with words, at the odds the page tells, and a word that goes badly is answered', async () => {
    const { s } = await Delve.start('warrior');
    await Delve.walk(s, [...Delve.inn, /^Ask {innkeeper} about the old workings$/, ...Delve.road, /^Light a torch$/,
      /^Take the gallery to the crossing$/]);
    // The old wolf that came into the mine with OR-1230 taken out of the crossing (a pair till OR-11142): the goblins'
    // words are the subject.
    Delve.clear(s, 'the old wolf');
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
    // The renewal's case, not the fight's: the crossing's goblins are brought near their end before it.
    const { s } = await Delve.start('warrior', 6);
    // A second torch from the smith, for the second day.
    await Delve.walk(s, [...Delve.inn, /^Ask {innkeeper} about the old workings$/, /^Take the door of the Wooden Wolf/,
      /^Take {merchant}'s door/, /^Buy a torch/, /^Take {merchant}'s door/, ...Delve.road.slice(1), /^Light a torch$/,
      /^Take the gallery to the crossing$/]);
    const w = s.campaign.world, here = w.one('at', 'party');
    Wounded.at(s.campaign, w.related('at').find(r => r.args[1] === here && /_dwellers$/.test(r.args[0]!))!.args[0]!);
    await Delve.walk(s, [/^Attack the goblins$/, /^Take the gallery to the adit$/,
      /^Take the passage to the adit mouth$/, /^Take the way in to Goldhold$/, /^Wait until dark$/,
      /^Wait until first light$/, /^Take the way in to the adit mouth$/, /^Take the passage to the adit$/,
      /^Take the gallery to the crossing$/]);
    // The torch did not burn in the night, out under the sky: it shows what is here now.
    expect(Delve.names(s)).not.toContain('Light a torch');
    // What the company left (its dead dragged aside, or those it put to flight gone), and who came after.
    const { picked, routed } = DeepTime.said, page = Delve.page(s);
    expect([picked, routed].filter(told => page.includes(told))).toHaveLength(1);
    const newcomers = s.campaign.module.entities.find(e => e.id.endsWith('_adit_newcomers'))!.id;
    expect(s.campaign.world.one('at', newcomers)).toBe(s.campaign.world.one('at', 'party'));
  }, 120000);
});
