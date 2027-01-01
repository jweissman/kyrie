import { afterAll, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { RunnerOffer } from '../src/cli/runner-offer';
import { ScreenModel } from '../src/ui/screen-model';
import { ModuleWriter, type World } from 'kyr-lang';
import { Digest } from '../src/session/digest';
import { Journey } from '../src/session/journey';
import { PlaySession } from '../src/session/play-session';
import { BeforeRooms } from './support/before-rooms';
import { AsMeant } from './support/as-meant';
import { GeneratedWorld } from './support/generated';
import { Glanced } from './support/glanced';
import { Kept } from './support/kept';
import { RunnerFind } from './support/runner-find';
import { TalkWay } from './support/talk-way';
import { Called } from './support/called';

// The fifth cold play of the golden route (mission-22/cold/cold-5-report.md, the elf mage from Gatesend) and the
// fourth's threads (cold-4-report.md), replayed by their own lines: the world answers what the company found and did
// (CL-32, CL-46), and what is told is so (CL-35). Each line as it was meant (AsMeant: the culvert's foul air risked
// where the play went up it). The mage's lines are played once, and every case goes on from a copy of the game as it
// stood at the line the case is of: seven specs had each played them again, twenty times in all (OR-13824).
const said = (x: Said | { error: string }): Said => { if ('error' in x) { throw new Error(x.error); } return x; };
const sent = { 4: 'doc/architecture/mission-22/cold/cold-4-lines.txt', 5: 'doc/architecture/mission-22/cold/cold-5-lines.txt' };
const lines = (play: 4 | 5, n: number) => readFileSync(sent[play], 'utf8').split('\n').filter(Boolean).slice(0, n);
const text = (s: Said) => s.scene.lines.join('\n');
const plain = (s: Said) => s.scene.lines.join(' ').replace(/[‘’]/g, "'");
const labels = (s: Said) => [...s.offer.primary, ...s.offer.rest].map(o => o.label);
const offered = (s: Said) => [...s.offer.primary, ...s.offer.rest].flatMap(o => [o, ...o.opens ?? []]);
interface Stood { session: PlaySession; s: Said }
class Weir {
  // The lines a case goes on from; the walk ends at the last of them.
  static readonly stops: readonly number[] = [0, 1, 7, 8, 10, 12, 18, 21, 23, 24, 25, 27, 31, 67, 68, 76, 84, 88, 95];
  private static walk?: Promise<Map<number, Stood>>;
  static async begun(as: string): Promise<{ r: Runner; s: Said; journey: Journey }> {
    const { journey } = await PlayTool.start(PlayTool.parse(['--earned', '--world', 'iscoed', '--as', as]));
    const r = new Runner(BeforeRooms.set(journey.session));
    return { r, s: r.said(), journey };
  }
  // The plays' own lines, with the few it sent that were not offered then (an act refused is kept in the log).
  static async on(r: Runner, was: Said, acts: readonly string[]): Promise<Said> {
    let s = was;
    for (const line of acts) { const x = await AsMeant.ask(r, line); if (!('error' in x)) { s = x; } }
    return s;
  }
  private static async played(): Promise<Map<number, Stood>> {
    const { r, s: first } = await this.begun('elf/mage/Ilse/scholar'), out = new Map<number, Stood>();
    let s = first, at = 0;
    for (const n of this.stops) {
      s = await this.on(r, s, lines(5, n).slice(at)); at = n;
      out.set(n, { session: r.session.copy(), s });
    }
    return out;
  }
  // The mage's game after her first n lines, to go on with, and what was last told her there.
  static async at(n: number) {
    const stood = (await (this.walk ??= this.played())).get(n);
    if (!stood) { throw new Error(`No case was to go on from line ${n}`); }
    return this.going(Journey.of(Kept.beside(stood.session)), stood.s);
  }
  static going(journey: Journey, s: Said) {
    const r = new Runner(journey.session);
    // Each act's speaker heard out, as a player who asks them to go on (SpeechOwed, OR-2103).
    return { r, s, journey, session: journey.session, c: journey.session.campaign,
      ask: async (act: string) => RunnerFind.heard(r, said(await r.ask(JSON.stringify({ act })))) };
  }
  // The fourth play's warrior after its first twelve lines: Bran let out of the customs-house.
  static async freed() {
    const { r, s, journey } = await this.begun('human/warrior/Wenna');
    return this.going(journey, await this.on(r, s, lines(4, 12)));
  }
  static done(): void { delete this.walk; }
  static async act(r: Runner, label: RegExp): Promise<string> {
    return plain(await RunnerFind.act(r, r.said(), label));
  }
  // Walked to a place as GeneratedWorld walks, and what was told on the way.
  static async walked(session: PlaySession, place: string): Promise<string> {
    const c = session.campaign, from = c.history.length;
    await GeneratedWorld.travel(session, place);
    return c.history.slice(from).flatMap(h => [...(h.perceptions ?? []).map(p => p.text), h.response ?? ''])
      .join(' ').replace(/[‘’]/g, "'");
  }
}
afterAll(() => { Weir.done(); });
describe('Gatesend, after the fifth cold play', () => {
  // CL-35: the lease is the heir's from the start, not taken on reading a notice ("You take Tegwen's lease.").
  it('gives Tegwen\'s lease before anything is done, and reading the notice says only the notice', async () => {
    const { s } = await Weir.at(1);
    expect(text(s)).not.toContain('Tegwen');
    expect(labels(s)).toContain('Read Tegwen\'s lease');
  }, 180000);
  // CL-32: the sawn pin is something to tell and a question to follow; the gate shut, Gatesend and Nest answer it.
  it('answers the sawn pin and the shut gate', async () => {
    const { s, ask } = await Weir.at(25);
    expect(text(s)).toContain('chalked a wave inside a ring');
    expect(s.aims?.map(a => a.text)).toContain('Find out who sawed through the pawl\'s pin, and why they want the sea-gate open.');
    expect(labels(await ask('talk_to(origin__nest)'))).toContain('Tell Nest the sea-gate shuts');
    expect(text(await ask('origin__nest_shut'))).toContain('I heard it stop');
    expect(text(await ask('origin__nest_pin'))).toContain('Eel-men don’t saw iron');
  }, 180000);
  // CL-32: the cook's eight coin and her pie are paid, and said in the purse's own word (CL-40: "eight silver" had
  // been paid into a purse that counts coin, unsaid whether one is the other); put out for the music box, the kitchen
  // says why, and the box given back opens the Hall again; the chime is the boy's tune only to one who heard him hum
  // it.
  it('pays the cook\'s eight coin and pie, and undoes the theft by giving the box back', async () => {
    const run = await Weir.at(76);
    const before = run.s.purse!;
    const paid = await run.ask('region__s4_manor_cook_ratsdone');
    expect(paid.purse).toEqual({ coin: before.coin + 8, rations: before.rations + 1 });
    expect(text(paid)).toContain('counts out eight coin');
    let s = paid;
    for (const line of lines(5, 88).slice(77)) { const x = await AsMeant.ask(run.r, line); if (!('error' in x)) { s = x; } }
    expect(text(s)).toContain('The steward says you are put out of the house');
    // Its 35: a second word with the cook had printed nothing at all. (Asked as the page's own press asks it: her row
    // is called by the box, a thing to do since the last word with her, and at that one press she greets and is given
    // it: OR-12411, OR-13385.)
    await Glanced.of(run.journey.session).perform('talk_to(region__s4_manor_cook)');
    const said = run.journey.session.campaign.history.slice(-2).map(e => e.voiced?.map(v => v.text).join(' ') ?? '');
    expect(said).toEqual([expect.stringContaining('Well?'), expect.stringContaining('The front door is open')]);
    const front = await run.ask('go(region__s4_manor_kdoor,region__s4_manor_front)');
    expect(labels(front)).toContain('To the great hall');
  }, 240000);
  // Its 37, 38, 41: the chime is the boy's tune to one who has heard him hum it in the Hall kitchen, the house's
  // history is not told again, and nothing is said to answer that does not.
  it('rings the chime as the tune the kitchen boy hums, and says nothing twice', async () => {
    const { s } = await Weir.at(95);
    expect(text(s)).toContain('it is the tune the kitchen boy hums at the Hall');
    expect(text(s)).not.toMatch(/Wimble's four notes|answered question|dressed limestone/);
  }, 240000);
  // CL-33: at the gate-well 27 journeys had been the rest's (14 "Set out for …", 12 "To the …"); the rest keeps the
  // roads leaving, where an aim names, where gone before and the nearest three, the others behind the journeys lens.
  it('folds the journeys at the gate-well behind their lens, never one an aim names', async () => {
    const { r } = await Weir.at(7);
    // A job of the town taken on, whose aim names the churchyard: the notice's jobs are leads until asked (HP-01).
    const c = r.session.campaign;
    c.commitWorld(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('region__s4_u_given', 'region__s4_u_dead_job') }]));
    const s = r.said() as Said;
    const kept = (s.offer.lenses?.journeys ?? []).map(o => o.id), lensed = said(await r.ask('{"lens":"journeys"}'));
    const all = [...lensed.offer.primary, ...lensed.offer.rest].map(o => o.id);
    // 27 when the ruling was made (11 kept, 16 folded); the counts move as the country does, the fold holds. The map's
    // journeys are uncounted on the scene (its row says no number: the owner, 25 November), laid as its lens opens.
    // Since the map draws what the company knows (OR-810), only the places it has heard of are journeys: 17 on 26
    // November (6 kept, 11 folded), where the 27 had counted places nobody had told it of.
    expect(kept.length).toBeLessThanOrEqual(12);
    expect(s.offer.more?.journeys).toBeUndefined();
    expect(all.length - kept.length).toBeGreaterThanOrEqual(8);
    const aimed = (ScreenModel.build(r.session.campaign).aims ?? []).flatMap(a => a.places ?? [])
      .map(p => `travel:${p}`).filter(id => all.includes(id));
    expect(aimed.length).toBeGreaterThan(0);
    expect(aimed.filter(id => !kept.includes(id))).toEqual([]);
    // A journey folded is no less legal (it had been the one to region__s5, a town the company has not heard of since
    // OR-810: one it has heard of, folded, now).
    const folded = all.find(id => id.startsWith('travel:') && !kept.includes(id) && !aimed.includes(id))!;
    expect(s.offer.rest.map(o => o.id)).not.toContain(folded);
    expect('error' in await r.ask(JSON.stringify({ act: folded }))).toBe(false);
  }, 180000);
  // CL-47's 30 (cold play 4's T115): once wound, the gatehouse has the pawl in its socket, not "an empty socket".
  it('sets the pawl in its socket once the gate is wound', async () => {
    const { s } = await Weir.at(24);
    expect(text(s)).toContain('the pawl stands in its socket');
    expect(text(s)).not.toContain('empty socket');
  }, 180000);
  // CL-35's 4: three notices at one well (the town's, the clerk's tally, the Rì's proclamation under them); the clerk's
  // is on his own trestle, and the four never hold two notices.
  it('has one notice by the well, and never two notice rows in the four', async () => {
    const run = await Weir.at(0);
    const notices = (s: Said) => s.offer.primary.filter(o => /notice|proclamation/i.test(o.label));
    const look = said(await run.r.ask('{"look":true}'));
    expect(look.scene.lines.filter(l => /notice.*by the well/.test(l))).toHaveLength(1);
    expect(text(look)).toContain('nailed to the clerk’s own trestle, under the shire-reeve’s mark');
    // The first turn leads with the company's own errand, the weir, to take up (OR-247), the way to it once it is
    // taken up (OR-13284: an aim and the way to it are one row); and with the sea-gate that will drown it, which Nest
    // has just said (OR-261: the charge is the origin's and the gate's, attention to her words repaid); the well's
    // notice, alone, is the fourth (the surveyor's map to buy had been, till it was withdrawn: OR-11254).
    const four = run.s.offer.primary.map(o => o.label);
    // Said as taking it up, not as the deed (OR-8003: "Lift the trap at Tegwen's eel-weir" had only taken up the aim).
    expect(four[0]).toBe('Resolve to lift the trap at Tegwen\'s eel-weir');
    expect(four).toContain('Ask Nest what is wrong with the sea-gate');
    expect(four).not.toContain('To Tegwen\'s eel-weir');
    const up = await Weir.at(0), taken = await up.ask(RunnerOffer.act(up.s.offer.primary[0]!));
    expect(taken.offer.primary.map(o => o.label)).toContain('To Tegwen\'s eel-weir');
    expect(notices(run.s).map(o => o.label)).toEqual(['Read the notice on the well-post']);
    const { s } = await Weir.at(12);
    expect(notices(s).map(o => o.label)).toEqual(['Search under the notices for the Rì\'s commission']);
  }, 180000);
  // CL-39's 33, 39, 40: the Hall's music box says whose it is before it is taken, and taking it is no find; the cup
  // in the undercroft is not drawn as a payoff nor found for experience, and its ring is bare only once it is lifted.
  it('says the music box is the steward\'s, and lifts the cup from its ring only when it is taken', async () => {
    const run = await Weir.at(84);
    // By what it does: the engine offers it for the one it is had by (Doable.another), its row the thing's look.
    const box = [...run.s.offer.primary, ...run.s.offer.rest]
      .find(o => (o.does ?? o.id).startsWith('take_item(region__s4_manor_box'));
    expect(box?.label).toContain('the steward of the Hall\'s, not yours');
    expect(text(await run.ask(box!.id))).not.toMatch(/experience/);
    let s = run.s;
    for (const line of lines(5, 94).slice(85)) { const x = await AsMeant.ask(run.r, line); if (!('error' in x)) { s = x; } }
    const look = text(said(await run.r.ask('{"look":true}')));
    expect(look).toContain('a small bronze cup stands in a ring of dust');
    expect(look).not.toContain('was lifted');
    const cup = [...s.offer.primary, ...s.offer.rest].find(o => (o.does ?? o.id).startsWith('take_item(region__s4_stones_cup'));
    expect(cup?.aspects ?? ['none']).not.toContain('payoff');
    const taken = text(await run.ask(cup!.id));
    expect(taken).toContain('was lifted');
    expect(taken).not.toMatch(/experience/);
  }, 240000);
  // CL-38: a spell prepared in place of one already cast waits for a rest, and its row says so before it is chosen.
  it('says on the row that a spell prepared in place of one cast waits for the next rest', async () => {
    const { ask } = await Weir.at(8);
    const s = await ask('field_spell(region__member_party_1,comprehend_languages,region__member_party_1)');
    const prepare = labels(s).filter(l => /^Prepare/.test(l));
    const spent = prepare.filter(l => / in place of Comprehend Languages,/.test(l));
    const ready = prepare.filter(l => / in place of Siphon Life,/.test(l));
    expect(spent).toHaveLength(2);
    expect(ready).toHaveLength(2);
    expect(spent.every(l => l.endsWith(' · ready after the next rest'))).toBe(true);
    expect(ready.some(l => l.includes('next rest'))).toBe(false);
  }, 180000);
});
// The fourth cold play's threads (CL-46): Bran says what he will do himself, the boy has his answer once Bran is out,
// and the reeve says why nobody in Gatesend will go into the gatehouse.
describe('the drove road, after the fourth cold play', () => {
  it('lets Bran and Owain say what comes next, and the reeve why the gatehouse is shunned', async () => {
    const { s: freed, ask, r } = await Weir.freed();
    expect(text(freed)).toContain('Now I sell them, and drink, and go home');
    said(await ask('go(drove__customs_door,region__s1_green)'));
    // Owain's question is led on the green as itself where no other story's aim is held (HP-01: the green's signs are
    // leads), and under his talk where it is not: talked to first where that is offered.
    await r.ask(JSON.stringify({ act: 'talk_to(drove__owain)' }));
    expect(text(await ask('drove__owain_after'))).toContain('Go home with Bran');
    // Turned to as the page turns to her (talk:): the telling of Mardle's count is what the four lead her talk with
    // now (CL-31, OR-5170), so the bare talk_to is not an act of its own.
    await ask('talk:gate__reeve');
    expect(text(await ask('gate__reeve_gate'))).toContain('with the sea running under it like a mill-race');
  }, 180000);
  // CL-35's 16: the cellar's rats dead and how they came up not found, "and find where they get in" had dropped out of
  // the aim unsaid; it is asked still, as an aim of its own.
  it('asks still where the rats got in, once those in the cellar are dead', async () => {
    const { journey } = await Weir.at(31);
    const c = journey.session.campaign as unknown as { world: World; commit(w: World): void };
    c.commit(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('region__s4_u_done', 'region__s4_u_rats_job') }]));
    const aims = ScreenModel.build(journey.session.campaign).aims?.map(a => a.text) ?? [];
    expect(aims).toContain('The rats in the corn-store cellar are dead. Find where they got in: there will be more '
      + 'where they came from.');
    expect(aims.join(' ')).not.toContain('Clear the rats out of');
  }, 180000);
  // CL-36's 7: Nest, who had told of the gate, had nothing to say before anything was done; and its 29, the cook had
  // no word of the press key the steward sent the company to her for, before her cellar was seen to.
  it('has Nest say what she spoke of, and the cook what the press key waits on', async () => {
    const { s, ask, journey } = await Weir.at(0);
    expect(s.at).toBe('region__s4_green');
    // Turned to as the page turns to her (talk:): the opening leads with her first question in its gold now, so the
    // bare talk_to is the lead's opener, not an act of its own (OR-201: her likeness gold, her drawer with it).
    const nest = await ask('talk:origin__nest');
    const asks = labels(nest);
    // Her first question led as the opening's (gold): said with the turning to her ("Talk to Nest — ask what is
    // wrong with the sea-gate"), as the page says an unmet person's led question.
    expect(asks.some(l => /^(Ask Nest|Talk to Nest — ask) what is wrong with the sea-gate$/.test(l))).toBe(true);
    expect(asks).toContain('Ask Nest about Tegwen\'s weir');
    expect(text(await ask('origin__nest_gate'))).toContain('like a door with no latch on it');
    const cook = journey.session.campaign.module.actions.find(a => a.id === 'region__s4_manor_cook_key_first');
    expect(cook?.speaker).toBe('region__s4_manor_cook');
  }, 180000);
  // CL-38 (its 26 and 42): the lantern lit in the Hall kitchen while the candle of the rat-runs burned, both burning;
  // and a spell prepared in place of the one cast in the store ready only after rest.
  it('puts the candle out for the lantern, and says why a spell prepared waits for a rest', async () => {
    const { ask, journey } = await Weir.at(68);
    const ilse = journey.session.campaign.readout.creatures.find(c => c.name === 'Ilse')!;
    expect(ilse.state.conditions.map(c => c.id).filter(id => /lit$/.test(id))).toEqual(['lamplit']);
    // Her line prepared it in place of Siphon Life, which the fight in the store had cast for her unasked; a turn
    // nobody chose spends no spell of hers now (OR-14105), so the spell cast is one she casts herself.
    await ask('field_spell(region__member_party_1,comprehend_languages,region__member_party_1)');
    const prepared = text(await ask('prepare_spell(region__member_party_1,charm,comprehend_languages,circle_1)'));
    expect(prepared)
      .toContain('Charm Person will be ready after the next rest: Comprehend Languages had been cast from that slot.');
  }, 180000);
});

// The last sea-gate's claim made by someone with a stake in it (ST-03; mission-22/story-sheets.md): cold play 5 wound
// the gate shut at its 24th line, and the sawn pin's question had nobody to answer it. Played on from there: Ifan's
// boat comes up the cut against the shut gate, and the company decides what the gate is for.
describe('the last sea-gate, shut', () => {
  it('brings Ifan\'s boat up the cut, and lets the company choose what the gate is for', async () => {
    const { r, c, s } = await Weir.at(24);
    expect(s.scene.lines.join(' ')).toContain('Ifan Rhys at the pole');
    // Its two choices are in the four, about the boat under the gate (ST-03: they had been Ifan's, beside his talk,
    // reached only by talking to him).
    const four = s.offer.primary.flatMap(o => [o, ...o.opens ?? []]), labels = four.map(o => o.label);
    expect(labels).toContain("Wind the gate up a tide's height and let Ifan's boat through");
    const back = four.find(o => /^Keep the gate shut, and tell Ifan/.test(o.label))!;
    const turned = said(await r.ask(JSON.stringify({ act: back.id })));
    expect(turned.scene.lines.join(' ')).toContain('the reeve');
    expect(c.world.test(ModuleWriter.call('gate__turnedBack', 'party'))).toBe(true);
    expect(c.world.test(ModuleWriter.call('gate__mended', 'party'))).toBe(true);
  }, 240000);
  // The collision (ST-03): shown the sawn pin, the reeve rides out to the gate herself, and the boat is let through in
  // front of her; she knows who, then, and goes back to the landing to say so.
  it('has the reeve at the gate when the boat comes, if she was shown the pin', async () => {
    const { r, c } = await Weir.at(23);
    c.commitWorld(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('gate__reeveWarned', 'party') }]));
    const s = said(await r.ask(lines(5, 24).at(-1)!));
    expect(s.scene.lines.join(' ')).toContain('the reeve has ridden out to see the gate for herself');
    const four = s.offer.primary.flatMap(o => [o, ...o.opens ?? []]);
    const through = four.find(o => /^Wind the gate up a tide.s height/.test(o.label))!;
    expect(said(await r.ask(JSON.stringify({ act: through.id }))).scene.lines.join(' ')).toContain('So that is who');
    expect(c.world.test(ModuleWriter.call('gate__reeveSaw', 'party'))).toBe(true);
    expect(c.world.test(ModuleWriter.call('at', 'gate__reeve', 'region__s1_green'))).toBe(true);
  }, 240000);
});

// The sea-gate answers what was done there (CL-32's own clauses;
// doc/history/design/sea-gate-response-audit.md (archived: docs-archive-2026-12-28)): cold
// play 5's elf mage on the weir route, by her own lines to the gate shut and Ifan Rhys's boat come up under it. Nest
// greets the one who shut it; what is done about the boat is answered three ways, by the reeve, by Ifan and by Nest;
// and back at Porthalen, what the reeve did not see is the company's to tell her, or keep.
const cutter = 'Find out who sawed through the pawl\'s pin, and why they want the sea-gate open.';
describe('the sea-gate answers what was done there', () => {
  it('turned back, the boat is answered by Ifan and Nest, and named to the reeve it is answered again', async () => {
    const { r, session, c } = await Weir.at(25);
    // Nest, turned to after the gate is shut, is not "Still here" (cold play 5's 7).
    expect(await Weir.act(r, /^Talk to Nest$/)).toContain("'Well,' she says, and waits for you to say it");
    expect(await Weir.act(r, /^Tell Nest the sea-gate shuts/)).toContain('I heard it stop');
    await GeneratedWorld.travel(session, 'gate__gatehouse');
    expect(await Weir.act(r, /^Keep the gate shut, and tell Ifan/)).toContain('my children don\'t');
    // The cutter met and answered, the question of who sawed the pin is not left standing as an aim.
    expect(r.said().aims?.map(a => a.text)).not.toContain(cutter);
    expect(await Weir.walked(session, 's4_green')).toContain('Ifan Rhys\'s door is shut');
    expect(await Weir.act(r, /^Tell Nest about Ifan Rhys's boat/)).toContain('It will be a long winter on this lane');
    // The new choice after the return: the reeve did not see it, and is told who it is.
    await GeneratedWorld.travel(session, 's1_green');
    expect(await Weir.act(r, /^Tell the reeve it is Ifan Rhys's boat/)).toContain('You will not be thanked for this on the lane');
    expect(c.world.test({ kind: 'call', name: 'gate__named', args: ['party'] } as never)).toBe(true);
    const lane = await Weir.walked(session, 's4_green');
    expect(lane).toContain('with the reeve\'s chalk on its bow');
    expect(lane).not.toContain('Ifan Rhys\'s door is shut');
    expect(await Weir.act(r, /^Tell Nest about Ifan Rhys's boat/)).toContain('I\'d not have done it from outside');
  }, 300000);
  it('let through, Ifan nods, Nest has her flour, and the reeve told after hears half of it', async () => {
    const { r, session } = await Weir.at(25);
    await GeneratedWorld.travel(session, 'gate__gatehouse');
    expect(await Weir.act(r, /^Wind the gate up a tide's height/)).toContain('Nobody else sees it');
    expect(await Weir.walked(session, 's4_green')).toContain('as one eel-man to another');
    expect(await Weir.act(r, /^Tell Nest about Ifan Rhys's boat/)).toContain('a sack of flour');
    await GeneratedWorld.travel(session, 's1_green');
    expect(await Weir.act(r, /^Tell the reeve it is Ifan Rhys's boat/)).toContain('Do not bring me half of a thing again');
  }, 300000);
});

// Cold play 5's 12 (CL-32; doc/history/design/hall-response-audit.md (archived: docs-archive-2026-12-28)): the merchant
// promised "lay ratsbane… It wants a night", and no ratsbane was to be had. Now the merchant says where it is had (her
// own shelf, the chandler's, or says nothing of it), and the way is played on the weir's mage's own lines: the job
// asked, a creel of eels sold to Nest for the coin, ratsbane bought of the merchant, laid in the cellar, and the rats
// dead by morning with no fight.
describe('the corn-store\'s rats, by ratsbane', () => {
  it('is said where it is had, bought, laid, and the rats dead by morning without a fight', async () => {
    const { r, c, s, journey } = await Weir.at(27);
    expect(plain(s)).toContain("'I've ratsbane on the shelf, if you'd sooner not be bitten.");
    // The coin for it as the weir's heir has it: the morning's eels, sold to Nest.
    await GeneratedWorld.travel(journey.session, 'origin__weir');
    await RunnerFind.act(r, r.said(), /^Lift the weir's trap/);
    await RunnerFind.act(r, r.said(), /^Collect a creel of eels/);
    await GeneratedWorld.travel(journey.session, 's4_green');
    await RunnerFind.act(r, r.said(), /^Sell Nest the creel of eels/);
    // The merchant took a mage's coin in the spring that was a leaf by noon, and sells a mage nothing until told what
    // is in the jar marked for salts (OR-11385, OR-11386).
    await RunnerFind.act(r, r.said(), Called.of(r.session, 'region__s4_').like(/^Tell {merchant} a jar is marked wrong/));
    await RunnerFind.act(r, r.said(), /^Buy a twist of ratsbane/);
    await GeneratedWorld.travel(journey.session, 's4_u_cellar');
    expect(plain(await RunnerFind.act(r, r.said(), /^Lay ratsbane at the rats' hole/))).toContain('By morning');
    await GeneratedWorld.travel(journey.session, 's4_green');
    await journey.play('==+48');
    expect(c.world.test(ModuleWriter.call('dead', 'region__s4_u_rats'))).toBe(true);
    expect(c.world.test(ModuleWriter.call('region__s4_u_done', 'region__s4_u_rats_job'))).toBe(true);
  }, 300000);
});

// Cold play 5's 30, 34, 36, 37 and 41 at the Hall (CL-32;
// doc/history/design/hall-response-audit.md (archived: docs-archive-2026-12-28)), on the weir's
// mage's own lines: the cook pays the eight coin and the pie (above); put out for the music box, the
// cook takes it back to its shelf; and the steward it was taken from, the next time the company is in his hall, has
// counted it back, once.
describe('the Hall, after the music box', () => {
  it('has the steward count it back once it is returned, and say it once', async () => {
    const { r } = await Weir.at(76);
    said(await r.ask(JSON.stringify({ act: 'region__s4_manor_cook_ratsdone' })));
    await AsMeant.play(r, lines(5, 88).slice(77));
    // Turned to as it was meant: she is led to for the box now, a thing to do since she was last spoken to (OR-12411).
    said(await AsMeant.ask(r, JSON.stringify({ act: 'talk_to(region__s4_manor_cook)' })));
    expect(plain(said(await r.ask(JSON.stringify({ act: 'region__s4_manor_cook_amends' }))))).toContain('The front door is open');
    said(await r.ask(JSON.stringify({ act: 'go(region__s4_manor_kdoor,region__s4_manor_front)' })));
    const hall = said(await r.ask(JSON.stringify({ act: 'go(region__s4_manor_door,region__s4_manor_hall)' })));
    expect(plain(hall)).toContain("'Fourteen spoons,' he says, 'and the box. We will say no more about it.'");
    expect(plain(said(await r.ask('{"look":true}')))).not.toContain('Fourteen spoons');
  }, 240000);
  // Its 34: put out of the house, the kitchen is still open, and the cook says so, unsmiling, and why; its 37 and 41:
  // Wimble says only that there was a bell, and nothing is noted of his tune until the chime is struck by one who heard
  // him hum it in the kitchen; and the chime, so struck, is his tune.
  it('is put out, and the cook says so; and Wimble\'s tune is the chime only once it is struck', async () => {
    const heard = await Weir.at(67), put = await Weir.at(88), struck = await Weir.at(95);
    const tune = ({ c }: typeof heard) => c.world.test({ kind: 'call', name: 'knows', args: ['party', 'region__s4_boy_tune'] } as never);
    expect(plain(heard.s)).toContain("'There was a bell under.");
    expect(tune(heard)).toBe(false);
    expect(plain(put.s)).toContain("'The steward says you are put out of the house. The steward does not come in my kitchen.'");
    expect(plain(struck.s)).toContain('it is the tune the kitchen boy hums at the Hall');
    expect(tune(struck)).toBe(true);
  }, 300000);
});

// The weir life's return, kept and taken up again (Sprint 3, S3-5; test/drove-resumed's twin for the mage): cold play
// 5's first lines find the sawn pin and hire Gesk at Gatesend. The company rides to Porthalen and shows the reeve the
// pin; the game is kept and taken up in a fresh session, as a page reloaded would; the gate is wound shut with the
// reeve come out to see it, Ifan's boat let through in front of her, and she knows who. Kept and taken up once more,
// the landing still holds it against the company.
const take = async (r: Runner, label: RegExp) => {
  const o = offered(r.said()).find(TalkWay.called(label));
  if (!o) { throw new Error(`not offered: ${label} (${offered(r.said()).map(x => x.label).join(' | ')})`); }
  return said(await r.ask(JSON.stringify({ act: o.id })));
};
// A journey's legs, each an act of its own, until the company stands where it set out for.
const reach = async (r: Runner, town: string, at: string) => {
  for (let leg = 0; leg < 4 && r.session.campaign.world.one('at', 'party') !== at; leg++) {
    said(await r.ask(JSON.stringify({ act: `travel:${town}` })));
  }
  expect(r.session.campaign.world.one('at', 'party')).toBe(at);
};
const kept = (s: PlaySession) => {
  const again = PlaySession.resume(JSON.parse(JSON.stringify(s.checkpoint())));
  expect(Digest.of(again.campaign)).toBe(Digest.of(s.campaign));
  return again;
};
describe('the weir life, kept and taken up again', () => {
  it('keeps the reeve warned, the gate shut and the boat she saw, and the landing still answers it', async () => {
    const { r, journey } = await Weir.at(21);
    await take(r, /^Out to the gate-yard/);
    await reach(r, 'region__s1', 'region__s1_green');
    await take(r, /^Talk to Reeve Annis Talfryn/);
    expect(said(await take(r, /^Show the reeve the pawl's sawn pin/)).scene.lines.join(' ')).toContain('Sawn');
    // Kept with the reeve warned, before the gate is wound.
    const on = new Runner(kept(journey.session)), c = () => on.session.campaign;
    const holds = (f: string) => c().world.test(ModuleWriter.call(f, 'party'));
    expect(holds('gate__reeveWarned')).toBe(true);
    await reach(on, 'region__s4', 'region__s4_green');
    await take(on, /^To the Wardens' gatehouse/);
    let told = '';
    for (let tries = 0; tries < 5 && !holds('gate__mended'); tries++) {
      told = (await take(on, /wind the sea-gate shut/)).scene.lines.join(' ');
    }
    expect(told).toContain('the reeve has ridden out to see the gate for herself');
    expect(said(await take(on, /^Wind the gate up a tide.s height/)).scene.lines.join(' ')).toContain('So that is who');
    // Kept once more: what she saw is the world's, and Porthalen's reeve says so to the company.
    const last = new Runner(kept(on.session)), w = last.session.campaign.world;
    expect(['gate__mended', 'gate__letThrough', 'gate__reeveSaw'].map(f => w.test(ModuleWriter.call(f, 'party'))))
      .toEqual([true, true, true]);
    expect(w.one('at', 'gate__reeve')).toBe('region__s1_green');
    said(await last.ask(JSON.stringify({ act: 'travel:region__s4_green' })));
    await reach(last, 'region__s1', 'region__s1_green');
    // Her question found under her talk, as a player turns to her (MT-18: her talk is led for the sea-gate's news).
    expect((await RunnerFind.act(last, last.said(), /^Ask the reeve about Ifan Rhys's boat/)).scene.lines.join(' '))
      .toContain('for a smuggler');
  }, 240000);
});

describe('what the mage\'s journeys and her morning bring', () => {
  // A journey's telling carries what each leg brought (TR-01, CL-38; test/journey-brought): her Light had run out on
  // the second leg of three to the guest-hall with no word.
  it('says the Light ran out on a leg before the last (cold play 5, its 19)', async () => {
    const { r } = await Weir.at(18), next = lines(5, 19).at(-1)!;
    expect(next).toBe('{"act":"travel:region__s4_taproom"}');
    // A first-level Light lasts one watch now. Cast it as Ilse sets out for the inn.
    said(await r.ask(JSON.stringify({ act: 'field_spell(region__member_party_1,conjure_light,region__member_party_1)' })));
    const told = text(said(await r.ask(next)));
    expect(told).toMatch(/The light over (Ilse’s|your) shoulder fades\./);
    expect(told.match(/shoulder fades/g)).toHaveLength(1);
  }, 180000);
  // The danger of the gate-well comes by night (CP-18; test/gate-well-conger): by day it is down in the sluice.
  it('is down in the sluice by day: the weir\'s mage goes down at a quarter to nine and meets nothing', async () => {
    const { s, c } = await Weir.at(10);
    expect(c.world.one('at', 'gate__conger')).toBeUndefined();
    expect(s.moment).not.toBe('fight');
    expect(text(s)).not.toContain('conger');
  }, 60000);
});
