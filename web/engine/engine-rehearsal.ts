import type { Battle } from '../../src/battle';
import type { Command, DreamOpponent } from '../../src/model';
import { CompanyFight } from '../../src/company-fight';
import type { Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import { Focusing, type Focus } from '../../src/session/focus';
import type { Screen } from '../../src/presentation/screen-types';
import { FoesCalled } from '../../src/presentation/foes-called';
import { Barks } from '../../src/narrative/barks';
import { DreamBook } from '../../src/ui/dream-book';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Arming, EngineAside } from './engine-aside';
import { FightFrame, type Drawn } from './fight-frame';
import { RehearsalBill, type Bill } from './rehearsal-bill';

// What a rehearsal asks of the host: its session, and the game kept as it stands; its fight begun, and the controller
// it is asked by; and the place come back to.
export interface Stage {
  readonly played: PlaySession | undefined; readonly fights: FightFrame;
  rehearses: (opening?: string[]) => (battle: Battle) => Promise<Command>; back: () => Frame; saving: () => void;
}
// Under way: the place's frame the company left for it, its screen as the fight stands on it, and what the foes are
// called; told: its frame last told; armed: a grave move of it chosen once.
interface Under {
  place: Frame; screen: Screen; drawn: Pick<Drawn, 'called' | 'faces' | 'said'>; told?: Frame;
  armed?: string | undefined;
}
type Fought = Pick<Under, 'drawn'> & { battle: Battle };

// A fight rehearsed (the owner, 27 December: "identical to the combat experience, just without consequences for
// losing"; DR-482): a foe the company has met or heard of, fought as a fight in the world is, by the host's one
// controller, on the fight's own page. Both sides are copies (CompanyMirror), so that it writes nothing to the
// campaign: its frames stand on the frame the company left the place on, no command is open, and the game is kept
// through it as it stood before it. Its first bout with each foe, won or lost, leaves the dream's lesson.
export class EngineRehearsal {
  private static readonly left = 'That game is no longer under way.';
  private tries = 0;
  private under?: Under;
  // bill: whom it is fought with, a foe the company remembers where none is said (RehearsalBill).
  constructor(private readonly host: Stage, private readonly aside: EngineAside,
    private readonly bill: Bill = new RehearsalBill()) {}
  get on(): boolean { return !!this.under; }
  // The frame last told of the one under way.
  get told(): Frame | undefined { return this.under?.told; }
  // What holds a move of a fight chosen once (Focus.armed): the session for one in the world, and this for one
  // rehearsed, so that the game is the same through it.
  get arming(): Arming | undefined { return this.under ? this : this.host.played; }
  arm(command: string | undefined): void { if (this.under) { this.under.armed = command; } }
  // The game left for another: nothing more is asked of its fight, nor told.
  close(): void { this.under = undefined; }
  private get place(): Frame { return this.aside.rest ?? this.host.back(); }
  // A foe chosen is fought at once. Any other move is a page of the company's own: whom they can bring to mind, or the
  // company gathered; and one no longer to be brought to mind, the list as it is now.
  async take(move: string): Promise<Frame> {
    const s = this.host.played;
    if (!s) { throw new Error('No game is under way'); }
    const c = s.campaign, foes = move === 'company' ? undefined : this.bill.foes(c);
    const foe = foes?.find(f => `foe:${f.id}` === move);
    if (foe) { return this.over(s, foe, await this.fought(s, foe)); }
    this.host.saving();
    return { ...this.place, rehearsal: foes ? DreamBook.page(foes, c.dreamLessons) : 'ready' };
  }
  // The fight, to its end.
  private async fought(s: PlaySession, foe: DreamOpponent): Promise<Fought> {
    const c = s.campaign, place = this.place;
    // Drawn anew at each try, by its number, and never from the campaign's own draws.
    const seed = ['rehearsal', s.seed, s.revision, foe.id, ++this.tries].join(':');
    const battle = c.within(() => this.bill.battle(c, foe, seed));
    battle.heard(Barks.before(c.history.flatMap(e => e.voiced ?? [])));
    const called = new Map([...FoesCalled.of(c), ...battle.view.combatants.flatMap(f =>
      foe.called && f.team !== 'fighters' ? [[f.id, foe.called] as const] : [])]);
    const drawn = { called, ...this.bill.drawn?.(battle, place.screen.party) };
    const under = this.under = { place, drawn, screen: EngineRehearsal.staged(place.screen, this.bill.place) };
    const control = this.host.rehearses([this.bill.opening(foe)]);
    this.host.saving();
    try {
      await c.during(() => CompanyFight.through(battle, b => { this.held(under); return control(b); }));
      this.held(under);
    } finally {
      battle.close();
      if (this.under === under) { this.under = undefined; this.host.rehearses(); }
    }
    return { battle, drawn };
  }
  private held(under: Under): void { if (this.under !== under) { throw new Error(EngineRehearsal.left); } }
  // Its end, as a fight's is told, with the lesson it leaves and its ways on; the place told as it stands beneath it,
  // not the act done before it over again.
  private over(s: PlaySession, foe: DreamOpponent, { battle, drawn }: Fought): Frame {
    const c = s.campaign;
    const left = this.bill.leaves(s, foe, battle);
    const back = this.host.back(), screen = EngineRehearsal.staged(back.screen, this.bill.place);
    return c.within(() => {
      const combat = FightFrame.ended(battle, battle.events, { campaign: c, party: screen.party, ...drawn });
      return EngineRehearsal.frame({ ...back, screen, opening: [], combat: { ...combat,
        after: [...combat.after ?? [], ...left], onward: this.bill.onward(foe) } }, { kind: 'place' });
    });
  }
  // The frame of the one under way as it waits on the player (battle), told instead of the place; none, where none is.
  frame(battle: Battle | undefined, opening: string[]): Frame | undefined {
    const u = this.under, s = this.host.played;
    if (!u || !s || !battle) { return u && (u.told ?? u.place); }
    const c = s.campaign, focus = { ...Focusing.unarmed(s.focus), ...u.armed ? { armed: u.armed } : {} };
    return u.told = c.within(() => EngineRehearsal.frame({ ...u.place, screen: u.screen, opening,
      combat: this.host.fights.waits(battle, { campaign: c, party: u.screen.party, ...u.drawn }) }, focus));
  }
  // The place's screen with the rehearsal said for its name (as), and lit: what is brought to mind is seen.
  static staged(screen: Screen, as: string): Screen {
    const lit = { ...screen, place: { ...screen.place, name: as } };
    delete lit.dark;
    return lit;
  }
  // The place's frame with the fight in it: the fight's own question, over the place's rows and books as last asked.
  static frame(frame: Frame, focus: Focus): Frame {
    const { marks, ways, resting, books, lens } = frame.question ?? {}, asked = { ...frame };
    delete asked.travel; delete asked.repeat;
    return { ...asked, question: { ...marks ? { marks } : {}, ...ways ? { ways } : {},
      ...resting ? { resting } : {}, ...books ? { books } : {}, ...lens ? { lens } : {},
      ...MenuTree.question({ ...asked, rest: false }, focus) } };
  }
}
