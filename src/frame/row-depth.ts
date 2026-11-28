import type { Aspect, Signal, Source } from '../presentation/glance-types';
import type { Leaf } from '../presentation/fold';
import { Emphasis } from '../presentation/emphasis';
import { Presses, type Press } from '../presentation/press';

// A row's three depths (the owner, 28 November, OR-2223: "favor just printing out the high-level intent for actions if
// they're long at all, and have the full title somewhere else … deep explanations of the action, but the high-level
// presentation in the four menu items is simple and clear"; doc/design/direction-2026-11-28-spectrum.md). Every row the
// engine asks carries them, so that every client reads the same:
// - intent: what it is, short enough for one of the four ("Ask about the barrow", "Go down", "Pay the toll"): the
//   title itself where it is short, else worked out from its words here (RowDepth.intent), never written by an author;
// - title: its full words, as the page draws them where there is room;
// - why: for a row in an Atlas colour, what each colour means here and how the company knows it: the grounds' entitled
//   words (Grounds, Glance.grounds, carried by each witness of its leaves), never words made up for it.
// - more: whether a second look at it says anything (its title wider than its intent, or a why), and how a hand that
//   cannot hover reaches it (OR-2270; the owner, 28 November: a tap reads, a long press commits): 'press', the row's
//   own press, where the engine says the row is held (Press, OR-1975: a press reads it and a hold takes it); 'beside',
//   a small mark beside the row, where a press takes it, as every row of play is taken (OR-185), so that a tap meant
//   to read never does the act. A row with nothing more says none, and no client draws a way to it.
export interface Why { aspect: Aspect; means: string; said: string; source: Source; signal: Signal }
export type More = 'press' | 'beside';
export interface Depth { intent: string; title: string; why?: Why[]; more?: More }
export class RowDepth {
  // How many characters one of the four holds on its first line on a phone: measured on the built page at 390 wide (28
  // November: Source Sans 3 at 15.5 px, the row's words about 270 px; four long titles broke after 28, 34, 34 and 41
  // characters), as the census counts what is wider (scripts/row-depths.ts).
  static readonly width = 34;
  // press: how the row is taken, where the engine says (Press); none, a press takes it.
  static of(title: string, leaves: readonly Leaf[] = [], press?: Press): Depth {
    const why = this.why(leaves), intent = this.intent(title), more = intent !== title || why.length > 0;
    return { intent, title, ...why.length ? { why } : {},
      ...more ? { more: Presses.held(press) ? 'press' as const : 'beside' as const } : {} };
  }
  static wide(intent: string): boolean { return intent.length > this.width; }
  // What a second look at a row says beyond the words drawn: its title, where those were its intent, and each colour's
  // why ("To learn: Holgar told you what the matter is"); for the rail's diamond, its why alone (Rail.why). gilded:
  // whether the aim's gold is drawn here, without which its why is not said either.
  static look(depth: { title?: string; why?: readonly Pick<Why, 'aspect' | 'said'>[] }, drawn?: string, gilded = true):
    string[] {
    return [...depth.title !== undefined && drawn !== undefined && drawn !== depth.title ? [depth.title] : [],
      ...(depth.why ?? []).filter(w => gilded || w.aspect !== 'undertaking')
        .map(w => `${this.upper(Emphasis.words[w.aspect])}: ${w.said}`)];
  }
  // Each colour the row bears, in the one precedence (Emphasis), with the first ground that entitles it.
  static why(leaves: readonly Leaf[]): Why[] {
    const grounds = leaves.flatMap(l => l.witnesses.flatMap(w => w.grounds ?? []));
    const borne = new Set(leaves.flatMap(l => l.witnesses.flatMap(w => w.aspects)));
    return [...Emphasis.ranked([...borne]), ...borne.has('companionship') ? ['companionship' as const] : []]
      .flatMap(a => {
        const g = grounds.find(x => x.aspect === a);
        return g ? [{ aspect: a, means: Emphasis.words[a], said: g.said, source: g.source, signal: g.signal }] : [];
      });
  }
  // The title where it fits; else its words taken down, a step at a time, to what it is: the act before what is said
  // beside it (" · likely"), before the clause after it (", and say what you found"), the act after the talk that
  // leads to it ("Talk to Bartle — talk shop with Bartle"), the question asked after whom it is asked of ("Gek: the
  // coin on the cord …"), the asking without the name ("Ask the reeve about …"), and its last phrases of place and
  // purpose ("… for Wenna", "… above Porthalen"). Each step keeps what it took only where at least two words are
  // left and none hangs at the end ("Take the fiddle down from"); a title no step brings within the width stays as it
  // is taken down, and the census counts it (scripts/row-depths.ts). Before the phrases are shed (OR-2271), a person
  // asked or told is called by the first of their names ("Ask Dai Probert to join the company": "Ask Dai to join the
  // company"), and a telling of how something stands is the telling of it ("Tell Holgar the fuel boat is at the quay":
  // "Tell Holgar of the fuel boat").
  static intent(title: string): string {
    let t = title.trim();
    for (const step of this.steps) {
      if (!this.wide(t)) { return t; }
      const next = this.step(step, t);
      if (next && this.whole(next)) { t = next; }
    }
    while (this.wide(t)) {
      const next = this.shed(t);
      if (!next) { break; }
      t = next;
    }
    return t;
  }
  private static readonly steps = ['noted', 'dashed', 'asked', 'clause', 'nameless', 'named', 'told'] as const;
  private static step(step: (typeof RowDepth.steps)[number], t: string): string | undefined {
    return step === 'noted' ? t.split(' · ')[0] : step === 'clause' ? t.split(/[,;] /)[0] : this[step](t);
  }
  // Of "X — Y": the act after a talk or a way that leads to it, else the act before what is said of it.
  private static dashed(t: string): string | undefined {
    const m = /^(.+?) — (.+)$/.exec(t);
    if (!m) { return undefined; }
    return /^(Talk to|To|Into|Out|Up|Down|Across|Through|Back|Over|Under) /.test(m[1]!) ? this.upper(m[2]!) : m[1];
  }
  // Of "Gek: the coin on the cord", the question asked after it; of "Wenna: light a torch", the act.
  private static asked(t: string): string | undefined {
    const m = /^([A-Z][^:]{0,40}): (.+)$/.exec(t);
    if (!m) { return undefined; }
    const after = m[2]!;
    if (/^(what|whether|where|why|how|who|if|when)\b/.test(after)) { return `Ask ${after}`; }
    return /^(the|a|an|his|her|their|its|your|some)\b/.test(after) ? `Ask about ${after}` : this.upper(after);
  }
  // "Ask the reeve about the sea-gate" as "Ask about the sea-gate": whom it is asked of is the page's to show.
  private static nameless(t: string): string | undefined {
    return /^(Ask|Tell) ((?:\S+ ){1,4}?)(about|how|why|what|whether|where|who|if|when) /.exec(t)
      ? t.replace(/^(Ask|Tell) (?:\S+ ){1,4}?(about|how|why|what|whether|where|who|if|when) /, '$1 $2 ') : undefined;
  }
  // "Ask Dai Probert to …" as "Ask Dai to …": of a run of names after the asking or telling, the first.
  private static named(t: string): string | undefined {
    const m = /^(Ask|Tell|Thank|Pay|Warn) ([A-Z][\w'’-]*)((?: [A-Z][\w'’-]*)+)( .+)?$/.exec(t);
    return m ? `${m[1]} ${m[2]}${m[4] ?? ''}` : undefined;
  }
  // "Tell Holgar the fuel boat is at the quay" as "Tell Holgar of the fuel boat": what is told of, where it is told how
  // that stands.
  private static told(t: string): string | undefined {
    const m = /^Tell ([A-Z][\w'’-]*) ((?:the|a|an|his|her|their|its|your|our) .+?) (?:is|are|was|were|has|had|have) .+$/
      .exec(t);
    return m ? `Tell ${m[1]} of ${m[2]}` : undefined;
  }
  // The title less its last phrase of place or purpose that leaves it whole, the latest first.
  private static readonly phrase = new RegExp(` (?:${['to', 'down', 'for', 'at', 'in', 'on', 'from', 'over', 'behind',
    'under', 'past', 'above', 'below', 'by', 'round', 'through', 'along', 'across', 'toward', 'towards', 'into',
    'before', 'beside', 'with', 'of'].join('|')})(?= )`, 'g');
  private static shed(t: string): string | undefined {
    const at = [...t.matchAll(this.phrase)].map(m => m.index).reverse();
    for (const i of at) {
      const head = t.slice(0, i);
      // Never "to" before an act ("Ask Dai to join"): only before a place or a person ("to the reeve", "to Porthalen").
      if (/^ to /.test(t.slice(i)) && !/^ to (the|a|an|[A-Z])/.test(t.slice(i))) { continue; }
      if (this.whole(head)) { return head; }
    }
    return undefined;
  }
  private static readonly hanging = new Set(['the', 'a', 'an', 'of', 'to', 'and', 'or', 'but', 'is', 'are', 'was',
    'were', 'be', 'will', 'would', 'from', 'with', 'for', 'at', 'in', 'on', 'by', 'his', 'their', 'its', 'my',
    'your', 'our', 'that', 'which', 'who', 'what', 'whether', 'how', 'why', 'where', 'if']);
  // At least two words, none of them hanging at its end; a question asked ends whole on its verb ("Ask what the
  // matter is", "Ask where the boat was"), where a telling does not ("Tell Holgar the fuel boat is").
  private static whole(t: string): boolean {
    const words = t.trim().split(/\s+/), last = words.at(-1)!.toLowerCase();
    return words.length >= 2 && (!this.hanging.has(last) || this.asking(words));
  }
  private static readonly copulas = new Set(['is', 'are', 'was', 'were']);
  private static asking(words: readonly string[]): boolean {
    return this.copulas.has(words.at(-1)!.toLowerCase()) && words[0] === 'Ask'
      && /^(what|where|who|how|which)$/i.test(words[1] ?? '') && words.length >= 4;
  }
  private static upper(t: string): string { return `${t.charAt(0).toUpperCase()}${t.slice(1)}`; }
}
