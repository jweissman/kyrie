import type { Candidate } from './promotion';
import { Promotion } from './promotion';
import type { Promoted } from './glance-types';
import type { Screen } from './screen-types';

// A snare on the way on, and the safe act at it (a close look, the pole), never the risk.
export class SnareRound {
  // The acts that go by it, or through it at a risk.
  private static readonly crossing: ReadonlySet<string> = new Set(['go', 'risk']);
  // Whether it is done at a way and does not go by it: a look at the snare there, the pole. A way to another hex is
  // gone by, though the map takes the company over it and its row names no act (OR-11689: with the risen dead on a
  // town's green by night, every way across country was taken for a look at a snare and left unled, so the green led
  // into Samwise's for a bed and the taproom out again toward the aim, thirteen times over).
  static at(c: Pick<Candidate, 'exit' | 'command' | 'does'>): boolean {
    return !!c.exit && !!c.command && !c.command.startsWith('travel:') && !this.crossing.has(c.does ?? '');
  }
  // With a band standing by that falls on whoever stays without a warning, a fight the company would not likely win
  // (besets: Guarded's), nothing is led that is done at a snare: the way out is. A mage of s4 had been led to push a
  // switch in with the ghouls of the next room come in beside her, and they fell on her (OR-8125). Beside a wary band
  // the snare is still seen to (the adit's goblins, on the way to the pump-room: OR-7767).
  static unstayed<T extends { cands: Candidate[]; acts: Promoted[] }>(screen: Screen, at: T,
    besets: (place: string) => boolean): T {
    if (screen.warned || !besets(screen.place.id)) { return at; }
    const stays = new Set(at.cands.filter(c => this.at(c)).map(c => c.choice));
    return { ...at, cands: at.cands.filter(c => !stays.has(c.choice)),
      acts: at.acts.filter(a => !stays.has(a.choice)) };
  }
  // On the way on into a room not been to, and nothing else leading there (OR-7363: at the foot of the singing halls'
  // stair, the carved wall on the way to the choir, nothing was gold, and the way on was the risk alone, red, or a look
  // nothing led). A snare is known by its way's own hazard, not only by a crossing offered (OR-11773: in the hall of
  // the bones, the flag before the ossuary would have felled whoever went first, so no crossing was, and ten presses
  // of a cleric's led nowhere, its close look and the pole both there). next: the lead's next place, whose way is
  // first; grave: the marks never led in gold.
  static safe(at: { eligible: readonly Candidate[]; cands: readonly Candidate[] },
    on: { to: Map<string, Screen['exits'][number]>; grave: readonly string[]; unlit?: Set<string>; next?: string }):
    Candidate | undefined {
    const traps = this.marked(at.cands, 'trap'), fought = this.marked(at.cands, 'fight');
    const trapped = new Set([...on.to].flatMap(([id, e]) =>
      (e.hazard || traps.has(id)) && !fought.has(id) ? [id] : []));
    return at.eligible.filter(c => !!c.exit && trapped.has(c.exit) && !on.to.get(c.exit)?.visited
      && this.at(c) && !c.marks.some(m => on.grave.includes(m.kind))
      && !on.unlit?.has(on.to.get(c.exit)?.destination.id ?? ''))
      .sort((a, b) => Number(on.to.get(b.exit!)?.destination.id === on.next)
        - Number(on.to.get(a.exit!)?.destination.id === on.next))[0];
  }
  private static marked(cands: readonly Candidate[], kind: string): Set<string> {
    return new Set(cands.flatMap(c => c.exit && c.marks.some(m => m.kind === kind) ? [c.exit] : []));
  }
  // While a band the company refuses warns it off here, the way on past the band's own snare (OR-10570: at the foot of
  // the same stair the dust stood by a rune the pole sets off from where the company stands, and the choir beyond was
  // open; the page had led back up the stair three trips running). The act that does it alone, and done within the
  // band's patience (Patience's mark, warned): the rest is a fight. Never a look that would only tell of the snare: at
  // Redkeep two had been led in gold beside the wolves, whose patience they spent, and then the way back. Never into a
  // room held by such a band (hostile: Guarded's).
  static past(screen: Screen, cands: readonly Candidate[], grave: readonly string[],
    hostile: (place: string) => boolean): Candidate | undefined {
    if (!screen.warned || !hostile(screen.place.id)) { return undefined; }
    const to = new Map(screen.exits.map(e => [e.id, e]));
    const eligible = cands.filter(c => c.does === 'change_thing' && !c.barred && !c.held
      && !c.marks.some(m => m.kind === 'warned') && !hostile(to.get(c.exit ?? '')?.destination.id ?? ''));
    return this.safe({ eligible, cands }, { to, grave });
  }
  // That act led plain, ahead of the way back, with no aim followed; the acts as they were where there is none.
  static led(acts: Promoted[], way: Candidate | undefined): Promoted[] {
    return !way ? acts : [Promotion.ledFor(way, 'own'), ...acts.filter(a => a.choice !== way.choice)].slice(0, Promotion.all);
  }
}
