import type { CampaignView } from '../campaign-view';
import type { Screen } from './screen-types';
import type { Scene } from './scene';
import type { Choice } from './choice-list';
import { GroundRules, type Claim, type GroundsAt } from './ground-rules';
import { GroundWords } from './ground-words';
import { Surfaces } from './surfaces';
import { Emphasis } from './emphasis';
import type { Aspect, Glance, Ground, Lens, Lensed, Promoted, Rail, Unjustified } from './glance-types';

// Why the company is justified in seeing each opportunity it is shown (the owner's commission, 28 November: "Can the
// engine explain, for every colored opportunity the player sees, why this particular character is justified in seeing
// it?"). A witness (Attest) says an act is so; this says how the company knows it is: each aspect of every act the
// glance leads with, a lens holds, the scene offers or a reply bears is grounded (GroundRules) by what the company
// perceives, was told, read, remembers or works out, and the words it is entitled to are kept with it (Glance.grounds),
// the near-diamond explanation's one source (Rail.why). An aspect with no ground is the engine's knowledge alone:
// - production: it is not drawn (the act stays, plain where it stood on that alone), and nothing fails;
// - census: the same, and each is kept on the glance (Glance.unjustified), for the census and the tools;
// - strict: the glance fails, naming each, for the specs and the runner's --strict-atlas.
// Strict and census also read each question's words against what the company has met (GroundWords): a question that
// names what nothing it knows names is more specific than its grounds.
export type GroundsMode = 'production' | 'census' | 'strict';
type Inside = NonNullable<Promoted['inside']>[number];
interface Kept { at: GroundsAt; grounds: Record<string, Ground[]>; out: Unjustified[]; sensed: Glance['sensed'] }
export class Grounds {
  // The process's mode (a census, a spec that sets it about a walk); a start that asks one sets its campaign's
  // (Campaign.grounds, OR-8435), which holds for that campaign alone: set here, one strict walk had left every
  // campaign after it in the process strict (the undercroft's pin, the contested opening's after it).
  static mode: GroundsMode = 'production';
  static of(campaign: CampaignView): GroundsMode { return campaign.grounds ?? this.mode; }
  static apply(campaign: CampaignView, screen: Screen, scene: Scene, view: Glance): Glance {
    const mode = this.of(campaign);
    const at = GroundRules.at(campaign, screen), grounds: Record<string, Ground[]> = {}, out: Unjustified[] = [];
    const k: Kept = { at, grounds, out, sensed: view.sensed };
    const acts = view.acts.map(a => this.claim(k, a));
    const lenses = Object.fromEntries(Object.entries(view.lenses).map(([lens, l]) => [lens, this.lens(k, l)])) as
      Record<Lens, Lensed>;
    const offer = view.offer && { primary: view.offer.primary.map(o => this.claim(k, o)),
      rest: view.offer.rest.map(o => this.claim(k, o)) };
    const sensed = this.sensed(k, view.sensed ?? []);
    this.replies(k, scene);
    for (const id of view.following ?? []) { this.put(k, { choice: id, label: id, aspects: ['undertaking'], marks: [] }); }
    this.subjects(k, scene, acts);
    if (mode !== 'production') { out.push(...GroundWords.over(at, scene)); }
    if (mode === 'strict' && out.length) { throw this.failed(out); }
    const rail = this.rail(k, Surfaces.rail(screen, lenses, offer ?? view.offer), lenses);
    return { ...view, acts, lenses, ...offer ? { offer } : {}, ...sensed.length ? { sensed } : {},
      rail, grounds, ...mode === 'census' && out.length ? { unjustified: out } : {} };
  }
  private static failed(out: Unjustified[]): Error {
    return Object.assign(new Error(`Grounds: ${out.length} unjustified claim(s):\n${out.map(u =>
      `  ${u.id} ${u.aspect} "${u.label}": ${u.why}`).join('\n')}`), { unjustified: out });
  }
  // A claim with only its grounded aspects, each opener's acts within it grounded as their own claims first.
  private static claim<T extends Claim & { inside?: Inside[] }>(k: Kept, c: T): T {
    const inside = c.inside?.map(i => ({ ...i, aspects: this.put(k, { choice: i.command, command: i.command,
      label: c.label, aspects: i.aspects, marks: i.command === c.command ? c.marks : i.marks ?? [],
      ...c.subject ? { subject: c.subject } : {}, ...c.exit ? { exit: c.exit } : {},
      ...i.whys ?? c.whys ? { whys: i.whys ?? c.whys } : {} }) }));
    // What an opener is drawn as for an act within it stands on that act's ground alone (AT-07 I2).
    const within = inside?.flatMap(i => k.grounds[i.command] ?? []) ?? [];
    const carried = new Set(c.inside?.flatMap(i => i.aspects));
    const aspects = this.put(k, c, within, carried);
    return { ...c, aspects, ...inside ? { inside } : {} };
  }
  // The grounded aspects of one claim, kept by its id: each by its own ground, else what it holds within (an opener);
  // each without one left out, and said (Glance.unjustified).
  private static put(k: Kept, c: Claim, within: readonly Ground[] = [], carried = new Set<Aspect>()): Aspect[] {
    const id = c.choice, had = k.grounds[id] ??= [], kept: Aspect[] = [];
    for (const a of c.aspects) {
      const g = within.find(x => x.aspect === a) ?? (carried.has(a) ? undefined
        : had.find(x => x.aspect === a) ?? this.ground(k, c, a));
      if (g) { kept.push(a); if (!had.includes(g)) { had.push(g); } continue; }
      if (!k.out.some(u => u.id === id && u.aspect === a)) {
        k.out.push({ id, aspect: a, label: c.label, why: this.why(c, a) });
      }
    }
    return kept;
  }
  // A way drawn as leading to someone who might join (the owner, 17 November: the Go mark's companion on its row) is
  // grounded as what is perceived along it is (GroundRules.sensed): a promoted row's by its exit, an offered row's by
  // its own choice, which is that exit's id.
  private static ground(k: Kept, c: Claim, a: Aspect): Ground | undefined {
    const to = a === 'companionship' && !c.subject
      ? k.at.screen.exits.find(e => e.id === (c.exit ?? c.choice))?.destination.id : undefined;
    const along = to ? k.sensed?.find(s => s.to === to) : undefined;
    return along ? { aspect: a, ...GroundRules.sensed(k.at, along.who, along.far) } : GroundRules.of(k.at, c, a);
  }
  private static why(c: Claim, a: Aspect): string {
    const whys = (c.whys ?? (c.why ? [c.why] : [])).join(', ') || 'none';
    return a === 'companionship' ? `no one the company knows of would come (reasons: ${whys})`
      : a === 'knowledge' ? `nothing the company perceives or holds says it would learn of it (reasons: ${whys})`
        : `nothing the company perceives, was told, read or remembers says so (reasons: ${whys})`;
  }
  private static lens(k: Kept, l: Lensed): Lensed {
    const promoted = l.promoted.map(p => this.claim(k, p));
    const aspects = Emphasis.order
      .filter(a => promoted.some(p => p.aspects.includes(a)));
    return { ...l, promoted, aspects };
  }
  // Someone perceived off along a way who might join (GroundRules.sensed): faint, said as no more than perhaps.
  private static sensed(k: Kept, sensed: NonNullable<Glance['sensed']>): NonNullable<Glance['sensed']> {
    for (const s of sensed) {
      k.grounds[`sensed:${s.to}`] = [{ aspect: s.aspect, ...GroundRules.sensed(k.at, s.who, s.far) }];
    }
    return sensed;
  }
  // What each thing to say to someone here bears (Attest.reply): what it would teach, and what it pays.
  private static replies(k: Kept, scene: Scene): void {
    const paying = new Set(k.at.screen.paying ?? []);
    for (const sub of scene.subjects) {
      for (const c of GroundWords.all(sub.choices).filter(x => x.command && !x.children?.length)) {
        const aspects: Aspect[] = [...c.teaches ? ['knowledge' as const] : [],
          ...paying.has(c.command!.replace(/\(.*$/, '')) || c.sways ? ['payoff' as const] : []];
        if (aspects.length) { this.put(k, { ...this.said(c, sub.id), aspects }); }
      }
    }
  }
  private static said(c: Choice, subject: string): Claim {
    return { choice: c.command!, command: c.command!, subject, label: c.label, aspects: [], marks: [], whys: ['owed'] };
  }
  // Each person's likeness (Likenesses: what is led with about them, what their drawer bears, a danger seen in them):
  // the grounds of those, together.
  private static subjects(k: Kept, scene: Scene, acts: Promoted[]): void {
    for (const sub of scene.subjects) {
      const ids = [...acts.filter(a => a.subject === sub.id)
        .flatMap(a => [a.choice, ...(a.inside ?? []).map(i => i.command)]),
      ...GroundWords.all(sub.choices).flatMap(c => c.command ? [c.command] : [])];
      const had = [...new Set(ids.flatMap(id => k.grounds[id] ?? []))];
      const seen: Ground[] = sub.danger
        ? [{ aspect: 'danger', source: 'perception', signal: 'immediate', said: sub.danger }] : [];
      if (had.length || seen.length) { k.grounds[`subject:${sub.id}`] = [...seen, ...had]; }
    }
  }
  // The diamond's colours, each with what it signifies here and how the company knows it: the first ground of that
  // aspect among the rows of the lenses folded behind it.
  private static rail(k: Kept, rail: Rail, lenses: Record<Lens, Lensed>): Rail {
    const held = rail.lenses.flatMap(l => lenses[Surfaces.drawn[l]]?.promoted ?? []);
    const why = rail.diamond.flatMap(a => {
      const g = held.flatMap(p => [p.choice, ...(p.inside ?? []).map(i => i.command)])
        .flatMap(id => k.grounds[id] ?? []).find(x => x.aspect === a);
      return g ? [{ aspect: a, said: g.said, source: g.source, signal: g.signal }] : [];
    });
    return { ...rail, ...why.length ? { why } : {} };
  }
}
