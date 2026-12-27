import text from '../../data/generation/town/notice.kyrt' with { type: 'text' };
import { KyrTemplates } from './kyr-template';
import { Draw } from './land/draw';
import type { DeepLayout, DeepLevel, DeepRoom } from './deep/deep-layout';
import { TownReturn } from './town-return';
import type { DeepBand, DeepPlan } from './deep/deep-plan';

// The town's tally-board and its Company (data/generation/town/notice.kyrt's tally groups;
// doc/design/direction-2026-11-29-anchors.md (archived: docs-prune-2026-12-28);
// the owner, 29 November, evening: "some kind of reliable quest-giver in town, some kind of institutions you can get
// involved with"). Written for a first town with a deep under or beside it: whoever keeps the town's travellers keeps
// the board, and every job on it is drawn from the repertoire of kinds (a lamp lit on the ledge, the Company's mark
// chalked at a depth, a band put down, a lost tally-hand's stick brought back) and filled with the deep's own levels,
// rooms and bands, each job a level on from the last and paying as the economy feels it. When the drawn jobs are
// done, the standing bounty stays: the board is never empty.
export type TallyKind = 'lamp' | 'mark' | 'slay' | 'lost';
export type TallyBand = Omit<DeepBand, 'count'>;
export interface TallyJob { id: string; kind: TallyKind | 'warden'; level: number; tier: number; pay: number;
  room: string; band?: TallyBand; lost?: string }
export interface TallyTown {
  t: string; town: string; key: string; site: string; wooded: boolean;
  // Who in the town sees a band go down while the company is up (the archetype's: SettlementArchetypes).
  witness?: string;
  // Who keeps the board and where; the shrine-keeper and the store's keeper, by id and by name.
  keeper: string; keeperName: string; house: string; priest: string; priestName: string; merchant: string;
  merchantName: string;
  // The ledge at the foot of the stair down (its lamp), the deep's layout, and the bands that live in it.
  ledge: string; layout: DeepLayout; bands: TallyBand[];
  // Tally-hands' names for the lost, drawn apart from the country's people: one for each job of the kind.
  lost: string[];
  // The second expedition's people (TownReturn): the overdue delver's name, the Company's hand's (she), the town's
  // people and the hand's calling.
  overdue?: { lost: string; hand: string; folk: string; calling: string; undead?: (species: string) => boolean;
    veteran?: { name: string; he: boolean } };
  // What the town gives of the country's provinces once the first return is met (RegionGates.leads).
  leads?: string[];
}
export class TownTally {
  static readonly template = KyrTemplates.parse(text);
  static readonly companies = ['the Company of the Stones', 'the Lantern Company', 'the Ropewardens',
    'the Chalk Company', 'the Stair Company', 'the Company of the Long Rope'];
  // What a band of each depth is worth to the standing bounty, the first level first (deeper is as the deepest).
  static readonly fees = [2, 5, 10, 20];
  // What a job pays at each depth (its least and most), and the warden's.
  static readonly pays: [number, number][] = [[10, 16], [20, 30], [40, 60]];
  static readonly warden = 150;
  static readonly q = JSON.stringify;
  static company(key: string): string { return new Draw(`${key}:company`).pick(this.companies); }
  // The bands of a deep site as its plan has them (DeepPlans), each at its level: the dwellers, the newcomers, the
  // wardens and the keeper; ranked by their own level, then by how many they are.
  static bands(plan: Pick<DeepPlan, 'bands'>): TallyBand[] {
    return plan.bands.map(({ count, rank, ...b }) => ({ ...b, rank: rank * 10 + count }));
  }
  // The jobs drawn for a town: three on the first level (each a different kind), two on the second, one on the third,
  // and the warden of the bottom; each tier the rank it asks (the first three open to anyone).
  static jobs(at: Pick<TallyTown, 't' | 'key' | 'layout' | 'bands' | 'ledge' | 'lost'>): TallyJob[] {
    const draw = new Draw(`${at.key}:jobs`), levels = at.layout.levels, jobs: TallyJob[] = [];
    const plan: [number, TallyKind[], number][] = [[0, this.shuffle<TallyKind>(draw, ['lamp', 'mark', 'slay', 'lost']).slice(0, 3), 0],
      [1, this.shuffle<TallyKind>(draw, ['mark', 'slay', 'lost']).slice(0, 2), 1], [2, [draw.pick(['mark', 'slay'] as const)], 2]];
    for (const [depth, kinds, tier] of plan) {
      const level = levels[Math.min(depth, levels.length - 1)];
      if (!level) { continue; }
      const [low, high] = this.pays[depth]!;
      for (const kind of kinds) {
        const job = this.job(at, { kind, level, tier, pay: low + draw.int(high - low + 1), n: jobs.length + 1, draw,
          lost: jobs.filter(x => x.kind === 'lost').length });
        if (job) { jobs.push(job); }
      }
    }
    // The warden: the strongest band at the bottom that no job already names.
    const named = new Set(jobs.map(j => j.band?.id)), bottom = at.bands
      .filter(b => b.level === levels.length - 1 && !named.has(b.id)).sort((a, b) => b.rank - a.rank)[0];
    if (bottom) {
      jobs.push({ id: `${at.t}_job${jobs.length + 1}`, kind: 'warden', level: bottom.level, tier: 3, pay: this.warden,
        room: bottom.room, band: bottom });
    }
    return jobs;
  }
  private static job(at: Pick<TallyTown, 't' | 'bands' | 'ledge' | 'lost'>, o: { kind: TallyKind; level: DeepLevel;
    tier: number; pay: number; n: number; lost: number; draw: Draw }): TallyJob | undefined {
    const id = `${at.t}_job${o.n}`, base = { id, kind: o.kind, level: o.level.index, tier: o.tier, pay: o.pay };
    const rooms = o.level.rooms.filter(r => !/_beyond$/.test(r.id));
    if (o.kind === 'lamp') { return { ...base, room: at.ledge }; }
    if (o.kind === 'slay') {
      // Of the level's own dwellers, the lesser half (a first job's band had been the robbers' captain, a fourth-level
      // warrior): what a company of the tier's rank can be sent against; never in the light-box or its like, whose way
      // in is found only by searching, and on s0 the first job was (OR-11175).
      const unseen = new Set(rooms.filter(r => r.role === 'vent').map(r => r.id));
      const bands = at.bands.filter(b => b.level === o.level.index && !b.beyond && !unseen.has(b.room))
        .sort((a, b) => a.rank - b.rank || (a.id < b.id ? -1 : 1));
      const band = bands.length ? o.draw.pick(bands.slice(0, Math.max(1, Math.ceil(bands.length / 2)))) : undefined;
      return band ? { ...base, room: band.room, band } : { ...base, kind: 'mark', room: this.far(rooms).id };
    }
    // The mark at the level's far end; the lost one somewhere past its first room.
    if (o.kind === 'mark') { return { ...base, room: this.far(rooms).id }; }
    // On the level's spine (the row its way in is on), so that the stick is where the way through goes.
    const past = rooms.slice(1).filter(r => r.y === rooms[0]!.y);
    return { ...base, room: (past.length ? o.draw.pick(past) : rooms[0]!).id, lost: at.lost[o.lost % at.lost.length] };
  }
  private static far(rooms: DeepRoom[]): DeepRoom { return [...rooms].sort((a, b) => b.x - a.x || a.y - b.y)[0]!; }
  private static shuffle<T>(draw: Draw, list: T[]): T[] {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) { const k = draw.int(i + 1); [out[i], out[k]] = [out[k]!, out[i]!]; }
    return out;
  }
  // The board as it hangs: its depths ruled down it, the lowest bare, and the lost cut above it, struck through.
  private static readonly counted = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  static seen(at: TallyTown, depths: number): string {
    const lost = at.lost.slice(0, 2).join(' and ');
    return `A board on the wall is ruled into ${this.counted[depths] ?? depths} depths, one under another, the lower`
      + ` ones bare of chalk. Above it ${lost ? `${lost} are` : 'names are'} cut and struck through: hands ${at.site} kept.`;
  }
  private static readonly where = /^(under|below|beneath|where) /;
  // What the keeper says is below a level, some of them named for where they are and not for what: "Below the drowned
  // cistern is under the cisterns, the old hands say" (OR-12510).
  static beneath(level: string, next?: string): string {
    const here = this.where.test(level) ? 'that' : level;
    if (!next) { return `Nobody of ours has chalked anything below ${here}`; }
    return this.where.test(next) ? `Go down from ${here} and you are ${next}, the old hands say`
      : `Below ${here} is ${next}, the old hands say`;
  }
  static lines(at: TallyTown): string[] {
    const co = this.company(at.key), levels = at.layout.levels, jobs = this.jobs(at);
    const rooms = new Map(levels.flatMap(l => l.rooms.map(r => [r.id, r.name] as const)));
    const ledgeName = at.wooded ? 'the ledge under the fallen stones' : `the ledge below the vault at ${at.town}`;
    rooms.set(at.ledge, ledgeName);
    const shared = { t: at.t, town: at.town, keeper: at.keeper, keepername: at.keeperName, house: at.house,
      priest: at.priest, merchant: at.merchant, co, coup: TownTally.up(co), site: at.site,
      bounty: this.bounty(levels.length), ledge: at.ledge,
      // Under a town, the way down is to be found first (see sealed).
      open: at.wooded ? '' : `and been(actor, ${at.ledge}) `, ...at.wooded ? { wooded: 'yes' } : {} };
    const second = levels[1] ?? levels[0]!;
    const duty = second.rooms[Math.floor(second.rooms.length / 2)] ?? second.rooms[0]!;
    return [...this.put(shared, 'base', { boardseen: this.seen(at, levels.length) }),
      ...levels.flatMap((l, i) => this.put(shared, 'level', { n: String(i + 1), level: l.id, levelname: l.name,
        below: `'${this.beneath(l.name, levels[i + 1]?.name)},' says ${at.keeperName}.` })),
      ...this.put(shared, 'company', { priestname: at.priestName }),
      ...this.put(shared, 'duty', { room: duty.id, roomname: duty.name, levelname: second.name }),
      ...this.put(shared, 'bounty', {}),
      ...at.bands.flatMap(b => this.put(shared, 'band', { b: b.id,
        fee: String(this.fees[Math.min(b.level, this.fees.length - 1)]) })),
      ...jobs.flatMap((j, i) => this.posted(shared, j, jobs[i - 1], this.said(at, j, { co, levels, rooms }))),
      ...at.overdue ? TownReturn.lines({ ...at, co, overdue: at.overdue.lost, hand: at.overdue.hand,
        folk: at.overdue.folk, calling: at.overdue.calling, undead: at.overdue.undead,
        ...at.overdue.veteran ? { veteran: at.overdue.veteran } : {} }) : []];
  }
  // A job's lines: what it is and who pays it, when it is chalked (the first at once, each other once the one before is
  // paid), and what its kind asks done.
  private static posted(shared: Record<string, string>, j: TallyJob, prev: TallyJob | undefined,
    said: Record<string, string>): string[] {
    // A job's station: heroic where it fights or goes deep, menial where it is a servant's errand (OR-3949).
    const station = j.kind === 'lamp' ? 'menial' : j.kind === 'lost' ? undefined : 'heroic';
    const bounty = j.kind === 'slay' || j.kind === 'warden';
    const done = `${shared.t}_done(${j.id})`;
    return [...this.put(shared, 'job', said),
      ...j.tier > 0 ? this.put(shared, 'closed', said) : [], ...station ? this.put(shared, 'unfit', said) : [],
      ...this.put(shared, 'offer', { ...said, ending: 'ask', status: bounty ? `and not ${done} ` : '' }),
      ...bounty ? this.put(shared, 'offer', { ...said, ending: 'earned', status: `and ${done} `,
        offer: `'That clears the chalk for ${j.band!.name}. Your company is owed ${j.pay} coin.'` }) : [],
      ...station ? this.put(shared, station, { j: j.id }) : [],
      ...this.put(shared, 'lead', { j: j.id, room: j.room }), ...this.put(shared, 'aim', { j: j.id }),
      ...prev ? this.put(shared, 'next', { j: j.id, prev: prev.id })
        : this.put(shared, shared.wooded ? 'first' : 'sealed', { j: j.id }),
      ...this.put(shared, j.kind === 'warden' ? 'slay' : j.kind, { j: j.id, room: j.room, band: j.band?.id ?? '',
        lostname: j.lost ?? '' })];
  }
  // A group of the template written with the town's values and its own.
  private static put(shared: Record<string, string>, group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.template, group, { ...shared, ...values }, 'town tally');
  }
  static up(x: string): string { return x.charAt(0).toUpperCase() + x.slice(1); }
  // What the standing bounty pays, said: by the band, the first level's, and more below it (one short sentence: the
  // four depths' fees in one had been a run-on of 48 words, test/first-hour-speakers).
  static bounty(depths: number): string {
    return `${this.fees[0]} coin a band on the first level${depths > 1 ? ', and more the deeper it is' : ''}`;
  }
  // A job's words, facts only: what, where, for how much.
  private static said(at: TallyTown, j: TallyJob, o: { co: string; levels: DeepLevel[]; rooms: Map<string, string> }):
    Record<string, string> {
    // A level said where it is ("in the halls of the dead", "under the works").
    const K = at.keeperName, room = o.rooms.get(j.room) ?? 'the deep', name = o.levels[j.level]!.name;
    const under = this.where.test(name), level = under ? name : `in ${name}`;
    const into = under ? name : `into ${name}`, lost = j.lost ?? '';
    const pay = String(j.pay), band = j.band?.name ?? '';
    const words: Record<TallyJob['kind'], Record<string, string>> = {
      lamp: { fact: `${o.co} pays ${pay} coin to have its lamp on ${room} lit.`,
        offer: `'The Company's lamp on ${room} has gone out,' says ${K}, and hands you a flask of oil. 'Light it: ${pay} coin.'`,
        aim: `Light the Company's lamp on ${room}.`, told: `Tell ${K} the lamp on the ledge is lit`,
        given: ' Give lamp_oil to actor.' },
      mark: { fact: `${o.co} pays ${pay} coin to have its mark chalked in ${room}, ${level}.`,
        offer: `'Chalk our mark in ${room}, ${level},' says ${K}, and hands you a stick of chalk. '${pay} coin.'`,
        aim: `Chalk ${o.co}'s mark in ${room}, ${level}.`, told: `Tell ${K} the mark is chalked in ${room}`,
        given: ' Give chalk to actor.' },
      slay: { fact: `${o.co} pays ${pay} coin to see ${band} in ${room}, ${level}, put down.`,
        offer: `'${pay} coin for ${band} in ${room}, ${level},' says ${K}. 'Dead or driven off.'`,
        aim: `Put down ${band} in ${room}, ${level}.`, told: `Tell ${K} the work in ${room} is done` },
      lost: { fact: `${lost}, a tally-hand of ${o.co}, went down ${into} and did not come up.`,
        offer: `'${lost} went down ${into} and did not come up,' says ${K}. 'Last chalked in ${room}. Bring back the tally-stick: ${pay} coin.'`,
        aim: `Search ${room}, ${level}, for ${lost}'s tally-stick.`, told: `Give ${K} ${lost}'s tally-stick`,
        spent: ` Spend ${j.id}_stick from actor.` },
      warden: { fact: `${o.co} pays ${pay} coin for ${band}, at the bottom, ${level}.`,
        offer: `'${TownTally.up(band)} keeps the bottom, ${level},' says ${K}. 'The wardens' work: ${pay} coin.'`,
        aim: `Put down ${band} in ${room}, at the bottom, ${level}.`, told: `Tell ${K} the work in ${room} is done` } };
    const w = words[j.kind], up = TownTally.up;
    return { j: j.id, tier: String(j.tier), pay, room: j.room, fact: up(w.fact!), offer: w.offer!, aim: up(w.aim!),
      owed: `Tell ${K} at the board: ${pay} coin are owed.`, told: w.told!,
      // The coin counted out where it is paid (OR-9896: "chalks a mark" had left it to the next page's purse to say).
      paid: `'${pay} coin,' says ${K}, counting them into your hand.`,
      closed: j.tier === 1 ? 'Ten to join.' : j.tier === 2 ? 'A delver\'s work, that.' : 'A warden\'s work, that.',
      given: w.given ?? '', spent: w.spent ?? '',
      unfit: j.kind === 'lamp' ? `'Not work for one of your house,' says ${K}.`
        : `'That is a delver's work, not a hireling's,' says ${K}.` };
  }
}
