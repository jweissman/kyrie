import type { Aspect, Mark, Promoted, Why } from './glance-types';

// What an opportunity is to the company that sees it (amendment 6 and its addendum: meaning apart from perception and
// from presentation). Its aspects come from the reasons it is worth doing and the marks it bears, and those from what
// the company knows, notices and reckons (see Affordances): a danger it has not perceived, or a sign it has not the
// eye for, gives nothing. The page decides how an aspect is drawn (web/reader/atlas.ts); nothing here is a colour.
// Several may hold at once; the first is the one it is chiefly for.
// What is read of an act: every reason it is drawn by, best first (see Promotion), and the marks it bears.
// command, to: where doing it takes the company, if anywhere (goes); visited: that has been gone to; teaches: doing it
// teaches the company something (Choice.teaches: a notice read, a look that tells what a thing is); chore: its success
// writes of the company alone, so that being the place's own is no reason to draw it (Affordances.chore).
export interface Drawing { whys: readonly Why[]; marks: readonly Mark[]; command?: string; to?: string;
  visited?: boolean; teaches?: boolean; chore?: boolean }
export class Aspects {
  // By reason. A need (food, light, mending, a bed) and the way back have no aspect: they are urgent, not opportune.
  static readonly by: Partial<Record<Why, Aspect>> = {
    // The aim the player follows: what it names, a way toward it, the journey set out on it, its own people.
    advance: 'undertaking', named: 'undertaking', toward: 'undertaking', about: 'undertaking', bound: 'undertaking',
    kin: 'undertaking',
    danger: 'danger', warned: 'danger',
    // A telling that moves its hearer to act is what the company gains by what it learned (CL-31: see Telling).
    spoils: 'payoff', owed: 'payoff', means: 'payoff', sways: 'payoff', companion: 'companionship', help: 'companionship',
    // Something to learn is a question whose answer teaches (asked).
    asked: 'knowledge',
    // A marvel of the place (a standing stone that hums, a spring that sings): the uncanny, violet.
    wonder: 'wonder',
    // A way toward somewhere not yet been, and nothing else (DR-369, OR-10742): a way not taken, further in, onward to
    // the rest of a site, the way toward an aim held; and a way been along that leads on to the unseen (OR-1502: the
    // shrine and the first level's recesses had shown nothing in reach worth going to).
    unvisited: 'exploration', deeper: 'exploration', onward: 'exploration', held: 'exploration', leads: 'exploration',
    // And an hour off the tracks, which goes to somewhere no way here is seen to go (OR-8560).
    explore: 'exploration',
  };
  // Reasons a row is led for that promise nothing by themselves, whatever doing it would bring: the place's own act, a
  // sign noticed, a thing not looked at yet or the first try at a way barred, the way out of a site gone through. Each
  // had been exploration, "worth a look", and Look had opened on a list of looks that brought nothing (OR-8305). They
  // rank as they always have (weighs). So do the ends a story may come to, the player's to choose (OR-11112).
  static readonly looked: readonly Why[] = ['own', 'sign', 'unlooked'];
  private static readonly led: readonly Why[] = [...this.looked, 'out', 'ends'];
  // A fight or a trap the company can see is a danger whatever it is led for, and so is a way with something heard in
  // there (Marks: a band that can be drawn out): the company has perceived it, so the way says so in red (M22's sites
  // audit: the way into a band was told only in the room's prose, unmarked); and so is a way whose mouth shows that
  // something lies in wait in there, to a company that can see it (Marks: lurks).
  // What is worth a look here and teaches is something to learn (the dead man's tablet).
  static of(c: Drawing): Aspect[] {
    const whys = this.whys(c), learned = c.teaches && whys.some(w => this.looked.includes(w));
    return [...new Set([...learned ? ['knowledge' as const] : [], ...whys.flatMap(w => this.kept(c, w) ?? []),
      ...this.danger(c) ? ['danger' as const] : []])];
  }
  // What a reason promises of an act: of a way toward somewhere, only where that has not been gone to ("To the great
  // hall", four turns running, brought nothing new: PB-24), but one that leads on.
  private static kept(c: Drawing, w: Why): Aspect | undefined {
    const a = this.by[w];
    return a !== 'exploration' || w === 'explore' || (this.goes(c) && (w === 'leads' || !c.visited)) ? a : undefined;
  }
  private static whys(c: Drawing): readonly Why[] { return c.chore ? c.whys.filter(w => w !== 'own') : c.whys; }
  static readonly dangers: ReadonlySet<Mark['kind']> = new Set(['fight', 'trap', 'heard', 'lurks']);
  private static danger(c: Drawing): boolean { return c.marks.some(m => this.dangers.has(m.kind)); }
  // Whether a reason it is led for promises nothing of it, and it ranks among the marked all the same: why a row is
  // led is apart from what it says (DR-369), and the order of a page is the reasons' (Promotion, PlaceQuestion).
  static weighs(c: Drawing): boolean {
    return this.whys(c).some(w => this.draws(w) && !this.kept(c, w) && !(c.visited && ['deeper', 'onward'].includes(w)));
  }
  // Whether a reason draws the eye at all: a need, and the way back, do not.
  static draws(w: Why): boolean { return !!this.by[w] || this.led.includes(w); }
  // Whether an act takes the company somewhere: by where its action's movement goes, or a journey set out on.
  static goes(c: { command?: string; to?: string }): boolean { return !!c.to || !!c.command?.startsWith('travel:'); }
  // What an opener opens onto, where it is not the page's gold, less what was led for the aim alone; with what was
  // raised there still (opened), which draws nothing of its own.
  static ungilt(inside: Promoted['inside']): Promoted['inside'] {
    return inside?.map(x => ({ ...x, aspects: x.aspects.filter(y => y !== 'undertaking') }))
      .filter(x => x.aspects.length || x.weighs || x.whys?.includes('opened'));
  }
}
