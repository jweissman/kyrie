import type { Glance, Promoted } from '../presentation/glance-types';
import type { Screen } from '../presentation/screen-types';
import { ChoiceList, type Choice } from '../presentation/choice-list';
import { Attending } from '../presentation/attending';
import { Doable, type Row } from '../presentation/doable';
import { Words } from '../presentation/words';
import { MenuModel, type Menu } from './menu-model';
import { ThingAsked } from './thing-asked';

// What one of the four is called, in the engine (OR-2223: a row's three depths; AR-05, the page's text inference): the
// words the page had composed for each of the engine's four, from the act the glance leads with and the menu's choice
// it is taken as, worked out here once a frame for every client (the row's title: RowDepths), so that the page draws
// the engine's words and a client with less room the engine's intent of them. The page's GlanceStage reads these, and
// the parity measure (scripts/client-parity.ts) through it.
// at: the frame's glance and screen, and the menu as it is drawn (MenuTree.opened over the frame's own).
export interface FourAt { glance?: Glance; screen?: Screen; menu: Menu }
export class FourWords {
  // The engine's four, each in the words it is led with: a look that holds one act is that act, in its words, not the
  // thing's name (MT-18: "a wax tablet in a wooden case" for "Read the strokes on the wax tablet"); a talk led for a
  // question is what Doable calls it. One a spell is cast for says the cast beside it, in place of why it is led.
  static offered(at: FourAt): Promoted[] | undefined {
    const { glance: g, screen } = at, four = this.engine(g);
    return four && g && screen
      ? four.map(a => this.worded(Doable.one(g, screen, a.choice, a.command), a)) : undefined;
  }
  private static worded(row: Row, a: Promoted): Promoted {
    const said: Promoted = { ...a, label: this.called(row, a) };
    if (row.cast) { said.note = row.cast.said; delete said.aimSaid; }
    return said;
  }
  private static called(row: Row, a: Promoted): string { return row.called ?? (row.only ? row.label : a.label); }
  private static engine(g: Glance | undefined): Promoted[] | undefined {
    return g?.offer?.primary.map(o => g.acts.find(a => a.choice === o.choice) ?? { choice: o.choice,
      ...o.command ? { command: o.command } : {}, label: o.label, aspects: o.aspects, marks: o.marks,
      ...o.continues ? { continues: true as const } : {}, why: 'present', facets: ['here'], tier: 4 });
  }
  // Each of the four by its choice, in the words the page draws it in: its title.
  static titles(at: FourAt): Map<string, string> {
    return new Map((this.offered(at) ?? []).map(a => [a.choice, this.gone(this.named(at, a), a, at.screen)]));
  }
  // The row that takes an aim up as the company goes by its way (HeldWay) says which way in its own words ("Set out to
  // look for your sister, by Streamhold green"): what a row goes to had been beside it alone (OR-13798).
  private static gone(title: string, { takes, note, exit }: Promoted, screen?: Screen): string {
    const way = takes && note ? screen?.exits.find(e => e.id === exit)?.destination.name : undefined;
    // Never where its words name it already ("Set out to search the fallen stones", to the fallen stones).
    return way && !title.includes(ChoiceList.inline(way)) ? `${title}, by ${ChoiceList.inline(way)}` : title;
  }
  // One of the four in its words, as the choice it is taken as (taken).
  static named(at: FourAt, a: Promoted): string {
    const c = this.taken(at, a);
    // Where the menu holds no row for it, it is still the act it is led for, and is called by that act's words: "Look
    // at a blasting charge", pressed, had pelted the charge and set it off (OR-14263).
    return c ? this.title(at, a, c) : a.words?.[a.command ?? ''] ?? a.label;
  }
  static choice(at: FourAt, id: string): Choice | undefined { return MenuModel.lead(at.menu, id); }
  // A row the menu holds no choice for, as the engine's one row makes it (Doable.choice), or none where it refuses it.
  static made(at: FourAt, id: string, as: { label: string; command?: string; shut?: string }): Choice | undefined {
    return at.glance && at.screen ? Doable.choice(at.glance, at.screen, id, as) : undefined;
  }
  // The choice one of the four is drawn as and done by (what the parity measure reads as the page's: MT-18).
  static taken(at: FourAt, a: Promoted): Choice | undefined {
    const c = this.choice(at, a.choice) ?? at.menu.choices.find(m => !!a.command && m.command === a.command)
      ?? this.made(at, a.choice, a);
    return c && this.acted(at, a, c);
  }
  static acted(at: FourAt, a: Promoted, c: Choice): Choice {
    const { glance: g, screen } = at;
    const journey = /^travel:/.test(a.command ?? a.choice);
    const charted = g && screen && journey ? Doable.one(g, screen, a.choice, a.command) : undefined;
    if (charted?.chart) { return { ...c, id: a.choice, label: charted.label, command: charted.does! }; }
    // A look's acts are asked in place of the four (OR-1295: the frame's rows carry none), read from the scene.
    const kids = c.children ?? Attending.all(at.menu.scene?.subjects.flatMap(s => s.choices) ?? [])
      .find(k => k.id === c.id)?.children;
    // Nor is a talk turned to its one question: the engine's row for it turns to the talk (MenuTree.turning), and the
    // page had drawn the question under it where the talk with somebody was left standing (OR-13285).
    if (c.focus || !kids?.length || !g || !screen || c.command?.startsWith('focus:talk:')) { return c; }
    const does = Doable.one(g, screen, c.id, a.command).does;
    if (does && c.command === does) { return c; }
    const kid = does ? Attending.all(kids).find(k => k.command === does && !k.children?.length) : undefined;
    // A thing of several acts is the one it is led for, else its first (OR-11130), its others rows beside it
    // (PlaceQuestion): never folded open under its row nor turned to a page of its own (the hole's standard: the act
    // the glance led with, the bronze hand set by the head carried, is none of its rows' commands).
    return kid ?? this.first(at, a, c) ?? c;
  }
  private static first(at: FourAt, a: Promoted, c: Choice): Choice | undefined {
    const { glance, screen } = at, scene = at.menu.scene;
    return glance && screen && scene
      ? ThingAsked.acts({ screen, leaf: { glance } }, { scene }, c, a.command)[0] : undefined;
  }
  // As the player would say it: "Make much of the grey dog", "Look at the fresh ruts".
  static title(at: FourAt, a: Promoted, c: Choice): string {
    // Led for what the company needs, it says the need (DailyNeeds).
    if (a.want) { return a.label; }
    // Someone not yet met, led for a question: talking to them, the question after it (see Doable.called, CL-45), in
    // the engine's title for it where it has one (QuestionTitle: "Carlin: whether she would come along", OR-802; the
    // page had drawn its own long words for it, the parity measure's "page words", OR-960).
    const asked = a.unmet ? this.within(a, c) : undefined;
    const { glance: g, screen } = at;
    if (asked) {
      return (g && screen && Doable.one(g, screen, a.choice, a.command).called)
        || Doable.called(c.alone || c.label, asked);
    }
    // Someone met, led for a question or an act within their talk: the engine's words for it ("Ask Owain how many head
    // came down", "Pole Ianto's fuel boat …"), not "Talk to your cousin" with the question as an aside (MT-18: the
    // parity measure, made to read what the four draw, found the page's own words here, 20 November).
    const led = a.for ?? a.inside?.[0]?.command;
    if (g && screen && led && led !== c.command && c.opens === 'talk') {
      const row = Doable.one(g, screen, a.choice, a.command);
      return row.called ?? row.label;
    }
    // A thing that is its one act, as every other row of it says it: named, where the act's words do not (ThingTitle).
    const one = g && screen && ThingAsked.look.test(a.choice) ? Doable.one(g, screen, a.choice, a.command) : undefined;
    if (one?.only) { return one.label; }
    const first = one && this.first(at, a, this.choice(at, a.choice) ?? c);
    if (first) { return first.label; }
    if (c.alone) { return c.alone; }
    const subject = a.subject && at.menu.scene?.subjects.find(x => x.id === a.subject);
    if (subject && c.opens === 'look') { return `Look at ${subject.name.replace(/^(The|A|An|Some) /, m => m.toLowerCase())}`; }
    // Something done to what bars a way, as the act ("Pick the corn-store padlock"), not the way it is on.
    const tried = /^exit:[^/]+\/\d+:/.test(c.id) ? / — (.+)$/.exec(c.label)?.[1] : undefined;
    return tried ? Words.upper(tried) : MenuModel.said(at.menu, c);
  }
  // The words of what a talk is led for within it (the question that teaches, the asking to come along); none for what
  // is paid for there, which the talk is not called by (Doable.row).
  static within(a: Promoted, c: Choice): string | undefined {
    const within = a.for ?? a.inside?.[0]?.command ?? a.command;
    const word = within && within !== c.command ? Attending.all(c.children ?? []).find(k => k.command === within)
      : undefined;
    return word?.costs || (word && Attending.ware(word)) ? undefined : word?.label;
  }
}
