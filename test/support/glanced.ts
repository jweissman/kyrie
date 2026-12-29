import { WorldAssembler } from '../../src/world/world-assembler';
import { Earned } from 'kyr-lang';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { PlaySession, type CombatController } from '../../src/session/play-session';
import { PlayerView } from '../../src/presentation/player-view';
import { ActionFeedbackView } from '../../src/presentation/action-feedback';
import { Narrator, type Leaf, type Told } from '../../src/presentation/narrator';
import { Glance } from '../../src/presentation/glance';
import type { Glance as View } from '../../src/presentation/glance-types';
import { ScreenModel } from '../../src/ui/screen-model';
import { Itineraries } from '../../src/presentation/itinerary';
import type { Screen } from '../../src/presentation/screen-types';
import { SceneModel } from '../../src/presentation/scene';
import { Attending } from '../../src/presentation/attending';
import { ChoiceList } from '../../src/presentation/choice-list';
import { Journey } from '../../src/session/journey';
import { CharacterSheet } from '../../src/frame/character-sheet';
import { QuestionMenu } from '../../src/frame/question-menu';
import { MenuTree } from '../../src/frame/menu-tree';
import { ScreenViews } from '../../src/presentation/screen-views';
import type { Frame } from '../../src/creation/protocol';
import { Undertakings } from '../../src/presentation/undertakings';
import { Pursuit } from '../../src/session/pursuit';
import { Foregone } from '../../src/ui/foregone';
import { Pressing } from '../../src/pressing';
import { Played } from './played';
import type { Battle } from '../../src/battle';

// A game played for its glance (OWN-18, OWN-19): each command as the page does it, and the page told of it, with
// what the glance led with and what the page draws to choose among.
export class Glanced {
  leaf: Leaf; screen: Screen; told?: Told;
  private constructor(readonly s: PlaySession) {
    this.screen = ScreenModel.build(s.campaign);
    this.leaf = Narrator.shown(s.campaign, this.screen);
  }
  // A generated country, come into by the kin origin, by a warrior alone.
  // library: the scenarios drawn from, where a spec is of one the seed's own rank may not draw (OR-10361).
  static async country(seed: string, library?: string) {
    const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared,
      { ...library ? { library } : {}, origin: 'kin', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    // On the earned stage (OR-1245): the frames these specs read are of the whole page, the map and the lenses too.
    const session = await PlaySession.start(w.path, seed, w.source);
    Earned.grant(session.campaign);
    return new Glanced(Glanced.following(session));
  }
  // The company's own errand followed, as a player chooses it with Follow this: nothing is followed for them (the
  // owner, 12 November), and a spec of the page with an aim is of a player who has chosen one.
  static following(s: PlaySession): PlaySession {
    const errand = Undertakings.held(s.campaign).find(o => Undertakings.errand(s.campaign, o));
    if (errand) { Pursuit.follow(s.campaign, errand.id); }
    return s;
  }
  static of(s: PlaySession) { return new Glanced(s); }
  // Its fights as the page fights them: one foregone whole, engaged as it was reckoned (Foregone, Pressing.turn), any
  // other by the company's own tactics; each question held to a contract where one is kept (watching: GoldRounds).
  // And each is drawn as it first waits for the company, as the browser draws it, the act that began it still under
  // way: no measure had drawn one, and what a fight's page put into the page's memory was seen by a blind player alone,
  // the gold stopped for good wherever a fight had been (OR-13441, OR-13444). Its later turns are drawn over the same
  // moment of the record, and are not drawn here.
  watching?: (how: CombatController, command: string) => CombatController;
  fighting(command: string): CombatController {
    const foregone = new Foregone(this.screen, command), drawn = new WeakSet<Battle>();
    let pressing = false;
    const how: CombatController = battle => {
      pressing = foregone.through(battle, pressing);
      if (pressing) { return Promise.resolve(Pressing.turn(battle)); }
      if (!drawn.has(battle)) { drawn.add(battle); this.fought(); }
      return PlaySession.auto(battle);
    };
    return this.watching?.(how, command) ?? how;
  }
  private fought(): void { Narrator.shown(this.campaign, ScreenModel.build(this.campaign), this.told); }
  get campaign() { return this.s.campaign; }
  get glance(): View { return this.leaf.glance!; }
  // Sent with the act its choice carries where the page drew it (OR-8750), as the page sends a row's.
  async perform(command: string): Promise<View> {
    const act = this.choices().find(x => x.command === command)?.act;
    const c = this.s.campaign, before = PlayerView.observe(c);
    const event = await Played.leg(this.s, command, this.fighting(command), act);
    const moved = before.location?.id !== c.world.one('at', c.playerActor ?? 'party');
    this.screen = ScreenModel.build(c);
    this.told = { event, feedback: ActionFeedbackView.read(c, event, before), said: command, moved };
    this.leaf = Narrator.shown(c, this.screen, this.told);
    return this.glance;
  }
  // The page drawn again where the company now stands, with nothing done (a journey made leg by leg, outside it).
  look(): View {
    this.screen = ScreenModel.build(this.s.campaign); this.told = undefined;
    this.leaf = Narrator.shown(this.s.campaign, this.screen);
    return this.glance;
  }
  // The command whose id matches.
  async choose(pattern: RegExp): Promise<View> {
    const row = PlayerView.choices(this.s.campaign).find(r => pattern.test(r.choice.id));
    if (!row) { throw new Error(`No ${pattern} among ${PlayerView.choices(this.s.campaign).map(r => r.choice.id).join(' ')}`); }
    return this.perform(row.choice.id);
  }
  // Walks to a place by the shortest way the world joins them, a way at a time, and is told of the last.
  async to(place: string): Promise<View> {
    const path = Journey.way(this.s.campaign.world, this.s.campaign.world.one('at', 'party')!, place);
    for (const [passage, to] of path.slice(0, -1)) { await Played.leg(this.s, `go(${passage},${to})`); }
    const [passage, to] = path.at(-1)!;
    return this.perform(`go(${passage},${to})`);
  }
  // The page's frame, as the host sends it, and what it offers to choose among where the company stands.
  frame(): Frame {
    // Charted, as the host charts the page's frame (Itineraries.charted), and with every view a step can draw laid on
    // it (ScreenViews: the rooms' plan, the counters here, the town's services), so that any question asked of it (a
    // talk with anyone here) is asked as the step that draws it asks it.
    const screen = ScreenViews.drawn(this.s.campaign, Itineraries.charted(this.s.campaign, this.screen));
    return MenuTree.framed({ title: '', screen, entries: [],
      leaf: this.leaf, opening: [], chronicle: [], transcript: { steps: [] } as unknown as Frame['transcript'] });
  }
  // What the page draws to choose among; in a town or a site its ways out into the country among them, drawn as
  // going out to the country (see MenuModel.place).
  menu(): string[] {
    const m = QuestionMenu.drawn(this.frame(), 'here', []);
    return [...m.choices.map(c => c.id), ...m.overland ?? []];
  }
  // Whether the page draws an act to choose: a row of its menu; or, of what somebody here is led for at one press
  // (Served), a word of theirs, whose talk is a row of it.
  draws(id: string): boolean {
    const menu = new Set(this.menu()), who = SceneModel.build(this.screen).subjects
      .find(s => Attending.all(s.choices).some(c => c.id === id));
    return menu.has(id) || (!!who && menu.has(`${who.id}#talk`));
  }
  // Every command a player can reach from here: the place and everything opened under it, the pack, each member.
  reachable(): Set<string> { return new Set(this.choices().flatMap(c => c.command ? [c.command] : [])); }
  private choices() {
    const screen = this.screen, scene = SceneModel.build(screen);
    const all = [...scene.subjects, ...scene.still ?? []].flatMap(s => s.choices);
    const pack = ChoiceList.pack(screen).flatMap(s => s.choices);
    const members = screen.party.flatMap(m => CharacterSheet.character(screen, m.id).flatMap(s => s.choices));
    return Attending.all([...all, ...scene.near, ...scene.far, ...scene.you, ...pack, ...members]);
  }
  legal(): string[] { return PlayerView.choices(this.s.campaign).map(r => r.choice.id); }
  // How long the glance takes to work out where the company stands, at its quickest of several.
  timed(): number {
    const kept = this.screen.observed, times: number[] = [];
    for (let i = 0; i < 9; i++) {
      const t = performance.now();
      Glance.of(this.s.campaign, this.screen, this.told, { kept, known: true, changed: [] });
      times.push(performance.now() - t);
    }
    return Math.min(...times);
  }
  // The words the glance leads with (its line and its life) and the words the full telling has.
  words(): { glance: number; full: number } {
    const count = (t: string) => t.split(/\s+/).filter(Boolean).length;
    const g = this.glance;
    return { glance: count([g.sight?.text ?? '', g.life?.text ?? ''].join(' ')),
      full: count([...this.leaf.situation, ...this.leaf.presence].join(' ')) };
  }
  static sentences(text: string): number { return text.split(/(?<=[.!?][’”]?)\s+(?=[A-Z‘“])/).length; }
}
