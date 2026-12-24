import { readFileSync } from 'node:fs';
import { ModuleWriter } from 'kyr-lang';
import { Curious } from '../../src/autoplay/curious';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { Journey } from '../../src/session/journey';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { RegionWriter } from '../../src/world/region-writer';
import { WorldDrawings } from '../../src/world/world-drawings';
import { TownLeadWalk } from './town-lead-walk';
import { TwoExpeditions } from './two-expeditions';

// Whether every adventure is playable (the owner, 2 December: "are they playable?"): for each province the first
// town leads to, a life led there by its lead enters it, and plays on from its way in to one of its endings. Cheap and
// honest: one life begun on s0 as a landholder's, who hears every hook from the beginning (the first return's hail
// held, a harness's reach standing for the expedition a life would have made first; the town still gives its leads one
// at a time, TownLeadWalk marking the ways in before a province's own as been), kept once and forked for each; its
// lead asked and its aim followed by the gold alone to the way in (TownLeadWalk); then a curious player bounded to the
// province (Curious with Bounds: its rooms and acts, any talk, an hour waited when nothing is new; no fight, no purse)
// until one of its endings is reached, its steps run out, or three days pass with nothing new. Where it stalls is said:
// the lead, the walk, or the last room and the rows it had. What a curious player reaches is a floor, not a ceiling.
export interface Played { country: string; entered: boolean; ending?: string; stall?: string; steps: number }
// The ratchet (test/adventures-played-census.json): each adventure not entered or not ended, with its row and its
// stall as last read; the counts entered and ended, which only rise. Every adventure not named must enter and end.
export interface Held { about: string; adventures: number; entered: number; ended: number;
  stalls: Record<string, { row: string; entered: boolean; stall: string }> }
export class AdventureCensus {
  static readonly steps = 240;
  static readonly idle = 72;
  static readonly shards = 4;
  static readonly file = 'test/adventures-played-census.json';
  static held(): Held { return JSON.parse(readFileSync(this.file, 'utf8')) as Held; }
  // The landholder's life: begun, and the first town's leads open as after the first return.
  static async home(): Promise<TwoExpeditions> {
    const w = await TwoExpeditions.start({ follow: true });
    const { region } = await WorldDrawings.of('s0', NodeBundleSource.shared);
    const t = ReferenceSettlement.of(region)!.id;
    const of = (x: string) => ModuleWriter.call(`${RegionWriter.id}__${t}_${x}`, 'party');
    w.campaign.commitWorld(w.world.apply([{ kind: 'assert', call: of('due') }, { kind: 'assert', call: of('hail') },
      { kind: 'set', call: of('deepest'), value: ModuleWriter.number(1) }]));
    w.campaign.refreshProjection();
    // Met at the inn as a life back from the deep has been: the keeper asked of the old woods, and the question he
    // asks back answered (else his other talk stays folded under it).
    await w.to('green'); await w.to('taproom'); await w.maybe('^Ask .* about the old woods');
    for (let i = 0; i < 4 && await w.maybe('^Say you '); i++) { /* each question the keeper asks */ }
    return w;
  }
  static async play(home: TwoExpeditions, country: string): Promise<Played> {
    let led: Awaited<ReturnType<typeof TownLeadWalk.walk>>;
    try { led = await TownLeadWalk.walk(home, country); } catch (e) {
      return { country, entered: false, stall: `led: ${(e as Error).message.slice(0, 160)}`, steps: 0 };
    }
    if (led.at !== `region__way_${country}`) {
      return { country, entered: false, stall: `led short, at ${led.at}`, steps: 0 };
    }
    const within = `p${country}__`;
    const ending = () => led.w.world.related('reached').map(r => r.args[0]!).find(e => e.startsWith(within));
    const j = Journey.of(led.w.r.session);
    const reach = await new Curious(j, new Set(), undefined, { within, until: () => !!ending(), idle: this.idle })
      .play(this.steps);
    const entered = [...reach.rooms].some(r => r.startsWith(within)), got = ending();
    if (got) { return { country, entered, ending: got.slice(within.length), steps: reach.steps }; }
    const at = (led.w.world.one('at', 'party') ?? '?').replace(within, '');
    const rows = j.choices().map(c => c.label).filter(l => !/^(Wait|Pack ›)/.test(l)).slice(0, 5).join(' | ');
    return { country, entered, steps: reach.steps, stall: reach.error ? `error: ${reach.error.slice(0, 160)}`
      : `${reach.ended} at ${at}${rows ? ` (${rows.slice(0, 200)})` : ''}` };
  }
  static table(played: Played[]): string {
    return played.map(p => `${p.country.padEnd(13)} entered ${p.entered ? 'yes' : 'no '}  ending ${
      p.ending ? `yes (${p.ending}, ${p.steps} steps)` : `no: ${p.stall}`}`).join('\n');
  }
  // One of the census's shards (the provinces in the town's order, every shards-th from k): its own landholder's
  // life, and each of its provinces played; the table printed.
  static async shard(k: number): Promise<Played[]> {
    const home = await this.home(), played: Played[] = [];
    const mine = (await TownLeadWalk.order()).filter((_, i) => i % this.shards === k - 1);
    for (const country of mine) { played.push(await this.play(home, country)); }
    console.log(this.table(played));
    return played;
  }
  // Against the ratchet: an adventure not entered or not ended that the census does not name; one named that is
  // mended (it ends, or it is entered where it was not), which comes off the list, its count going up.
  static breaches(played: Played[]): string[] {
    const stalls = this.held().stalls;
    return played.flatMap(p => {
      const named = stalls[p.country];
      if (!named) { return p.entered && p.ending ? [] : [`${p.country}: ${p.stall ?? 'not entered'}`]; }
      return p.ending || (p.entered && !named.entered) ? [`${p.country}: mended, off the list (${named.row})`] : [];
    });
  }
}
