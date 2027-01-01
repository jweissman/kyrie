import { ItemUses } from './item-uses';
import { ChoiceList, type Choice } from './choice-list';
import type { Act, Screen } from './screen-types';
import { Attending } from './attending';
import { SceneModel } from './scene';
import { Attest, type Witness } from './attest';
import type { Aspect, Glance, Lens, Promoted } from './glance-types';
import { Fold } from './fold';
import { DoableJourneys } from './doable-journeys';
import { Engaged } from './engaged';
import { Leaving } from './leaving';
import { QuestionTitle } from './question-title'; import { Services } from '../record';
import { ThingTitle } from './thing-title'; import type { CastSaid } from './spell-words';
import { Wearing } from './wearing';

// One resolution from the engine's offer to rows that can be done (mission-22/doable-design.md, TB-12): what each
// offered choice is, what taking it does, and what it opens, read once from the scene the page draws its menu from
// (SceneModel, Attending.place), so that no client reads a row for itself. A row with a command does it; an opener
// does nothing of its own: taken, it opens, its rows first the one the engine leads it for (Promoted.for, inside).
// Its indicator is its witnesses (Attest), as the page draws it.
// for: what the engine leads it for within it (the question the aim waits on, under a talk), where it does: the four
// are led with that, as the page draws it (Promoted.inside, TB-01). only: an opener with one thing to do under it,
// which is that thing (its words the thing's own; a client that knows the act's full words says those). says: what
// opening it reads out, whole, before its rows (a riddle on a door, its rows the answers: Choice.focus, CL-34).
// called: what a row led for an act within it is called where that act's own words would not do (see called).
// needed: called by what the company needs (DailyNeeds), or by what it would do with them (QuestionTitle.toward): still
// a talk, so whoever does the act by it says the act.
export interface Row {
  id: string; label: string; does?: string; opens?: Row[]; for?: string; lens?: Lens; led?: true; only?: true;
  // Where doing it takes the company (Act.to), by its action's movement: what a map reads, never the command.
  to?: string; step?: true;
  // asks: that it is called by a question of theirs, which its press puts to them (FourAsks).
  says?: string; called?: string; asks?: true; needed?: true; witnesses: Witness[];
  // Its words drawn under what holds it, where those are shorter than its own (a topic under its person's talk, "Ask
  // about her work" for "Ask Sabine about her work"; an act under its thing in the pack, "Light" for "Light a torch"):
  // the engine's, so that a client drawing it there says the engine's words, not its own (MT-18).
  short?: string;
  // The row it is held under, where the scene holds it under another (a question under its person's talk): every
  // client draws it there, the engine saying so (MT-18; the runner and the page had each grouped asks their own way).
  within?: string;
  // What a person's talk holds: the rows within it, in the engine's order (mt18-grouping.md, step 2).
  holds?: string[];
  // Why it cannot be done now (Choice.disabled): a row that neither does nor opens anything says why.
  shut?: string;
  // What the page says beside it (Choice.note): who of the company takes what is bought or picked up, where its words
  // leave that out, its price and its time. Every client says it: the runner had dropped it, and a blind player read
  // "Buy from Soveliss — 7 coin" and found Hugh had the lantern (OR-687).
  note?: string;
  // The spell cast for it, by whom and what it spends (Choice.cast), of a row that does it: among the four, said
  // beside it in place of why it is led (FourWords).
  cast?: CastSaid;
  // A journey set out on from the map, not drawn in the rest (DoableJourneys: JourneyFold's, the runner's alone till
  // MT-18).
  map?: true;
  // How long a journey the scene's offer left out takes (DoableJourneys), as its row says.
  minutes?: number;
  // A site's way out added as a journey (DoableJourneys.more), last of all (Leaving).
  leaves?: true;
  // What is done with a thing the company carries (setting it down, giving it across, putting it in), held in the pack
  // under that thing as the page draws it (ChoiceList.pack), not among the rest: a taproom's rest had stood with
  // twenty-two such rows once Carlin joined (CL-67).
  pack?: true;
  // Where a row led with across the country opens the map (DoableJourneys.mapped): it does view:map:<place>, and the
  // journey there is set out on from the map, by its own row.
  chart?: string;
}
type Offered = Pick<Glance, 'acts' | 'lenses' | 'offer' | 'likenesses' | 'sensed' | 'following' | 'lead'>
  & Partial<Pick<Glance, 'compass' | 'back'>>;
interface Read { tree: Map<string, Choice>; parents?: Map<string, string>; acts: Map<string, Promoted>; glance: Offered;
  // The scene's choices by the command each does: a row offered by its command finds there its words under its holder.
  commands?: Map<string, Choice>;
  // The pack's words for what is done with a thing carried, by command ("Light" under the torch), and a talk's for
  // taking leave ("Take your leave"): a row's short there.
  packed?: Map<string, string>;
  lens?: Lens; led?: boolean; opening?: boolean;
  command?: string; stepTo?: string; legal?: Set<string> }
interface Kept { rows: Row[]; at: Omit<Read, 'lens' | 'led' | 'command'>; lensOf: Map<string, Lens> }

export class Doable {
  // By the glance and the screen it is read with: one glance is read with a screen charted (the map's journeys laid)
  // and the same screen as an ordinary turn's (only the aim's), whose rows differ by the map's journeys.
  private static readonly kept = new WeakMap<object, WeakMap<Screen, Kept>>();
  // The offer's rows, the four first: from the glance and the screen it was drawn for.
  static of(glance: Offered, screen: Screen): Row[] { return this.read(glance, screen).rows; }
  // Any choice of the scene as a row, offered or not (an act the glance leads with that the offer leaves out, an act a
  // lens holds within an opener).
  // One the four lead with across the country is the map's row for it (DoableJourneys: chart).
  static one(glance: Offered, screen: Screen, id: string, command?: string): Row {
    const charted = this.read(glance, screen).rows.find(r => r.chart && r.id === DoableJourneys.id(id));
    return charted ?? this.rowOf(glance, screen, id, { command });
  }
  private static rowOf(glance: Offered, screen: Screen, id: string, as: { command?: string; label?: string }): Row {
    const { at, lensOf } = this.read(glance, screen), lens = lensOf.get(id);
    // Else the lens's own words for it: a journey the map holds, drawn in the places lens, had been labelled by its
    // id ("travel:region__s1_wood_edge": OR-689, cold play 1).
    return this.row(id, at.tree.get(id)?.label ?? as.label ?? this.lensWords(glance, id) ?? id,
      { ...at, ...lens ? { lens } : {}, command: as.command });
  }
  private static lensWords(glance: Offered, id: string): string | undefined {
    const acts = Object.values(glance.lenses ?? {}).flatMap(l => [...l.promoted, ...l.rest]);
    return acts.find(a => a.choice === id)?.label;
  }
  // A row the page's menu holds no choice for (a talk it draws by a likeness, a lens's act inside an opener not
  // opened), as a choice to be drawn and taken: made of the row made here (made: worded, doing what is offered), never
  // of the page's own; one refused is none, and is not drawn (AT-07 I3, step 4).
  static choice(glance: Offered, screen: Screen, id: string, at: { command?: string; label: string; shut?: string }):
    Choice | undefined {
    const row = this.valid(glance, screen, id, at);
    const shut = row?.shut ?? at.shut;
    // And what it asks before it is done, as the scene's own choice says it (Grave.asks: what cannot be undone, a fight
    // that could be lost), so that no client takes a grave act at one press for having made the choice here (the
    // founder's statue broken at a touch from the things lens: OR-2821).
    // A look that holds one act is that act: what it asks is that act's; and the spell cast for it (Choice.cast).
    const held = row ? this.read(glance, screen).at.tree.get(id) : undefined;
    const scene = held && row?.does && held.command !== row.does
      ? (held.children ?? []).find(k => k.command === row.does) ?? held : held;
    const asks = scene ? { ...scene.grave ? { grave: scene.grave } : {}, ...scene.risk ? { risk: scene.risk } : {},
      ...scene.about ? { about: scene.about } : {}, ...scene.marks?.length ? { marks: scene.marks } : {},
      ...scene.cast ? { cast: scene.cast, ...scene.emblem ? { emblem: scene.emblem } : {} } : {} } : {};
    return row?.does || shut ? { id: row!.id, label: row!.called ?? row!.label, tone: 'thing', ...asks,
      ...row!.does ? { command: row!.does } : {}, ...shut ? { disabled: shut } : {},
      ...row?.note && this.read(glance, screen).at.acts.get(id)?.off ? { note: row.note } : {} } : undefined;
  }
  private static valid(glance: Offered, screen: Screen, id: string, at: { command?: string; label: string }):
    Row | undefined {
    try { return this.rowOf(glance, screen, id, at); } catch { return undefined; }
  }
  // What a row bears, as every client draws it: the fold of its leaves (Fold.of, an opener by its rows), the aim's
  // gold aside (only the four carry it). The terminal colours its rest by this, as the page does (AT-07 step 4).
  static borne(glance: Offered, screen: Screen, id: string): Aspect[] {
    const leaves = Fold.of(glance, this.read(glance, screen).at.tree.get(id), id, false);
    return [...new Set(leaves.flatMap(l => l.witnesses.flatMap(w => w.aspects)))];
  }
  // Every row, an opener's within it after it.
  static flat(rows: readonly Row[]): Row[] { return rows.flatMap(r => [r, ...this.flat(r.opens ?? [])]); }
  private static read(glance: Offered, screen: Screen): Kept {
    const kept = this.kept.get(glance)?.get(screen);
    if (kept) { return kept; }
    const built = SceneModel.build(screen), scene = Attending.place(built), tree = new Map<string, Choice>();
    const parents = new Map<string, string>();
    this.index(tree, [...scene.subjects.flatMap(s => s.choices), ...scene.near, ...scene.far, ...scene.you], parents);
    const lensOf = new Map<string, Lens>(Object.entries(glance.lenses ?? {}).flatMap(([lens, l]) =>
      [...l.promoted.map(p => p.choice), ...l.rest.map(r => r.choice)].map(id => [id, lens as Lens] as const)));
    const acts = new Map(glance.acts.map(a => [a.choice, a]));
    this.whose(screen, glance, parents);
    this.boxed(glance, tree, parents);
    const commands = new Map([...tree.values()].flatMap(c => c.command ? [[c.command, c] as const] : []).reverse());
    const at = { tree, parents, acts, glance, legal: this.legal(glance, tree), commands,
      packed: this.packed(screen, built), screen };
    const led = new Set((glance.offer?.primary ?? []).map(o => o.choice));
    // Not a talk with someone who has nothing to be said to them but goodbye, in the rest: they are there, not someone
    // to talk to (Attending.place, the owner, 9 November), where the offer had still offered it and the runner drawn
    // it ("Talk to Dannel Hobb" at the taproom, and the page had not: the parity measure's page engine only, MT-18).
    // Nor a bare talk with a danger, met by its own acts as the page draws a threat (the road's footpads, OR-321, at
    // the golden walk's camp: the page had drawn no talk with them, the parity measure's page engine only).
    const mute = new Set(scene.subjects.filter(x => x.kind === 'person' && (!x.choices.length || SceneModel.threat(x)))
      .map(x => `talk_to(${x.id})`));
    // Only hide commands actually represented by a question in the scene (NewsFold).
    const folded = new Set<string>();
    for (const c of commands.values()) { if (c.folds) { for (const key of c.folds) { folded.add(key); } } }
    const listed = [...glance.offer?.primary ?? [], ...(glance.offer?.rest ?? [])
      .filter(o => !mute.has(o.command ?? o.choice) && !this.another(o.command ?? o.choice, screen, commands)
        && (!folded.has(o.command ?? o.choice) || commands.has(o.command ?? o.choice)))];
    // And what a lens holds within an opener that the offer leaves out (a person's questions under their talk, the
    // people lens's): the engine offers them, so every client does, within their holder (MT-18: the page's menu and
    // serve had offered them, the runner not).
    const had = new Set(listed.flatMap(o => [o.choice, ...o.command ? [o.command] : []]));
    const held = Object.entries(glance.lenses ?? {}).flatMap(([lens, l]) => Object.values(l.leaves ?? {}).flat()
      .filter(a => !had.has(a.choice) && !(a.command && had.has(a.command)) && parents.has(a.choice))
      .map(a => ({ ...a, lens: lens as Lens })));
    const outs = new Set(listed.flatMap(o => o.leaves ? [o.choice] : []));
    const own = listed.map(o => this.inPack(this.row(o.choice, this.worded(o, commands), { ...at,
      lens: lensOf.get(o.choice), led: led.has(o.choice), command: o.command, stepTo: DoableJourneys.step(o) }), o, at))
      .map(r => outs.has(r.id) ? { ...r, leaves: true as const } : r);
    const offered = this.once(this.holders([...own, ...[...new Map(held.map(a => [a.choice, a])).values()]
      .map(a => this.row(a.choice, a.label, { ...at, lens: a.lens, led: false, command: a.command })),
      ...this.ledFor(glance, at, had)], at));
    const out = glance.compass?.out, journeys = DoableJourneys.more(this.flat(offered), screen, out)
      .map(j => ({ ...this.row(j.command, j.label, { ...at, command: j.command }), minutes: j.minutes,
        ...j.leaves ? { leaves: j.leaves } : {} }));
    // Engaged, only what answers the threat (OR-163: Engaged).
    // What leaves (taking leave, going out) last, within whatever holds it (Leaving: the owner's playtest, 25 Nov).
    const ways = Leaving.ways(screen), keptLead = Leaving.keptLead(glance);
    const engaged = Engaged.rows(DoableJourneys.mapped([...offered, ...journeys], screen, out), screen);
    const back = Engaged.flight(screen, glance.back);
    const rows = this.leaving(!back ? engaged : [...engaged, { ...this.row(back.id, back.label,
      { ...at, command: back.command }), leaves: true as const }], ways, keptLead);
    const read = { rows, at, lensOf };
    const by = this.kept.get(glance) ?? new WeakMap<Screen, Kept>();
    by.set(screen, read);
    this.kept.set(glance, by);
    return read;
  }
  private static leaving(rows: Row[], ways: Set<string>, keptLead: ReadonlySet<string>): Row[] {
    return Leaving.last(rows, r => Leaving.is(r, ways, keptLead))
      .map(r => r.opens ? { ...r, opens: this.leaving(r.opens, ways, keptLead) } : r);
  }
  // One act, one row, for every client (OR-462, OR-464): a second row doing what another does is not offered, whether a
  // talk whose one act it is ("Ask Dai Probert to stay here" under his talk and by itself), or a journey to where a way
  // already goes (Out to the old drift's mouth beside Up to it). The row kept is the act's own, a way's step before a
  // journey there; a row held within another, or holding others, is its holder's and stays.
  private static once(drawn: Row[]): Row[] {
    // A row within a talk is there once, held by the lens and led for by the talk alike (Ask Owain how many head came
    // down, twice under his talk: OR-466).
    const all = drawn.filter((r, i) => !r.within || drawn.findIndex(x => x.id === r.id && x.within === r.within) === i);
    // A talk whose one act is the act it holds is that act: the act is not offered again within it.
    const only = new Map(all.filter(r => r.only && r.does && r.holds?.length).map(r => [r.id, r.does!]));
    const dropped = new Set(all.filter(r => r.within && only.get(r.within) === r.does).map(r => r.id));
    const rows = all.filter(r => !dropped.has(r.id)).map(r => {
      const holds = r.holds?.filter(h => !dropped.has(h));
      if (!r.holds || holds!.length === r.holds.length) { return r; }
      const kept = { ...r };
      if (holds!.length) { kept.holds = holds; } else { delete kept.holds; }
      return kept;
    });
    // Of the rows doing one act, one is kept: the one the four lead with, else the act's own (not a talk or a journey
    // that does it too), else the first.
    const kept = new Map<string, Row>();
    for (const r of rows.filter(x => this.free(x))) {
      const k = this.act(r), was = kept.get(k);
      if (!was || this.rank(r) < this.rank(was)) { kept.set(k, r); }
    }
    return rows.filter(r => !this.free(r) || kept.get(this.act(r)) === r);
  }
  private static rank(r: Row): number { return (r.led ? 0 : 2) + (r.only || r.does!.startsWith('travel:') ? 1 : 0); }
  // What a row does, a journey by where it goes (as a step there does); and a row that stands by itself.
  private static act(row: Row): string { return DoableJourneys.reached(row) ?? row.does!; }
  private static free(r: Row): boolean { return !!r.does && !r.within && !r.holds?.length; }
  // What a talk is led for that is no row of its own (an act done with them: Ianto's boat, poled down the cut), a row
  // within their talk, so that turned to them it is among what is had of them: the aim's step had been gold on "Talk to
  // Ianto" and then, turned to him, nowhere among what was said to him (CL-33, the golden route's fuel boat).
  private static ledFor(glance: Offered, at: Kept['at'] & { commands: Map<string, Choice> }, had: Set<string>): Row[] {
    const talks = glance.acts.flatMap(a => /#talk$/.test(a.choice)
      ? (a.inside ?? []).map(i => ({ talk: a.choice, cmd: i.command })) : []);
    return talks.filter(x => !had.has(x.cmd) && at.commands.has(x.cmd)).map(x => {
      const c = at.commands.get(x.cmd)!;
      return { ...this.row(c.id, c.label, { ...at, led: false, command: x.cmd }), within: x.talk };
    });
  }
  // Each row a person's acts are within, offered (mt18-grouping.md, steps 1 and 2): their talk drawn from the scene
  // where the turn's offer left it out, holding the ids of what is within it; an act whose holder the scene has not
  // stands on its own (Ianto's boat at the staithe had been folded under a talk no client drew).
  private static holders(rows: Row[], at: Read): Row[] {
    const ids = new Set(this.flat(rows).map(r => r.id));
    const wanted = [...new Set(rows.flatMap(r => r.within && !ids.has(r.within) ? [r.within] : []))];
    // A holder made here is the talk itself, never led for a question within it (that question is its own row).
    const plain = { ...at, acts: new Map<string, Promoted>(), led: false };
    const made = wanted.flatMap(id => at.tree.has(id) ? [this.row(id, at.tree.get(id)!.label, plain)] : []);
    const all = [...rows, ...made], drawn = new Set(all.map(r => r.id));
    return all.map(r => {
      const holds = all.filter(k => k.within === r.id).map(k => k.id);
      const kept = r.within && !drawn.has(r.within) ? this.loose(r) : r;
      return holds.length ? { ...kept, holds } : kept;
    });
  }
  private static loose(r: Row): Row {
    const out = { ...r };
    delete out.within;
    return out;
  }
  // A row of the company's gear held in the pack (Row.pack): what is done with a thing carried (set down, given across,
  // put in, taken in hand, a light put out), whose command the pack has under that thing; never one the four lead with,
  // nor a spell prepared (gear to the offer, but a member's, not the pack's: CL-38's rows had gone with them).
  private static readonly packing = /^(put_item|put_in|transfer_item|equip_item|unequip_item|douse_light)\(/;
  // And a light by day, nowhere near the dark (ItemUses.unlit, the lead's call of 10 December): the pack's, under its
  // torch, never the place's, for every client alike (the page's question keeps it off the place's pages).
  private static inPack(r: Row, o: { type: string }, at: { packed?: Map<string, string>; screen: Screen }): Row {
    const gear = o.type === 'other' && this.packing.test(r.does ?? ''), unlit = ItemUses.unlit(r.does, at.screen);
    return !r.led && !!r.does && (gear || unlit) && !!at.packed?.has(r.does) && !Wearing.has(at.screen, r.does)
      ? { ...r, pack: true } : r;
  }
  // A row's words: the offer's, but one question standing for those it folds is said by the scene's words for it
  // ("Ask Kynes for news"), never by the one it asks now (CL-67); and a thing for sale with whoever sells it, as their
  // talk says it ("Buy a ten-foot pole from Sabine · 1 coin": the runner had left her out, 29 December, OR-13283).
  private static worded(o: { label: string; command?: string }, commands: Map<string, Choice>): string {
    const c = o.command ? commands.get(o.command) : undefined;
    return c?.folds ? c.alone ?? c.label : (c && Attending.ware(c) && c.alone) || o.label;
  }
  // The same act for another of the company, where the scene offers it for the one it is (gather, take, buy "for
  // Carlin" beside "for Wenna"): the scene and the page offer the one, what is had then given in the pack, and the
  // offer had offered both, so that the runner drew each twice (the parity measure's page engine only, MT-18).
  private static another(command: string, screen: Screen, commands: Map<string, Choice>): boolean {
    const m = /^(\w+\(.*),([^,()]+)\)$/.exec(command), members = new Set(screen.party.flatMap(p => p.ref ?? []));
    if (!m || commands.has(command) || !members.has(m[2]!)) { return false; }
    return [...members].some(id => id !== m[2] && commands.has(`${m[1]},${id})`));
  }
  // What is done with each thing carried, in the pack's words under it, by command (ChoiceList.pack); and taking
  // leave of someone, in their talk's (Attending.talk).
  private static packed(screen: Screen, scene: ReturnType<typeof SceneModel.build>): Map<string, string> {
    const leave = scene.subjects.flatMap(x => Attending.talk(scene, x.id)?.leave ?? []).filter(c => c.command);
    return new Map([...this.leaves(ChoiceList.pack(screen).flatMap(s => s.choices)), ...leave]
      .map(c => [c.command!, c.label]));
  }
  private static leaves(cs: Choice[]): Choice[] {
    return cs.flatMap(c => [...c.command ? [c] : [], ...this.leaves(c.children ?? [])]);
  }
  // The commands a row may do: a choice's of the scene, or one the glance offers by its command (a light, a wait, a
  // journey), or a book's (view:).
  private static legal(glance: Offered, tree: Map<string, Choice>): Set<string> {
    return new Set([...[...tree.values()].flatMap(c => c.command ?? []), ...glance.acts.flatMap(a => a.command ?? []),
      ...[...glance.offer?.primary ?? [], ...glance.offer?.rest ?? []].flatMap(o => o.command ?? []),
      ...Object.values(glance.lenses ?? {}).flatMap(l => [...l.promoted, ...l.rest]).flatMap(a => a.command ?? [])]);
  }
  // The one way a row is made (AT-07 I3): it has words; what it does is a command the engine offers; and a row that
  // neither does nor opens anything says why it cannot be done. Anything else is refused here, never drawn blank or
  // inert (the owner's playtest, 19 November, AT-04: a row with no words that went back to the landing).
  static made(r: Row, legal: ReadonlySet<string>): Row {
    // Words a player can read, and so what it is called among the four (Worded; the owner's P0 of 20 November).
    if (![r.label, ...r.called !== undefined ? [r.called] : []].every(w => /[\p{L}\p{N}]/u.test(w))) {
      throw new Error(`Doable: ${r.id} (${r.does ?? 'opens'}) has no words, at Doable.made`);
    }
    if (r.does && !legal.has(r.does) && !/^(travel|view):/.test(r.does)) {
      throw new Error(`Doable: ${r.id} does ${r.does}, which nothing here offers`);
    }
    if (!r.does && !r.opens?.length && !r.shut) {
      throw new Error(`Doable: ${r.id} does nothing, opens nothing, and says nothing of why`);
    }
    return r;
  }
  // Whose each act done with one of the people here is, held within their talk (<person>#talk): their own acts as the
  // screen holds them under them, and a word asked of them (ask(informant, topic)) where the screen holds it apart
  // (MT-18: the runner had worked this out for itself, RunnerTalks.whose; the page draws it in its talk).
  private static whose(screen: Screen, glance: Offered, parents: Map<string, string>): void {
    const here = screen.people.filter(p => p.kind === 'person' && !p.state);
    for (const p of here) {
      for (const a of this.acts(p.acts)) {
        if (a.command && !parents.has(a.command) && a.does !== 'talk_to') { parents.set(a.command, `${p.id}#talk`); }
      }
    }
    const ids = new Set(here.map(p => p.id));
    for (const o of [...glance.offer?.primary ?? [], ...glance.offer?.rest ?? []]) {
      const id = o.command ?? o.choice, asked = o.does === 'ask' ? o.binds?.informant : undefined;
      if (asked && ids.has(asked) && !parents.has(id)) { parents.set(id, `${asked}#talk`); }
    }
  }
  // What is put in a box of the place is held under that box's look, never among the place's rows (OR-7538: a "Put in
  // X" for every thing carried, nineteen at the bone hall's casket, had buried the rows that mattered). The box's own
  // page offers them, one flat level, as a thing's acts are its page's (OR-1295).
  private static boxed(glance: Offered, tree: Map<string, Choice>, parents: Map<string, string>): void {
    for (const o of [...glance.offer?.primary ?? [], ...glance.offer?.rest ?? []]) {
      const id = o.command ?? o.choice, box = o.does === 'put_in' ? o.binds?.box : undefined;
      if (box && tree.has(`${box}#look`) && !parents.has(id)) { parents.set(id, `${box}#look`); }
    }
  }
  private static acts(acts: Act[]): Act[] { return acts.flatMap(a => [a, ...this.acts(a.children ?? [])]); }
  private static index(tree: Map<string, Choice>, cs: Choice[], parents: Map<string, string>, parent?: string): void {
    for (const c of cs) {
      tree.set(c.id, c);
      if (parent) { parents.set(c.id, parent); }
      this.index(tree, c.children ?? [], parents, c.id);
    }
  }
  // Which of the words within it an opener is called by: the aim's own, where the engine leads it for that ("Put the
  // bell on the counter", the twelve coin waiting on it, had been "Ask Aiden after Payn Sallow", gold: blind run
  // v3-13), else the first of them that bears what it is led for.
  private static leads(act?: Pick<Promoted, 'for' | 'inside'>): NonNullable<Promoted['inside']>[number] | undefined {
    const inside = act?.inside?.filter(i => !i.borne);
    return inside?.find(i => i.command === act!.for && i.aspects.includes('undertaking')) ?? inside?.[0];
  }
  private static row(id: string, label: string, at: Read): Row {
    const c = at.tree.get(id), act = at.acts.get(id);
    const witnesses = [Attest.witness(at.glance, id), ...c ? Attest.within(at.glance, c) : []]
      .filter((w): w is Witness => !!w);
    // Not a look at a way barred, which opens onto its tries and is never done by the first of them, whatever inside
    // it bears what it is led for (CL-34; AT-07: the try now bears the look's 'worth a look').
    // One called by a need of the company's is led for what meets it, and never for a question it could ask besides:
    // "Talk to Clovis about a bed" had asked her what the shrine was short of (OR-13384).
    const led = act?.exit && !act.for ? undefined
      : (act?.want ? act.for : undefined) ?? this.leads(act)?.command ?? act?.for;
    // What it is led for, only where the four lead with it (a fifth led, kept in the rest, is the talk it is: MT-15).
    // A talk led for a question or an act of theirs is called by what it does (TB-01: it does that act), in the world's
    // whole words (LedWords), a stranger's by both, the talk first (CL-45): the act's words from within the talk, else
    // the scene's (MT-18: the runner had said them, the engine nothing).
    // Never by a word that costs coin (OR-9890), nor by one that decides (OR-10432: "Talk to the boy — hold the boy for
    // the keeper" at one press): the talk is called a talk, and the word is its own row within it. Nor by a ware
    // of theirs: it is bought, not said to them ("Talk to Levan — a torch — 1 coin"), and the press opens the talk and
    // buys nothing ("Buy a torch for Aud · 1 coin", OR-10590). Nor where they have been spoken with and
    // have yet to put a question of their own (Promoted.puts): what it is led for is asked after theirs, in the talk.
    const inner = led && at.led !== false && c && !act?.puts && (act?.unmet || (!!c.command && c.does === 'talk_to'))
      ? Attending.all(c.children ?? []).find(k => k.command === led)
        ?? [...at.tree.values()].find(k => k.command === led)
      : undefined;
    const within = inner && !inner.costs && !inner.decides && !Attending.ware(inner) ? inner.label : undefined;
    const asked = within && (act?.unmet ? within : act?.words?.[led!] ?? within);
    const full = c?.alone || label, under = c ?? at.commands?.get(act?.command ?? at.command ?? id);
    const offered = act?.command ?? at.command, journey = offered?.startsWith('travel:') ? offered : undefined;
    const does = journey ?? (c ? c.command ?? act?.command : offered ?? id);
    const short = [under?.label, does && at.packed?.get(does)].find(w => w && w !== full && full.length > w.length);
    // Where a way that takes an aim up goes (HeldWay), and which aim is put off by it (HeldActs), before what is said
    // beside the way itself.
    const note = [(act?.takes || act?.off) && at.led !== false ? act.note : undefined, c?.note].filter(Boolean).join(' · ');
    const base = { id, label: full, ...short ? { short } : {},
      witnesses, ...at.lens ? { lens: at.lens } : {},
      ...at.led ? { led: true as const } : {},
      ...led && at.led !== false && !act?.puts && !inner?.decides ? { for: led } : {},
      // One led for what the company needs says the need, a talk still a talk (DailyNeeds, OR-11311).
      ...act?.want && at.led !== false ? { called: act.label, needed: true as const }
        : act?.takes && at.led !== false ? { called: act.label }
        : asked && inner ? this.titled(c?.alone || (c?.label ?? label), asked, !!act?.unmet, inner) : {},
      ...c?.disabled ? { shut: c.disabled } : {}, ...note ? { note } : {},
      // Its cast is said however the offer names the row: by the act's own command too, beside the act by hand.
      ...under?.cast ? { cast: under.cast, ...under.note ? { note: under.note } : {} } : {},
      ...at.parents?.get(id) && !at.opening
        ? { within: at.parents.get(id)! } : {} }, legal = at.legal ?? new Set<string>();
    const kids = c?.children ?? [];
    // A row with a command does it, even where acts hang under it (a way with a door to listen at is gone by).
    // One offered by its command, outside the scene's tree (a light, a set-down, a wait), does that command.
    // A way over into the next stretch of country is set out on as a journey there, as the engine offers it (travel:,
    // HexBoundary) and the page's map does: walked as a way, a cold play's journey had not been offered (cold play 4).
    const step = !journey && (under ? DoableJourneys.step(under) : at.stepTo);
    const to = step ? { to: step, step: true as const } : under?.to ? { to: under.to } : {};
    if (c?.command || !kids.length) { return this.made({ ...base, ...does ? { does } : {}, ...to }, legal); }
    // An opener opens: what the engine leads it for first, then the rest in the scene's order.
    const first = new Set([act?.for, ...(act?.inside ?? []).map(i => i.command)].filter((x): x is string => !!x));
    const ordered = [...kids.filter(k => first.has(k.command ?? '')), ...kids.filter(k => !first.has(k.command ?? ''))];
    const opens = ordered.map(k => this.row(k.id, k.label,
      { ...at, led: false, command: undefined, stepTo: undefined, opening: true }));
    // One with a single thing to do under it is that thing, called by its own words: there is nothing to choose in
    // opening it ("the sea-gate's pawl", gold at the gate-well, is collecting it: cold play 5, CL-33).
    const only = this.flat(opens).filter(r => !r.opens);
    const one = only.length === 1 ? only[0] : undefined;
    if (one?.does && !c?.focus) {
      const went = one.to ? { to: one.to, ...one.step ? { step: one.step } : {} } : {};
      // Its words alone where they name the thing, else after its name (ThingTitle), the act's own its short under it.
      const thing = id.endsWith('#look') ? /^Look at (.+)$/.exec(full)?.[1] : undefined;
      const said = thing ? ThingTitle.of(thing, one.label) : one.label;
      const named = said === one.label ? {} : { short: one.label };
      // And what is said beside it, where a spell is cast for it.
      const { cast, note } = one, spell = cast ? { cast, ...note ? { note } : {} } : {};
      return this.made({ ...base, label: said, ...named, ...spell, does: one.does, ...went, only: true }, legal);
    }
    return this.made({ ...base, opens, ...c?.focus ? { says: c.focus } : {} }, legal);
  }
  // A talk led for a question is called by the question, in a title short enough to be read whole (QuestionTitle).
  // One led for what is done with them and not said is still a talk, and says what for (OR-13385).
  private static titled(talk: string, asked: string, unmet: boolean, act: Pick<Choice, 'does' | 'deed' | 'spoken'>):
    Pick<Row, 'called' | 'asks' | 'needed'> {
    const put = QuestionTitle.put(unmet ? this.called(talk, asked) : asked, talk, asked);
    return Services.done.has(act.does ?? '') || (act.deed && !act.spoken)
      ? { called: QuestionTitle.toward(talk, asked), needed: true }
      : { called: put.title, ...put.asks ? { asks: true as const } : {} };
  }
  // A talk led for a question to someone not yet met is talking to them, the question after it: "Ask the factor about
  // the king-barrow", led on the landing before anyone had said who the factor was, had asked a stranger by a title
  // (cold play 4, CL-45; cold play 5, CL-36: Gek). "Talk to the factor — ask about the king-barrow". Called by a
  // first name, never by an article: "the sellsword on the green" asked "Ask the sellsword what…" had been "— ask
  // sellsword what work she is after" (MT-15).
  // Whom the question names, by as much of the talk's name as it says ("Ask the sellsword what…" under "Talk to the
  // sellsword on the green"), never a bare article: said once, not twice (CL-45; foreground-browser at a1's camp).
  static called(talk: string, question: string): string {
    // A stranger met as "a drover's boy" is asked of as "the drover's boy".
    const words = /^Talk to (.+)$/.exec(talk)?.[1]?.split(' ') ?? [];
    const names = words.map((_, i) => words.slice(0, words.length - i).join(' '));
    // To greet them is to talk to them: "Talk to Eamon — talk to Eamon" (OR-12451).
    if (question === talk || question === `Speak with ${names[0]}`) { return talk; }
    const by = [...names, ...names.map(n => n.replace(/^an? /i, 'the '))]
      .find(w => !/^(the|a|an)$/i.test(w) && question.startsWith(`Ask ${w} `));
    return `${talk} — ${by ? `ask ${question.slice(`Ask ${by} `.length)}`
      : `${question.charAt(0).toLowerCase()}${question.slice(1)}`}`;
  }
  // What taking a row does at once, where it does anything: its command; an opener none (it opens).
  static does(rows: readonly Row[], id: string): string | undefined {
    for (const r of rows) {
      if (r.id === id) { return r.does; }
      const inner = r.opens && this.does(r.opens, id);
      if (inner) { return inner; }
    }
    return undefined;
  }
}
