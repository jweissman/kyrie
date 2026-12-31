import { Indicator, type Icon } from './indicator';
import type { Aspect, Glance, Ground, Promoted, Sensed } from './glance-types';
import { Aspects } from './aspects';
import type { Choice } from './choice-list';
import { Emphasis } from './emphasis';

// What a semantic indicator is made of, and nothing else (the owner's trust contracts, 18 November: "no semantic pip
// can be constructed without an authoritative witness"). A witness is issued here alone, from the glance the engine
// projected for this world, this place, this knowledge and this aim followed: an act it leads with or a lens holds
// (kept now, or inside it where it opens onto the act that bears it), a likeness it draws, a way or journey the
// followed aim goes by, or something perceived off along a way (toward: a justified step, its distance kept). An
// indicator (Attested) is made only of witnesses, its tone by the one precedence every client reads (Indicator).
// Where no witness stands, there is no indicator; and a page cannot make one of a colour of its own: Pip.View and
// ChoiceRow take an Attested, never a fill.
declare const issued: unique symbol;
// Where a press on what bears an aspect keeps it (OR-10741, DR-369): now, by the act itself; inside, by an act it opens
// onto; toward, somewhere it goes. The nearest first.
export type Reach = 'now' | 'inside' | 'toward';
type Reaches = Readonly<Partial<Record<Aspect, Reach>>>;
export interface Witness {
  // The choice, subject, way or journey it stands for, as the glance names it.
  readonly id: string; readonly aspects: readonly Aspect[]; readonly reach: Reaches;
  // Toward: how many legs off, where that is known, never rounded to "here".
  readonly legs?: number;
  // Perceived only, off along a way (Glance.sensed), or toward somewhere by a way that cannot be gone now (faint):
  // what is drawn of it alone is drawn faint.
  readonly sensed?: true;
  // How the company knows each of its aspects (Grounds): what the interface is entitled to say of it.
  readonly grounds?: readonly Ground[];
  // Of an act led for a reason that promises nothing (Promoted.weighs): it ranks as the marked do, and draws nothing.
  readonly weighs?: boolean;
  readonly [issued]: true;
}
export interface Attested {
  readonly tone?: string; readonly icons: readonly Icon[]; readonly words: string; readonly companion: boolean;
  // Several opportunities' tones, in precedence, its first the tone's (Indicator.of): a gradient's, where drawn.
  readonly tones?: readonly string[];
  // What it is chiefly (its colour's aspect), and the words said of it unasked where there is no colour (what was
  // chosen or is so: the aim, a danger, a companion; Indicator.said): a client with no colour says these, and reckons
  // none of its own (TB-09, OR-2061).
  readonly aspect?: Aspect; readonly said: readonly string[];
  // Perceived only, off along a way, or by a way that cannot be gone now: drawn faint.
  readonly faint: boolean;
  readonly witnesses: readonly Witness[];
  readonly [issued]: true;
}
export type Projected = Partial<Pick<Glance, 'acts' | 'lenses' | 'likenesses' | 'sensed' | 'following' | 'aimed' | 'lead'
  | 'offer' | 'continuance' | 'grounds' | 'legs'>>;
// An act a glance leads with, holds in a lens or offers, as its witness is issued of it.
type Led = Pick<Promoted, 'choice' | 'command' | 'inside' | 'aspects' | 'weighs' | 'to'>;
type Held = NonNullable<Promoted['inside']>[number];
// How a witness is kept, apart from what it bears.
type Kept = Pick<Witness, 'legs' | 'sensed' | 'weighs'>;

export class Attest {
  // Read once for each glance (a glance is drawn again whenever the world, what the company knows or the aim followed
  // changes): what it attests, by id.
  private static readonly issued = new WeakMap<object, Map<string, Witness>>();
  // reach: one for them all, or each its own.
  private static make(id: string, aspects: readonly Aspect[], reach: Reach | Reaches,
    at: Kept & Pick<Witness, 'grounds'> = {}): Witness {
    const all = [...new Set(aspects)], held = at.grounds?.filter(g => all.includes(g.aspect));
    return { id, aspects: all, reach: Object.fromEntries(all.map(a => [a, typeof reach === 'string' ? reach : reach[a]])),
      ...at.legs !== undefined ? { legs: at.legs } : {}, ...at.sensed ? { sensed: true } : {},
      ...at.weighs ? { weighs: true } : {},
      ...held?.length ? { grounds: held } : {} } as unknown as Witness;
  }
  // A glance's witness of an id: of the aspects the company has grounds for, where the glance grounds that id
  // (Glance.grounds); an id it names no grounds for is witnessed as projected.
  private static grounded(g: Projected, id: string, aspects: readonly Aspect[],
    at: Reach | Kept & Pick<Witness, 'reach'>): Witness {
    const grounds = g.grounds?.[id], { reach, ...off } = typeof at === 'string' ? { reach: at } : at;
    return this.make(id, grounds ? aspects.filter(a => grounds.some(x => x.aspect === a)) : aspects, reach,
      { ...off, ...grounds ? { grounds } : {} });
  }
  // An act's, by what it does: a way gone by or a journey set out on keeps what it bears toward where it goes, as many
  // legs off as it leads on (Glance.legs), else the next; an opener, inside, what an act within it bears.
  private static act(g: Projected, a: Led): Witness {
    const goes = Aspects.goes({ command: a.choice, ...a });
    const inside = new Set(a.inside?.filter(i => i.command !== a.command).flatMap(i => i.aspects));
    const reach: Reaches = Object.fromEntries(a.aspects.map(x =>
      [x, goes ? 'toward' as const : inside.has(x) ? 'inside' as const : 'now' as const]));
    return this.grounded(g, a.choice, a.aspects, { reach, ...goes ? { legs: g.legs?.[a.choice] ?? 1 } : {},
      ...a.weighs ? { weighs: true } : {} });
  }
  // An act within an opener, by what of it the opener is led for.
  private static held(g: Projected, i: Held): Witness {
    return this.grounded(g, i.command, i.aspects, { reach: Object.fromEntries(i.aspects.map(a => [a, 'now' as const])),
      ...i.weighs ? { weighs: true } : {} });
  }
  static index(g: Projected): Map<string, Witness> {
    const kept = this.issued.get(g);
    if (kept) { return kept; }
    const out = new Map<string, Witness>();
    const add = this.adder(out), make = this.grounded.bind(this, g), act = this.act.bind(this, g);
    for (const a of [...g.acts ?? [], ...Object.values(g.lenses ?? {}).flatMap(l => l.promoted)]) {
      add(act(a));
      // An opener (a talk) attests each act inside it that it is led for.
      for (const i of a.inside ?? []) { add(this.held(g, i)); }
    }
    // Every other row the scene offers (Offers.scene: a four filled from the rest, and the rest), by what the offer
    // finds it is to the company: one owner of a rest row's colour, which the terminal had drawn and the page had not
    // (AT-07 §1.2: 123 rows at the drove road). An act the glance leads with keeps its own.
    for (const o of [...g.offer?.primary ?? [], ...g.offer?.rest ?? []]) {
      if (!out.has(o.choice)) { add(act(o)); }
      for (const i of o.inside ?? []) { if (!out.has(i.command)) { add(this.held(g, i)); } }
    }
    // A likeness is attested by the engine's one value for it (Likenesses, M21's PL-32), never composed again from
    // the acts about them; kept inside what taking them up opens.
    for (const [who, l] of Object.entries(g.likenesses ?? {})) { add(make(`subject:${who}`, l.aspects, 'inside')); }
    // The followed aim's ways and journeys: a step toward it, gold, never more than that.
    // Not an act the glance leads with: its own reasons decide it (Promotion.continued: one act in the aim's gold), and
    // a way toward the aim led for something else had been gilded again by it (OR-5903: at the deserters' bar, the
    // journey on past them, led beside the toll the gold was on, had opened the map in gold too).
    const led = new Set((g.acts ?? []).map(a => a.choice));
    for (const id of g.following ?? []) { if (!led.has(id)) { add(make(id, ['undertaking'], 'toward')); } }
    for (const s of g.sensed ?? []) { add(this.off(g, s)); }
    this.issued.set(g, out);
    return out;
  }
  private static off(g: Projected, { to, aspect, far }: Sensed): Witness {
    return this.grounded(g, `sensed:${to}`, [aspect], { reach: { [aspect]: 'toward' }, legs: far, sensed: true });
  }
  // One witness an id: two for one id are one, its aspects both's, each kept where the nearer keeps it.
  private static adder(out: Map<string, Witness>): (w: Witness) => void {
    return Attest.put.bind(Attest, out);
  }
  private static put(out: Map<string, Witness>, w: Witness): void {
    const had = out.get(w.id);
    if (!had) { out.set(w.id, w); return; }
    const aspects = [...new Set([...had.aspects, ...w.aspects])], legs = had.legs ?? w.legs;
    out.set(w.id, this.make(w.id, aspects, Object.fromEntries(aspects.map(a => [a,
      this.nearest([had.reach[a], w.reach[a]])])), { ...legs !== undefined ? { legs } : {},
      ...had.sensed && w.sensed ? { sensed: true as const } : {},
      ...had.weighs || w.weighs ? { weighs: true as const } : {},
      grounds: [...had.grounds ?? [], ...(w.grounds ?? []).filter(x => !had.grounds?.includes(x))] }));
  }
  // The nearest of several, as a press meets them.
  static nearest(reaches: readonly (Reach | undefined)[]): Reach | undefined {
    return (['now', 'inside', 'toward'] as const).find(r => reaches.includes(r));
  }
  // A step toward somewhere, as what is known says it (an aim's place, a way led with): the place's own witness on the
  // map (PlaceFacets), never a thing to do there.
  // legs: how many off, where it is more than the next.
  static toward(id: string, aspects: readonly Aspect[], weighs = false, legs?: number): Witness {
    return this.make(id, aspects, 'toward', { ...weighs ? { weighs } : {}, ...legs ? { legs } : {} });
  }
  // The same, by a way that is known and cannot be gone now: where it goes, and no opening there (OR-10747).
  static faint(w: Witness | undefined): Witness | undefined {
    return w && this.make(w.id, w.aspects, w.reach, { ...w, sensed: true });
  }
  // What a choice drawn inside something (a question under a talk, an act under a thing) is witnessed by: the act the
  // glance leads with that is it, what the glance found inside an opener that it does, and the aim's next step where
  // it is that (as Emphasis.within reads them).
  static within(g: Projected | undefined, c: Choice): Witness[] {
    const acts = g?.acts ?? [], index = g ? this.index(g) : new Map<string, Witness>();
    const own = acts.filter(a => a.choice === c.id).flatMap(a => index.get(a.choice) ?? []);
    // What an opener is led for, inside it, whether the four lead with it or a lens does (AT-07: an opener of the
    // things lens lit, its acts plain): of every act inside an opener, in their order (gathered once for a glance),
    // those that are this choice or one under it.
    // (Looked up by its own few commands: every row drawn had gone through all there are, OR-13587.)
    const order = g ? this.insides(g) : undefined;
    const these = [...new Set([c.command, ...c.children?.map(k => k.command) ?? []])]
      .flatMap(x => x !== undefined && order?.has(x) ? [x] : []).sort((x, y) => order!.get(x)! - order!.get(y)!);
    const inside = [...new Set(these.flatMap(x => index.get(x) ?? []))];
    // Or that does what it leads with for somebody hurt, one of the several things that would (OR-13638).
    const next = acts.filter(a => a.continues && a.choice !== c.id && Emphasis.is(c, this.does(a)))
      .map(a => this.make(a.choice, ['undertaking'], 'now', { grounds: index.get(a.choice)?.grounds }));
    return [...own.map(w => acts.some(a => a.choice === c.id && a.continues) ? w : this.less(w, 'undertaking')!), ...inside, ...next];
  }
  private static does(a: Pick<Promoted, 'choice' | 'command' | 'for'>): string | undefined {
    return a.for ?? (a.choice.startsWith('mend:') ? a.command : undefined);
  }
  // The acts inside every opener of a glance, each once, in the order the openers give them: the led, the lenses', then
  // the offer's, the four's among them (a row that filled the four had none of what its act bears: OR-13095). Gathered
  // for each row drawn, they had been gone through again for every one.
  private static insides(g: Projected): ReadonlyMap<string, number> {
    const kept = this.inside.get(g);
    if (kept) { return kept; }
    const openers = [...g.acts ?? [], ...Object.values(g.lenses ?? {}).flatMap(l => l.promoted),
      ...g.offer?.primary ?? [], ...g.offer?.rest ?? []];
    const all = new Map([...new Set(openers.flatMap(a => (a.inside ?? []).flatMap(x => x.command ? [x.command] : [])))]
      .map((x, i) => [x, i] as const));
    this.inside.set(g, all);
    return all;
  }
  private static readonly inside = new WeakMap<object, ReadonlyMap<string, number>>();
  // A reply in a conversation, as it stands now (never as the talk was led with when it was turned to: that had kept
  // a promise after it was spent): what the glance finds in it (within), that it teaches something (the choice's own
  // flag, which the engine sets), and that it pays the company (Owed, the screen's paying).
  static reply(g: Projected | undefined, c: Choice, paying: readonly string[] = []): Witness[] {
    const id = c.command ?? c.id, pays = !!c.command && paying.includes(c.command.replace(/\(.*$/, ''));
    const own = [...c.teaches ? ['knowledge' as const] : [], ...pays || c.sways ? ['payoff' as const] : []];
    // Where the glance grounds its claims (Grounds), what the act itself would teach or pay is drawn only as grounded
    // there (Grounds.replies): an act the grounds name nothing for raises nothing, so that no fold over it claims what
    // the act's own row could not (a search on the old ride had folded blue into Something else… in the strict
    // first act, with nothing the company knew to say it would learn there: thread-1130).
    const borne = !g ? this.make(id, own, 'now') : g.grounds && !g.grounds[id] ? this.make(id, [], 'now')
      : this.grounded(g, id, own, 'now');
    return [...this.within(g, c), ...borne.aspects.map(a => this.make(id, [a], 'now', { grounds: borne.grounds }))];
  }
  // A witness less one of its aspects (a way led with for what is there, its gold the aim's next step's alone): made
  // of one the glance gave, never of nothing.
  static less(w: Witness | undefined, aspect: Aspect): Witness | undefined {
    return w && this.make(w.id, w.aspects.filter(a => a !== aspect), w.reach, w);
  }
  // A witness of one of its aspects alone (a danger seen in someone, apart from what is done with them), or none.
  static only(w: Witness | undefined, aspect: Aspect): Witness | undefined {
    return w?.aspects.includes(aspect) ? this.make(w.id, [aspect], w.reach, w) : undefined;
  }
  // The witness the glance gives for an id, or none.
  static witness(g: Projected | undefined, id: string | undefined): Witness | undefined {
    return g && id ? this.index(g).get(id) : undefined;
  }
  static subject(g: Projected | undefined, who: string | undefined): Witness | undefined {
    return who ? this.witness(g, `subject:${who}`) : undefined;
  }
  static sensed(g: Projected | undefined, to: string | undefined): Witness | undefined {
    return to ? this.witness(g, `sensed:${to}`) : undefined;
  }
  // The indicator these witnesses make: none where there is none, or nothing among them is drawn (a need, the way
  // back: no aspect). gilded: whether gold is shown at all (the player's Guidance). Called by Fold alone: every
  // indicator drawn is a fold of leaves (test/small/fold).
  static of(witnesses: readonly (Witness | undefined)[], gilded: boolean): Attested | undefined {
    const ws = witnesses.filter((w): w is Witness => !!w);
    const aspects = [...new Set(ws.flatMap(w => w.aspects))];
    const shown = Indicator.of({ aspects, gilded }), companion = aspects.includes('companionship');
    if (!shown.tone && !companion) { return undefined; }
    // Faint only where all it stands on is perceived off along a way.
    const faint = ws.every(w => w.sensed);
    return { ...shown.tone ? { tone: shown.tone } : {}, ...shown.tones ? { tones: shown.tones } : {},
      ...shown.aspect ? { aspect: shown.aspect } : {},
      icons: shown.icons, companion, faint, witnesses: ws, words: Indicator.words(aspects, gilded).join(', '),
      said: Indicator.said(aspects, gilded) } as unknown as Attested;
  }
  // Why an id has no indicator, for development and the contracts' tests.
  static why(g: Projected | undefined, id: string): string {
    if (!g) { return 'no glance'; }
    const w = this.index(g).get(id);
    return !w ? `${id}: the glance attests nothing by this id` : !Indicator.of({ aspects: w.aspects }).tone
      ? `${id}: attested, with no aspect drawn (${w.aspects.join(', ') || 'none'})` : `${id}: attested`;
  }
}
