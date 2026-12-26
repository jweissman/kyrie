import type { CombatScreen, CombatantRow, Screen } from '../presentation/screen-types';
import type { Danger } from '../presentation/danger-sense';
import { Words } from '../presentation/words';
import { RoundsTold } from '../ui/rounds-told';

// What a fight tells, in the order it is told, composed once by the engine for every dress (OR-11900: the painted page
// had composed it for itself from the fight's screen, and the Spectrum a shorter one of its own, so that on the site's
// own page nobody said who stood there, how the fight was reckoned, what the company's lore told of the foe, who acted
// next, the place's laws, or what the fight had cost). Each part is words to be drawn as they are, some under a label;
// a dress chooses only where each stands and how, by an exhaustive list of the kinds, so that a kind added here is a
// thing neither dress compiles without.
// against: who stands there, at the fight's threshold; began: how it came to this; reckoning: how it is reckoned, as it
// stands now; moment: how near what came at them is, before the first act, and how the fight is reckoned from there;
// known: what the company's skills tell of the kinds it faces; law: a law of the place, by its name; round, blow,
// latest: the rounds (RoundsTold); coming: what the other side means to do; grind, halted: the fight's turn, and why a
// fight pressed on was handed back; after, cost, still: how it ended, what it cost, and the aim still to do; order: who
// has yet to act this round; held, threat, orders: a fight in active time, its clock and the one acting, whose blow
// falls next, and what the company is told to do.
export type FightKind = 'against' | 'began' | 'reckoning' | 'moment' | 'known' | 'law' | 'round' | 'blow' | 'latest'
  | 'coming' | 'grind' | 'halted' | 'after' | 'cost' | 'still' | 'order' | 'held' | 'threat' | 'orders';
// label: what the words are, said before them; danger: how grave the reckoning is; names: the order's, each by itself.
export interface FightPart { kind: FightKind; text: string; label?: string; danger?: Danger; names?: string[] }
// The moment of a fight in active time: its clock; who acts, as what, doing what and to whom; and what comes next: the
// blow that will fall on the company soonest, else the company's order.
export interface Held { clock: string; who: string; fighter: CombatantRow; role?: string; does: string; mark?: string;
  threat?: { who: string; does: string; harm?: string }; order?: string }
// Whom a foe goes for, with what, and what it costs them where it lands.
export interface Meant { what: string; at?: string; harm?: string }
type Begun = { exchanges: readonly { actor?: string }[]; allies: readonly { id: string }[]; outcome: string | null };

export class FightTold {
  // seen: read, what the threshold told before the fight was engaged, not said again until the company has acted; aim,
  // the aim followed as the fight began (still).
  static parts({ screen, combat, opening }: { screen: Screen; combat?: CombatScreen; opening: readonly string[] },
    seen: { read?: boolean; aim?: string } = {}): FightPart[] {
    if (!combat) { return []; }
    const c = combat, over = !!c.outcome, read = !!seen.read && this.beginning(c), held = this.held(c);
    const order = this.order(c), moment = this.moment(c);
    return [...c.threshold && !read ? [{ kind: 'against' as const, text: c.threshold.against }] : [],
      ...c.standing && !read ? [{ kind: 'reckoning' as const, text: c.standing.text, danger: c.standing.danger }] : [],
      ...opening.filter(Boolean).map(text => ({ kind: 'began' as const, text })),
      ...moment && !read ? [{ kind: 'moment' as const, text: moment }] : [],
      ...!read && !over ? this.lines('known', c.known) : [],
      ...(c.laws ?? []).map(l => ({ kind: 'law' as const, label: l.name, text: l.text })),
      ...RoundsTold.lines(c.exchanges, new Set(c.allies.map(a => a.id))).map(({ kind, text }) => ({ kind, text })),
      ...c.ours && !over ? this.lines('coming', c.coming) : [],
      ...c.ours && !over ? this.lines('grind', c.grind && [c.grind]) : [],
      ...c.halted && c.halted !== c.grind && !over ? this.lines('halted', [c.halted]) : [],
      ...held ? this.active(held) : [], ...order ? [order] : [],
      ...this.lines('after', c.after), ...over ? this.end(c, screen, seen.aim) : []];
  }
  private static lines(kind: FightKind, said?: readonly string[] | ''): FightPart[] {
    return (said || []).map(text => ({ kind, text }));
  }
  // What the fight cost the company, each by how they stood as it began, in the fight's own record's words
  // (FightChange, OR-10181); and what is still to do (PD-13), only as it stood when the fight began: an aim come of
  // what followed is told with its cause on the page after, never here before it (OR-10122).
  static end(combat: Pick<CombatScreen, 'cost'>, screen: Pick<Screen, 'aims'>, began?: string): FightPart[] {
    const now = screen.aims?.find(a => a.followed)?.text;
    return [...combat.cost?.length ? [{ kind: 'cost' as const, label: 'What it cost',
      text: combat.cost.join(' · ') }] : [],
      ...now && now === began ? [{ kind: 'still' as const, label: 'Still to do', text: now }] : []];
  }
  // Until one of the company has acted, the fight not over.
  static beginning(combat: Begun): boolean {
    const ours = new Set(combat.allies.map(a => a.id));
    return !combat.outcome && !combat.exchanges.some(e => e.actor && ours.has(e.actor));
  }
  // How near what came at the company stands as it first acts, after how the fight is reckoned from there: it can still
  // get back the way it came.
  static moment(combat: Pick<CombatScreen, 'moment' | 'foes' | 'reckoned'>): string {
    const many = combat.foes.filter(f => f.hp > 0).length > 1;
    const near = !combat.moment ? '' : combat.moment === 'seen' ? `${many ? 'They have' : 'It has'} not reached you yet.`
      : `${many ? 'They are' : 'It is'} on you, but not yet round you.`;
    return [combat.reckoned, near].filter(Boolean).join(' ');
  }
  // Who acts this round, in turn, the next first (initiative is drawn again each round, so it is said as this round's);
  // none where one is left, or the fight is over.
  static order(combat: Pick<CombatScreen, 'order' | 'time' | 'outcome'>): FightPart | undefined {
    const names = combat.outcome ? [] : combat.order.map(n => Words.upper(n));
    return names.length < 2 ? undefined : { kind: 'order', label: combat.time ? 'Coming up' : 'This round',
      text: names.join(', '), names };
  }
  static held(combat: CombatScreen): Held | undefined {
    const clock = combat.time;
    const fighter = combat.allies.find(f => f.id === combat.actor) ?? combat.foes.find(f => f.acting);
    if (!clock || !fighter || combat.outcome) { return undefined; }
    const threat = combat.foes.find(f => f.id === clock.threat), order = combat.company?.order;
    return { clock: `${clock.running ? 'In motion' : 'Time held'} · Beat ${clock.beat}`, who: this.called(fighter), fighter,
      ...fighter.readiness ? { role: fighter.readiness.role } : {}, does: clock.move,
      ...clock.mark ? { mark: clock.mark } : {}, ...threat ? { threat: { who: this.called(threat),
        does: threat.intent ?? '', ...threat.harm ? { harm: threat.harm } : {} } }
        : order ? { order: order === 'hold' ? 'Hold' : 'Strike' } : {} };
  }
  private static active(h: Held): FightPart[] {
    const { who, does, harm } = h.threat ?? { who: '', does: '' }, actor = [h.who, h.role].filter(Boolean).join(', ');
    return [{ kind: 'held', label: h.clock, text: `${actor}: ${h.does}${h.mark ? ` → ${h.mark}` : ''}` },
    ...h.threat ? [{ kind: 'threat' as const, label: 'Next threat',
      text: `${who}${does ? `: ${does}` : ''}${harm ? `, for ${harm}` : ''}` }] : [],
    ...h.order ? [{ kind: 'orders' as const, label: 'Company order', text: h.order }] : []];
  }
  static called(f: Pick<CombatantRow, 'told' | 'name'>): string { return Words.upper(f.told ?? f.name); }
  // Out of the fight: fallen, or beaten in a bout and yielded, drawn as one beaten and never as merely hurt (OR-8422).
  // How: "down" or "yields"; none of one still in it.
  static out(f: Pick<CombatantRow, 'down' | 'hp' | 'yielded'>): 'down' | 'yields' | undefined {
    return f.yielded ? 'yields' : f.down || f.hp <= 0 ? 'down' : undefined;
  }
  // Of a foe in the dark, only whether it stands: how hurt it is cannot be seen, and no page counts it (OR-11916).
  static unseen(foe: Pick<CombatantRow, 'down' | 'hp' | 'yielded'>, dark?: boolean): 'standing' | undefined {
    return dark && !this.out(foe) ? 'standing' : undefined;
  }
  // What a foe means to do this round (CombatantRow.intent, "Bite → Wenna", and .harm): with what, at whom, and what
  // it costs them; none of one fallen, or who means nothing yet.
  static meant({ down, intent, harm }: Pick<CombatantRow, 'down' | 'intent' | 'harm'>): Meant | undefined {
    if (down || !intent) { return undefined; }
    const [what, at] = intent.split(' → ');
    return { what: what!.toLowerCase(), ...at ? { at } : {}, ...harm ? { harm } : {} };
  }
  // A part as a line of its own: its label, then its words.
  static line({ kind, label, text }: FightPart): string {
    return label ? `${label}${kind === 'held' ? '.' : ':'} ${text}` : text;
  }
}
