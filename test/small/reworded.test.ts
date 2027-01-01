import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { Tiny } from '../support/tiny';
import { PlayTranscript } from '../../src/session/play-transcript';
import type { ActionFeedback } from '../../src/presentation/action-feedback';
import type { CampaignEvent } from '../../src/record/command-event';
import { Acts, WayBars } from '../../src/process';
import { ShutWays } from '../../src/presentation/shut-ways';
import { ArrivingBeside } from '../../src/campaign/arriving-beside';
import { BegunRules } from '../../src/campaign/begun-rules';
import { Provocation } from '../../src/process/provocation';
import { ModuleParser, type Objective } from 'kyr-lang';
import { Stakes } from '../../src/presentation/stakes';
import { Undertakings } from '../../src/presentation/undertakings';
import { SpellKinds } from '../../src/presentation/spell-kinds';
import { Atmospheres } from '../../src/presentation/atmosphere';
import { BandNames } from '../../src/narrative/band-names';
import { InstalledBy } from '../../src/installed-by';
import { Content } from '../../src/content';
import { KnownCountry } from '../../src/presentation/known-country';
import { ProcessStanding } from '../../src/process/process-standing';
import { PlayerView } from '../../src/presentation/player-view';
import { SceneKinds } from '../../src/ui/scene-kinds';
import type { Screen } from '../../src/presentation/screen-types';
import { LandCrossing } from '../../src/presentation/land-crossing';

// Words changed, the game the same (OR-9547): each case rewords a line, a name or an id the engine once read something
// from, and finds what it decides unchanged; or gives something else the words it once went by, and finds it not taken
// for the thing.
describe('reworded, the game the same', () => {
  const event = { action: 'wait', elapsed: 1, changes: [], result: 'success', combat: [] } as CampaignEvent;
  const feedback = (line: string): ActionFeedback => ({ attempt: 'You do as you said', result: '', resources: [],
    time: 'day 1 · 09:00', immediate: [{ text: line }], discoveries: [], observations: [], events: [], available: [],
    unavailable: [] });
  const entry = (line: string, said: string) => PlayTranscript.entry(event, feedback(line), { id: 1, said, move: true,
    moved: false, place: 'yard', placeName: 'the yard', elapsed: 1 });
  it('keeps a line of the Story whatever it says was set down', () => {
    expect(entry('Bran: set down in the book as a thief.', 'Read it').lines)
      .toEqual(['Bran: set down in the book as a thief.']);
  });
  it('knows what opens a way, and why it is shut, by what they are of', () => {
    const m = ModuleParser.parse(`Module c "C" { Kind place. Kind passage. Relation state(passage, place). Relation sung(place).
      Relation unopened(passage). Relation connects(passage, place, place). Relation within(place, place).
      Place town "the town" is settlement. Place green "the green" is room within town.
      Place vault "the vault" is room within town.
      Passage flap "the flap" between green and vault opening when sung(vault) "It is laced." opening when sung(green) "It is late.".
      Rule bell__opens when sung(green) { Assert sung(vault). }
      Observe cat__shut beside flap when sung(green) "A cat sits by it.". }`);
    const named = (rename: (id: string) => string) => ({ rules: m.rules!.map(r => ({ ...r, id: rename(r.id) })),
      said: m.observations!.map(o => ({ ...o, id: rename(o.id) })) });
    for (const { rules, said } of [named(id => id), named(id => `x${id.length}`)]) {
      expect(rules.map(r => WayBars.opened(r))).toEqual(['flap', undefined, undefined]);
      expect(said.filter(o => ShutWays.why(o)).map(o => o.text)).toEqual(['It is laced.', 'It is late.']);
    }
  });
  it('echoes a way in its own words, whatever mark is in them', () => {
    expect(entry('A gull calls.', 'To the pier › the far end').said).toBe('To the pier › the far end');
  });
  it('tells unpaged only the hours of a long wait the rules call one, never another act by its label', async () => {
    const core = readFileSync('data/rules/core.kyr', 'utf8');
    // The rules' hour closed to the company, and the module's own act the one row that begins as it does.
    const closed = core.replace(/(Action wait_hour[^\n]*\n[^\n]*\n\s*Requires )able\(actor\)/, '$1false');
    expect(closed).not.toBe(core);
    const kyr = `Place yard "The yard" is room.
      Company party "You" of 1 at yard.
      Relation stood(group).
      Action linger(actor: group) "Wait an hour by the wall" {
        Requires able(actor) and company(actor). Time 6. On success { Assert stood(actor). } }
      Goal false.`;
    const waited = async (rules: string) => {
      const base = new OverlayBundleSource(NodeBundleSource.shared, { 'data/rules/core.kyr': rules });
      const t = await Tiny.start(kyr, { horizon: [], base, unread: true });
      await t.play('==+24');
      return t.journey.taken.map(x => [x.command, !!x.untold]);
    };
    expect(await waited(core)).toEqual([false, true, true, false].map(untold => ['wait_hour', untold]));
    expect(await waited(closed)).toEqual([0, 1, 2, 3].map(() => ['t__linger', false]));
  });
  // A band beyond the way, savage, and a rider who comes to stand beside it once the bell is rung.
  const mine = `Place yard "the yard" is room underground.
    Place haulage "the haulage" is room underground.
    Passage run "the haulage way" is passage between yard and haulage.
    Person pumpers "the pump's dwellers" at haulage { Role "what lives by the pump". Species rat. Numbers 2. Level 1. Temperament savage. }
    Person rider "The rider" nowhere { Role "a rider". Ancestry human. Level 1. Arrives at haulage when rung(yard). }
    Relation rung(place). Relation reckoned(group).
    Initially Assert drawable(pumpers). Initially Assert beside(rider, pumpers). Initially Assert rung(haulage).
    Observe scrape at yard as sound when able(pumpers) and at(pumpers, haulage) "Something scrapes, past the arch.".
    Observe pumpers_heard_smell at yard when able(pumpers) and at(pumpers, haulage) "The air is rank.".
    Rule reckon when company(?c) and not reckoned(?c) { Assert reckoned(?c). }
    Company party "You" of 1 at yard.
    Ending dry "Dry" when rung(yard) "The bell has rung.".
    Goal false.`;
  it('hears a band beyond a way by the sound told of it, and a rider coming by what brings them', async () => {
    const start = (kyr: string) => Tiny.start(kyr, { horizon: ['inhabitants', 'canon'],
      party: [{ name: 'Odile', raceId: 'human', classId: 'warrior' }] });
    const met = (w: Tiny) => Provocation.arrival(
      w.campaign.offered().find(a => a.bindings?.destination === 't__haulage')!, w.world);
    // Told as a sound or a sign; what only names it, told as neither, is no hearing of it, where the way is too long
    // for the sound that it gives off of its own (BandSounds).
    const t = await start(mine), { module } = t.campaign;
    expect(met(t)).toBe('t__pumpers');
    expect(met(await start(mine.replace('as sound', 'as sign')))).toBe('t__pumpers');
    const far = mine.replace('Goal false', 'Initially Set travelTime(run) to 6. Goal false');
    expect(met(await start(far))).toBe('t__pumpers');
    expect(met(await start(far.replace('as sound', '')))).toBeUndefined();
    const rung = t.world.apply([{ kind: 'assert', call: { kind: 'call', name: 't__rung', args: ['t__yard'] } }]);
    const renamed = { ...module, rules: module.rules!.map((x, i) => ({ ...x, id: `r${i}` })) };
    for (const m of [module, renamed]) {
      expect(ArrivingBeside.of({ module: m, world: t.world }, 't__pumpers')).toEqual([]);
      expect(ArrivingBeside.of({ module: m, world: rung }, 't__pumpers')).toEqual(['t__rider']);
    }
    // A game begun runs every rule that says nothing but the host's own latch, by what it is and not what it is called.
    const latch = module.rules!.filter(x => !x.say && !BegunRules.fires(x));
    expect(latch.map(x => x.effects.map(e => e.call.name))).toEqual([['t__companyCameHere']]);
    expect(renamed.rules.filter(x => !x.say && !BegunRules.fires(x))).toHaveLength(1);
  });
  it('knows whose an aim and a line are by what installed them, not the front of their ids', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room. Company party "You" of 1 at yard.
      Observe gull at yard when true "A gull stands on the wall.".
      Objective home when true "Get home.". Goal false.`, { horizon: [] });
    const { objectives, observations } = t.campaign.module;
    expect([...objectives!, ...observations!].map(x => InstalledBy.of(x))).toEqual(['t', 't']);
    const aim = (id: string, installation: string) => ({ ...objectives![0]!, id, installation }) as Objective;
    expect(Stakes.own(aim('home', 'origin'))).toBe(true);
    expect(Stakes.own(aim('origin__home', 'region'))).toBe(false);
    expect(Undertakings.background(aim('living', 'standing'))).toBe(true);
    expect(Undertakings.background(aim('standing__living', 'region'))).toBe(false);
  });
  it('tells what a spell is for, and the wind, by what they are', async () => {
    await Tiny.start('Place yard "the yard" is room. Company party "You" of 1 at yard. Goal false.', { horizon: [] });
    const spell = (id: string, name: string) => ({ ...Content.abilities.find(a => a.id === id)!, name });
    for (const id of ['dancing_lights', 'conjure_light']) { expect(SpellKinds.of(spell(id, 'Motes'))).toBe('light'); }
    expect(SpellKinds.of(spell('fireball', 'Light'))).toBe('harm');
    const wind = (weather: string) => Atmospheres.of({ weather, dark: false, path: [], expedition: undefined,
      region: undefined, place: { id: 'moor', name: 'the moor' } } as unknown as Parameters<typeof Atmospheres.of>[0]).wind;
    expect(['windy', 'stormy', 'unwindy', 'sunny'].map(wind)).toEqual([true, true, false, false]);
  });
  it('names one of a band by the role it was numbered by, whatever each is called', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room. Company party "You" of 1 at yard. Goal false.
      Person toll "the men at the bar" at yard { Role "a footpad". Ancestry human. Level 1. Numbers 2. }`, { horizon: ['conflict'] });
    const { campaign } = t, band = campaign.tickState.definition.actors.find(a => a.id === 't__toll')!;
    const renamed = Object.create(campaign, { readout: { value: { ...campaign.readout,
      creatures: campaign.readout.creatures.map((c, i) => ({ ...c, name: `One of them, ${i}` })) } } }) as typeof campaign;
    for (const c of [campaign, renamed]) {
      expect(band.members.map(id => BandNames.of(c).get(id))).toEqual(['the footpad', 'the footpad']);
    }
  });
});
describe('installed, the game the same whatever it is called', () => {
  it('knows an author\'s own relation by what installed it, and a country\'s surveys by what they are declared as', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room. Place crown "the crown" is room.
      Relation surveyed(group, place). Relation raised(place).
      Rule up when at(party, ?p) and surveyed(party, ?p) { Assert raised(crown). }
      Company party "You" of 1 at yard. Initially Assert surveyed(party, crown).
      Objective lift when not raised(crown) "Bring it up.". Goal false.`, { horizon: [] });
    const { campaign, world } = t, { relations, objectives } = campaign.module;
    expect(relations.filter(r => InstalledBy.as(r)).map(r => [r.name, InstalledBy.of(r)]))
      .toEqual([['t__surveyed', 't'], ['t__raised', 't']]);
    expect(KnownCountry.of(world, 'party').looked('surveyed')).toEqual(['t__crown']);
    const aim = { ...objectives![0]!, when: { kind: 'call' as const, name: 't__raised', args: ['t__crown'] } };
    const stands = (module: typeof campaign.module) => ProcessStanding.rules({ world, module, installations: [],
      playerActor: 'party', history: [] }, aim).length;
    // One of the shared rules' own, whatever its name, is true wherever the company goes.
    expect([campaign.module, { ...campaign.module, relations: relations.map(({ name, types, exclusive }) =>
      ({ name, types, exclusive })) }].map(stands)).toEqual([1, 0]);
  });
  it('takes what answers a meeting from what it settles, whatever its acts are called', () => {
    const m = ModuleParser.parse(`Module r "R" { Kind group. Kind place. Entity party: group "You". Entity carter: group "A".
      Relation answered(group). Relation able(group).
      Observe meeting near carter when not answered(party) "A cart is in the ditch.".
      Action carter_ask(actor: group) "Ask his name" { Requires able(actor). Time 1. On success { Assert able(actor). } }
      Action heave(actor: group) "Heave" { Requires able(actor). Time 1. On success { Assert answered(actor). } }
      Goal false. }`);
    expect([...Acts.answering(m, m.observations![0]!.when)])
      .toEqual(['heave']);
  });
  it('says who someone is apart from their name, a comma in it or none', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room. Company party "You" of 1 at yard.
      Person rook "Rook" at yard { Role "a sentry". Ancestry human. Level 1. }
      Person band "Three, in grey" at yard { Ancestry human. Level 1. } Goal false.`, { horizon: ['conflict'] });
    expect(PlayerView.observe(t.campaign).present.filter(p => p.type === 'group').map(p => [p.name, p.role]))
      .toEqual([['Rook, a sentry', 'a sentry'], ['Three, in grey', undefined]]);
  });
  it('tells again no line its response quotes, and any other whose words are only like it', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room outdoors. Company party "You" of 1 at yard.
      Person king "the king" at yard { Role "a king". Species revenant. Level 1. Temperament territorial. Lair yard. }
      Relation shouted(group). Relation echoed(group).
      Action shout(actor: group) "Shout" { Requires able(actor) and company(actor). Time 0.
        On success { Assert shouted(actor). Assert assails(king, actor). } }
      Rule echo when shouted(?c) and not echoed(?c) says "The king comes at you!" { Assert echoed(?c). }
      Goal false.`, { horizon: ['inhabitants'], party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }], unread: true });
    await t.perform('t__shout(party)');
    const event = t.campaign.history.at(-1)!;
    expect(event.prelude?.response).toContain('The king comes at you!');
    expect(event.perceptions?.map(p => p.id)).toContain('t__echo@party');
  });
  it('is at a stretch of open country by the land, not the stretch\'s id', () => {
    const at = (here: number, goes: Record<number, string>) => LandCrossing.at({ region: { land: { tracts: 'r__t', here,
      goes } } } as unknown as Parameters<typeof LandCrossing.at>[0], 'moor');
    expect([at(4, { 4: 'moor' }), at(4, { 5: 'moor' })]).toEqual([true, false]);
  });
  it('paints a site by the ground it stands on, whatever either is called', () => {
    const at = (ground?: string) => SceneKinds.of({ place: { id: 'hollow', name: 'Dolorechies' }, path: [
      { id: 'works', name: 'Dolorechies', kind: 'site' }, { id: 'hollow', name: 'Dolorechies', kind: 'room' }],
      region: { land: { ...ground ? { ground } : {}, marks: [{ id: 'mound', kind: 'barrow' }] } } } as unknown as Screen);
    expect([at('mound')?.kind.kind, at('moor')?.kind.kind, at()?.kind.kind]).toEqual(['barrow', undefined, undefined]);
  });
});
