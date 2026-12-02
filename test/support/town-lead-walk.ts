import { ModuleWriter } from 'kyr-lang';
import { RegionGates } from '../../src/world/region-gates';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { WorldDrawings } from '../../src/world/world-drawings';
import { Countries } from '../../src/world/countries';
import { Provinces } from '../../src/world/provinces';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { TwoExpeditions } from './two-expeditions';
import type { Expander } from '../../src/session/play-session';

// A life led from the first town to a province's way in by the town's lead (the owner, 1 December: one grounded lead
// per province, seen on the green after the first return, asked of one person, its aim the way in; RegionGates.leads;
// data/generation/town/notice.kyrt's returnlead). The reference life on s0 (TwoExpeditions) down under the stones and
// back, kept once and forked for each province (TwoExpeditions.fork, under its own seed). The town gives its leads one
// at a time, nearest first, each once the way in of the one before has been reached: for a province further down that
// order, the ways in before its own are marked been (a harness's reach into the world, standing for the journeys a life
// would have made to them; never play's), so that its own sign is the one on the green. Then the sign is read, asked of
// the one it is asked of, and the aim followed by its gold alone (whoever bars the road fought), nothing chosen for its
// words, until the way in is reached.
export class TownLeadWalk {
  static readonly ask = { innkeeper: 'taproom', merchant: 'shop', priest: 'shrine' } as const;
  // The provinces with a lead on s0, nearest first, as the town gives them.
  static async order(): Promise<string[]> {
    const { region } = await WorldDrawings.of('s0', NodeBundleSource.shared);
    return RegionGates.led(region, ReferenceSettlement.of(region)!).map(p => p.country);
  }
  static async home(): Promise<TwoExpeditions> {
    const w = await TwoExpeditions.start({ follow: true });
    await w.first(); await w.back('main');
    return w;
  }
  // Led into one province from the life come home: what the green showed, what was told, the aim, and where it ended.
  static async walk(home: TwoExpeditions, country: string): Promise<{ seen: string; told: string; aim?: string;
    at?: string; w: TwoExpeditions }> {
    const w = home.fork((home.campaign as unknown as { current: { seed: string } }).current.seed);
    // The world beyond drawn as the life goes (Frontier), which a copied session does not carry.
    w.r.session.extend((home.r.session as unknown as { expander: Expander }).expander);
    const order = await this.order(), before = order.slice(0, order.indexOf(country));
    w.trip = 'lead';
    // The first lead asked as a life asks it, for the map of the district it gives, which every way across the country
    // needs (Earned); its aim, and those of the leads between, stand as walked.
    if (before.length) { await this.ask_(w, order[0]!); }
    w.campaign.commitWorld(w.world.apply(before.map(c => ({ kind: 'assert' as const,
      call: ModuleWriter.call('been', 'party', `region__${Provinces.room(c)}`) }))));
    w.campaign.refreshProjection();
    const seen = await this.ask_(w, country), told = w.steps.at(-1)!.told.join(' '), aim = w.s.aim;
    const gate = `region__${Provinces.room(country)}`;
    for (let i = 0; i < 40 && w.at() !== gate && !w.wiped(); i++) {
      // Its own aim held to, as a player holds to the one asked for: a province passed on the road (its way in on the
      // way) gives aims of its own, newer, which the gold-follower would otherwise take up.
      // (Where the scene says its aims: the map open says none.)
      if (w.s.aims && !w.s.aims.some(a => a.id === `${gate}_lead_aim` && a.followed)) {
        const held = await w.r.ask(JSON.stringify({ follow: `${gate}_lead_aim` }));
        if (!('error' in held)) { w.s = held; }
      }
      const rows = w.rows(), next = rows.find(x => x.aspects.includes('undertaking'))
        ?? rows.find(x => /^Attack /.test(x.label)) ?? rows.find(x => /^Take your leave/.test(x.label))
        // Where a fight stopped a journey across country, the aim's gold is not taken up again though its way is
        // known (OR-6020): the map opened, and the journey to the way in set out on, by its id.
        ?? rows.find(x => x.id === `travel:${gate}` || x.does === `travel:${gate}`)
        ?? rows.find(x => /^Open the map$/.test(x.label));
      if (!next) { throw new Error(`nothing leads on at ${w.at()}: ${rows.map(x => x.label).join(' | ')}`); }
      await w.say(next.id, next.label);
    }
    return { seen, told, aim, at: w.at(), w };
  }
  // A province's sign read on the green (at first light, if home in the dark), and asked of the one it is asked of.
  private static async ask_(w: TwoExpeditions, country: string): Promise<string> {
    const lead = Countries.provinces.find(c => c.id === country)!.lead!;
    await w.to('green');
    if (!w.holds('knows', 'party',
      `region__${Provinces.room(country)}_lead_seen`)) { await w.maybe('^Wait until first light'); }
    const seen = w.said();
    await w.to(this.ask[lead.ask]);
    // Asked as the row has it: "Ask … about …", or folded under the one asked ("Finnan: …").
    await w.act(`(^Ask .* about |: )${lead.about.replace(/[’']/g, '.')}$`);
    return seen;
  }
}
