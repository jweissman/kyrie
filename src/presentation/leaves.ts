import { TalkFocus } from './talk-focus';
import { ChoicePrice } from './choice-price';
import { CompanyLodging } from './company-lodging';
import { Deals } from './deals';
import type { Why } from './glance-types';
import { Aspects } from './aspects';
import { Attending } from './attending';
import type { Choice } from './choice-list';
import type { Told } from './narrator';
import { Delta, type WorldDelta } from 'kyr-lang';
import type { Reading } from './affordances';
import type { Candidate, Kind } from './promotion';
import type { SceneSubject } from './scene';
import type { ExitRow, Screen } from './screen-types';

// Whether the company is warned off, or engaged in an occasion, where it stands.
type Engagement = Pick<Screen, 'warned' | 'engaged'>;

// The act within an opener that each of its reasons is for (Candidate.leaves; the opportunity architecture, AT-07
// §4 I2): a reason that lights an opener names the act inside that bears it, so that what the opener is drawn as is
// found again on a row under it (AT-05, AT-06: the cart in the ditch and the corn-store padlock lit worth a look,
// every act inside them plain). These are the reasons Affordances had left with no act of their own.
export class Leaves {
  // A box with nothing left to be done but to put things in it is done with: one an aim was toward took all a company
  // carried, a press at a time, the crown it was opened for beside it (OR-12187).
  private static stowing(leaves: Choice[]): boolean { return leaves.length > 0 && leaves.every(c => c.does === 'put_in'); }
  // Whether they have been talked to. Whom the aim followed names has not, for its sake, while only their greeting has
  // been said and there is a word to say to them, or its gold led to Malvane's talk and to nothing in it (OR-12958: the
  // first word had been asked at the press that opened it).
  static talked(id: string, { leaves, fresh, r }: { leaves: Choice[]; fresh: readonly Choice[]; r: Reading }): boolean {
    const word = r.named.has(id) && r.greeted?.has(id) && fresh.some(c => !r.done.has(c.command!));
    return this.stowing(leaves) || (r.talked.has(id) && !word);
  }
  // Of an opener that does nothing of itself, since the one act in it is a risk, that act and the danger it bears: the
  // standing glass, whose row is "Stand before the glass and face your doubles", was led blue and violet, and was a
  // fight of four on four (returner-v3-3, P165; OR-12265).
  static sole(c: Choice): Pick<Candidate, 'sole' | 'marks'> | undefined {
    const [only, ...more] = c.children ?? [], marks = only?.marks?.filter(m => Aspects.dangers.has(m.kind));
    return !c.focus && !more.length && only?.command && marks?.length
      ? { sole: only.command, marks: [...c.marks ?? [], ...marks] } : undefined;
  }
  // What is said to somebody that no talk is led for as new: a ware, a word by the way (TalkFocus.asides: a captain
  // who had hailed the company was led to in gold for "Praise Captain Morrow's work"), a healer asked after (asked).
  static aside(schema = ''): boolean {
    return /^(buy|sell)_/.test(schema) || TalkFocus.asides.has(schema) || schema === 'ask_after';
  }
  // A light to buy: as many as last a day below, before one that burns an hour (OR-13726).
  static light(leaves: readonly Choice[], { needs: { unlit }, schema, args }: Reading): Choice | undefined {
    const lights = unlit ? leaves.filter(c => args.get(c.command!)?.some(a => unlit.has(a))) : [];
    return ['buy_lights', 'buy_item'].map(a => lights.find(c => schema.get(c.command!) === a)).find(c => !!c);
  }
  // The sale worth most, or what brings round whoever would buy and will not deal with them yet (Laden.shut).
  static sale(leaves: readonly Choice[], r: Reading): { why: Why; note: string; choice: Choice }[] {
    const sale = Deals.best(leaves, r.deals), round = !sale && CompanyLodging.round(leaves, r, r.needs.shut);
    return sale ? [{ why: 'spoils', note: ChoicePrice.priced(sale), choice: sale }]
      : round ? [{ why: 'spoils', note: 'they would buy what you found', choice: round }] : [];
  }
  // Somebody to ask after a healer, for a company with someone hurt that knows of none (services.kyr's ask_after;
  // DR-528): the reason their talk is led for, and the act within it.
  static asked(leaves: Choice[], r: Reading): { why: Why; note: string; choice: Choice }[] {
    const ask = r.needs.hurt.size > 0 && leaves.find(c => r.schema.get(c.command!) === 'ask_after'
      && r.args.get(c.command!)?.includes('want_healer'));
    return ask ? [{ why: 'hurt', note: 'may know of a healer', choice: ask }] : [];
  }
  // With no talk to open, the act that has someone join, where they could: one that enlists them outright first (the
  // rope thrown at Wenna's feet, OR-7728; Reading.enlists), else one not a risk, else any.
  static joining(choices: Choice[], r: Reading): Choice | undefined {
    const all = choices.filter(c => c.command && !c.disabled && r.willing?.has(c.command) && !r.done.has(c.command));
    return all.find(c => r.enlists?.has(c.command!)) ?? all.find(c => !c.risk) ?? all[0];
  }
  // A talk led for one word of it (the bed let there, who drew the map): that word is what it is gold for inside too,
  // and before what else there is to ask. A company that followed the gold to the priest for his pallet, weary, had
  // put eight questions to him first, and four to Finnan before the map's (OR-10347, OR-11102).
  static word(c: Candidate, command: string): Candidate {
    return { ...c, for: command, leaves: { ...c.leaves, advance: command } };
  }
  // What the aim followed waits on, where it is this act and it is not done yet: the aim's step (Reading.advances).
  static advance(c: Choice, r: Reading): Why[] {
    return c.command && r.advances?.has(c.command) && !r.done.has(c.command) ? ['advance'] : [];
  }
  // What the aim waits on, done about an open way and no going by it: the great stone heaved back into its groove
  // behind the company, its aim to shut the howe's door, had been weighed as the way in, and the page had said beside
  // it that nothing to further the aim could be done there (OR-12490).
  static shuts(c: Choice, exit: Pick<ExitRow, 'id' | 'blocked'>, r: Reading): boolean {
    return c.id !== exit.id && !exit.blocked && !c.disabled && c.does !== 'go' && this.advance(c, r).length > 0;
  }
  // The place's own act, not done yet (not a topic: what is asked of someone is theirs).
  // An act writing of the company alone (watering the drove: watered(actor)), a care and no discovery: never worth a
  // look for it (opportunity-profile-held-drove, 19 November; the golden route's promises, thread-1130).
  static chore(command: string | undefined, r: Reading): boolean {
    const touched = command ? r.touches?.get(command) : undefined;
    return !!touched?.size && [...touched].every(a => a === 'actor' || a === 'party');
  }
  // What a place offers of itself: its own act; or, while its wild has something to come on, an hour off the tracks
  // (exploring.kyr), done as often as it is offered.
  static offered(choices: Choice[], r: Reading): Why[] {
    return [...this.ended(choices, r), ...this.owned(choices, r) ? ['own' as const]
      : choices.some(c => r.schema.get(c.command ?? '') === 'explore') ? ['explore' as const] : []];
  }
  // An end of a story here, the player's to choose; and first a favour, where one who goes with the company asks it:
  // none of the page's own away from there (AimAsked).
  private static ended(choices: Choice[], r: Reading): Why[] {
    const ends = choices.filter(c => r.ends?.has(c.command ?? '')).map(c => r.asks?.get(c.command!));
    return ends.some(a => a?.here) ? ['favour', 'ends'] : ends.some(a => !a) ? ['ends'] : [];
  }
  // The talk of one who has asked the company again for what they wait on, away from where they asked it, till they are
  // answered: it had lain behind the page's turn while Giles made up his mind to go (OR-13343).
  static pressed(s: SceneSubject, open: Choice[], r: Reading): Choice[] {
    const again = open.map(c => r.asks?.get(c.command!)).some(at => at?.again && !at.here);
    return again ? s.choices.filter(c => c.opens === 'talk') : [];
  }
  // The first act on somebody with nothing to say, and each other that is an end (the heifer's fine paid, or begged off
  // her keeper).
  static ends(s: SceneSubject, at: { gentle: Choice; whys: Why[]; r: Reading },
    make: (c: Choice, at: { subject: string; kind: Kind; r: Reading; whys: Why[] }) => Candidate): Candidate[] {
    const { gentle, r } = at, of = { subject: s.id, kind: 'act' as const, r }, whys: Why[] = ['ends'];
    return [make(gentle, { ...of, whys: at.whys }), ...s.choices.filter(c => c !== gentle && c.command && !c.disabled
      && r.ends?.has(c.command)).map(c => make(c, { ...of, whys }))];
  }
  // What is done about somebody beside their talk is the place's own, until it is done, or an end.
  static deed(c: Choice, r: Reading): Why[] {
    return r.ends?.has(c.command!) ? this.ended([c], r) : r.done.has(c.command!) ? [] : ['own'];
  }
  // The acts an opener opens; and those that it may be led for, never what would end a story here one way of several,
  // unless it answers what is asked of the company.
  static within(opener: Choice, r: Reading): { all: Choice[]; leaves: Choice[] } {
    const all = Attending.all(opener.children ?? []).filter(c => c.command && !c.disabled);
    return { all, leaves: all.filter(c => !!c.answer || !r.ends?.has(c.command!)) };
  }
  // Whether each of these is an answer to one who has asked, and there are several: the aim is to answer, and no answer
  // is more its step than another (OR-13863). Of the truth and a kindness to say to whoever had kept a dead boy's
  // supper, the first written had stood in gold.
  static either(moving: readonly Choice[]): boolean { return moving.length > 1 && moving.every(c => !!c.answer); }
  // The ends a story here may come to, had by more rows than one (the lines cut, or a stake driven beside them; the
  // heifer paid for to her keeper, or let out by night), are led side by side or not at all (OR-11112).
  static sided(c: Candidate, all: readonly Candidate[]): Candidate {
    const ends = c.whys.includes('ends') && !c.together ? all.filter(x => x.whys.includes('ends') && !x.together) : [];
    return ends.length > 1 && ends.length < 4 ? { ...c, together: ends.map(x => x.choice) } : c;
  }
  // The acts here that are an author's own changes (GlanceReading.changes); in a wild beside a town, not on its green,
  // what grows there is the place's own too.
  static authored(rows: readonly { choice: { id: string }; action: { schema?: string; resolve?: { name: string } } }[],
    changes: readonly string[], screen: Screen): Set<string> {
    const own = new Set([...changes, ...screen.path.some(p => p.kind === 'site') ? ['gather'] : []]);
    return new Set(rows.filter(r => ['petition', 'rite', 'convey'].includes(r.action.resolve?.name ?? '')
      || own.has(r.action.schema ?? '')).map(r => r.choice.id));
  }
  static owned(choices: Choice[], r: Reading): Choice | undefined {
    return choices.find(c => c.command && (c.own || r.authored.has(c.command)) && !r.speakers.has(c.command)
      && !r.done.has(c.command) && !r.ends?.has(c.command));
  }
  // Offered by the last act where the company stayed (Reading.opened): its command, or one of the acts it opens
  // (Candidate.opened, kept in sight under any lens: LensKept). So too a word with whoever has just spoken up
  // (TalkingWith.spoke).
  static opened(c: Choice, command: string | undefined, { r, kind, subject }: { r: Reading; kind: Candidate['kind'];
    subject?: string }): Pick<Candidate, 'opened'> {
    const by = r.opened;
    if (kind === 'talk' && r.spoke?.has(subject ?? '')) { return { opened: true }; }
    return by?.size && [command, ...Attending.all(c.children ?? []).map(k => k.command)].some(x => !!x && by.has(x))
      ? { opened: true } : {};
  }
  static own(choices: Choice[], r: Reading): Candidate['leaves'] {
    const c = this.owned(choices, r);
    return c?.command ? { own: c.command } : {};
  }
  // What there is still to learn here: first the question whose answer would give the company an aim (Givers).
  static learned(leaves: Choice[], r: Reading): Choice | undefined {
    const fresh = leaves.filter(c => c.teaches && !r.done.has(c.command!));
    return fresh.find(c => r.gives?.has(c.command!)) ?? fresh[0];
  }
  // A sign seen in them is had by looking closer, or by what is led with them (making much of the grey dog), or by
  // the first thing to do with them, where the opener has no command of its own.
  static sign(s: SceneSubject, at: { opener?: string; looked?: Choice; leaves: Choice[]; r: Reading }):
    Candidate['leaves'] {
    const by = at.looked?.command ?? at.opener ?? at.leaves[0]?.command;
    return at.r.signs.has(s.id) && by ? { sign: by } : {};
  }
  // A look at a way barred is an opener of the tries at it: what it is led for (a way not taken, the first try) is had
  // by the first of them that can be done safely. Never a guess that cannot be undone or a risk: at Mistlake's speaking
  // door, its safe tries spent, the aim's way on had been laid on "Press the word “Shadow”", which lost its grave mark
  // to the look's and was drawn as the aim's (test/speaking-door-business). Nor a try done already: at Redkeep's
  // speaking door the gold had stayed on "Push and pull at it", pushed, and pushed again (the gold-follower's walk
  // stopped there, 24 November): its safe tries spent, the look at it is the step and nothing inside it is gold.
  // Something to say to someone that would move them to act, a thing the company can say only because it learned it
  // (Telling): its reason, green, and the act within it is for. The reeve told how Mardle counts the droves had stood
  // under her talk with no reason, behind two questions that would teach (cold play 3: CL-31).
  // And whoever the company's last act brought (brought), while there is anything to say to them.
  static swaying(s: SceneSubject, fresh: Choice[], r: Reading): { whys: Why[]; leaves: Candidate['leaves'] } {
    const said = s.kind === 'person' ? fresh : [], c = said.find(x => x.sways)?.command;
    const come = r.opened?.has(s.id) ? (said.find(x => r.opened!.has(x.command!)) ?? said[0])?.command : undefined;
    return { whys: [...come ? ['opened' as const] : [], ...c ? ['sways' as const] : []],
      leaves: { ...come ? { opened: come } : {}, ...c ? { sways: c } : {} } };
  }
  // What is to be put to them: what would move them to act, else what was raised with the company as it came where it
  // stands (brought), so that the talk opens on it and is done with it. The storekeeper led for the man her counter
  // remembers had been led for twelve other things of hers first, one a press, he on her second page (OR-13283).
  static put(within: NonNullable<Candidate['leaves']>, r: Reading): string | undefined {
    return within.sways ?? (within.opened && r.opened?.has(within.opened) ? within.opened : undefined);
  }
  static led(command: string | undefined): Pick<Candidate, 'for'> { return command ? { for: command } : {}; }
  // Whether all that is new to ask of them is what they have heard (NewsFold): one question while there is more.
  static news(asked: readonly (Choice | undefined)[]): { news?: true } {
    const all = asked.filter(c => !!c);
    return all.length && all.every(c => c.folds || c.news) ? { news: true } : {};
  }
  // What the last act opened, by command, and who came on the company in it (roved, exploring.kyr): a shepherd come on
  // by an hour's exploring had been put off the page by two ways on (OR-8560). On coming somewhere every row is new,
  // and what is opened is what was said to the company there, while it stays (raised: TalkWeight).
  static brought(told: Told | undefined, delta: WorldDelta | undefined, raised: readonly string[] = []): Set<string> {
    const come = delta ? Delta.facts(delta, 'roved') : [];
    return new Set([...told?.feedback.opened ?? [], ...come.map(args => args[0]!), ...raised]);
  }
  // Whether an act meets a marvel, by what it does (OR-2431): one that is not a look, and not spent, a try made here
  // before that writes nothing of its own and would teach nothing not known (the humming stone, listened at, left, and
  // listened at again). Never met, what it would give is not the company's to foresee, and it does.
  static meets(c: Choice, r: Pick<Reading, 'done' | 'tries'>): boolean {
    return !!c.command && !c.disabled && c.does !== 'look_closely'
      && (!!c.teaches || !r.done.has(c.command) || !r.tries?.has(c.command));
  }
  // A marvel of the place that can be met: the uncanny, whatever else it is. As its author declares it (`Marvel.`),
  // never by its id's spelling: the one producer had been `wonder_…`, which only the generators write, and no authored
  // marvel could be violet (the atlas study: AT-01).
  // Not once meeting it again would give nothing more (meets, OR-2431, DR-369). And the act that meets it, which bears
  // its violet: the opener had been drawn uncanny and every row inside it plain, so that led by its one act it showed
  // no colour at all (OR-11084). One that offers nothing but a look is met by the first look at it (OR-13671).
  static marvel(id: string, at: { person: boolean; leaves: Choice[]; r: Reading }):
    { whys: Why[]; leaves: Candidate['leaves'] } {
    const own = !at.person && at.r.marvels?.has(id) ? at.leaves.filter(c => c.command) : [];
    const met = (own.every(c => c.does === 'look_closely') ? own.find(c => !c.disabled && !at.r.done.has(c.command!))
      : own.find(c => this.meets(c, at.r)))?.command;
    return met ? { whys: ['wonder'], leaves: { wonder: met } } : { whys: [], leaves: {} };
  }
  // Where one of them asks before it is done (a word pressed, a riddle's answer), what else is tried at it is led only
  // as an author's own way through: a push at a speaking door, a listen, a closer look do nothing to it, and the gold
  // had gone past its four words to each of them in turn (OR-12517). The answer is the player's to give.
  static tries(c: Choice, whys: Why[], r: Pick<Reading, 'done' | 'authored'>): { leaves?: Candidate['leaves'] } {
    const all = c.command ? [] : Attending.all(c.children ?? []).filter(k => k.command && !k.disabled);
    const asks = all.some(k => k.grave), first = all.find(k => !k.grave && !k.risk && !r.done.has(k.command!)
      && (!asks || r.authored.has(k.command!)))?.command;
    return first ? { leaves: Object.fromEntries(whys.filter(w => Aspects.draws(w)).map(w => [w, first])) } : {};
  }
  // An opener's candidates (its own first), or, where the place's own act within it is one way of a choice (see
  // Alternatives), the ways led side by side, a row each, in place of the opener led for one of them (OR-242); the
  // opener keeps what else it is led for. At most three ways: more is not one choice to be seen at a glance.
  // An occasion engaged in is answered by its own moves (Attending.moves, OR-6160), each led as the answer (the first
  // is led so by Affordances.warning); none, where the opener is no such occasion's.
  private static moves(at: { s: SceneSubject; opener: Choice; r: Reading; screen: Engagement },
    make: (c: Choice, at: { subject: string; kind: Kind; r: Reading; whys: Why[] }) => Candidate):
    Candidate[] | undefined {
    const moves = Attending.moves(at.s, at.opener, at.screen);
    return moves.length ? moves.map((c, i) => make(c, { subject: at.s.id, kind: 'act', r: at.r,
      whys: i ? ['answer'] : [] })) : undefined;
  }
  static choice(cands: Candidate[], at: { s: SceneSubject; opener: Choice; r: Reading; screen: Engagement },
    make: (c: Choice, at: { subject: string; kind: Kind; r: Reading; whys: Why[] }) => Candidate): Candidate[] {
    const moved = this.moves(at, make);
    if (moved) { return moved; }
    const { s, opener, r } = at, [first, ...rest] = cands;
    const leaves = Attending.all(opener.children ?? []).filter(c => c.command && !c.disabled);
    const own = this.owned(leaves, r), others = own && r.alternatives?.get(own.command!);
    const ways = own && others ? [own, ...leaves.filter(c => c !== own && others.includes(c.command!))] : [];
    if (!first || ways.length < 2 || ways.length > 3) { return cands; }
    const { leaves: had, ...opened } = first;
    const within = Object.fromEntries(Object.entries(had ?? {}).filter(([w]) => w !== 'own'));
    const kept: Candidate = { ...opened, whys: first.whys.filter(w => w !== 'own'),
      ...Object.keys(within).length ? { leaves: within } : {} };
    // A choice the last act set before the company (Ifan's boat nosing up under the gate just shut) is what happens
    // next, opened by it, before a way toward an aim held elsewhere: with the weir's errand held beside the gate's,
    // two such ways had taken the places its two ways needed (OR-242 with OR-247).
    const together = ways.map(c => c.id);
    return [kept, ...ways.map(c => ({ ...make(c, { subject: s.id, kind: 'act', r,
      whys: [...r.opened?.has(c.command!) ? ['opened' as const] : [], 'own',
        ...this.about(c, r) ? ['about' as const] : []] }), together })), ...rest];
  }
  // Whether it is done to something the aim followed names (as Affordances reads it).
  private static about(c: Choice, r: Reading): boolean {
    return (r.args.get(c.command ?? '') ?? []).some(a => r.named.has(a));
  }
}
