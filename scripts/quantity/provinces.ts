import { Runner, type Offered, type Said } from '../../src/cli/runner';
import { RunnerFight } from '../../src/cli/runner-fight';
import type { PlaySession } from '../../src/session/play-session';
import { Countries } from '../../src/world/countries';
import { Provinces } from '../../src/world/provinces';
import { TalkWay } from '../../test/support/talk-way';
import { Journey } from '../../src/session/journey';
import { Played } from '../../test/support/played';

// The authored adventures a life enters (the owner, 1 December: all of them are provinces of the first country,
// reachable on foot, and nothing had led an aim-following life to one; the reference town's leads, RegionGates.leads).
// A five-expedition life (QuantityExpeditions.lives), come home from its fifth: what is seen on the first town's
// green (s1) asked of the one it is asked of there, as a player who reads the sign does, then the aim it gives
// followed by its gold alone (whoever bars the road fought), nothing else chosen for its words, until the way in is
// reached or nothing leads on. Then home by the shortest way to the green, where the next sign stands once the way in
// before it is reached, and that one followed too: `leads` of them a life (OR-5820). Read: the provinces whose way in
// the life reached by a lead, not one its road happened to cross (s4's road to Leaven crossed Wrayford's).
// And the heap the life keeps at its end, after a collection (about 6 MB a module installed), in MB.
export class QuantityProvinces {
  static readonly most = 16;
  static readonly leads = 3;
  static heap: Record<string, number> = {};
  // The provinces each seed's life entered, by id (the corpus ledger reads them: scripts/corpus-ledger.ts).
  static names: Record<string, string[]> = {};
  static async enter(s: PlaySession, seed = ''): Promise<number> {
    const entered = new Set<string>();
    for (let n = 0; n < this.leads && s.campaign.running && this.standing(s); n++) {
      let reached: string | undefined;
      try { reached = await this.led(s); } catch (e) { console.error(`provinces: ${(e as Error).message}`); }
      if (!reached) { break; }
      entered.add(reached);
      if (n + 1 < this.leads && !await this.home(s)) { break; }
    }
    Bun.gc(true);
    this.heap[seed] = Math.round(process.memoryUsage().heapUsed / 1e6);
    this.names[seed] = [...entered];
    return entered.size;
  }
  // Home to the first town's green by the shortest way the world joins them, a way at a time, what bars it fought.
  private static async home(s: PlaySession): Promise<boolean> {
    const green = 'region__s1_green';
    try {
      for (const [passage, to] of Journey.way(s.campaign.world, s.campaign.world.one('at', 'party')!, green)) {
        await Played.leg(s, `go(${passage},${to})`);
        if (!this.standing(s) || s.campaign.world.one('at', 'party') !== to) { return false; }
      }
    } catch (e) { console.error(`provinces home: ${(e as Error).message}`); return false; }
    return s.campaign.world.one('at', 'party') === green;
  }
  private static standing(s: PlaySession): boolean {
    return s.campaign.world.test({ kind: 'call', name: 'able', args: ['party'] });
  }
  // The lead seen and not yet asked: its province, and whom it is asked of, by the topic the town holds for it.
  private static seen(s: PlaySession): { country: string; who: string; ask: string } | undefined {
    const w = s.campaign.world;
    for (const c of Countries.provinces.filter(x => x.lead)) {
      const id = `region__${Provinces.room(c.id)}_lead`;
      if (!w.test({ kind: 'call', name: 'knows', args: ['party', `${id}_seen`] })
        || w.test({ kind: 'call', name: `${id}_led`, args: ['party'] })) { continue; }
      const topic = s.campaign.module.actions.find(a => a.id === `${id}_ask`);
      if (topic?.speaker) { return { country: c.id, who: topic.speaker, ask: topic.id }; }
    }
    return undefined;
  }
  // The lead seen asked and its aim followed: the province whose way in was reached, if it was.
  private static async led(s: PlaySession): Promise<string | undefined> {
    const r = new Runner(s);
    let said = await this.go(r, r.said('look'), 'region__s1_green');
    // Come home in the dark, nothing on the green is seen until first light.
    const light = this.seen(s) ? undefined : TalkWay.rows(said).find(x => /^Wait until first light/.test(x.label));
    if (light) { said = await this.act(r, said, light); }
    const lead = this.seen(s);
    if (!lead) { return undefined; }
    said = await this.go(r, said, s.campaign.world.one('at', lead.who)!);
    const first = await this.asked(r, said, lead.ask);
    const way = first.o ? first : await this.asked(r, await this.answered(r, first.said, lead.who), lead.ask);
    if (!way.o) { return undefined; }
    said = await this.act(r, way.said, way.o);
    const aim = `region__${Provinces.room(lead.country)}_lead_aim`;
    const followed = await r.ask(JSON.stringify({ follow: aim }));
    if (!('error' in followed)) { said = followed; }
    // Either way in: its gate on the country's land, or its way within the town's own hex (OR-8125).
    const ways = [`region__${Provinces.room(lead.country)}`, `region__${Provinces.way(lead.country)}`];
    for (let i = 0; i < this.most && !ways.includes(this.at(s)) && this.standing(s); i++) {
      // Whoever bars the road is fought, as the five expeditions' company fights what it meets.
      const rows = TalkWay.rows(said), next = rows.find(x => x.aspects.includes('undertaking'))
        ?? rows.find(x => /^Attack /.test(x.label)) ?? rows.find(x => TalkWay.leaves(x))
        // Out of a trade it is back to the talk first: s4's company had bought its ration and stood at the counter for
        // good, the gold on the road out behind it (29 December).
        ?? rows.find(x => x.does === 'focus:trade:off');
      if (!next) { break; }
      said = await this.act(r, said, next);
    }
    return ways.includes(this.at(s)) ? lead.country : undefined;
  }
  // The row that asks it, by its act: told in a talk's own words it is "Garret: the coach-guard's axle", and by the end
  // of "Ask Garret about ..." it was not found, so that no life was led to the Sallowfield (29 December).
  private static asked(r: Runner, said: Said, ask: string): Promise<{ said: Said; o?: Offered }> {
    return TalkWay.find(r, said, o => (o.does ?? o.id) === ask);
  }
  // Whoever has a question of their own to put first offers nothing but its answers: answered, by the first of them, as
  // a player would before asking anything (s0's Levan, spoken to for the first time since the company went under the
  // stones, asks what it wanted there, and the lead asked of him was never found).
  private static async answered(r: Runner, said: Said, who: string): Promise<Said> {
    if (!r.session.campaign.world.test({ kind: 'call', name: 'asks', args: [who, 'party'] })) { return said; }
    // (Greeted already, as the search for the lead greets them: turned to, not greeted again.)
    const talk = await r.ask(JSON.stringify({ act: `talk:${who}` }));
    const answer = 'error' in talk ? undefined : TalkWay.rows(talk).find(x => !TalkWay.leaves(x));
    return 'error' in talk || !answer ? said : this.act(r, talk, answer);
  }
  private static at(s: PlaySession): string { return s.campaign.world.one('at', 'party') ?? ''; }
  private static async go(r: Runner, said: Said, place: string): Promise<Said> {
    if (r.session.campaign.world.one('at', 'party') === place) { return said; }
    const went = await r.ask(JSON.stringify({ act: `exit:${place}` }));
    return 'error' in went ? said : went;
  }
  // An act, and whatever fight it begins fought through as the five expeditions' company fights.
  private static async act(r: Runner, said: Said, o: Offered): Promise<Said> {
    const done = await r.ask(JSON.stringify({ act: o.id }));
    if ('error' in done) { return said; }
    let now = done;
    for (let i = 0; i < 40 && now.moment === 'fight' && !now.end; i++) {
      now = await r.ask(JSON.stringify({ act: RunnerFight.through })) as Said;
    }
    return now;
  }
}
