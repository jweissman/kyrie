import text from '../../data/generation/town/notice.kyrt' with { type: 'text' };
import { KyrTemplates } from './kyr-template';
import type { DeepLink } from './deep/deep-layout';
import type { TallyBand, TallyTown } from './town-tally';

// The company's first return from the deep, and the second expedition it sets (data/generation/town/notice.kyrt's
// return groups; the owner's focus strike, 29 November, late night: "make the second expedition categorically different
// from the first"). Written for a town with a tally-board over a deep of two levels or more: the keeper meets the first
// return by name and by deed, read from the world (the strongest band of the first level put down, else the level
// reached); one of the Company's own is overdue at the foot of the way down to the second level, and the Company stands
// one of two things to go after him (its hand, or the shrine-keeper's blessing against the dead); and the way down
// walked is chalked on the board, made sure, so that the second expedition goes down to it in one act.
export interface ReturnTown extends Pick<TallyTown, 't' | 'keeper' | 'keeperName' | 'house' | 'priest' | 'priestName'
  | 'layout' | 'bands' | 'leads' | 'witness' | 'ledge'> {
  co: string;
  // The overdue delver's name and the Company's hand's (she), the town's people and the hand's calling; and whether a
  // kind of creature is of the dead, as the catalog has it (DeepSites.undead).
  overdue: string; hand: string; folk: string; calling: string; undead?: (species: string) => boolean;
  // The Company's old hand, worth saving for (OR-5443): her name, and whether she is a he.
  veteran?: { name: string; he: boolean };
}
export class TownReturn {
  static readonly template = KyrTemplates.parse(text);
  static lines(at: ReturnTown): string[] {
    const link = this.stair(at);
    if (!link) { return []; }
    const values = this.values(at, link);
    // The first level's bands, the strongest first; who is at the foot of the stair (the dead there let the blessed
    // by as he is found); the matter; and the dead of every level.
    const firsts = at.bands.filter(b => b.level === 0).sort((a, b) => b.rank - a.rank || (a.id < b.id ? -1 : 1));
    const foot = at.bands.filter(b => b.room === link.b);
    return [...this.put(values, 'base'), ...firsts.flatMap(b => this.put(values, 'deed', this.band(at, b))),
      ...this.put(values, 'reached'),
      ...foot.flatMap(b => [...this.put(values, 'foot', this.band(at, b)),
        ...this.dead(at, b) ? this.put(values, 'footdead', this.band(at, b)) : []]),
      ...at.bands.filter(b => b.room === link.a).flatMap(b => this.holder(at, values, this.band(at, b))),
      ...this.put(values, 'hail'), ...this.depths(at), ...this.veteran(at, values),
      ...at.bands.filter(b => this.dead(at, b)).flatMap(b => this.put(values, 'dead', this.band(at, b))),
      ...this.comers(at).flatMap(b => this.put(values, 'warn', { ...this.band(at, b),
        beyond: `${at.layout.levels[0]!.id}_beyond` })),
      // And from then, what the town gives of the country's provinces (RegionGates.leads), which reads the meeting.
      ...at.leads ?? []];
  }
  // Something worth saving for (OR-5443): the Company's old hand, at the fire from the first return, for her price.
  // At the next rung of the town's chest, as much as a ring of protection. A single good haul
  // (252 on s0, selling such a ring) had paid the whole hire and outfitted the company besides.
  static readonly fee = 300;
  private static veteran(at: ReturnTown, values: Record<string, string>): string[] {
    const v = at.veteran;
    if (!v) { return []; }
    const vet = { vet: `${at.t}_veteran`, vetname: v.name, vethe: v.he ? 'he' : 'she', vetfee: String(this.fee),
      vethalf: String(this.fee / 2), beyond: `${at.layout.levels[0]!.id}_beyond` };
    return [...this.put(values, 'veteran', vet), ...this.arc(values, { ...vet, vethis: v.he ? 'his' : 'her' })];
  }
  private static given(name: string): string { return name.split(' ')[0] ?? name; }
  // The Pendles' arcs (OR-7452): the family's stories, paragon quests and turns, and each one's exit.
  private static arc(values: Record<string, string>, vet: Record<string, string>): string[] {
    const shared = { ...vet, lostfirst: this.given(values.lostname!), handfirst: this.given(values.handname!) };
    const people = [{ p: values.lost!, pname: values.lostname!, phe: 'he', phis: 'his' },
      { p: values.hand!, pname: values.handname!, phe: 'she', phis: 'her' },
      { p: vet.vet!, pname: vet.vetname!, phe: vet.vethe!, phis: vet.vethis! }];
    return [...this.put(values, 'arc', shared), ...people.flatMap(x => this.put(values, 'arcexit', { ...shared, ...x }))];
  }
  // Who comes in on the first level while the company is up (DeepTime's first newcomers): what the second expedition
  // meets on the way down, told in the town before it goes (OR-4291).
  static comers(at: Pick<ReturnTown, 'layout' | 'bands'>): TallyBand[] {
    const first = at.layout.levels[0];
    return first ? at.bands.filter(b => b.id === `${first.id}_newcomers`) : [];
  }
  // Each level from the second with a way on down: the room the way goes on down from, chalked at a return from it
  // (the first level's is the first return's own, {fromroom}).
  private static depths(at: ReturnTown): string[] {
    const levels = at.layout.levels;
    return levels.slice(1, -1).flatMap((l, i) => {
      const next = levels[i + 2]!, link = at.layout.links.find(k => k.between && l.rooms.some(r => r.id === k.a)
        && next.rooms.some(r => r.id === k.b));
      return link ? this.put({ t: at.t }, 'depth', { level: l.id, room: link.a }) : [];
    });
  }
  // Whoever is at the head of the way down, and the rooms of the first level beside theirs, where they are heard.
  private static holder(at: ReturnTown, values: Record<string, string>, band: Record<string, string>): string[] {
    const head = values.fromroom!, first = new Set(at.layout.levels[0]!.rooms.map(r => r.id));
    const beside = at.layout.links.flatMap(l => l.a === head ? [l.b] : l.b === head ? [l.a] : [])
      .filter(r => first.has(r));
    return beside.length ? this.put(values, 'holder', { ...band,
      beside: [...new Set(beside)].map(r => `at(party, ${r})`).join(' or ') }) : [];
  }
  // The way down from the first level to the second.
  static stair(at: Pick<ReturnTown, 'layout'>): DeepLink | undefined {
    const [first, second] = at.layout.levels;
    return first && second ? at.layout.links.find(l => l.between && first.rooms.some(r => r.id === l.a)
      && second.rooms.some(r => r.id === l.b)) : undefined;
  }
  private static values(at: ReturnTown, link: DeepLink): Record<string, string> {
    const first = at.layout.levels[0]!, second = at.layout.levels[1]!;
    // The far room of the second level: where the way on down goes from, else its last.
    const on = at.layout.links.find(l => l.between && second.rooms.some(r => r.id === l.a) && l.b !== link.a);
    const far = on?.a ?? second.rooms.at(-1)!.id;
    return { t: at.t, deep: at.layout.site, far, keeper: at.keeper, keepername: at.keeperName, house: at.house,
      priest: at.priest, priestname: at.priestName, co: at.co, ledge: at.ledge, fromroom: link.a,
      fromname: this.room(at, link.a), stair: link.name, foot: link.b,
      footname: this.room(at, link.b), farname: this.room(at, far), firstname: first.name,
      lost: `${at.t}_overdue`, lostname: at.overdue, hand: `${at.t}_cohand`, handname: at.hand,
      beyond: `${first.id}_beyond`, handcalling: at.calling, folk: at.folk,
      witness: at.witness ?? 'A charcoal-burner' };
  }
  private static room(at: Pick<ReturnTown, 'layout'>, id: string): string {
    return at.layout.levels.flatMap(l => l.rooms).find(r => r.id === id)?.name ?? 'the deep';
  }
  private static band(at: ReturnTown, b: TallyBand): Record<string, string> {
    return { b: b.id, bandname: b.name, bandup: b.name.charAt(0).toUpperCase() + b.name.slice(1), room: b.room,
      roomname: this.room(at, b.room) };
  }
  private static put(shared: Record<string, string>, group: string, values: Record<string, string> = {}): string[] {
    return KyrTemplates.group(this.template, `return${group}`, { ...shared, ...values }, 'town return');
  }
  // Whether a band is of the dead, by its kind as the catalog has it.
  static dead(at: Pick<ReturnTown, 'undead'>, b: TallyBand): boolean { return !!b.species && !!at.undead?.(b.species); }
}
