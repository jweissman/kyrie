import '../../src/boot/preload';
import { readFileSync } from 'node:fs';
import { ModuleWriter } from 'kyr-lang';
import { EngineHost } from '../../web/engine/engine-host';
import type { CreationState } from '../../web/engine/engine-creation';
import type { Member } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { Persona } from '../../src/ports/persona';
import { Glanced } from '../../test/support/glanced';
import { GeneratedWorld } from '../../test/support/generated';

// What difference it makes who somebody is (OR-11380; the owner, 25 December: "not just being able to _create_ a
// different character but having that difference make a difference in the world"). In one country one life is the
// common run (a human warrior of no standing, of even temper), and each other life is that one with a single thing of
// it changed: its people, its calling, its birth or its temper. Each is stood in the same rooms of the first town, its
// woods and the first level of its deep, and says what the page has there:
//   offers     the acts offered, but those done with what is carried (a sword laid down is no answer of the world's)
//              and a life's own arts, which it has in every room alike;
//   told       the sentences told of the place and of what happens in it;
//   greetings  how each person there takes being spoken to;
//   numbers    of the offers both lives have, those whose odds or price are not the same;
//   aims       what they hold as an aim;
//   past       of the offers, those put to whatever bars a room or the next (a band, a beast, a snare).
// A difference is a share: of all that either life has there, what one has and the other has not. It is asked of the
// words with their numbers and the life's own name taken out, so that a better chance at the same act is no other act.
// The control is the same life by other names: what differs there is the reading's noise, not a difference. Every room
// is lit for every life (granted), and none is born under a sign but the one read for it, since whom a life meets on
// its way in is drawn by lot with its sign (Origins.meeting), and a lot is no answer to who somebody is.
//   bun scripts/census/differs.ts [--show=calling] [--of=calling,birth] [--json] [--from=<kept json>] [s0 s1 s4 …]
export type Dimension = 'control' | 'people' | 'calling' | 'birth' | 'temper';
export type Kind = 'offers' | 'told' | 'greetings' | 'aims' | 'past';
export interface Life { of: Dimension; name: string; steps?: [string, string][]; made?: Partial<Member> }
type Had = Record<Kind, Set<string>> & { numbers: Map<string, string> };
export interface Share { of: Dimension; life: string; seed: string; shares: Record<Kind | 'numbers', [number, number]>;
  only: Record<Kind, string[]> }

export class Differs {
  static readonly kinds: Kind[] = ['offers', 'told', 'greetings', 'aims', 'past'];
  static readonly dimensions: Dimension[] = ['control', 'people', 'calling', 'birth', 'temper'];
  // A leave taken, and what is carried sold or put by: neither is the world's answer to who somebody is. What is done
  // with what is worn or known is offered in every room alike, and is left out by that (own).
  static readonly carried = /^(take_leave|sell_\w+|put_in)\(/;
  static readonly barring =
    /^(attack|talk_round|pay_way|dare|face_down|pass_off|pay_tribute|steal_by|draw_out|rouse|risk)\(/;
  static readonly origin = 'wanderer';
  // Each word of the persona at its middle, three and four by turns, but those said (Persona.order's words).
  static temper(role: string, said: Record<string, number> = {}): Partial<Member> {
    return { role, persona: { ...Object.fromEntries(Persona.order.map((w, i) => [w, 3 + i % 2])), ...said } };
  }
  private static born(step: string, id: string): Life { return { of: 'birth', name: id, steps: [[step, id]] }; }
  static lives(): Life[] {
    return [...['Osbert', 'Tolly'].map((name): Life => ({ of: 'control', name, made: { name } })),
      ...['elf', 'dwarf', 'lizardfolk', 'catfolk'].map((id): Life => ({ of: 'people', name: id, made: { raceId: id } })),
      ...['mage', 'thief', 'cleric', 'monk', 'ranger']
        .map((id): Life => ({ of: 'calling', name: id, steps: [['calling', id]] })),
      this.born('standing', 'commoner'), this.born('standing', 'aristocrat'), this.born('origin', 'kin'), this.born('origin', 'lost'),
      this.born('trade', 'scribe'), this.born('trade', 'sailor'), { of: 'birth', name: 'the Hart', made: { sign: 'sign_hart' } },
      { of: 'temper', name: 'champion', made: this.temper('champion', { valor: 6, justice: 6, warmth: 5, wit: 1 }) },
      { of: 'temper', name: 'performer', made: this.temper('performer', { wit: 6, beauty: 6, gravity: 1, valor: 2 }) },
      { of: 'temper', name: 'crafter', made: this.temper('crafter', { warmth: 1, sophistication: 1, resolve: 6 }) }];
  }
  // A life made by the page's own making, on a host that keeps its country, and begun as the page begins it.
  static async begun(host: EngineHost, seed: string, life?: Life): Promise<PlaySession> {
    const setting = await host.handle({ kind: 'world', seed }) as { terrain?: string };
    let state = await host.handle({ kind: 'creation', step: 'origin', value: this.origin }) as CreationState;
    // A human whatever the country's own people: s8's life was a dwarf, who may be no mage or ranger (25 December).
    for (const [step, value] of [['you', 'human'], ['perk', 'tactician'], ...life?.steps ?? []]) {
      state = await host.handle({ kind: 'creation', step, value } as never) as CreationState;
    }
    const member: Member = { ...state.member, name: 'Oswin', pronouns: 'he', ...this.temper('counselor') };
    delete member.sign;
    Object.assign(member, life?.made);
    const { terrain } = setting, origin = state.origin;
    await host.handle({ kind: 'begin', campaign: 'world', seed, party: [{ ...member, ...terrain ? { terrain } : {} }],
      ...terrain ? { terrain } : {}, ...origin ? { origin } : {}, opening: 'none' } as never);
    return host.played!;
  }
  // The rooms every life of the country is stood in: the first town's own, its woods' and the first of its deep's.
  static rooms(s: PlaySession, deep = 8): string[] {
    const ids = s.campaign.module.entities.filter(e => e.type === 'place' && e.space).map(e => e.id);
    const near = [/^region__s1_(green|taproom|shop|shrine|approach|hearth|store)$/, /^region__s1_wood_[a-z]+$/,
      /^region__s1_ud$/].flatMap(pattern => ids.filter(id => pattern.test(id)));
    return [...near, ...ids.filter(id => /^region__s1_ud_[a-z]+_[a-z_]+$/.test(id)).slice(0, deep)];
  }
  static plain(words: string, name: string): string {
    return words.replaceAll(name, '*').replace(/ · .*$/, '').replace(/\d+/g, '#').trim();
  }
  static sentences(lines: readonly string[], name: string): string[] {
    return lines.flatMap(l => l.split(/(?<=[.!?][’'”"]?) +/)).map(l => this.plain(l, name)).filter(Boolean);
  }
  static async read(s: PlaySession, rooms: readonly string[]): Promise<Map<string, Had>> {
    const g = Glanced.of(s), c = s.campaign, had = new Map<string, Had>();
    const lit = c as unknown as { world: { apply(c: unknown[]): unknown }; commit(w: unknown): void };
    lit.commit(lit.world.apply([{ kind: 'assert', call: ModuleWriter.call('granted', 'party', 'light') }]));
    for (const room of rooms) {
      if (!c.running) { break; }
      GeneratedWorld.put(s, room.replace(/^region__/, ''));
      g.look();
      had.set(room, await this.room(g, c.readout.creatures.find(x => x.id === c.readout.partyIds[0])!.name));
    }
    return had;
  }
  private static async room(g: Glanced, name: string): Promise<Had> {
    const c = g.campaign;
    const had: Had = { offers: new Set(), told: new Set(), greetings: new Set(), aims: new Set(), past: new Set(),
      numbers: new Map() };
    const told = [...g.leaf.situation, ...g.leaf.presence, ...g.leaf.changed];
    for (const l of this.sentences(told, name)) { had.told.add(l); }
    for (const a of g.screen.aims ?? []) { had.aims.add(this.plain(a.text, name)); }
    this.offered(g, had, name);
    for (const p of this.foes(g).size ? [] : g.screen.people.filter(x => x.kind === 'person')) {
      const talk = PlayerFrame.of(c).rows.find(r => r.choice.id === `talk_to(${p.id})`);
      if (!talk) { continue; }
      await g.perform(talk.choice.id);
      for (const l of this.sentences((g.leaf.exchange?.lines ?? []).map(x => x.text), name)) { had.greetings.add(l); }
      this.offered(g, had, name);
    }
    return had;
  }
  // Who bars the room: not of a peaceable kind, not tame, and not letting the company be already.
  private static foes(g: Glanced): Set<string> {
    const world = g.campaign.world;
    return new Set(g.screen.people.map(p => p.id).filter(p => !world.test(ModuleWriter.call('peaceable', p))
      && !world.test(ModuleWriter.call('tolerates', p, 'party'))
      && !world.test(ModuleWriter.call('temperament', p, 'temper_tame'))));
  }
  // What the page offers where it stands, and of it what is put to whatever bars the room.
  private static offered(g: Glanced, had: Had, name: string): void {
    const foes = this.foes(g);
    for (const { choice } of PlayerFrame.of(g.campaign).rows) {
      if (this.carried.test(choice.id)) { continue; }
      const label = this.plain(choice.name, name), numbers = choice.name.match(/ · .*$/)?.[0] ?? '';
      had.offers.add(label);
      if (numbers) { had.numbers.set(label, numbers); }
      const put = choice.id.split(/[(),]/).slice(1).some(a => foes.has(a));
      if (put || this.barring.test(choice.id)) { had.past.add(label); }
    }
  }
  // The offers a life has in more than half its rooms: its own, and not the rooms'.
  private static own(of: Map<string, Had>): Set<string> {
    const rooms = new Map<string, number>();
    for (const h of of.values()) { for (const o of h.offers) { rooms.set(o, (rooms.get(o) ?? 0) + 1); } }
    return new Set([...rooms].filter(([, n]) => n > of.size / 2).map(([o]) => o));
  }
  // What is had of a kind, by room; an aim, which is held wherever the company stands, once.
  private static had(of: Map<string, Had>, kind: Kind): Set<string> {
    const own = kind === 'offers' ? this.own(of) : new Set<string>();
    return new Set([...of].flatMap(([room, h]) => [...h[kind]].filter(x => !own.has(x))
      .map(x => kind === 'aims' ? x : `${room.replace('region__s1_', '')}: ${x}`)));
  }
  static between(common: Map<string, Had>, other: Map<string, Had>, at: Pick<Share, 'of' | 'life' | 'seed'>): Share {
    const shares = {} as Share['shares'], only = {} as Share['only'];
    for (const kind of this.kinds) {
      const a = this.had(common, kind), b = this.had(other, kind), either = new Set([...a, ...b]);
      shares[kind] = [[...either].filter(x => a.has(x) !== b.has(x)).length, either.size];
      only[kind] = [...b].filter(x => !a.has(x));
    }
    const both = [...common].flatMap(([room, h]) => [...h.numbers]
      .map(([k, n]) => [n, other.get(room)?.numbers.get(k)])).filter(([, n]) => n !== undefined);
    shares.numbers = [both.filter(([n, m]) => n !== m).length, both.length];
    return { ...at, shares, only };
  }
  static async country(seed: string, lives = this.lives()): Promise<Share[]> {
    const host = new EngineHost(() => undefined), first = await this.begun(host, seed), rooms = this.rooms(first);
    const common = await this.read(first, rooms), shares: Share[] = [];
    for (const life of lives) {
      const s = await this.begun(host, seed, life);
      shares.push(this.between(common, await this.read(s, rooms), { of: life.of, life: life.name, seed }));
    }
    return shares;
  }
  // What the world gate holds (scripts/quantity, `differs`): of two countries, how many things of each kind the page
  // has for a life of another calling or birth that it has not for the common run, on the mean of those lives. Eight of
  // them, for the gate's time.
  static readonly countries = ['s0', 's4'];
  static readonly apart = ['mage', 'thief', 'cleric', 'monk', 'ranger', 'commoner', 'aristocrat', 'scribe'];
  static async held(): Promise<Share[]> {
    const lives = this.lives().filter(l => this.apart.includes(l.name)), shares: Share[] = [];
    for (const seed of this.countries) { shares.push(...await this.country(seed, lives)); }
    return shares;
  }
  private static mean(of: readonly Share[], kind: Kind): number {
    return of.reduce((n, s) => n + s.only[kind].length, 0) / of.length;
  }
  static answered(of: readonly Share[] | undefined): { value: number | null; note: string } {
    if (!of?.length) { return { value: null, note: 'not read' }; }
    const kinds: Kind[] = ['offers', 'told', 'greetings'];
    return { value: Math.floor(kinds.reduce((n, k) => n + this.mean(of, k), 0)), note: `of ${of.length} lives: ${kinds
      .map(k => `${k} ${this.mean(of, k).toFixed(1)}`).join(', ')}; past a band ${this.mean(of, 'past').toFixed(1)}` };
  }
  // The share of a kind over so many readings, all their rooms taken together.
  static share(of: readonly Share[], kind: Kind | 'numbers'): number {
    const [apart, all] = of.reduce(([a, n], s) => [a + s.shares[kind][0], n + s.shares[kind][1]], [0, 0]);
    return all ? apart / all : 0;
  }
  private static readonly columns = [...this.kinds, 'numbers'] as const;
  private static row(name: string, cells: readonly string[]): string {
    return name.padEnd(24) + cells.map(x => x.padStart(10)).join('');
  }
  private static shared(name: string, of: readonly Share[]): string {
    return this.row(name, this.columns.map(k => `${(100 * this.share(of, k)).toFixed(1)}%`));
  }
  static table(shares: readonly Share[]): string[] {
    return [this.row('', this.columns), ...this.dimensions.flatMap(d => {
      const of = shares.filter(s => s.of === d);
      const lives = [...new Set(of.map(s => s.life))];
      return of.length ? [this.shared(d, of), ...lives.map(l => this.shared(`  ${l}`, of.filter(s => s.life === l)))] : [];
    }), this.row('things compared a life', this.columns.map(k => (shares.reduce((n, s) => n + s.shares[k][1], 0)
      / shares.length).toFixed(1)))];
  }
  static async main(args: string[]): Promise<void> {
    const seeds = args.filter(a => !a.startsWith('--')), kept = args.find(a => a.startsWith('--from='))?.slice(7);
    const of = args.find(a => a.startsWith('--of='))?.slice(5).split(',');
    const lives = this.lives().filter(l => !of || of.includes(l.of));
    const shares = kept ? JSON.parse(readFileSync(kept, 'utf8')) as Share[] : [];
    for (const seed of seeds.length || kept ? seeds : ['s0']) { shares.push(...await this.country(seed, lives)); }
    if (args.includes('--json')) { console.log(JSON.stringify(shares)); return; }
    console.log(this.table(shares).join('\n'));
    const show = args.find(a => a.startsWith('--show='))?.slice(7);
    for (const s of shares.filter(x => show === 'all' || x.of === show || x.life === show)) {
      for (const k of this.kinds) { for (const x of s.only[k]) { console.log(`${s.seed} ${s.life} ${k} ${x}`); } }
    }
  }
}
if (import.meta.main) { await Differs.main(process.argv.slice(2)); process.exit(0); }
