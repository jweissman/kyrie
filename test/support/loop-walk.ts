import type { PlaySession } from '../../src/session/play-session';
import { Focusing } from '../../src/session/focus';
import { Milestones, type Milestone } from './milestones';
import { Presser, type Use } from './presser';
import { TownNeeds, type Need } from './town-needs';

export type Stage = 'down' | 'fight' | 'home' | 'served' | 'again';
export interface Round {
  // The presses made when each stage of the loop, and each milestone of the opening (Milestones), was first come to;
  // and what every press was for.
  stages: Partial<Record<Stage | Milestone, number>>; presses: number; uses: Record<Use, number>;
  // What it wanted of the town it came home to: had there, and still wanted as it went down again; and what would have
  // paid it there and was no debt.
  needs?: { met: Need[]; unmet: Need[]; offers?: string[] };
  // Why it ended short of going down again: the company fell, or the page led nowhere, or round.
  ended?: string;
}

// The bare loop (DR-508): a ruin gone down into, home again, something of the town used, and down again, in presses of
// the page. Led by the page alone; or read by whoever looks about first: each new place's pages turned through once and
// their own company's as it changes, everybody met turned to once and asked what is marked, each door of a town gone in
// by once, and only then the lit row taken.
export class LoopWalk {
  private readonly player: Presser;
  private readonly stages: Round['stages'] = {};
  private readonly milestones: Milestones;
  private readonly seen = new Set<string>();
  private readonly met = new Set<string>();
  private needs: TownNeeds | undefined;
  // Taken in a town: what mends, feeds, beds, buys or sells.
  static readonly services = /^(sell|buy|take_healing|take_lodging|take_bed|sleep|rent|take_pallet|have_)/;
  static readonly pressing = new Set(['danger', 'dark', 'helpless', 'answer', 'warned', 'retreat']);
  constructor(readonly s: PlaySession, private readonly reads = false) {
    this.player = new Presser(s); this.player.perks = true; this.milestones = new Milestones(s);
    this.player.onAct = command => {
      if (/^attack\(/.test(command)) { this.come('fight'); }
      if (this.stages.home !== undefined && this.where() === 'town' && LoopWalk.services.test(command)) { this.come('served'); }
    };
  }
  get log(): readonly string[] { return this.player.log; }
  private come(stage: Stage | Milestone): void { this.stages[stage] ??= this.player.presses; }
  // A ruin stood in (a site's room, below or under a roof: the woods are a site too, and open), whatever town it lies
  // by; a town; or the country between.
  where(): 'site' | 'town' | 'land' {
    const { place, path } = this.player.glanced.screen, kinds = path.map(p => p.kind);
    if (place.underground || kinds.includes('site') && !place.open) { return 'site'; }
    return kinds.includes('settlement') && !kinds.includes('site') ? 'town' : 'land';
  }
  async round(most: number): Promise<Round> {
    let ended: string | undefined;
    while (!ended && (this.stages.again === undefined || this.opening())) {
      ended = await this.next(most);
      const at = this.where();
      if (at === 'site') { this.come(this.stages.served === undefined ? 'down' : 'again'); }
      if (at === 'town' && this.stages.down !== undefined) {
        this.come('home');
        this.needs ??= new TownNeeds(); this.wants();
      }
      this.reach();
    }
    return { stages: this.stages, presses: this.player.presses, uses: this.player.uses,
      ...this.needs ? { needs: this.needs.said } : {}, ...ended ? { ended } : {} };
  }
  // What it wants of the town as it stands, of the one homecoming: the opening may be read on past it, home a second
  // time.
  private wants(): void {
    if (this.stages.again !== undefined || this.where() !== 'town') { return; }
    this.needs?.read(this.player.glanced, this.s.campaign);
  }
  // An act of looking about, and the town read after it, in the room it was done in: two pays asked for in a taproom
  // had been counted as owed there still, the room read as it was come into and not again before it was left.
  private async act(command: string): Promise<void> { await this.player.glanced.perform(command); this.wants(); }
  private reach(): void { this.milestones.reached().forEach(m => this.come(m)); }
  // Whether the opening is still being read, the loop once closed: a milestone not come to, in its first presses.
  private opening(): boolean {
    return this.player.presses < LoopWalk.opened && (['company', 'fight', 'prize', 'full'] as const).some(m => this.stages[m] === undefined);
  }
  static readonly opened = 120;
  private async next(most: number): Promise<string | undefined> {
    const { player: p } = this, { screen, glance } = p.glanced;
    if (!this.s.campaign.running || screen.party.every(m => m.hp <= 0)) { return `fell at ${screen.place.id}`; }
    if (p.presses >= most) { return 'presses'; }
    try {
      if (this.reads && !LoopWalk.pressing.has(glance.acts[0]?.why ?? '')) {
        await this.look(); await this.doors();
        // Before the lit row is taken: somebody taken on is not a press later than they were.
        this.reach();
      }
      return await p.step() ? undefined : `led nowhere at ${screen.place.id}: ${glance.continuance && 'said' in glance.continuance
        ? glance.continuance.said ?? '' : ''}`;
    } catch (error) { return String(error).slice(0, 200); }
  }
  // Whoever looks about: the pages past the first turned through where they have not been, and each person not yet met
  // turned to, and asked whatever of theirs is marked.
  private async look(): Promise<void> {
    const { player: p } = this, { place: { id: here }, party } = p.glanced.screen;
    const { of, own = of } = p.question().place?.page ?? { of: 1 };
    // The company's own pages, behind their row of the rail wherever they stand: read once, and again when who is in it
    // or how far they have come is other than it was. Until 28 December they were turned at each new place (OR-13289).
    const us = `the company: ${party.map(m => `${m.name} ${m.level}`).join(', ')}`;
    for (const [read, from, to] of [[here, 1, own], [us, own, of]] as const) {
      if (this.seen.has(read)) { continue; }
      this.seen.add(read);
      for (let page = from; page < to; page++) { await p.turn(`focus:page:${page}`); }
    }
    for (let i = 0; i < 12; i++) {
      const who = this.s.campaign.offered().filter(o => o.schema === 'talk_to').map(o => Focusing.whom(o))
        .find(p => p && !this.met.has(p));
      if (!who) { return; }
      this.met.add(who);
      if (await p.shown(`talk_to(${who})`)) { await this.act(`talk_to(${who})`); await this.ask(); }
    }
  }
  // In the town, each door that opens on where they stand gone in by once, looked about in, and come out of again.
  private async doors(): Promise<void> {
    const { player: p } = this, { place, exits } = p.glanced.screen;
    if (this.where() !== 'town') { return; }
    for (const { destination: { id, indoors } } of exits) {
      const go = indoors && !this.seen.has(id) ? this.way(id) : undefined;
      if (!go || p.glanced.screen.place.id !== place.id || !await p.shown(go)) { continue; }
      await this.act(go);
      await this.look();
      const out = this.way(place.id);
      if (!out) { return; }
      await this.act(out);
    }
  }
  // The page's own row for the way to a place, on whichever of its pages.
  private way(to: string): string | undefined {
    const { rows = [], others = [] } = this.player.question().place ?? {};
    return [...rows, ...others].find(r => r.command?.startsWith('go(') && r.command.endsWith(`,${to})`))?.command;
  }
  // The way on, which a talk has among its rows, is no question: three readers had gone down by it from the counter,
  // with "Sell the 4 things you found" the first row of the page they left (OR-14252).
  private async ask(): Promise<void> {
    for (let i = 0; i < 6; i++) {
      const talk = this.player.question().talk;
      const next = talk?.rows.find(r => r.command && !Focusing.own(r.command) && !talk.asked.includes(r.command)
        && !/^(take_leave|buy|sell|go\(|travel:)/.test(r.command) && !r.disabled && (talk.marks[r.id]?.length || !i));
      if (!next?.command) { return; }
      await this.act(next.command);
    }
  }
}
