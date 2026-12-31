import { EntityIndex } from 'kyr-lang';
import { CampaignReading } from './campaign-reading';
import { DungeonCrossed } from './dungeon-crossed';
import { NarratorWords } from './narrator-words';
import { PlayerView } from './player-view';
import { ToldBodies } from './told-bodies';
import { ToldConsequences } from './told-consequences';
import { ToldRegard } from './told-regard';
import { ToldSearch } from './told-search';
import { ToastWords, type Coming } from './toast-words';
import { Words } from './words';
import type { Exchange, ExchangeLine, Leaf, Told } from './narrator';

type Event = Told['event'];
type Come = NonNullable<ExchangeLine['consequences']>[number];
export type ToastKind = 'ground' | 'coin' | 'goods' | 'thing' | 'growth' | 'body' | 'person' | 'knowledge' | 'check';
// One thing an act came to that no line the player was shown told, in as few words as say it: id, stable for the act
// (its kind, and what or whom it is of), so that a client draws the same one as the same; of, the consequences it
// tells, for the telling's contract to read it as their witness (test/support/told-contract).
export interface Toast { id: string; kind: ToastKind; text: string; of: Come[] }
type Unit = { event: Event; of: Come[] };
// A count over the act: what it came to, how much of it was got, and what is left.
interface Sum { name: string; n: number; got: number; left: number; of: Come[] }
// What an act came to, reported apart from the story (DR-320, OR-9681; the owner, 23 December: "separate fictional
// speech and narration from mechanical reporting"): coin and goods got or paid, things, experience, conditions, who
// came or went, who thinks better or less of the company, what was noted and what was rolled, from the command's
// closed result alone (its typed consequences, its record), one derivation and one wording for every client
// (Leaf.toasts). An update of the log's (coin, experience: the owner, 29 November) is said here and nowhere in the
// flow; what a line of the telling drawn carries already (ExchangeLine.consequences) is not said twice. Merged by kind:
// five things sold are one sum of coin, a journey's legs one act's.
export class Toasts {
  static readonly order: readonly ToastKind[] = ['ground', 'coin', 'goods', 'thing', 'growth', 'body', 'person', 'knowledge',
    'check'];
  // Between one and the next, for a client that says them in a line.
  static readonly between = ' · ';
  static of(campaign: Parameters<typeof ToldConsequences.of>[0], event: Event,
    leaf: Pick<Leaf, 'exchange' | 'glanced'>): Toast[] {
    const drawn = Toasts.drawn(leaf.exchange, leaf.glanced?.unsaid), party = campaign.readout.partyIds;
    const units = ToldConsequences.units(campaign, event).map((e): Unit => ({ event: e,
      of: ToldConsequences.all(e).filter(c => !drawn.has(JSON.stringify(c)) && !Toasts.fought(e, c)) }));
    const of = units.flatMap(u => u.of);
    const out = [...DungeonCrossed.of(campaign.module, units.map(u => u.event), e => campaign.changed(e)),
      ...this.held(of, this.things(of, drawn), { ate: units.some(u => Toasts.ate(campaign, u)),
        come: this.come(campaign, units), swaps: !units.some(u => Toasts.lodging.test(u.event.action)) }),
      ...this.grown(of, party, this.why(units)), ...this.bodies(of, party),
      ...this.people(of), ...this.regard(of), ...this.noted(of, party, leaf.exchange),
      ...this.rolled(campaign, units, leaf.exchange?.said)];
    return out.sort((a, b) => this.order.indexOf(a.kind) - this.order.indexOf(b.kind));
  }
  // As the leaf carries them: none, where there is nothing to say.
  static on(campaign: Parameters<typeof Toasts.of>[0], event: Event | undefined, leaf: Parameters<typeof Toasts.of>[2]):
    Pick<Leaf, 'toasts'> {
    const toasts = event ? Toasts.of(campaign, event, leaf) : [];
    return toasts.length ? { toasts } : {};
  }
  // What the lines a client draws tell: never an update, nor a line its glance leaves for a look.
  private static drawn(exchange: Exchange | undefined, unsaid: readonly string[] = []): Set<string> {
    const held = new Set(unsaid), lines = (exchange?.lines ?? []).filter(l => !l.update && !held.has(l.text));
    return new Set(lines.flatMap(l => [...(l.consequences ?? []).map(c => JSON.stringify(c)),
      ...l.item ? [`item:${l.item}`] : []]));
  }
  // What a fight's own page told as it was fought: its blows, and the conditions that came of them.
  private static fought(event: Event, c: Come): boolean {
    return c.handled === 'covered' && (c.kind === 'health' || c.kind === 'condition')
      && event.combat.some(e => e.type === 'initiative');
  }
  // How the coin came: found by a search, earned where a story was seen through by it, given by whoever was spoken
  // with; any other is gained.
  private static come(campaign: Parameters<typeof ToldConsequences.of>[0], units: readonly Unit[]): Coming {
    const by = units.find(u => u.of.some(c => 'of' in c && c.kind === 'acquired' && c.of === 'gold'))?.event;
    const act = by && campaign.operator(by.action);
    return act?.searchPlace ? 'find' : by?.combat.some(e => e.type === 'gain' && e.seen) ? 'earn' : act?.topic ? 'are given'
      : 'gain';
  }
  // Coin and goods, each a sum with what is left of it now; and coin given for something, or had for it, in the same
  // act said for that, the two one toast ("You pay 3 coin for a lantern"). Got and paid alike in one act comes to
  // nothing, and is still said: it changed hands, and no line drawn has it.
  // ate: that a meal was had, its ration said to be eaten and not only gone (it had been "−1 ration (0 now)", come into
  // Brookland: "no word of who ate it or why", the impatient presser of 26 December, P95; OR-11886).
  // swaps: not where the coin was for a bed: a coin paid for a pallet at the shrine, and the tooth Tolman gave the
  // company in the morning, had been "−1 coin for a dagger" (OR-12446).
  private static readonly lodging = /^take_lodging\(/;
  private static held(of: readonly Come[], things: readonly Toast[],
    { ate, swaps, come }: { ate: boolean; swaps: boolean; come: Coming }): Toast[] {
    const by = new Map<string, Sum>();
    for (const c of of) {
      if (!('of' in c)) { continue; }
      const was = by.get(c.of) ?? { name: c.name, n: 0, got: 0, left: c.left, of: [] };
      const got = c.kind === 'acquired' ? c.quantity : 0;
      by.set(c.of, { ...was, n: was.n + (got || -c.quantity), got: was.got + got, left: c.left, of: [...was.of, c] });
    }
    const purse = [...by].find(([id]) => id === 'gold')?.[1];
    const goods = [...by].filter(([, x]) => x !== purse).flatMap(([id, x]) => (purse && purse.n < 0 && swaps
      ? this.apart(x) : [x]).map(of => ({ id, of })));
    const swapped = purse && swaps ? this.swapped(purse, goods.map(g => g.of), things) : [];
    const coin = purse && { id: 'coin', kind: 'coin' as const, of: [...purse.of, ...swapped.flatMap(x => x.of)],
      text: swapped.length ? ToastWords.swapped(purse.n, purse.name, swapped.map(x => x.said))
        : this.sum(purse, purse.name, 'pay', come) };
    return [...coin ? [coin] : [], ...goods.filter(g => !swapped.some(y => y.of === g.of.of))
      .map(({ id, of: x }) => ({ id: `goods:${id}`, kind: 'goods' as const, of: x.of,
        text: ate && x.n < 0 && ToldSearch.food(id) ? ToastWords.eaten(-x.n, x.left)
          : this.sum(x, (Math.abs(x.n) || x.got) === 1 ? x.name : Words.plural(x.name), 'spend') })),
    ...things.filter(t => !swapped.some(x => x.of === t.of))];
  }
  // Goods bought and gone again in the one act, as what was bought and what went: three rations bought and one of them
  // eaten had been "You pay 6 coin for two rations" (OR-14046).
  private static apart(x: Sum): Sum[] {
    const gone = x.got - x.n, [came, went] = (['acquired', 'spent'] as const).map(k => x.of.filter(c => c.kind === k));
    return x.got && gone ? [{ ...x, n: x.got, of: came! }, { ...x, n: -gone, got: 0, of: went! }] : [x];
  }
  private static ate(campaign: Parameters<typeof ToldConsequences.of>[0], u: Unit): boolean {
    return u.of.some(c => 'of' in c && ToldSearch.food(c.of)) && ToldConsequences.ate(campaign, u.event);
  }
  private static sum(x: Sum, name: string, away: 'pay' | 'spend', come: Coming = 'gain'): string {
    return x.n ? ToastWords.sum(x, name, x.n > 0 ? come : away) : ToastWords.even(x.got, name, away);
  }
  // What coin was given for or had for: the goods and the things that went the other way.
  private static swapped(purse: Sum, goods: readonly Sum[], things: readonly Toast[]): { said: string; of: Come[] }[] {
    if (!purse.n) { return []; }
    const kind = purse.n < 0 ? 'acquired' : 'spent';
    return [...goods.filter(x => x.n && x.n < 0 !== purse.n < 0).map(x => ({ of: x.of,
      said: Words.many(Math.abs(x.n), x.name) })),
    ...things.filter(t => t.id === `thing:${kind}`).map(t => ({ of: t.of, said: t.text.slice(this.went[kind].length + 1) }))];
  }
  private static readonly went = { acquired: 'You take', spent: 'You give up' } as const;
  private static things(of: readonly Come[], drawn: ReadonlySet<string>): Toast[] {
    return (['acquired', 'spent'] as const).flatMap(kind => {
      const mine = of.flatMap(c => 'item' in c && c.kind === kind && !drawn.has(`item:${c.item}`) ? [c] : []);
      const names = new Map<string, number>();
      for (const c of mine) { names.set(c.name, (names.get(c.name) ?? 0) + 1); }
      const said = [...names].map(([name, n]) => n === 1 ? name : Words.many(n, Words.bare(name)));
      return mine.length ? [{ id: `thing:${kind}`, kind: 'thing' as const,
        text: `${this.went[kind]} ${Words.listed(said)}`, of: mine }] : [];
    });
  }
  // What experience was had for, as its gain has it (Progression, FieldResolver: "found Ironkeep"), each
  // once, a story seen through by its name; a fight's says no more, since the fight has just told itself.
  private static why(units: readonly Unit[]): string {
    const said = units.flatMap(u => u.event.combat).flatMap(e => e.type !== 'gain' ? []
      : e.seen ? `'${Words.upper(e.seen)}' seen through` : e.had ?? []);
    return said.length ? `: ${Words.listed([...new Set(said)])}` : '';
  }
  // Experience and mana, each by whom it came to, said once where all of the company had the same, and what the
  // experience was for; and a level.
  private static grown(of: readonly Come[], party: readonly string[], why: string): Toast[] {
    const measured = (['experience', 'mana'] as const).flatMap((kind): Toast[] => {
      const mine = of.flatMap(c => c.kind === kind ? [c] : []), by = new Map<string, { name: string; n: number }>();
      for (const c of mine) { by.set(c.who, { name: this.whom(party, c), n: (by.get(c.who)?.n ?? 0) + c.amount }); }
      const all = [...by.values()].filter(x => x.n), [first] = all;
      if (!first) {
        const back = mine.reduce((n, c) => n + Math.max(0, c.amount), 0);
        return back ? [{ id: kind, kind: 'growth', of: mine, text: ToastWords.regained(kind, back) }] : [];
      }
      const alike = all.length === party.length && all.every(x => x.n === first.n);
      return [{ id: kind, kind: 'growth', of: mine,
        text: `${ToastWords.grown(kind, all, alike)}${kind === 'experience' ? why : ''}` }];
    });
    return [...measured, ...of.flatMap((c): Toast[] => c.kind === 'level' || c.kind === 'level-ready'
      ? [{ id: `${c.kind}:${c.who}`, kind: 'growth', of: [c],
        text: this.risen(party, c) }] : [])];
  }
  // A level gained, or one to be taken up, as it would be said of them.
  private static risen(party: readonly string[], c: { kind: 'level' | 'level-ready'; who: string; name: string;
    level: number }): string {
    const you = c.who === party[0];
    return c.kind === 'level' ? `${ToastWords.does(you ? ToastWords.you : c.name, 'reach')} level ${c.level}`
      : `${you ? 'You\'re' : `${c.name} is`} ready for level ${c.level}`;
  }
  // The one who plays is said "You", anyone else by name.
  private static whom(party: readonly string[], c: { who: string; name: string }): string {
    return c.who === party[0] ? ToastWords.you : c.name;
  }
  private static bodies(of: readonly Come[], party: readonly string[]): Toast[] {
    return of.flatMap((c): Toast[] => c.kind === 'health' ? [{ id: `health:${c.who}`, kind: 'body', of: [c],
      text: ToastWords.health(this.whom(party, c), c.amount, c.left, c.most) }]
      : c.kind === 'condition' ? [{ id: `condition:${c.who}:${c.condition}`, kind: 'body', of: [c],
        text: this.condition(c, party) }] : []);
  }
  // In the condition's own words (ToldBodies); the company's weariness and hunger, that it is so or no longer.
  private static condition(c: Parameters<typeof ToldBodies.condition>[0], party: readonly string[]): string {
    return ToldBodies.condition(c, party)
      ?? `${party.length === 1 ? 'You are' : 'The company is'} ${c.gained ? '' : 'no longer '}${c.condition}`;
  }
  private static people(of: readonly Come[]): Toast[] {
    return of.flatMap((c): Toast[] => c.kind === 'joined' || c.kind === 'parted' ? [{ id: `${c.kind}:${c.who}`,
      kind: 'person', of: [c], text: c.kind === 'joined' ? `${c.name} joins the company`
        : c.place ? `${c.name} is left behind at ${c.place}` : `${c.name} leaves the company` }] : []);
  }
  // Whose regard for the company moved, and which way (ToldRegard): those moved alike said together, once each. One
  // risen and fallen alike is as it was, and is the log's alone.
  private static regard(of: readonly Come[]): Toast[] {
    return ToldRegard.of(of).filter(r => r.way !== 'even')
      .map(r => ({ id: `regard:${r.way}`, kind: 'person', text: r.text, of: r.of }));
  }
  // What was learned, in its own words, where nothing else said it: the act's own note of it (Exchange.noted, which has
  // none that a line or a new aim has just said), the first short enough to be read before it fades; none where someone
  // has just spoken, who said it, and a talk sets it down itself (TalkLines). The others are the Book's, by whose mark
  // something new is there (News). Never only that something was noted (the owner, 25 December, OR-11371: "Either say
  // what we learned or omit the message"). And a spell or art learned, by whoever has it.
  private static noted(of: readonly Come[], party: readonly string[], exchange?: Exchange): Toast[] {
    const learned = of.flatMap(c => c.kind === 'learned' ? [c] : []), [note] = learned.filter(c => this.note(c));
    const spoken = exchange?.lines.some(l => l.kind === 'speech');
    const text = spoken ? undefined
      : (exchange?.noted ?? []).find(n => n.kind === 'learned' && this.telling(n.text))?.text;
    return [...learned.filter(c => !this.note(c)).map((c): Toast => ({ id: `learned:${c.who}:${c.what}`,
      kind: 'knowledge', of: [c], text: `${ToastWords.does(c.owner && party.length > 1 && c.who !== party[0] ? c.owner
        : ToastWords.you, 'learn')} ${c.name ?? c.what.replaceAll('_', ' ')}` })),
    ...note && text ? [{ id: 'noted', of: [note], kind: 'knowledge' as const, text: this.learnt(text) }] : []];
  }
  // The most words a note is said in: more would be fading before it was read.
  static readonly most = 20;
  private static telling(note: string): boolean {
    return NarratorWords.words(note) <= this.most && !note.endsWith('…');
  }
  // "You learn of Secretgate, a timbered adit in Greatmountain", of a place by its name; "You learn the way into
  // Sennet", of a way; else the fact as the Book has it, a deed of the company's own among them, which nobody learns.
  private static learnt(note: string): string {
    const [name, what, ...more] = note.replace(/\.$/, '').split(': ');
    return /^The way (in)?to /.test(name!) ? `You learn ${name!.replace('The', 'the')}`
      : what && !more.length && /^an? /.test(what) ? `You learn of ${name}, ${what}` : `In the Book: ${note}`;
  }
  private static note(c: Come): boolean { return c.handled === 'covered' && c.witness.startsWith('note:'); }
  // Each check rolled outside a fight (whose own page tells what brought it on: FightBegun), said for what was tried,
  // by the act's own words without its odds, and by whom where it was not the one who plays: "Coax the goat down off
  // the wall: missed, woodcraft 7 against 13". A roll with no act to name is not said (OR-11371: "missed against
  // _what contested situation_?").
  private static rolled(campaign: Parameters<typeof Toasts.of>[0], units: readonly Unit[], asked?: string): Toast[] {
    const you = campaign.readout.partyIds[0];
    return units.filter(u => !u.event.combat.some(e => e.type === 'initiative')).flatMap((u, n) =>
      u.event.combat.flatMap((e, i): Toast[] => {
        const act = e.type === 'check' && e.die !== undefined
          && this.act(campaign, u.event, n === units.length - 1 ? asked : undefined);
        return act ? [{ id: `check:${n}:${i}:${e.skill}`, kind: 'check', of: [], text: `${act}: ${
          e.success ? 'made' : 'missed'}, ${this.maker(campaign, e.actor, you)}${e.skill.replaceAll('_', ' ')} ${
          e.rolled} against ${e.difficulty}` }] : [];
      }));
  }
  // What was tried, by its row's words, else the act's own, said of the one who plays as a row's are.
  private static act(campaign: Parameters<typeof Toasts.of>[0], event: Event, asked?: string): string | undefined {
    const did = campaign.operator(event.action), who = CampaignReading.player(campaign);
    const own = did && ((who && PlayerView.yours(campaign, did, who)) ?? did.name);
    const named = [asked, own].find(x => x && !x.includes('__'));
    return named && Words.upper(named.split(' · ')[0]!.replace(/[.!?]$/, ''));
  }
  private static maker(campaign: Parameters<typeof Toasts.of>[0], who: string, you: string | undefined): string {
    // The one who plays too, where they are not alone: "missed, perception 7 against 12", of an hour gone over with
    // somebody else, was anybody's (careful-reader-v3-16, P81; OR-13465).
    if (who === you) { return campaign.readout.partyIds.length > 1 ? 'your ' : ''; }
    const name = EntityIndex.of(campaign.module.entities).bodied(who)?.name.split(', ')[0];
    return name ? `${name}'s ` : '';
  }
  // The line a client says them in, where there are any.
  static line(leaf: Pick<Leaf, 'toasts'>): string {
    return (leaf.toasts ?? []).map(t => t.text).join(Toasts.between);
  }
  // The same in two, for a client that says them where the telling's own lines go: what the act came to, and what the
  // Book noted by the way, which waits for nobody and is told last. Three lines of Grovewatch's founding had stood
  // whole over the rows, the first job's caller cut short above them: "Dayereth calls you over from the"
  // (returner-v3-3, P25; OR-12269).
  static parted(leaf: Pick<Leaf, 'toasts'>): { came: string; noted: string } {
    const [noted, came] = [true, false].map(is => (leaf.toasts ?? []).filter(t => (t.id === 'noted') === is));
    return { came: Toasts.line({ toasts: came! }), noted: Toasts.line({ toasts: noted! }) };
  }
}
