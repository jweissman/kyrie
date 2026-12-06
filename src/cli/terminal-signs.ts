import { ChoiceList, type Choice } from '../presentation/choice-list';
import { Signs } from '../presentation/signs';
import { Grave } from '../presentation/grave';
import { RowSign, type Sign } from '../presentation/row-sign';
import type { Glance } from '../presentation/glance-types';
import type { Screen } from '../presentation/screen-types';
import type { Leaf } from '../presentation/fold';
import type { WayNode } from '../frame/place-ways';

// What the page draws beside a choice's words, read where the page reads it: its marks (ChoiceList, as Marks puts
// them on), whether it is done by holding, what is perceived off along the way it is (the frame's way, PlaceWays: its
// words where they are said unasked, and its leaves, drawn faint where the way has no mark of its own),
// and whether the place it goes has nothing new (Glance.idle: drawn dim). A terminal row had carried its tones alone,
// and a way with no coming back or a search that is held had read like any other (the owner, 14 November: the
// terminal a fallback for every text-adjacent treatment, from one shared game definition).
// tags: each mark's words, all of them, since the terminal has no line beneath to say what cannot be undone.
// asks: what it says when chosen once, a grave act asking before it is done (Grave, the page's own rule).
// shown, note: the choice's words and its note as the page draws them (ChoiceList: a price said beside the act, not run
// into its words).
// bearing: a way's bearing in a site said in a word (Signs.bearing: "unexplored", "back").
// sign: a cross for a healing, a moon for a night's rest (RowSign), drawn before its words.
export interface Signed { tags?: string[]; perceived?: { said?: string; leaves: Leaf[] }; idle?: true;
  asks?: string; shown?: string; note?: string; bearing?: string; sign?: Sign }
export class TerminalSigns {
  private readonly choices: Map<string, Choice>;
  private readonly idle: Set<string>;
  // The choices that stand at the top of a list, whose words say the whole act ("A while" is a wait's, under Wait).
  private readonly whole: Set<string>;
  // Each way from here by the commands that go by it (the frame's, MenuNode.ways).
  private readonly ways = new Map<string, WayNode>();
  constructor(private readonly screen: Screen, private readonly glance: Glance | undefined,
    ways: readonly WayNode[] = []) {
    for (const w of ways) {
      for (const id of [...w.goes.map(c => c.command), w.c.command, w.c.id]) {
        if (id && !this.ways.has(id)) { this.ways.set(id, w); }
      }
    }
    const top = ChoiceList.explore(screen).flatMap(s => s.choices);
    this.choices = new Map(top.flatMap(c => TerminalSigns.leaves(c)).map(c => [c.command!, c]));
    this.whole = new Set(top.flatMap(c => c.command && !c.children?.length ? [c.command] : []));
    this.idle = new Set(glance?.idle ?? []);
  }
  private bearing(id: string): { bearing?: string } {
    const b = Signs.bearing(this.glance, id);
    return b ? { bearing: b.said } : {};
  }
  on(id: string): Signed {
    const c = this.choices.get(id), to = TerminalSigns.to(this.screen, id), way = this.ways.get(id);
    const perceived = way?.sensed ? { leaves: way.marks.perceived, ...way.sensed.said ? { said: way.sensed.said } : {} }
      : undefined;
    const tags = (c?.marks ?? []).map(m => Signs.marks[m.kind]);
    const said = c && Grave.asks(c), asks = said && Grave.asked(said, !!c.grave);
    return { ...tags.length ? { tags } : {},
      ...perceived ? { perceived } : {}, ...(way ? way.idle : this.idle.has(to)) ? { idle: true as const } : {},
      ...asks ? { asks } : {},
      ...c && (c.alone || this.whole.has(id)) ? { shown: c.alone || c.label } : {},
      ...c?.note ? { note: c.note } : {}, ...this.bearing(id), ...RowSign.field(id) };
  }
  // Where a choice goes: its way's destination, or the place it sets out for.
  private static to(screen: Screen, id: string): string {
    return screen.exits.find(e => e.acts.some(a => a.command === id))?.destination.id ?? id.replace(/^travel:/, '');
  }
  // A row's sign as a character: the emblem's own in unicode, else a plain one (KYRIE_ASCII, a locale without it).
  static sign(sign: Sign | undefined, unicode: boolean): string {
    if (!sign) { return ''; }
    const drawn = Signs.emblem(`sign_${sign}`) ?? (sign === 'heal' ? '✚' : '☾');
    return unicode ? `${drawn} ` : sign === 'heal' ? '+ ' : 'z ';
  }
  private static leaves(c: Choice): Choice[] {
    return c.children?.length ? c.children.flatMap(k => this.leaves(k)) : c.command ? [c] : [];
  }
}
