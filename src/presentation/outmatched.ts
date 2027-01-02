import { PresentationResources } from '../ports/presentation-resources';
import type { CampaignView } from '../campaign-view';
import { type CampaignEvent, Services } from '../record';
import type { ActionFeedback } from './action-feedback';
import { ToldConsequences } from './told-consequences';
import { type Call, type Objective, type Predicate, World, ModuleWriter, ObservationText } from 'kyr-lang';
import { Undertakings } from './undertakings';
import { Acquaintance } from './acquaintance';
import { DangerSense } from './danger-sense';
import { Guarded } from './guarded';
import { CompanyRecall } from './company-recall';
import { Strangers } from './strangers';
import { CompanySenses } from './company-senses';
import { Knowing } from './knowing';
import { PlayerRevision } from './player-revision';
import { AimGiver } from './aim-giver';
import { Companions, type Hand, Processes, type Recourse, Recourses } from '../process';

// A giver's warning, by who would go along: somebody elsewhere, somebody here, or nobody.
type Warned = Record<'help' | 'here' | 'alone', string>;
// A fight an aim leads to that is beyond the company, as the company itself reckons it (DangerSense: grave or
// deadly), for a company going alone (OR-64, the owner, 17 November: "way too easy for a starting mage to die …
// the initial quest-giver could hint 'you need to get some friends'"). Its giver says so as it is given, pointing to
// someone who could go with the company, where they are.
export class Outmatched {
  static readonly beyond = new Set(['grave', 'deadly']);
  // What stands in the way of the aim followed that more of the company would get past, and who is to be asked along
  // for it: the runtime's one decision (Recourses, OR-8751), from where the company stands.
  static recourse(campaign: CampaignView, here: string): Recourse | undefined {
    const aim = Undertakings.followed(campaign), now = PlayerRevision.of(campaign);
    return aim && now.reading(`recourse|${aim.id}|${here}`,
      () => Recourses.of(campaign, aim, new Acquaintance(now, here)));
  }
  // Whoever would go along, whatever stands in the way, or nothing.
  static hand(campaign: CampaignView): Hand | undefined {
    const now = PlayerRevision.of(campaign);
    return now.reading('hand', () => Recourses.hand(campaign, new Acquaintance(now, Knowing.here(campaign) ?? '')));
  }
  // Whoever it has met that would come for more coin than it has, where nobody would for what it has: who, where they
  // are and their price (OR-14110). One alone is told so of the fight itself (need).
  static dearer(campaign: CampaignView): string | undefined {
    if (Recourses.alone(campaign)) { return undefined; }
    const now = PlayerRevision.of(campaign), here = Knowing.here(campaign) ?? '';
    const dear = now.reading('dear', () => Recourses.dear(campaign, new Acquaintance(now, here)));
    const at = dear && !dear.gone && dear.at !== here ? `, at ${CompanySenses.label(campaign, dear.at)},` : '';
    return dear && `Your aim waits: ${this.called(campaign, dear.who)}${at} wants ${dear.hire} coin to come.`;
  }
  // Whether a band the aim names, or that stands where it names, is beyond the company as it stands, allies and all
  // (a contested opening's lead: contested).
  // For someone with a friend beside them, never one the aim does not name who only stands where they do and does not
  // mind them there: Aud, with Aled let out, had been led on past her gear for Kell beside the heap, and come back for
  // it from the far side of the mill (OR-13141).
  static outmatches(campaign: CampaignView, o: Objective): boolean {
    const here = Knowing.here(campaign), { about } = Processes.of(campaign, o);
    const by = here && !Recourses.alone(campaign) && !Guarded.fallOn(campaign, here) ? here : undefined;
    return Recourses.bands(campaign, o).some(id => (about.has(id) || !by || CompanyRecall.where(campaign, id) !== by)
      && DangerSense.beyond(campaign, id));
  }
  // Which of a contested opening's aims leads (its drama is followed without being taken up): the first it holds, but
  // one whose fight the company reckons beyond it (grave or deadly) where a later aim it holds is not (the mill's yard,
  // Morrow beyond a thief and a mage with Wenna and Aled beside them: the gold had led nowhere there, and the ford road
  // out was the walk-out OR-8022 gated; the wheel-slot, at its cost, leads instead). Reckoned only where the opening
  // holds more than one aim at once, which its author wrote to be the choice.
  static contested(campaign: CampaignView, held: Objective[]): Objective | undefined {
    return held.length < 2 ? held[0] : held.find(o => !this.outmatches(campaign, o)) ?? held[0];
  }
  // The bands of the aims an act offered here would give (an act asserting what the aim holds by), whose warning the
  // giver says as it is given: reckoned ahead while the player reads (DangerAhead, OR-145 (b)), so that the act reads
  // its verdict kept. A guess at what is worth reckoning, never at what is said: the verdict is the same either way.
  static ahead(campaign: CampaignView): string[] {
    const asserted = new Set(PlayerRevision.of(campaign).offered.flatMap(a => (a.success ?? [])
      .flatMap(c => c.kind === 'assert' ? [World.format(c.call)] : [])));
    const held = new Set(Undertakings.held(campaign).map(o => o.id));
    return [...new Set((campaign.module.objectives ?? []).filter(o => !held.has(o.id)
      && Outmatched.calls(o.when).some(c => asserted.has(c))).flatMap(o => Recourses.bands(campaign, o)))];
  }
  private static calls(p: Predicate): string[] {
    const q = p as { kind: string; left?: Predicate; right?: Predicate; value?: Predicate };
    return q.kind === 'call' ? [World.format(q as Call)] : [q.left, q.right, q.value].flatMap(x => x ? this.calls(x) : []);
  }
  // Why the help leads, and whom to ask: before one goes in alone (before), for a fight beyond them, or one
  // that would go better for it: never that a fight is beyond them whose own row says they would likely win it.
  // With nobody to be had for the coin they have, whoever would go for more, where they are, and their price.
  static need(campaign: CampaignView, { why: for_, hand, dear }: Recourse): string {
    if (dear) {
      const at = dear.gone ? '' : `, at ${CompanySenses.label(campaign, dear.at)},`;
      return `Your aim's fight is beyond you alone. ${this.called(campaign, dear.who)}${at} would go with you for `
        + `${dear.hire} coin: more than you have.`;
    }
    const alone = Recourses.alone(campaign), why = for_ === 'before' ? 'Before you go in alone,'
      : for_ === 'better' ? `Your aim's fight would go better with ${alone ? 'someone' : 'one more'} beside you:`
      : `Your aim's fight is beyond ${alone ? 'you alone' : 'the company as it is'}:`;
    return `${why} ${this.asked(campaign, hand!)}`;
  }
  // Who to take along, and where, said as a need ("ask Arlen, at the taproom of the Laughing Flame, to go with you"):
  // where the company knows them to be (OR-881); by no name, where they were only heard in the dark (Strangers).
  // Gone from there, they are not named: whoever is there is asked instead (Hand.gone).
  static asked(campaign: CampaignView, { who, at: there, gone }: Hand): string {
    if (gone) { return `ask at ${CompanySenses.label(campaign, there)} who would go with you.`; }
    const at = CompanyRecall.where(campaign, who);
    return `ask ${this.called(campaign, who)}${at ? `, at ${CompanySenses.label(campaign, at)},` : ''} to go with you.`;
  }
  static called(campaign: CampaignView, who: string): string {
    return this.stranger(campaign, who) ? 'whoever you heard' : CompanySenses.label(campaign, who);
  }
  // Somebody only heard, of whom nothing more is known: neither that they look for work nor what they would ask.
  static stranger(campaign: CampaignView, who: string): boolean {
    return Strangers.unmet({ campaign }, { id: who, name: CompanySenses.label(campaign, who) });
  }
  // What the one who gave an aim (giver) says of it, where its fight is beyond the company as it stands, one or several
  // (DR-707): by those aims just taken. Once of each band, not again as the aim's next part is given: had, the aims
  // held before, of which any that somebody gave had its warning then.
  static warning(campaign: CampaignView, giver: string, taken: readonly Objective[], had: readonly Objective[]):
    string | undefined {
    const w = campaign.world;
    // Nobody warns the company of their own people, nor of themselves (Morrow, asked for his price at the grate, had
    // said "Not on your own" of the fight with Kell, whom he had set on it).
    if (!this.past(campaign, taken, had)
      .some(b => b !== giver && !w.test(ModuleWriter.call('allied', giver, b)))) { return undefined; }
    const hand = this.hand(campaign), helper = hand?.gone ? undefined : hand;
    // Someone where the company stands is pointed to, never placed (Finnan, in her own house, had said "Thea at
    // Finnan's house is looking for work").
    const here = helper && helper.at === Knowing.here(campaign);
    return this.words(campaign, here ? 'here' : helper ? 'help' : 'alone')
      .replace('{giver}', ObservationText.label(w, giver))
      .replace('{helper}', helper ? ObservationText.label(w, helper.who) : '')
      .replace('{where}', helper ? ObservationText.label(w, helper.at) : '');
  }
  // The bands that these aims go to, and that no aim held before did which somebody gave, beyond the company.
  private static past(campaign: CampaignView, given: readonly Objective[], had: readonly Objective[]): string[] {
    const alone = Recourses.alone(campaign);
    const said = new Set(had.filter(o => AimGiver.of(campaign, o).length).flatMap(o => Recourses.bands(campaign, o)));
    return given.flatMap(o => Recourses.bands(campaign, o)).filter(b => !said.has(b)
      && (DangerSense.beyond(campaign, b) || (alone && DangerSense.fells(campaign, b))));
  }
  private static words(campaign: CampaignView, whom: 'here' | 'help' | 'alone'): string {
    const voice = PresentationResources.voice<Warned & { more: Warned & { full: string } }>('outmatched');
    if (Recourses.alone(campaign)) { return voice?.[whom] ?? this.plain[whom]; }
    return (Companions.full(campaign.readout) ? voice?.more.full : voice?.more[whom])
      ?? 'The fight may be beyond you as you are.';
  }
  private static readonly plain: Warned = { help: 'Ask {helper}, at {where}, to go with you.',
    here: 'Ask {helper} to go with you.', alone: 'The fight may be beyond you alone.' };
  // An aim given whose fight is beyond the company is said so by whoever gave it (OR-64, DR-707; warning): on
  // the first page after their talk, once the company has read what the aim is, and never on a page of the talk, which
  // holds the answer and what can be said next. What a talk gave is read from its turns in the record, each
  // with what it
  // wrote, so that no account is kept of a warning owed. Said as the company goes, where that takes it from them.
  static warned(campaign: CampaignView, event: CampaignEvent, arisen: readonly { id: string }[]):
    Pick<ActionFeedback, 'warned'> {
    const op = campaign.operator(event.action);
    if (Services.turn(op)) { return {}; }
    const talk = this.talk(campaign, event), by = op?.speaker, now = new Set(by ? arisen.map(a => a.id) : []);
    if (!talk.length && !now.size) { return {}; }
    const held = Undertakings.held(campaign);
    const given = held.flatMap(o => {
      const giver = now.has(o.id) ? by : this.giver(campaign, o, talk);
      return giver ? [{ o, giver }] : [];
    });
    const had = held.filter(o => !given.some(g => g.o === o));
    for (const giver of new Set(given.map(g => g.giver))) {
      const text = this.warning(campaign, giver, given.filter(g => g.giver === giver).map(g => g.o), had);
      if (text) { return { warned: { text: this.near(campaign, giver) ? text : `As you go, ${text}`, by: giver } }; }
    }
    return {};
  }
  // The turns of a talk that came straight before an act: none, where another act came between.
  private static talk(campaign: CampaignView, event: CampaignEvent): CampaignEvent[] {
    const log = campaign.history, first = ToldConsequences.units(campaign, event)[0]!, out: CampaignEvent[] = [];
    let i = log.findLastIndex(e => e === first || (e.action === first.action && e.elapsed === first.elapsed)) - 1;
    for (; i >= 0 && Services.turn(campaign.operator(log[i]!.action)); i--) { out.push(log[i]!); }
    return out;
  }
  // Who gave an aim on one of these turns: whoever it was said to, where it wrote something that the aim is held by.
  private static giver(campaign: CampaignView, aim: Objective, talk: readonly CampaignEvent[]): string | undefined {
    const by = new Set(AimGiver.calls(aim.when).map(c => World.format(c)));
    const turn = talk.find(e => campaign.changed(e).changes.some(c => c.sign === '+'
      && by.has(World.format(ModuleWriter.call(c.name, ...c.args)))));
    return turn && campaign.operator(turn.action)?.speaker;
  }
  private static near(campaign: CampaignView, who: string): boolean {
    return CompanyRecall.where(campaign, who) === Knowing.here(campaign);
  }
}
