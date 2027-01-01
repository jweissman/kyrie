import type { CampaignView } from '../campaign-view'; import { ConsequencesRead, ToldWitness, JourneyLeg, type CampaignEvent, type ActConsequence, type Held, type Thing } from '../record';
 import { Delta, EntityIndex, SecondPerson } from 'kyr-lang';
import { Counted } from '../counted';
import type { ExchangeLine } from './narrator';
import { LastingTold } from './lasting-told';
import { Acting } from '../narrative/acting';
import { Words } from './words';
import { ToldBodies } from './told-bodies';
import { ToldRegard } from './told-regard';
import { ToldSearch } from './told-search';
import { ToastWords } from './toast-words';

// What an act did to the company, told after the act's own words (OR-8131): its typed consequences (ActConsequences,
// from its committed writes) that no line of the engine's has told already (a thing a resolution took, told by its
// gain), in one sentence, in the game's voice: "You now carry a bone comb and a gold ring.", "You gain 14 gold.",
// "Wenna joins you." The author's sentence is the feeling; this is what came of it, the engine's for every client.
// Several things a resolution took at once (a pile gathered) are told together, the one sentence in place of a line
// each (OR-8133: "You gather a purse of fourteen silver pennies and a bone comb."), their lines folded into it (folds).
// told: the consequences the sentence tells, for the census (scripts/continuity-census.ts) to hold none untold.
// The purse's count got or given up ("You gain 9 coin.", "You give up 50 coin (5 left).") is an engine update, the
// log's and the Book's, never the flow's (the owner, 29 November: ScreenEconomy), so it is a line of its own marked as
// one where it is made (update), still told with the act and carrying what it tells (OR-8822). So is someone's regard
// for the company risen or fallen (ToldRegard, OR-9681): the toast says it, and no sentence of the story.
export interface ToldLine { text: string; told: ActConsequence[]; folds: string[]; update?: true }
export class ToldConsequences {
  // A command is told by its last part (a fight met after the act or after another fight: Engagement.after), so what
  // the parts before it came to is told with it (its prelude's consequences, OR-10300).
  static of(campaign: CampaignView, event: CampaignEvent): ToldLine[] {
    const all = this.all(event);
    const left = ConsequencesRead.untold(all, event.combat);
    const taken = new Set(event.combat.flatMap(e => e.type === 'gain' && e.item ? [e.item] : []));
    const gathered = all.filter(ConsequencesRead.thing).filter(c => c.kind === 'acquired' && taken.has(c.item));
    const folded = gathered.length > 1 ? gathered : [];
    if (!left.length && !folded.length) { return []; }
    const solo = campaign.readout.partyIds.length === 1, verb = event.act?.declaration === 'take_pile' ? 'gather' : 'take';
    // What came at once is told together, whichever way it came (a resolution's gain, or the act's own write), each
    // thing once, counted by its name and whose it is: "Ilse takes a lantern and two flasks of lamp oil".
    const search = ToldSearch.of(campaign.changed(event), left);
    const things = left.filter(ConsequencesRead.thing).filter(c => !search.told.has(c));
    const came = things.filter(c => c.kind === 'acquired');
    const parts = [...folded.length ? this.owned(campaign, [...folded, ...came], [verb, `${verb}s`], solo)
      : this.owned(campaign, came, ['now carry', 'now carries'], solo),
      ...this.owned(campaign, things.filter(c => c.kind === 'spent'), ['no longer carry', 'no longer carries'], solo),
      ...this.putBy(left), ...search.parts,
      ...this.changed(campaign, left), ...this.people(left), ...this.learned(campaign, left, solo), ...this.ways(left)];
    const counts = left.filter(ConsequencesRead.held).filter(c => !search.told.has(c));
    const goods = ToldConsequences.goods(campaign, event, counts);
    const held = counts.filter(c => !goods.includes(c)), bodies = ToldBodies.of(campaign.readout.partyIds, left);
    const rest = left.filter(c => (search.told.has(c) || !ConsequencesRead.held(c)) && !ToldBodies.is(c)
      && !ToldRegard.is(c));
    const told = { told: [...folded, ...rest], folds: folded.map(c => c.item) };
    return [...parts.length ? [{ text: this.sentence(parts), ...told }] : [],
      ...goods.map(c => ({ text: this.gone(campaign, event, c), told: [c], folds: [] })),
      ...bodies.ready, ...held.length ? [{ text: this.sentence(this.held(held)), told: held, folds: [],
        update: true as const }] : [], ...bodies.updates, ...ToldRegard.of(left).map(r => ({ text: `${r.text}.`,
        told: r.of, folds: [], update: true as const }))];
  }
  // As lines of the act's telling, after its own (Narrator.exchange): events, with what each tells and folds.
  static lines(campaign: CampaignView, event: CampaignEvent):
    { text: string; kind: 'event'; consequences: ActConsequence[]; folds: string[]; update?: true }[] {
    return this.of(campaign, event).map(({ told, ...l }) => ({ ...l, kind: 'event' as const, consequences: told }));
  }
  // What came on with it and lasts, or went (LastingTold), told after the rest: one of the company come round, and
  // weariness and hunger, by its consequences, and the map earned by its delta.
  static lasting(campaign: CampaignView, event: CampaignEvent):
    { text: string; kind: 'event'; consequences?: ActConsequence[] }[] {
    const who = campaign.playerActor ?? '', one = campaign.readout.partyIds.length === 1, kind = 'event' as const;
    const of = this.all(event);
    const all = of.flatMap(c => c.kind === 'condition' && LastingTold.lasts(c.condition) && c.who === who ? [c] : []);
    const round = of.flatMap(c => c.kind === 'health' && c.handled === 'told' && ToldBodies.round(c) ? [c] : []);
    const gone = all.filter(c => !c.gained);
    return [...round.map(c => ({ text: ToldBodies.came(campaign.readout.partyIds, c), kind, consequences: [c] })),
      ...all.filter(c => c.gained)
      .map(c => ({ text: LastingTold.come(c.condition, one), kind, consequences: [c] })),
      ...gone.length ? [{ text: LastingTold.gone(gone.map(c => c.condition), one), kind, consequences: gone }] : [],
      ...Delta.has(campaign.changed(event), '+', 'earned', [who, 'the_map']) ? [{ text: LastingTold.mapped, kind }] : []];
  }
  // All a command came to: its last part's and those of the parts before it, told with it (CampaignEvent.prelude).
  static all(event: Pick<CampaignEvent, 'consequences' | 'prelude'>): ActConsequence[] {
    return [...event.prelude?.consequences ?? [], ...event.consequences ?? []];
  }
  // Whether a meal was had (the rules' nextMeal put on) in any part of the command this event ends: the day's ration
  // eaten on the way into a fight had been told "You give up a ration", the fight's own part having no meal in it
  // (OR-12805).
  static ate(campaign: CampaignView, event: CampaignEvent): boolean {
    const log = campaign.history, parts = [event];
    let i = log.findLastIndex(e => e === event || (e.action === event.action && e.elapsed === event.elapsed));
    for (; i > 0 && log[i]!.prelude; i--) { parts.push(log[i - 1]!); }
    return parts.some(e => Delta.named(campaign.changed(e), 'nextMeal').length > 0);
  }
  // The commands an act of the player's was: the one, or a journey's legs in order, each by its last part, as the
  // record has them (JourneyLeg).
  static units(campaign: CampaignView, event: CampaignEvent): CampaignEvent[] {
    const log = campaign.history, out = [event];
    let i = log.findLastIndex(e => e === event || (e.action === event.action && e.elapsed === event.elapsed));
    while (i >= 0 && JourneyLeg.is(log[i]!)) {
      while (i > 0 && log[i]!.prelude) { i--; }
      if (--i >= 0) { out.unshift(log[i]!); }
    }
    return out;
  }
  // The covered consequences a line of the telling owes: what the place come to, the fight's end and the journal tell
  // are their own (at, fight:end, note), an aim met is AimMet's, and what is the log's (experience, mana) is the log's.
  private static readonly own: ReadonlySet<ActConsequence['kind']> = new Set(['moved', 'fight-ended', 'aim',
    'experience', 'mana']);
  static owed(event: Pick<CampaignEvent, 'consequences' | 'prelude'>): ActConsequence[] {
    return this.all(event).filter(c => c.handled === 'covered'
      && !this.own.has(c.kind) && !c.witness.startsWith('note:'));
  }
  // The lines of an act's telling that tell its covered consequences, each made to carry what it tells, as the
  // engine's own lines do: by the identity of what the line was made from (source: the act's words, a rule's, an
  // observation's, an event of its record), which the consequence names as its witness (ToldWitness), never by its
  // words. So a line that is the only word of a change is never held behind an arrival's sentences
  // (SceneBudget.arriving), nor cut for room (ToldLines), and the telling's contract holds each consequence to a line
  // drawn (test/support/told-contract).
  static witnessed(event: CampaignEvent, lines: readonly ExchangeLine[]): ExchangeLine[] {
    const owed = this.owed(event);
    // A condition begun by using up a thing (a torch lit) is told by the line that names the thing, where one does.
    const told = lines.map(l => lines.find(o => o !== l && !!l.used && o.names?.includes(l.used)) ?? l);
    return lines.map(l => {
      const mine = owed.filter(c => c.handled === 'covered' && lines.some((o, i) => told[i] === l
        && o.source === ToldWitness.source(c.witness)));
      const out = { ...l, ...mine.length ? { consequences: [...l.consequences ?? [], ...mine] } : {} };
      // An event's identity is for this alone: no client reads it.
      if (out.source?.startsWith('fight:')) { delete out.source; }
      return out;
    });
  }
  private static sentence(parts: readonly string[]): string {
    const text = parts.join('; ');
    return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
  }
  // The one who plays, by the entity whose body the company's first is.
  private static playing({ module, readout }: CampaignView): string | undefined {
    return EntityIndex.of(module.entities).bodied(readout.partyIds[0] ?? '')?.id;
  }
  // Things by who has them now (or had them), each said once with its count ("two bone combs").
  private static owned(campaign: CampaignView, things: readonly Thing[], verbs: [string, string], solo: boolean) {
    const by = new Map<string, { owner: string; names: string[] }>();
    for (const c of things) { by.set(c.by, { owner: c.owner, names: [...by.get(c.by)?.names ?? [], c.name] }); }
    return [...by].map(([who, { owner, names }]) => {
      const you = solo || who === campaign.playerActor || who === this.playing(campaign);
      return `${you ? 'you' : owner} ${you ? verbs[0] : verbs[1]} ${Words.listed(this.counted(names))}`;
    });
  }
  private static many(c: Held): string {
    return ToldSearch.food(c.of) ? Words.many(c.quantity, 'ration') : `${c.quantity} ${c.name}`;
  }
  private static held(held: readonly Held[]): string[] {
    const gained = held.filter(c => c.kind === 'acquired').map(c => this.many(c));
    // What is spent is said with what is left of it ("you give up 6 coin (4 left)"): the price was the row's.
    const spent = held.filter(c => c.kind === 'spent').map(c => `${this.many(c)}${ToastWords.after(c.left, 'left')}`);
    return [...gained.length ? [`you gain ${Words.listed(gained)}`] : [],
      ...spent.length ? [`you give up ${Words.listed(spent)}`] : []];
  }
  // Taken off for another put on in its place (OR-11207).
  private static putBy(left: readonly ActConsequence[]): string[] {
    return left.flatMap(c => c.kind === 'put-by' ? [`${Words.definite(c.name)} ${Counted.several(c.name) ? 'go' : 'goes'} back into the pack`] : []);
  }
  private static people(left: readonly ActConsequence[]): string[] {
    const joined = left.flatMap(c => c.kind === 'joined' ? [c.name] : []);
    const parted = left.flatMap(c => c.kind === 'parted' && !c.place ? [c.name] : []);
    // Left behind where they are, still the company's to come back for (OR-10870).
    const behind = left.flatMap(c => c.kind === 'parted' && c.place ? [`${c.name} is left behind at ${c.place}`] : []);
    // Led up out of the deep, and come out with it (OR-11201).
    const out = left.flatMap(c => c.kind === 'led-out' ? [`${c.name} ${Counted.several(c.name)
      ? c.lame ? 'limp' : 'come' : c.lame ? 'limps' : 'comes'} out behind you, into the open air`] : []);
    // Would come, for more than the purse holds or to a company with no room: what they wait for, else said nowhere.
    const agreed = left.flatMap(c => c.kind === 'agreed' ? [`${c.name} will come${c.hire ? ` for ${c.hire} coin` : ''}${
      c.full ? ' once one of your companions stays behind' : ''}${
      c.hire > c.have ? `, and you have ${c.have || 'none'}` : ''}`] : []);
    return [...this.off(left), ...joined.length ? [`${Words.listed(joined)} ${joined.length === 1 ? 'joins' : 'join'} you`] : [],
      ...parted.length ? [`${Words.listed(parted)} ${parted.length === 1 ? 'leaves' : 'leave'} you`] : [],
      ...behind, ...out, ...agreed];
  }
  // Gone off while the company stayed (OR-11382), by where they go: three by name, or two and the others, as of a
  // market emptying at dusk. A thing is gone, with what lay in it: taken (a cart), or of itself (a storm's edge, what
  // lives in a cistern).
  private static off(left: readonly ActConsequence[]): string[] {
    const gone = left.flatMap(c => c.kind === 'gone-off' ? [c] : []), lost = { one: 'is gone', more: 'are gone' };
    const things = gone.filter(c => c.thing).map(c => ({ ...c, name: Words.definite(c.name) }));
    return [...this.offTo(gone.filter(c => !c.thing), { one: 'goes off', more: 'go off' }),
      ...this.offTo(things.filter(c => !c.holding), lost),
      ...things.flatMap(c => c.holding ? this.offTo([c], lost).map(said =>
        `${said}, with ${Words.listed(c.holding!.map(x => Words.definite(x)))} in it`) : [])];
  }
  private static offTo(gone: readonly { name: string; place?: string }[],
    verb: { one: string; more: string }): string[] {
    return [...Map.groupBy(gone, c => c.place ?? '')].map(([place, all]) => {
      const names = all.map(c => c.name);
      return `${Words.listed(names.length > 3 ? [...names.slice(0, 2), 'the others'] : names)} ${
        names.length > 1 || Counted.several(names[0]!) ? verb.more : verb.one}${place ? ` to ${place}` : ''}`;
    });
  }
  // A spell or art no line said was learned, by whoever has it now: "you learn Meteor Swarm" (OR-8575).
  private static learned(campaign: CampaignView, left: readonly ActConsequence[], solo: boolean): string[] {
    const by = new Map<string, { owner: string; names: string[] }>();
    for (const c of left) {
      if (c.kind === 'learned') { by.set(c.who, { owner: c.owner ?? c.who, names: [...by.get(c.who)?.names ?? [], c.name ?? c.what] }); }
    }
    return [...by].map(([who, { owner, names }]) => {
      const you = solo || who === this.playing(campaign);
      return `${you ? 'you learn' : `${owner} learns`} ${Words.listed(names)}`;
    });
  }
  // A ration eaten is the flow's, not the purse's count (the owner's update, ScreenEconomy): it is the company's meal,
  // and the last of them eaten unremarked had left it with nothing for a rest (impatient-presser-v3-1, P68, P134,
  // OR-10184). So is anything given up but coin, whose price the row said, and otherwise than sold or handed over,
  // which their own words tell (a pot of honey held out to a bear, barley fed to dead horses: OR-11661).
  private static goods(campaign: CampaignView, event: CampaignEvent, held: readonly Held[]): Held[] {
    const given = ['realize', 'drop', 'transfer_item', 'give'].includes(campaign.operator(event.action)?.resolve?.name ?? '');
    return given ? [] : held.filter(c => c.kind === 'spent' && c.of !== 'gold');
  }
  // Eaten where a meal was had (the rules' nextMeal put on), and by nothing else: a day's food thrown to two dogs had
  // been told "You eat a ration (1 left)." (careful-reader-v3-11, P33).
  private static gone(campaign: CampaignView, event: CampaignEvent, c: Held): string {
    const food = ToldSearch.food(c.of), name = food ? 'ration' : Words.bare(c.name);
    const ate = food && this.ate(campaign, event), [verb, up] = ate ? ['eat', ''] : ['give', ' up'];
    const by = ate ? Acting.now(campaign) : Acting.did(campaign, event), does = by ? `${by} ${SecondPerson.third(verb)}` : `you ${verb}`;
    return this.sentence([`${does}${up} ${c.quantity === 1 ? Words.article(name) : Words.many(c.quantity, name)} (${
      c.left ? `${c.left} left` : 'none left'})`]);
  }
  private static changed(campaign: CampaignView, left: readonly ActConsequence[]): string[] {
    const parts: string[] = [];
    for (const c of left) {
      if (c.kind !== 'changed') { continue; }
      const { entities } = campaign.module;
      const thing = entities.find(e => e.id === c.thing), state = entities.find(e => e.id === c.to);
      if (thing && state) { parts.push(thing.name + ' is now ' + state.name); }
    }
    return parts;
  }
  private static ways(left: readonly ActConsequence[]): string[] {
    const ways = left.flatMap(c => c.kind === 'opened' ? [c.name] : []);
    return ways.length ? [`${Words.listed(ways)} ${ways.length === 1 ? 'is' : 'are'} open to you now`] : [];
  }
  static counted(names: string[]): string[] {
    const n = new Map<string, number>();
    for (const x of names) { n.set(x, (n.get(x) ?? 0) + 1); }
    return [...n].map(([name, k]) => k === 1 ? name : Words.many(k, Words.bare(name)));
  }
}
