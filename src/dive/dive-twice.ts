import { DiveDeeds, type Deeds } from './dive-deeds';
import type { DiveRun } from './dive-run';
import { DiveTelling } from './dive-telling';
import type { Twice } from './dive-told';

type Both = readonly [was: number, now: number];
// One thing that one of them did oftener in one dive than in the other, as it was in each; whom it was done for, where
// it was for somebody; and how much it tells.
interface Matter { kind: 'before' | 'mended' | 'struck'; by: string; to: string; much: Both; tells: number }
// Two dives that are the same but for one stone (DR-711), told side by side: in each room after it was found, whoever
// did otherwise, the same matters of both, and what came of it. Nothing is said of a cause but where it is so: whoever
// "bore what had felled" another took blows meant for them that were as much as they had left, and in the other dive
// they fell there.
export class DiveTwice {
  // How many matters of a room are told; how little is none; what a blow's harm tells, beside a blow stood in the way
  // of or a mending; and how much oftener whoever bore the stone is told of.
  private static readonly most = 3;
  private static readonly least = 0.4;
  private static readonly harm = 0.08;
  private static readonly bearers = 1.5;
  private readonly runs: readonly [DiveRun, DiveRun];
  constructor(was: DiveRun, now: DiveRun, private readonly find: number) { this.runs = [was, now]; }
  // dice: how many other throws of them were tried, and with how many of those any came to the stair; or that they are
  // still being tried.
  told(dice: { all: number; came: Both } | 'trying'): Twice {
    const { find, runs: [a, b] } = this, was = this.head(a), now = this.head(b), rooms: Twice['rooms'][number][] = [];
    for (let at = find + 1; at < Math.max(a.deeds.rooms.length, b.deeds.rooms.length); at++) {
      const { name } = a.rooms[at]!, matters = this.matters(at);
      rooms.push({ name: `${name.charAt(0).toUpperCase()}${name.slice(1)}`, was: this.room(at, 0, matters),
        now: this.room(at, 1, matters) });
    }
    const low = [was, now].map(h => `${h.charAt(0).toLowerCase()}${h.slice(1)}`);
    return { was, now, rooms, ends: [a.came === b.came ? `Either way ${a.came.replace(/^(None|All)/, w => w.toLowerCase())}` : `${was}: ${a.came} ${now}: ${b.came}`,
      dice === 'trying' ? 'With other throws of the dice ...' : `With ${dice.all} other throws of the dice they come to the stair ${
        DiveTwice.times(dice.came[0])} ${low[0]}, and ${DiveTwice.times(dice.came[1])} ${low[1]}.`] };
  }
  get title(): string {
    const { find, to } = this.runs[1].found[this.find]!;
    return `The ${find.virtue}, ${to ? 'borne by another' : 'left lying'}`;
  }
  private head(run: DiveRun): string {
    const { to } = run.found[this.find]!;
    return to ? `With ${this.name(to)}` : 'Left lying';
  }
  private name(id: string): string { return this.runs[0].all.find(c => c.id === id)!.name; }
  private deeds(at: number, n: number, id: string): Deeds { return DiveDeeds.of(this.runs[n]!.deeds.rooms[at], id); }
  // Whatever anybody did otherwise in a room, the most telling first.
  private matters(at: number): Matter[] {
    const all = this.runs[0].all.map(c => c.id);
    return all.flatMap(by => {
      const a = this.deeds(at, 0, by), b = this.deeds(at, 1, by);
      return [this.matter('struck', [by, by], [a.struck, b.struck]), ...all.flatMap(to =>
        (['before', 'mended'] as const).map(k => this.matter(k, [by, to], [a[k].get(to)?.times ?? 0,
          b[k].get(to)?.times ?? 0])))];
    }).filter(m => m.tells >= DiveTwice.least).sort((x, y) => y.tells - x.tells).slice(0, DiveTwice.most);
  }
  private matter(kind: Matter['kind'], [by, to]: readonly [string, string], much: Both): Matter {
    const { harm, bearers } = DiveTwice, bore = this.runs.some(r => r.found[this.find]!.to === by);
    return { kind, by, to, much, tells: Math.abs(much[0] - much[1]) * (kind === 'struck' ? harm : 1) * (bore ? bearers : 1) };
  }
  private fell(at: number, n: number): string[] {
    return this.runs[n]!.all.map(c => c.id).filter(id => this.deeds(at, n, id).left <= 0
      && (at === 0 || this.deeds(at - 1, n, id).left > 0));
  }
  private room(at: number, n: 0 | 1, matters: readonly Matter[]): string {
    const [one, two] = this.runs.map(r => r.deeds.rooms[at]), mine = matters.filter(m => m.much[n]);
    if (!(n ? two : one)) { return 'They never came to it.'; }
    if (one?.seen.join() === two?.seen.join()) { return 'It went the same.'; }
    const did = [...new Set(mine.map(m => m.by))].map(id => `${this.name(id)} ${DiveTelling.list(
      mine.filter(m => m.by === id).map((m, i, all) => this.did(m, { at, n, again: all[i - 1]?.kind === m.kind })))}.`);
    return [...did.length ? did : matters[0] ? [this.undone(matters[0], at, n)] : ['It went nearly the same.'],
      this.end(at, n)].filter(Boolean).join(' ');
  }
  // What came of a room: who fell in it, and how near they were to an end of it where all of them did.
  private end(at: number, n: 0 | 1): string {
    const { all, rooms, deeds } = this.runs[n], fell = this.fell(at, n), { one, who } = rooms[at]!;
    if (all.every(c => this.deeds(at, n, c.id).left <= 0)) {
      return `They all fell, ${who.length > 1 ? `the ${one}s` : `the ${one}`} with ${deeds.rooms[at]!.foes} left.`;
    }
    return fell.length ? `${DiveTelling.list(fell.map(this.name.bind(this)))} fell.`
      : this.fell(at, n ? 0 : 1).length ? 'Nobody fell.' : '';
  }
  // That what was done in the other dive was not in this one.
  private undone({ kind, by, to }: Matter, at: number, n: 0 | 1): string {
    const nobody = this.runs[n].all.every(c => !(kind === 'struck' || this.deeds(at, n, c.id)[kind].has(to)));
    return kind === 'struck' ? `${this.name(by)} struck nobody.`
      : `${nobody ? 'Nobody' : this.name(by)} ${nobody ? '' : 'never '}${kind === 'before' ? 'stood before' : 'mended'} ${
        this.name(to)}.`;
  }
  private static times(n: number): string { return ['never', 'once', 'twice'][n] ?? `${n} times`; }
  private did({ kind, by, to, much }: Matter, { at, n, again }: { at: number; n: 0 | 1; again: boolean }): string {
    const times = DiveTwice.times(much[n]), name = this.name(to);
    if (kind === 'struck') { return `struck for ${much[n]}`; }
    if (kind === 'mended') { return `${again ? '' : 'mended '}${to === by ? 'their own wounds' : name} ${times}`; }
    const { took } = this.deeds(at, n, by).before.get(to)!, { left } = this.deeds(at, n, to);
    return `${again ? '' : 'stood '}before ${name} ${times}${this.fell(at, n ? 0 : 1).includes(to) && left > 0 && took >= left
      ? `, and bore what had felled ${name}` : ''}`;
  }
}
