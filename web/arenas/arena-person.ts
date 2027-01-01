import type { Figures } from './arena-blows';
import type { Look } from './arena-figure';
import type { Errand } from './arena-types';

// What the rules say of each who may be met or be there, by name: their figures; and of a class, what is held by it,
// and what it brings, in a line (scripts/arenas/arena-rules.ts). A class that is not among them cannot be played yet.
export type Rules = Readonly<Record<string, Figures & { holds?: Look['holds']; says?: string }>>;

// Whoever walks about the arenas: nobody in particular at first, and then of the class whose crystal they took
// (DR-691). They go from one arena to another as they are, hurt or whole.
export class ArenaPerson {
  static readonly nobody: Figures = { hp: 4, ac: 10, hit: 0, die: 4, plus: 0 };
  // How each class is dressed, by the colours that differ from a commoner's.
  private static readonly dressed: Readonly<Record<string, Look>> = {
    mage: { cloth: '#2f56c4', shade: '#213e92', dim: '#172c68', belt: '#b08a3e', hose: '#213e92', far: '#172c68' },
    warrior: { cloth: '#7b8088', shade: '#575c64', dim: '#3d4148', belt: '#5a2620', hose: '#3f3a38' } };
  of = 'commoner';
  left: number;
  constructor(readonly rules: Rules = {}) { this.left = this.figures.hp; }
  get figures(): Figures { return this.rules[this.of] ?? ArenaPerson.nobody; }
  get name(): string { return `A ${this.of}`; }
  get look(): Look { return { ...ArenaPerson.dressed[this.of], holds: this.rules[this.of]?.holds ?? 'cudgel' }; }
  // The callings there is a run for under the hall (DR-730).
  static readonly runs: ReadonlySet<string> = new Set(['mage', 'warrior']);
  // Whether a class can be played, by which its crystal is awake.
  can(of: string): boolean { return !!this.rules[of] && ArenaPerson.runs.has(of); }
  // A calling is lent to be tried, and is then kept, or given back: nobody in particular again.
  tried = false;
  becomes(of: string): void {
    if (this.can(of)) { [this.of, this.left, this.tried] = [of, this.rules[of]!.hp, true]; }
  }
  keeps(): void { this.tried = false; }
  gives(): void { [this.of, this.tried] = ['commoner', false]; this.whole(); }
  // The rooms and the ways they have stood in, of each arena by its kind.
  private readonly rooms = new Map<string, Set<string>>();
  been(kind: string): Set<string> {
    const been = this.rooms.get(kind) ?? new Set<string>();
    this.rooms.set(kind, been);
    return been;
  }
  // What they have been given to carry, by what it is called: theirs still, or given where it was to go. Nothing is
  // lost by falling but a flame.
  private readonly bag = new Map<string, 'carried' | 'given'>();
  carries(id: string): boolean { return this.bag.get(id) === 'carried'; }
  had(id: string): boolean { return this.bag.has(id); }
  gave(id: string): boolean { return this.bag.get(id) === 'given'; }
  did({ id, does }: Errand): boolean { return does === 'takes' ? this.had(id) : this.gave(id); }
  does(errand: Errand): void {
    const { id, does, wakes } = errand;
    this.bag.set(id, does === 'takes' ? 'carried' : 'given');
    if (errand.within) { this.flame = errand; } else if (this.flame?.id === id) { this.flame = undefined; }
    if (wakes) { this.woken.add(wakes); }
  }
  // The flame that is in their hand, by where it was taken; and that gone out, with nothing given for it.
  flame?: Errand | undefined;
  out(): void { if (this.flame) { this.bag.delete(this.flame.id); this.flame = undefined; } }
  // The callings whose crystals have woken at something they did, whether or not those can be played yet.
  readonly woken = new Set<string>();
  whole(): void { this.left = this.figures.hp; }
  hurt(harm: number): void { this.left = Math.max(0, this.left - harm); }
}
