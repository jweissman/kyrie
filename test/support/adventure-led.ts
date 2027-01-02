import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { Journey } from '../../src/session/journey';
import { PlaySession } from '../../src/session/play-session';
import type { Glance } from '../../src/presentation/glance-types';
import { Undertakings } from '../../src/presentation/undertakings';
import countries from '../../data/adventures/countries.json';
import { HonestPlayer } from './honest-player';
import { Placed } from './placed';

// An adventure as a drawn country holds it (its placed.json, each ending a chapter's), on its own: its company set
// down where its road comes in, and led by the page alone (HonestPlayer), waiting as a player would where the page says
// that its aim waits. For what a company is given to do there, from the first reason to go to whoever answers for how
// it came out (the owner's review of 26 December): the aims it follows in order, and the pages it had none on. It has
// a purse and three days' bread, as a company come by the road has.
const host = `Place land "the downs" is wilderness. Place green "the green" is room within land outdoors.
  Company party "You" of 1 at green.
  Initially Set quantity(party, gold) to 14. Initially Set quantity(party, rations) to 6.`;
// What is seen to before waiting, wherever on the page it is led: food, a bed, an answer.
const needs = new Set(['hungry', 'night', 'answer']);
export class AdventureLed {
  readonly aims: string[] = [];
  readonly did: string[] = [];
  aimless = 0;
  private constructor(private readonly id: string, readonly journey: Journey, private readonly player: HonestPlayer) {}
  static async start(adventure: string, calling = 'warrior', passes?: RegExp, seed = 'alone'): Promise<AdventureLed> {
    const c = countries.countries.find(x => x.bundle.startsWith(`${adventure}/`))!, id = `p${c.id}`, dir = `alone/${id}`;
    const source = new OverlayBundleSource(NodeBundleSource.shared, {
      [`${dir}/host.kyr`]: `Module host "A host for one adventure" {\n${host}\n}`,
      [`${dir}/module.json`]: JSON.stringify({ version: 1, source: 'host.kyr', rules: ['world'], globals: ['party'],
        exports: { party: 'party' } }),
      [`${dir}/alone.campaign.json`]: JSON.stringify({ version: 1, name: 'One adventure alone',
        modules: [{ id: 'host', bundle: 'module.json' }, { id, bundle: `../../data/adventures/${c.bundle}`,
          imports: { party: 'host.party' }, chapter: true }],
        party: [{ name: 'Mira', raceId: 'human', classId: calling }] }) });
    const session = await PlaySession.start(source.resolve(`${dir}/alone.campaign.json`), seed, source);
    const player = new HonestPlayer(session, passes);
    player.perks = true;
    const led = new AdventureLed(id, Journey.of(session, true), player);
    Placed.at(led.journey, `${id}__${await this.entry(c)}`, false);
    player.glanced.look();
    return led;
  }
  // The place its road comes in at: a name of its own, or one it exports (an island's road is its headland).
  private static async entry({ bundle, entry }: { bundle: string; entry: string }): Promise<string> {
    const placed = await Bun.file(`data/adventures/${bundle}`).json() as { exports?: Record<string, string> };
    return placed.exports?.[entry] ?? entry;
  }
  // As long as the page says its aim waits, in tens of minutes, six hours at most at a time.
  private static wait(said: string): number {
    const [, hours] = /(\d+) hours?/.exec(said.replace('an hour', '1 hour')) ?? [], [, minutes] = /(\d+) minutes?/.exec(said) ?? [];
    return Math.min(36, Math.ceil((Number(hours ?? 0) * 60 + Number(minutes ?? 0)) / 10) || 36);
  }
  // Waited ten minutes at a time, until something comes that is another aim's, as a player's wait is broken off.
  private async waited(most: number): Promise<void> {
    const { campaign } = this.journey, aim = Undertakings.followed(campaign)?.id;
    for (let k = 0; k < most && campaign.running && Undertakings.followed(campaign)?.id === aim; k++) { await this.journey.play('=+1'); }
    this.player.glanced.look();
  }
  private own(id: string): string { return id.replaceAll(`${this.id}__`, ''); }
  get reached(): string[] {
    const w = this.journey.campaign.world;
    return w.relates('reached') ? w.related('reached').map(r => this.own(r.args[0]!)) : [];
  }
  // The page as it stands.
  get page(): Glance { return this.player.glanced.glance; }
  get aim(): string | undefined {
    const f = this.player.glanced.screen.aims?.find(a => a.followed)?.id;
    return f && this.own(f);
  }
  // What a player chooses where the page leaves the choice to them, by its label.
  async choose(...labels: string[]): Promise<this> {
    const from = this.journey.campaign.history.length;
    await this.journey.play(...labels);
    this.record(from);
    this.player.glanced.look();
    return this;
  }
  private record(from: number): void {
    this.did.push(...this.journey.campaign.history.slice(from).map(e => this.own(e.action).replace(/\(.*$/, '')));
  }
  // Whether anybody has said this to the company.
  heard(words: string): boolean { return this.journey.campaign.history.some(e => e.response?.includes(words)); }
  // Whether the company has been told this at all: said to it, or seen or heard where it stood.
  told(words: string): boolean {
    const { history } = this.journey.campaign;
    return this.heard(words) || history.some(e => JSON.stringify(e.perceptions ?? []).includes(words));
  }
  // Goes on by the page until this act is done, or this aim given, or this ending come to, or it leads nowhere, or so
  // many pages have gone.
  async until(act: string, most = 160): Promise<this> {
    const come = (): boolean => [...this.did, ...this.aims, ...this.reached].includes(act);
    for (let n = 0; n < most && this.journey.campaign.running && !come(); n++) {
      const aim = this.aim, from = this.journey.campaign.history.length;
      if (aim && this.aims.at(-1) !== aim) { this.aims.push(aim); }
      const { continuance, acts } = this.player.glanced.glance, said = continuance?.said ?? '';
      // An aim of nobody here has no row of its own to take it up (OR-14399): the way it leads by, first on the page,
      // does, and that page is led by it.
      if (!aim && acts[0]?.why !== 'held') { this.aimless++; }
      const waits = /^Your aim waits (for its day|until)/.test(said), need = waits && acts.find(a => needs.has(a.why));
      this.player.holds = need ? () => need : undefined;
      if (waits && !need) { await this.waited(AdventureLed.wait(said)); } else if (!await this.player.step()) { break; }
      this.record(from);
    }
    return this;
  }
}
