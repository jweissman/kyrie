import { readdirSync, readFileSync } from 'node:fs';
import { Earned } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';
import { Crossing } from '../../src/campaign/crossing';
import type { BundleRequest } from '../../src/campaign/module-bundle';
import { HexBoundary } from '../../src/hex-boundary';
import { InstalledBy } from '../../src/installed-by';
import type { CampaignEvent } from '../../src/record';
import type { Glanced } from '../../test/support/glanced';

// What a life has to do with each situation of the library (data/situations) that is in its world, and when it came to
// each (the move): how far it got, and so what kept it out (OR-13850). In their order:
//   here    in the world, or staged and waiting for something;
//   near    there and back in a day's walk: its people, its places, or whoever and whatever it was given; and not over
//           the edge of the company's own hex before it has the map, which nothing crosses (DR-409, OR-14073);
//   said    told of (a perception of its own, or the word that the country keeps of it, {e}_told in chains.kyrt:
//           OR-14073), an aim of it held, or somebody of it standing where the company stands;
//   shown   an act of its own in a row the page leads with, or in one of the four;
//   led     the first of those rows;
//   done    an act its author wrote was done, by whichever row it was taken; or a fight with those it brought.
// The census had kept the row the page led with alone, so that a story taken up by any other row was not counted.
export const stages = ['here', 'near', 'said', 'shown', 'led', 'done'] as const;
export type Stage = typeof stages[number];
// Each situation, by how far the life came with it: the move each stage was first reached at.
export type Reached = Record<string, Partial<Record<Stage, number>>>;
export interface Situation { id: string; title: string; favour: boolean }

export class SituationsMet {
  // Hexes gone and come back over in a day: one takes about an hour (kite's cleric: two in 130 minutes, three in 190).
  static readonly day = 4;
  readonly reached: Reached = {};
  // The situation each installation is of, by the installation's id: by its title, which no situation has another's of.
  private readonly of = new Map<string, string>();
  private known = 0;
  constructor(private readonly campaign: Campaign) {}
  private static kept: readonly Situation[] | undefined;
  // Every situation of the library, and whether it is a small one (a favour, a pastime: order complication).
  static library(at = 'data/situations'): readonly Situation[] {
    return this.kept ??= readdirSync(at, { withFileTypes: true }).filter(d => d.isDirectory()).map(({ name: id }) => {
      const files = readdirSync(`${at}/${id}`).filter(f => /\.kyr$|^situation\.scene$|^module\.json$/.test(f));
      const text = new Map(files.map(f => [f, readFileSync(`${at}/${id}/${f}`, 'utf8')])), scene = text.get('situation.scene');
      const title = scene ? /^title: (.+)$/m.exec(scene)?.[1] : this.title([...text.values()]);
      if (!title) { throw new Error(`${id} has no title`); }
      const { order } = scene ? { order: /^order: (\w+)/m.exec(scene)?.[1] }
        : JSON.parse(text.get('module.json')!) as { order?: string };
      return { id, title, favour: order === 'complication' };
    });
  }
  private static title(kyr: readonly string[]): string | undefined {
    return kyr.flatMap(text => /^Module \w+ "([^"]+)"/m.exec(text)?.[1] ?? [])[0];
  }
  static readonly favours = new Set(this.library().filter(s => s.favour).map(s => s.id));
  // Of what a life did, how many situations, and how many of them no favour.
  static done(r: Reached = {}): string[] {
    return Object.keys(r).filter(id => r[id]!.done !== undefined).sort();
  }
  static stories(r: Reached | undefined): string[] { return this.done(r).filter(id => !this.favours.has(id)); }
  // The page as the life has it before its move.
  page(n: number, { glance: g, screen }: Pick<Glanced, 'glance' | 'screen'>): void {
    this.installed();
    const told = this.told();
    for (const [id, of, asked] of this.placed()) {
      this.mark(of, 'here', n);
      if (this.reached[of]!.near === undefined && this.near(this.places(id, asked))) { this.mark(of, 'near', n); }
      if (told.some(t => id.startsWith(t))) { this.mark(of, 'said', n); }
    }
    const said = [...(screen.aims ?? []).map(a => a.id), ...screen.people.map(p => p.id)];
    this.each(said, of => this.mark(of, 'said', n));
    this.each(this.ids([g.acts, g.offer?.primary]), of => this.mark(of, 'shown', n));
    this.each(this.ids([g.acts[0]?.for, g.acts[0]?.command]), of => this.mark(of, 'led', n));
  }
  // What the move came to: every act of it, a journey's legs each one.
  moved(n: number, events: readonly CampaignEvent[]): readonly CampaignEvent[] {
    this.installed();
    for (const e of events) {
      this.each((e.perceptions ?? []).map(p => p.id), of => this.mark(of, 'said', n));
      const fought = e.foeGroup && InstalledBy.entity(this.campaign.module, e.foeGroup);
      for (const by of [e.act?.installation, fought]) {
        const of = by && this.of.get(by);
        if (of) { this.mark(of, 'done', n); }
      }
    }
    return events;
  }
  // A stage reached is every stage before it, but for what the page showed: an act may be done by a row it never led.
  private mark(of: string, stage: Stage, n: number): void {
    const at = this.reached[of] ??= {};
    for (const s of stage === 'done' ? ['here', 'near', 'said', 'done'] as const
      : stages.slice(0, stages.indexOf(stage) + 1)) { at[s] ??= n; }
  }
  private installed(): void {
    const all = this.campaign.installations;
    if (all.length === this.known) { return; }
    this.known = all.length;
    for (const m of all) {
      const of = SituationsMet.library().find(s => s.title === m.name)?.id;
      if (of) { this.of.set(m.id, of); }
    }
  }
  // Every situation the world has: installed, held back until the company is near, or waiting for its hour (asked, as
  // what stages it asks).
  private placed(): [string, string, BundleRequest?][] {
    const { held = [], awaited = [] } = this.campaign.tickState.current;
    const asked = [...held.flatMap(p => p.requests), ...awaited].flatMap((r): [string, string, BundleRequest][] => {
      const of = SituationsMet.bundled(r);
      return of ? [[r.id, of, r]] : [];
    });
    return [...[...this.of].map(([id, of]): [string, string] => [id, of]), ...asked];
  }
  private static bundled({ bundle }: Pick<BundleRequest, 'bundle'>): string | undefined {
    return /situations\/([\w-]+)\//.exec(bundle)?.[1];
  }
  // Whom the country has told the company of, as the stories staged about them are named: {e}_told, and {e}_heifer.
  private told(): string[] {
    return this.campaign.world.related('knows', 'party').flatMap(({ args: [, fact] }) =>
      /_told$/.test(fact!) ? [fact!.replace(/_told$/, '').replaceAll('_', '')] : []);
  }
  private places(id: string, asked?: BundleRequest): string[] {
    const { module, world, installations } = this.campaign;
    const mine = asked ? [] : module.entities.filter(e => InstalledBy.of(e) === id).map(e => e.id);
    const given = asked ? Object.values(asked.imports ?? {}).flatMap(v => {
      const [of, name] = v.split('.') as [string, string];
      return installations.find(m => m.id === of)?.exports[name] ?? [];
    }) : installations.find(m => m.id === id)?.roles?.map(r => r.entity) ?? [];
    return [...mine, ...given].filter(e => e !== 'party').flatMap(e => world.one('at', e) ?? e);
  }
  private near(places: readonly string[]): boolean {
    const { module, world } = this.campaign, here = world.one('at', 'party');
    const mapped = !module.charts || Earned.of(world, 'party').includes('the_map'), home = here && HexBoundary.hex(module, here);
    const open = mapped || !home ? places : places.filter(p => [undefined, home].includes(HexBoundary.hex(module, p)));
    const far = here && Crossing.hexes(module, here, open);
    return typeof far === 'number' && far <= SituationsMet.day;
  }
  // The installations named in what a row holds: its command, and the acts within it.
  private ids(row: unknown): string[] {
    return row ? [...(JSON.stringify(row) ?? '').matchAll(/\b([a-z]\w*?)__\w/g)].map(m => `${m[1]}__`) : [];
  }
  private each(ids: readonly string[], then: (of: string) => void): void {
    for (const by of new Set(ids.map(id => id.split('__')[0]!))) {
      const of = this.of.get(by);
      if (of) { then(of); }
    }
  }
}
