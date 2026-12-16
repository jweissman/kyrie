import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';
import { Itineraries } from '../src/presentation/itinerary';
import { ScreenModel } from '../src/ui/screen-model';
import { Obituary } from '../src/narrative/obituary';
import type { Act } from '../src/presentation/screen-types';
import { GeneratedWorld } from './support/generated';
import { EngineHost } from '../web/engine/engine-host';
import type { Frame } from '../src/creation/protocol';
import type { Choice } from '../src/presentation/choice-list';
import { AimContinuity } from '../src/presentation/aim-continuity';
import { GoldFollower } from './support/gold-follower';
import { Walked } from './support/walked';

// A price on the raiders' chief says where the raiders are: the widow on her town's green looks toward their hold as
// she offers it, and her word puts it on the company's map, somewhere to set out toward (a fresh play of Mission 17
// took up her offer and found nothing to say where the raiders were, and nobody else would). A pedlar who knows the
// place says it by its name.
describe('a price on a power', () => {
  it('says where the power holds out, and that is somewhere to set out toward', async () => {
    const w = await WorldAssembler.assemble('ember', NodeBundleSource.shared, { origin: 'herbs',
      party: [{ name: 'Aud', raceId: 'elf', classId: 'ranger' }] });
    const s = await PlaySession.start(w.path, 'ember', w.source), c = s.campaign;
    await GeneratedWorld.travel(s, c.world.one('at', 'pricePatron__widow')!.replace(/^region__/, ''));
    // Her grief read first, sat with on her step (OR-9001): the question is not a stranger's to ask in passing.
    const sit = PlayerView.choices(c).find(x => /^Sit a while on the step/.test(x.choice.name))!;
    expect((await s.leg(sit.choice.id)).response).toContain('kept his supper by the fire');
    const offer = PlayerView.choices(c).find(x => /what she is waiting for/.test(x.choice.name))!;
    expect((await s.leg(offer.choice.id)).response).toContain('looking toward a toll-house by the water');
    // Laid across the country to where she looks, not only as far as the wood it stands in (OR-35; it had been
    // "toward Thornholt", one leg).
    const hold = Itineraries.destinations(c).find(d => d.name === 'a toll-house by the water')!;
    expect([hold.toward, hold.legs.at(-1)?.to]).toEqual([undefined, hold.id]);
  }, 120000);
  // At the hold, the challenge to fight is weighed up before it is taken, as an attack is, and a fight it
  // brings on and loses is told as chosen, not as being set upon (a fresh play took it up unwarned and died).
  it('says what a challenge to its chief would come to, and tells a fight so begun as chosen', async () => {
    const w = await WorldAssembler.assemble('ember', NodeBundleSource.shared, { origin: 'herbs',
      party: [{ name: 'Aud', raceId: 'elf', classId: 'ranger' }] });
    const s = await PlaySession.start(w.path, 'ember', w.source), c = s.campaign;
    GeneratedWorld.put(s, 'w6');
    await s.leg('wait');
    const acts: Act[] = [], screen = ScreenModel.build(c);
    for (const a of [...screen.people, ...screen.things].flatMap(r => r.acts)) { acts.push(a, ...a.children ?? []); }
    expect(acts.find(a => /^Call Sir Hamo out/.test(a.label))?.reckoned)
      .toEqual({ danger: 'deadly', text: 'Sir Hamo Ashdown is more than you can take.', mortal: true });
    await s.leg(PlayerView.choices(c).find(x => /^Call Sir Hamo out/.test(x.choice.name))!.choice.id);
    for (let i = 0; i < 12 && c.running; i++) {
      const strike = PlayerView.choices(c).find(x => /Strike/.test(x.choice.name)) ?? PlayerView.choices(c)[0]!;
      await s.leg(strike.choice.id);
    }
    expect(Obituary.of(c).lines).toContain('It began when you chose to call Sir Hamo out to fight.');
  }, 120000);
  // The pedlar at Naedltun knows the place too, by its name: what she says is what the note of it says (the note had
  // named Princeport, which nobody had: NAR-12).
  it('is told of by a traveller by its name, as the note of it names it', async () => {
    const w = await WorldAssembler.assemble('ember', NodeBundleSource.shared, { origin: 'herbs',
      party: [{ name: 'Aud', raceId: 'elf', classId: 'ranger' }] });
    // Whichever traveller the country draws (their names change as the country's people do), one of them tells it:
    // each asked first, in a life of its own, since the time one answer takes can see another gone on down the road.
    const arrive = async () => {
      const s = await PlaySession.start(w.path, 'ember', w.source);
      await GeneratedWorld.travel(s, 's5_green');
      return s;
    };
    const first = await arrive(), told: string[] = [];
    const asks = PlayerView.choices(first.campaign)
      .filter(x => /^Ask \S+ about the country off the road/.test(x.choice.name));
    const notes: string[] = [];
    for (const [n, ask] of asks.entries()) {
      const s = n ? await arrive() : first;
      told.push((await s.leg(ask.choice.id)).response ?? '');
      notes.push(...ScreenModel.build(s.campaign).knowledge.map(k => k.text));
    }
    // Each place told of by its name, as the note of it (its Discovery) names it: never a name nobody has.
    const named = [...told.join(' ').matchAll(/(?:There's|now:) ([A-Z][\w' -]+), the /g)].map(m => m[1]!);
    expect(named.length).toBeGreaterThan(0);
    expect(named.filter(n => !notes.some(k => k.includes(n)))).toEqual([]);
  }, 120000);
});
// A price on the raiders' chief has a thread from her word to their hold (OR-8002: a blind cold round on a phone took
// up the widow's bounty at Porthalen and nothing turned gold; the gold walked the old stones and then said to ask Oswy
// Tolley, and once he was hired nothing was gold anywhere and nothing was said). The aim named no place: its words and
// its condition name only her price, so its lead was "here", nothing led and nothing said. It goes toward where the
// raiders hold out now (the kit's `toward lair`). On iscoed that is the mound across the country, the map hidden: the
// gold leads to the surveyor's loft, where a map is to be had, saying why (AimContinuity.unmapped), and from the map
// on to the hold.
describe('the widow\'s price on iscoed', () => {
  it('leads in gold from her word to the raiders\' hold, the help hired or not', async () => {
    const host = new EngineHost(() => undefined);
    const flat = (cs: readonly Choice[]): Choice[] => cs.flatMap(x => [x, ...flat(x.children ?? [])]);
    const offered = (f: Frame, id: string) => {
      const r = f.question!.resting!;
      return flat([...r.choices, ...r.sections.flatMap(x => x.choices), ...r.scene.subjects.flatMap(x => x.choices)])
        .find(x => x.id === id)!;
    };
    const row = (f: Frame, label: RegExp) => GoldFollower.rows(f).find(r => label.test(r.row.label))!.row;
    const act = async (c: Choice | string) =>
      await host.handle({ kind: 'perform', command: typeof c === 'string' ? c : c.command! }) as Frame;
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: 'iscoed', origin: 'drove', opening: 'none',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] } as never) as Frame;
    const rest = f.question!.resting!, sit = /^pricePatron__widow\/0:Sit a while on the step/;
    f = await act(flat([...rest.choices, ...rest.sections.flatMap(x => x.choices),
      ...rest.scene.subjects.flatMap(x => x.choices)]).find(x => sit.test(x.id))!);
    f = await act(offered(f, 'pricePatron__widow#talk'));
    f = await act(row(f, /what she is waiting for/));
    f = await act(row(f, /^Take your leave/));
    // Taken up by the session's own follow (the drove's aim is followed on this green, so its row is on the
    // company's page, not among the four).
    f = await act('follow:pricePatron__chief_price');
    const gold = (x: Frame) => GoldFollower.rows(x).filter(r => r.tone === 'gold').map(r => r.row.label);
    // Something gold at once, and why: the mound lies across the country, no map carried.
    expect(gold(f)).toEqual(["To Simkin Twelvetrees's loft"]);
    expect(f.leaf.glance?.continuance).toMatchObject({ kind: 'gilded', said: AimContinuity.unmapped });
    // Oswy hired, as the cold round hired him: the gold still leads on.
    // Turned to, he is asked where his drove went as his talk opens: the four lead his talk for it, and a row titled
    // by a question asks it at one press (OR-2324), where it had taken a second press here.
    f = await act(offered(f, 'region__s1_u_hand#talk'));
    expect(host.played!.transcript.steps.slice(-2).map(x => x.command))
      .toEqual(['talk_to(region__s1_u_hand)', 'region__s1_u_hand_ask']);
    f = await act(row(f, /to join the company/));
    f = await act(row(f, /^Take your leave/));
    expect(host.played!.campaign.readout.partyIds).toHaveLength(2);
    expect(gold(f)).toEqual(["To Simkin Twelvetrees's loft"]);
    // Followed in gold, the map's set-out taken as the map takes it (a journey to the gold's destination), to the hold.
    const path: string[] = [];
    for (let n = 0; n < 12 && !/^raidersHold__/.test(f.screen.place.id); n++) {
      const pick = (GoldFollower as unknown as { pick(x: Frame): Choice | undefined }).pick(f);
      if (!pick?.command) { break; }
      path.push(pick.label);
      const to = pick.command.match(/^view:map:(.+)$/)?.[1], command = to ? `travel:${to}` : pick.command;
      if (!to) { Walked.drawn(f.screen, command); }
      f = await Walked.fought(host, command);
    }
    expect(path).toContain('Set out for a great long mound with a door of stone');
    expect(f.screen.place.id).toMatch(/^raidersHold__/);
  }, 120000);
});
