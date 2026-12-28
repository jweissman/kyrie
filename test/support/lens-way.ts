import type { Campaign } from '../../src/campaign/campaign';
import type { Act, Screen } from '../../src/presentation/screen-types';
import type { Promoted } from '../../src/presentation/glance-types';
import { Narrator } from '../../src/presentation/narrator';
import { ActionFeedbackView } from '../../src/presentation/action-feedback';
import type { PlayerSnapshot } from '../../src/presentation/player-view';
import { MenuTree, type Told } from '../../src/frame/menu-tree';
import type { LensAsked } from '../../src/frame/lens-question';
import { LensKept } from '../../src/presentation/lens-kept';
import type { ToldBreach } from './told-contract';

// A lens never leaves the company without the way on (OR-10270; careful-reader-v3-6, P86, P91-P92, P105: with the
// Wait lens open, "Climb out past Morrow's rider", the pit's one way out after the rider's "Out.", was on no row, and
// the player believed the game soft-locked; the shrine's bed went with the Talk lens). Held over the page after every
// turn of a walk, as every client draws a lens (the engine's question of it, LensQuestion, on every page of it):
// whatever lens is open, each of these the scene leads with stays reachable through it:
// - the aim's step (the gold);
// - a way out of the scene, where the scene leads with one: at least one of them;
// - an act the last act opened where the company stayed (ActionFeedback.opened: offered now and not before it, what a
//   told line just pointed to), where the lens has room: it keeps three of the scene's at most (LensKept.most), and a
//   candle lit had opened four at once (s0's thief in the barrow's passage).
// Each one a lens reaches nowhere is a breach (false: the page says there is no way on where the world has one).
export class LensWay {
  // now: every act the page offers after the turn, by its command (ToldContract.acts); snapshot: what the company had
  // seen before it, the page after it told from its last act, as the page tells it.
  static breaches(c: Campaign, at: { screen: Screen; snapshot: PlayerSnapshot; now: ReadonlyMap<string, Act>;
    moved: boolean }): ToldBreach[] {
    const { screen, now, moved } = at, event = c.history.at(-1);
    const feedback = event && ActionFeedbackView.read(c, event, at.snapshot);
    const leaf = event && feedback ? Narrator.leaf(c, screen, { event, feedback, moved }) : Narrator.leaf(c, screen);
    const led = leaf.glance?.acts ?? [], fresh = new Set(feedback?.opened ?? []);
    if (!led.length || !leaf.glance?.lenses) { return []; }
    const lenses = MenuTree.of({ screen, leaf } as unknown as Told).lenses ?? {};
    const ways = led.filter(a => this.moves(a, now, screen));
    const opened = moved ? [] : led.filter(a => fresh.has(a.choice) || (!!a.command && fresh.has(a.command)));
    const gold = led.filter(a => a.continues);
    const act = event?.action ?? 'look';
    return Object.entries(lenses).flatMap(([lens, asked]) => {
      const reached = this.reached(asked);
      // An opener is reached by the act it leads to too: a lens draws one of a thing's as what it opens (LensDrawn),
      // and "Cut the three down from the rail" under Look was "Look at the river rail", its gold on it (OR-12930).
      const has = (a: Promoted) => reached.has(a.choice) || [a.command, a.for].some(c => !!c && reached.has(c));
      const full = led.filter(has).length >= LensKept.most;
      const lost = [...gold.filter(a => !has(a)).map(a => `the aim's step "${a.label}"`),
        ...ways.length && !ways.some(has) ? [`every way out (${ways.map(a => `"${a.label}"`).join(', ')})`] : [],
        ...full ? [] : opened.filter(a => !has(a) && !gold.includes(a)).map(a => `"${a.label}", just opened`)];
      return lost.map(what => ({ kind: 'false' as const, act, change: `under the ${lens} lens, ${what} not reached`,
        telling: led.map(a => a.label) }));
    });
  }
  // Every row on every page of a lens, by its id and its command.
  private static reached(asked: LensAsked): Set<string> {
    return new Set(Object.values(asked.levels)
      .flatMap(l => l.rows.flatMap(r => [r.id, ...r.command ? [r.command] : []])));
  }
  // An act that takes the company out of where it stands: a way, a journey, or an act whose action moves it. Never a
  // trying of a shut one (a hasp wrenched, a gangplank pushed at): it is about a way out and is none, and nine in ten
  // of the observer's first seven thousand breaches had been that (run 51837760375, OR-11382). Nor a look at what
  // stands in one ("Into the smooth porch — look at the speaking door").
  private static moves(a: Promoted, acts: ReadonlyMap<string, Act>, screen: Screen): boolean {
    return a.command ? /^(go|enter)\(|^travel:/.test(a.command) || !!acts.get(a.command)?.moves
      : !!a.exit && a.exit === a.choice && !screen.exits.some(e => e.id === a.exit && !!e.blocked);
  }
}
