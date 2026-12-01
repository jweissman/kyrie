import { Runner, type Offered, type Said } from '../../src/cli/runner';
import { RunnerFight } from '../../src/cli/runner-fight';
import type { PlaySession } from '../../src/session/play-session';
import { Countries } from '../../src/world/countries';
import { Provinces } from '../../src/world/provinces';
import { TalkWay } from '../../test/support/talk-way';

// The authored adventures a life enters (the owner, 1 December: all of them are provinces of the first country,
// reachable on foot, and nothing had led an aim-following life to one; the reference town's leads, RegionGates.leads).
// A five-expedition life (QuantityExpeditions.lives), come home from its fifth: what is seen on the first town's
// green (s1) asked of the one it is asked of there, as a player who reads the sign does, then the aim it gives
// followed by its gold alone (whoever bars the road fought), nothing else chosen for its words, until the way in is
// reached or nothing leads on. Read: the provinces installed in the life (Frontier.province),
// whatever brought it there.
export class QuantityProvinces {
  static readonly most = 16;
  static async enter(s: PlaySession): Promise<number> {
    if (s.campaign.running && this.standing(s)) {
      try { await this.led(s); } catch (e) { console.error(`provinces: ${(e as Error).message}`); }
    }
    return this.entered(s);
  }
  static entered(s: PlaySession): number {
    const ours = new Set(Countries.provinces.map(c => Provinces.install(c.id)));
    return s.campaign.installed.filter(m => ours.has(m)).length;
  }
  private static standing(s: PlaySession): boolean {
    return s.campaign.world.test({ kind: 'call', name: 'able', args: ['party'] });
  }
  // The lead seen and not yet asked: its province, and whom it is asked of, by the topic the town holds for it.
  private static seen(s: PlaySession): { country: string; who: string } | undefined {
    const w = s.campaign.world;
    for (const c of Countries.provinces.filter(x => x.lead)) {
      const id = `region__${Provinces.room(c.id)}_lead`;
      if (!w.test({ kind: 'call', name: 'knows', args: ['party', `${id}_seen`] })
        || w.test({ kind: 'call', name: `${id}_led`, args: ['party'] })) { continue; }
      const topic = s.campaign.module.actions.find(a => a.id === `${id}_ask`);
      if (topic?.speaker) { return { country: c.id, who: topic.speaker }; }
    }
    return undefined;
  }
  private static async led(s: PlaySession): Promise<void> {
    const r = new Runner(s);
    let said = await this.go(r, r.said('look'), 'region__s1_green');
    // Come home in the dark, nothing on the green is seen until first light.
    const light = this.seen(s) ? undefined : TalkWay.rows(said).find(x => /^Wait until first light/.test(x.label));
    if (light) { said = await this.act(r, said, light); }
    const lead = this.seen(s);
    if (!lead) { return; }
    said = await this.go(r, said, s.campaign.world.one('at', lead.who)!);
    const about = Countries.provinces.find(c => c.id === lead.country)!.lead!.about;
    const way = await TalkWay.find(r, said, o => this.plain(o.label).endsWith(`about ${about}`));
    if (!way.o) { return; }
    said = await this.act(r, way.said, way.o);
    const aim = `region__${Provinces.room(lead.country)}_lead_aim`;
    const followed = await r.ask(JSON.stringify({ follow: aim }));
    if (!('error' in followed)) { said = followed; }
    const gate = `region__${Provinces.room(lead.country)}`;
    for (let i = 0; i < this.most && s.campaign.world.one('at', 'party') !== gate && this.standing(s); i++) {
      // Whoever bars the road is fought, as the five expeditions' company fights what it meets.
      const rows = TalkWay.rows(said), next = rows.find(x => x.aspects.includes('undertaking'))
        ?? rows.find(x => /^Attack /.test(x.label)) ?? rows.find(x => /^Take your leave/.test(x.label));
      if (!next) { return; }
      said = await this.act(r, said, next);
    }
  }
  private static plain(text: string): string { return text.replace(/[‘’]/g, "'"); }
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
